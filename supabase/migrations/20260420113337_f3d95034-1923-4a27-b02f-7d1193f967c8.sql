
-- 1. Limpar duplicatas existentes em rankings_cache (mantém o mais recente)
DELETE FROM public.rankings_cache a
USING public.rankings_cache b
WHERE a.id < b.id
  AND a.company_id = b.company_id
  AND a.participant_id = b.participant_id
  AND a.round_id IS NOT DISTINCT FROM b.round_id;

-- 2. Limpar duplicatas em ranking_snapshot_items (mantém o mais recente)
DELETE FROM public.ranking_snapshot_items a
USING public.ranking_snapshot_items b
WHERE a.id < b.id
  AND a.snapshot_id = b.snapshot_id
  AND a.participant_id = b.participant_id;

-- 3. Constraints UNIQUE em rankings_cache
-- Para o ranking geral (round_id IS NULL) usamos índice parcial
CREATE UNIQUE INDEX IF NOT EXISTS rankings_cache_unique_overall
  ON public.rankings_cache (company_id, participant_id)
  WHERE round_id IS NULL;

-- Para rankings por rodada
CREATE UNIQUE INDEX IF NOT EXISTS rankings_cache_unique_round
  ON public.rankings_cache (company_id, participant_id, round_id)
  WHERE round_id IS NOT NULL;

-- 4. Constraint UNIQUE em ranking_snapshot_items
ALTER TABLE public.ranking_snapshot_items
  DROP CONSTRAINT IF EXISTS ranking_snapshot_items_unique;
ALTER TABLE public.ranking_snapshot_items
  ADD CONSTRAINT ranking_snapshot_items_unique
  UNIQUE (snapshot_id, participant_id);

-- 5. Recriar função recalculate_rankings sem usar DELETE+INSERT massivo,
--    fazendo UPSERT idempotente para evitar duplicatas mesmo em concorrência
CREATE OR REPLACE FUNCTION public.recalculate_rankings(_company_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _rules scoring_rules%ROWTYPE;
  _exact_pts int;
  _winner_pts int;
  _goals_pts int;
  _draw_pts int;
BEGIN
  SELECT * INTO _rules FROM scoring_rules WHERE company_id = _company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No scoring rules configured for this company';
  END IF;

  _exact_pts := _rules.exact_score_points;
  _winner_pts := _rules.winner_points;
  _goals_pts := _rules.total_goals_points;
  _draw_pts := _rules.draw_points;

  PERFORM create_ranking_snapshot(_company_id, 'before_recalculate', NULL, NULL);

  -- Histórico de mudanças de pontos
  INSERT INTO prediction_points_history (company_id, participant_id, match_id, prediction_id, old_points, new_points, reason)
  SELECT
    p.company_id, p.participant_id, p.match_id, p.id, p.points_earned,
    (
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN _exact_pts ELSE 0 END
      + CASE WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
              OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
             THEN _winner_pts ELSE 0 END
      + CASE WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score THEN _draw_pts ELSE 0 END
      + CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score) THEN _goals_pts ELSE 0 END
    ),
    'recalculate'
  FROM predictions p
  JOIN matches m ON m.id = p.match_id
  WHERE p.company_id = _company_id
    AND m.status = 'finished'
    AND m.home_score IS NOT NULL AND m.away_score IS NOT NULL
    AND p.points_earned IS DISTINCT FROM (
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN _exact_pts ELSE 0 END
      + CASE WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
              OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
             THEN _winner_pts ELSE 0 END
      + CASE WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score THEN _draw_pts ELSE 0 END
      + CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score) THEN _goals_pts ELSE 0 END
    );

  -- Atualiza pontos das predictions finalizadas
  UPDATE predictions p
  SET points_earned = (
    CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN _exact_pts ELSE 0 END
    + CASE WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
            OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
           THEN _winner_pts ELSE 0 END
    + CASE WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score THEN _draw_pts ELSE 0 END
    + CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score) THEN _goals_pts ELSE 0 END
  )
  FROM matches m
  WHERE p.match_id = m.id
    AND p.company_id = _company_id
    AND m.status = 'finished'
    AND m.home_score IS NOT NULL AND m.away_score IS NOT NULL;

  -- Limpa pontos de matches não finalizados
  UPDATE predictions p
  SET points_earned = NULL
  FROM matches m
  WHERE p.match_id = m.id
    AND p.company_id = _company_id
    AND (m.status != 'finished' OR m.home_score IS NULL OR m.away_score IS NULL);

  -- Salva posições anteriores
  DROP TABLE IF EXISTS _prev_positions;
  CREATE TEMP TABLE _prev_positions AS
    SELECT participant_id, round_id, position
    FROM rankings_cache
    WHERE company_id = _company_id;

  -- Remove participantes inativos / órfãos (que não devem mais aparecer)
  DELETE FROM rankings_cache rc
  WHERE rc.company_id = _company_id
    AND NOT EXISTS (
      SELECT 1 FROM participants pa
      WHERE pa.id = rc.participant_id AND pa.active = true
    );

  -- Remove entradas de rodada para predictions que sumiram
  DELETE FROM rankings_cache rc
  WHERE rc.company_id = _company_id
    AND rc.round_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM predictions pred
      JOIN matches m ON m.id = pred.match_id
      WHERE pred.participant_id = rc.participant_id
        AND pred.company_id = _company_id
        AND m.round_id = rc.round_id
        AND pred.points_earned IS NOT NULL
    );

  -- UPSERT ranking geral (round_id IS NULL)
  WITH all_participants AS (
    SELECT pa.id AS participant_id,
      COALESCE(SUM(pred.points_earned), 0) AS total_points,
      COALESCE(SUM(CASE WHEN pred.predicted_home_score = m.home_score AND pred.predicted_away_score = m.away_score THEN 1 ELSE 0 END), 0) AS exact_scores
    FROM participants pa
    LEFT JOIN predictions pred ON pred.participant_id = pa.id AND pred.company_id = _company_id AND pred.points_earned IS NOT NULL
    LEFT JOIN matches m ON m.id = pred.match_id
    WHERE pa.company_id = _company_id AND pa.active = true
    GROUP BY pa.id
  ),
  ranked AS (
    SELECT participant_id, total_points, exact_scores,
      ROW_NUMBER() OVER (ORDER BY total_points DESC, exact_scores DESC, participant_id) AS pos
    FROM all_participants
  )
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position, previous_position, updated_at)
  SELECT _company_id, r.participant_id, NULL, r.total_points::int, r.exact_scores::int, r.pos::int, pp.position, now()
  FROM ranked r
  LEFT JOIN _prev_positions pp ON pp.participant_id = r.participant_id AND pp.round_id IS NULL
  ON CONFLICT (company_id, participant_id) WHERE round_id IS NULL
  DO UPDATE SET
    total_points = EXCLUDED.total_points,
    exact_scores = EXCLUDED.exact_scores,
    previous_position = rankings_cache.position,
    position = EXCLUDED.position,
    updated_at = now();

  -- UPSERT ranking por rodada
  WITH round_data AS (
    SELECT pred.participant_id, m.round_id,
      COALESCE(SUM(pred.points_earned), 0) AS total_points,
      COALESCE(SUM(CASE WHEN pred.predicted_home_score = m.home_score AND pred.predicted_away_score = m.away_score THEN 1 ELSE 0 END), 0) AS exact_scores
    FROM predictions pred
    JOIN matches m ON m.id = pred.match_id
    WHERE pred.company_id = _company_id
      AND pred.points_earned IS NOT NULL
      AND m.round_id IS NOT NULL
    GROUP BY pred.participant_id, m.round_id
  ),
  ranked AS (
    SELECT participant_id, round_id, total_points, exact_scores,
      ROW_NUMBER() OVER (PARTITION BY round_id ORDER BY total_points DESC, exact_scores DESC, participant_id) AS pos
    FROM round_data
  )
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position, previous_position, updated_at)
  SELECT _company_id, r.participant_id, r.round_id, r.total_points::int, r.exact_scores::int, r.pos::int, pp.position, now()
  FROM ranked r
  LEFT JOIN _prev_positions pp ON pp.participant_id = r.participant_id
    AND ((pp.round_id IS NULL AND r.round_id IS NULL) OR pp.round_id = r.round_id)
  ON CONFLICT (company_id, participant_id, round_id) WHERE round_id IS NOT NULL
  DO UPDATE SET
    total_points = EXCLUDED.total_points,
    exact_scores = EXCLUDED.exact_scores,
    previous_position = rankings_cache.position,
    position = EXCLUDED.position,
    updated_at = now();

  DROP TABLE IF EXISTS _prev_positions;
END;
$function$;
