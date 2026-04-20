-- Replace the trigger function with a comprehensive version
CREATE OR REPLACE FUNCTION public.trigger_recalculate_on_match_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _cid uuid;
  _should_recalc boolean := false;
BEGIN
  -- Recalc when:
  --  * status changed (finished <-> anything else, in_progress, scheduled, cancelled)
  --  * scores changed (including back to NULL / 0)
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.home_score IS DISTINCT FROM OLD.home_score
       OR NEW.away_score IS DISTINCT FROM OLD.away_score
    THEN
      _should_recalc := true;
    END IF;
  ELSIF TG_OP = 'INSERT' THEN
    IF NEW.status = 'finished' THEN
      _should_recalc := true;
    END IF;
  END IF;

  IF NOT _should_recalc THEN
    RETURN NEW;
  END IF;

  FOR _cid IN
    SELECT DISTINCT company_id FROM predictions WHERE match_id = NEW.id
  LOOP
    BEGIN
      PERFORM create_ranking_snapshot(_cid, 'before_match_change', NULL, NULL);
      PERFORM recalculate_rankings(_cid);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Recalc failed for company %: %', _cid, SQLERRM;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

-- Drop old trigger and old function, recreate with new behavior
DROP TRIGGER IF EXISTS trg_recalculate_on_match_finish ON public.matches;
DROP TRIGGER IF EXISTS trg_recalculate_on_match_change ON public.matches;
DROP FUNCTION IF EXISTS public.trigger_recalculate_on_match_finish() CASCADE;

CREATE TRIGGER trg_recalculate_on_match_change
AFTER INSERT OR UPDATE ON public.matches
FOR EACH ROW
EXECUTE FUNCTION public.trigger_recalculate_on_match_change();

-- Also: when match scores are cleared (back to 0/NULL or status != finished),
-- the existing recalculate_rankings already nulls points_earned for non-finished matches.
-- But ensure a status flip from finished -> scheduled also clears scores if admin sent NULL.
-- (No data change here — handled by frontend.)