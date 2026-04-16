
-- 1. Snapshot metadata table
CREATE TABLE public.ranking_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  round_id uuid REFERENCES public.rounds(id) ON DELETE SET NULL,
  snapshot_type text NOT NULL DEFAULT 'manual',
  triggered_by uuid,
  participant_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ranking_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin global full access ranking_snapshots"
  ON public.ranking_snapshots FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin_global'::app_role));

CREATE POLICY "Admin company reads own snapshots"
  ON public.ranking_snapshots FOR SELECT TO authenticated
  USING (company_id = get_user_company_id(auth.uid()) AND has_role(auth.uid(), 'admin_company'::app_role));

-- 2. Snapshot items table
CREATE TABLE public.ranking_snapshot_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_id uuid NOT NULL REFERENCES public.ranking_snapshots(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  position integer NOT NULL,
  total_points integer NOT NULL DEFAULT 0,
  exact_scores integer NOT NULL DEFAULT 0
);

ALTER TABLE public.ranking_snapshot_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin global full access snapshot_items"
  ON public.ranking_snapshot_items FOR ALL TO authenticated
  USING (snapshot_id IN (SELECT id FROM public.ranking_snapshots WHERE has_role(auth.uid(), 'admin_global'::app_role)));

CREATE POLICY "Admin company reads own snapshot_items"
  ON public.ranking_snapshot_items FOR SELECT TO authenticated
  USING (snapshot_id IN (
    SELECT id FROM public.ranking_snapshots
    WHERE company_id = get_user_company_id(auth.uid()) AND has_role(auth.uid(), 'admin_company'::app_role)
  ));

-- 3. Prediction points history
CREATE TABLE public.prediction_points_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  prediction_id uuid NOT NULL REFERENCES public.predictions(id) ON DELETE CASCADE,
  old_points integer,
  new_points integer,
  reason text NOT NULL DEFAULT 'recalculate',
  triggered_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.prediction_points_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin global full access points_history"
  ON public.prediction_points_history FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin_global'::app_role));

CREATE POLICY "Admin company reads own points_history"
  ON public.prediction_points_history FOR SELECT TO authenticated
  USING (company_id = get_user_company_id(auth.uid()) AND has_role(auth.uid(), 'admin_company'::app_role));

-- 4. Function to create a ranking snapshot
CREATE OR REPLACE FUNCTION public.create_ranking_snapshot(
  _company_id uuid,
  _snapshot_type text DEFAULT 'manual',
  _triggered_by uuid DEFAULT NULL,
  _round_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _snapshot_id uuid;
  _count integer;
BEGIN
  INSERT INTO ranking_snapshots (company_id, round_id, snapshot_type, triggered_by, participant_count)
  VALUES (_company_id, _round_id, _snapshot_type, _triggered_by, 0)
  RETURNING id INTO _snapshot_id;

  INSERT INTO ranking_snapshot_items (snapshot_id, participant_id, position, total_points, exact_scores)
  SELECT _snapshot_id, participant_id, position, total_points, exact_scores
  FROM rankings_cache
  WHERE company_id = _company_id
    AND ((_round_id IS NULL AND round_id IS NULL) OR round_id = _round_id);

  GET DIAGNOSTICS _count = ROW_COUNT;

  UPDATE ranking_snapshots SET participant_count = _count WHERE id = _snapshot_id;

  RETURN _snapshot_id;
END;
$$;

-- 5. Update recalculate_rankings to auto-snapshot and log point changes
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
  SELECT * INTO _rules FROM scoring_rules WHERE company_id = _company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No scoring rules configured for this company';
  END IF;

  _exact_pts := _rules.exact_score_points;
  _winner_pts := _rules.winner_points;
  _goals_pts := _rules.total_goals_points;
  _draw_pts := _rules.draw_points;

  -- Auto-snapshot before recalculating (overall)
  PERFORM create_ranking_snapshot(_company_id, 'before_recalculate', NULL, NULL);

  -- Log prediction point changes before updating
  INSERT INTO prediction_points_history (company_id, participant_id, match_id, prediction_id, old_points, new_points, reason)
  SELECT
    p.company_id,
    p.participant_id,
    p.match_id,
    p.id,
    p.points_earned,
    (
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN _exact_pts ELSE 0 END
      +
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
             OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
           THEN _winner_pts ELSE 0 END
      +
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score
           THEN _draw_pts ELSE 0 END
      +
      CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score)
           THEN _goals_pts ELSE 0 END
    ),
    'recalculate'
  FROM predictions p
  JOIN matches m ON m.id = p.match_id
  WHERE p.company_id = _company_id
    AND m.status = 'finished'
    AND m.home_score IS NOT NULL
    AND m.away_score IS NOT NULL
    AND p.points_earned IS DISTINCT FROM (
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
           THEN _exact_pts ELSE 0 END
      +
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
             OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
           THEN _winner_pts ELSE 0 END
      +
      CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
           WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score
           THEN _draw_pts ELSE 0 END
      +
      CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score)
           THEN _goals_pts ELSE 0 END
    );

  -- Update points_earned on each prediction for finished matches
  UPDATE predictions p
  SET points_earned = (
    CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score
         THEN _exact_pts ELSE 0 END
    +
    CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
         WHEN (p.predicted_home_score > p.predicted_away_score AND m.home_score > m.away_score)
           OR (p.predicted_away_score > p.predicted_home_score AND m.away_score > m.home_score)
         THEN _winner_pts ELSE 0 END
    +
    CASE WHEN p.predicted_home_score = m.home_score AND p.predicted_away_score = m.away_score THEN 0
         WHEN p.predicted_home_score = p.predicted_away_score AND m.home_score = m.away_score
         THEN _draw_pts ELSE 0 END
    +
    CASE WHEN (p.predicted_home_score + p.predicted_away_score) = (m.home_score + m.away_score)
         THEN _goals_pts ELSE 0 END
  )
  FROM matches m
  WHERE p.match_id = m.id
    AND p.company_id = _company_id
    AND m.status = 'finished'
    AND m.home_score IS NOT NULL
    AND m.away_score IS NOT NULL;

  -- Set points_earned = NULL for non-finished matches
  UPDATE predictions p
  SET points_earned = NULL
  FROM matches m
  WHERE p.match_id = m.id
    AND p.company_id = _company_id
    AND (m.status != 'finished' OR m.home_score IS NULL OR m.away_score IS NULL);

  -- Save current positions as previous before deleting
  CREATE TEMP TABLE _prev_positions ON COMMIT DROP AS
    SELECT participant_id, round_id, position
    FROM rankings_cache
    WHERE company_id = _company_id;

  DELETE FROM rankings_cache WHERE company_id = _company_id;

  -- Insert overall rankings
  WITH all_participants AS (
    SELECT
      pa.id AS participant_id,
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
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position, previous_position)
  SELECT _company_id, r.participant_id, NULL, r.total_points::int, r.exact_scores::int, r.pos::int,
    pp.position
  FROM ranked r
  LEFT JOIN _prev_positions pp ON pp.participant_id = r.participant_id AND pp.round_id IS NULL;

  -- Insert per-round rankings
  WITH round_data AS (
    SELECT
      pred.participant_id,
      m.round_id,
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
  INSERT INTO rankings_cache (company_id, participant_id, round_id, total_points, exact_scores, position, previous_position)
  SELECT _company_id, r.participant_id, r.round_id, r.total_points::int, r.exact_scores::int, r.pos::int,
    pp.position
  FROM ranked r
  LEFT JOIN _prev_positions pp ON pp.participant_id = r.participant_id
    AND ((pp.round_id IS NULL AND r.round_id IS NULL) OR pp.round_id = r.round_id);
END;
$$;

-- 6. Update trigger to snapshot before match finish recalculation
CREATE OR REPLACE FUNCTION public.trigger_recalculate_on_match_finish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'finished' AND (OLD.status IS DISTINCT FROM 'finished' OR OLD.home_score IS DISTINCT FROM NEW.home_score OR OLD.away_score IS DISTINCT FROM NEW.away_score) THEN
    DECLARE
      _cid uuid;
    BEGIN
      FOR _cid IN SELECT DISTINCT company_id FROM predictions WHERE match_id = NEW.id
      LOOP
        PERFORM create_ranking_snapshot(_cid, 'before_match_result', NULL, NULL);
        PERFORM recalculate_rankings(_cid);
      END LOOP;
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- Indexes for performance
CREATE INDEX idx_ranking_snapshots_company ON public.ranking_snapshots(company_id, created_at DESC);
CREATE INDEX idx_ranking_snapshot_items_snapshot ON public.ranking_snapshot_items(snapshot_id);
CREATE INDEX idx_prediction_points_history_company ON public.prediction_points_history(company_id, created_at DESC);
