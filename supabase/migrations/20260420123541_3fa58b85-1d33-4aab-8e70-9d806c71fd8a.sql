CREATE OR REPLACE FUNCTION public.get_company_feed(_limit int DEFAULT 50, _offset int DEFAULT 0)
RETURNS TABLE (
  id uuid,
  predicted_home_score int,
  predicted_away_score int,
  comment text,
  submitted_at timestamptz,
  participant_id uuid,
  participant_name text,
  participant_avatar_url text,
  match_id uuid,
  home_team text,
  away_team text,
  match_datetime timestamptz,
  match_status text,
  is_own boolean,
  score_visible boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _company uuid;
  _uid uuid := auth.uid();
BEGIN
  _company := get_user_company_id(_uid);
  IF _company IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    -- Hide score unless match is finished OR it's the user's own prediction
    CASE
      WHEN m.status = 'finished' THEN p.predicted_home_score
      WHEN pa.user_id = _uid THEN p.predicted_home_score
      ELSE NULL
    END AS predicted_home_score,
    CASE
      WHEN m.status = 'finished' THEN p.predicted_away_score
      WHEN pa.user_id = _uid THEN p.predicted_away_score
      ELSE NULL
    END AS predicted_away_score,
    p.comment,
    p.submitted_at,
    pa.id AS participant_id,
    pa.name AS participant_name,
    pa.avatar_url AS participant_avatar_url,
    m.id AS match_id,
    m.home_team,
    m.away_team,
    m.match_datetime,
    m.status AS match_status,
    (pa.user_id = _uid) AS is_own,
    (m.status = 'finished' OR pa.user_id = _uid) AS score_visible
  FROM predictions p
  JOIN participants pa ON pa.id = p.participant_id
  JOIN matches m ON m.id = p.match_id
  WHERE p.company_id = _company
  ORDER BY p.submitted_at DESC
  LIMIT _limit OFFSET _offset;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_company_feed(int, int) TO authenticated;