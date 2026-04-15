
CREATE OR REPLACE FUNCTION public.recalculate_rankings(_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _rules scoring_rules%ROWTYPE;
  _exact_pts int;
  _winner_pts int;
  _goals_pts int;
  _draw_pts int;
BEGIN
  -- Get scoring rules for company
  SELECT * INTO _rules FROM scoring_rules WHERE company_id = _company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No scoring rules configured for this company';
  END IF;

  _exact_pts := _rules.exact_score_points;
  _winner_pts := _rules.winner_points;
  _goals_pts := _rules.total_goals_points;
  _draw_pts := _rules.draw_points;

  -- Delete existing rankings for this company
  DELETE FROM rankings_cache WHERE company_id = _company_id;

  -- Insert overall rankings (round_id IS NULL)
  WITH scored AS (
    SELECT
      p.participant_id,
      p.match_id,
      m.round_id,
      -- Exact score
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN _exact_pts ELSE 0 END AS exact_pts,
      -- Winner
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
             OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
           THEN _winner_pts ELSE 0 END AS winner_pts,
      -- Draw
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score
           THEN _draw_pts ELSE 0 END AS draw_pts,
      -- Total goals
      CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score)
           THEN _goals_pts ELSE 0 END AS goals_pts,
      -- Is exact
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN 1 ELSE 0 END AS is_exact
    FROM predictions p
    JOIN matches m ON m.id = p.match_id
    WHERE p.company_id = _company_id
      AND m.status = 'finished'
      AND m.home_score IS NOT NULL
      AND m.away_score IS NOT NULL
  ),
  totals AS (
    SELECT
      participant_id,
      SUM(exact_pts + winner_pts + draw_pts + goals_pts) AS total_points,
      SUM(is_exact) AS exact_scores
    FROM scored
    GROUP BY participant_id
  ),
  all_participants AS (
    SELECT
      pa.id AS participant_id,
      COALESCE(t.total_points, 0) AS total_points,
      COALESCE(t.exact_scores, 0) AS exact_scores
    FROM participants pa
    LEFT JOIN totals t ON t.participant_id = pa.id
    WHERE pa.company_id = _company_id AND pa.active = true
  ),
  ranked AS (
    SELECT
      participant_id,
      total_points,
      exact_scores,
      ROW_NUMBER() OVER (
        ORDER BY total_points DESC, exact_scores DESC, participant_id
      ) AS pos
    FROM all_participants
  )
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position)
  SELECT _company_id, participant_id, NULL, total_points::int, exact_scores::int, pos::int
  FROM ranked;

  -- Insert per-round rankings
  WITH scored AS (
    SELECT
      p.participant_id,
      m.round_id,
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN _exact_pts ELSE 0 END AS exact_pts,
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
             OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
           THEN _winner_pts ELSE 0 END AS winner_pts,
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score
           THEN _draw_pts ELSE 0 END AS draw_pts,
      CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score)
           THEN _goals_pts ELSE 0 END AS goals_pts,
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN 1 ELSE 0 END AS is_exact
    FROM predictions p
    JOIN matches m ON m.id = p.match_id
    WHERE p.company_id = _company_id
      AND m.status = 'finished'
      AND m.home_score IS NOT NULL
      AND m.away_score IS NOT NULL
      AND m.round_id IS NOT NULL
  ),
  round_totals AS (
    SELECT
      participant_id,
      round_id,
      SUM(exact_pts + winner_pts + draw_pts + goals_pts) AS total_points,
      SUM(is_exact) AS exact_scores
    FROM scored
    GROUP BY participant_id, round_id
  ),
  ranked AS (
    SELECT
      participant_id,
      round_id,
      total_points,
      exact_scores,
      ROW_NUMBER() OVER (
        PARTITION BY round_id
        ORDER BY total_points DESC, exact_scores DESC, participant_id
      ) AS pos
    FROM round_totals
  )
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position)
  SELECT _company_id, participant_id, round_id, total_points::int, exact_scores::int, pos::int
  FROM ranked;
END;
$$;

-- Allow admin_company and admin_global to call it
GRANT EXECUTE ON FUNCTION public.recalculate_rankings(uuid) TO authenticated;
