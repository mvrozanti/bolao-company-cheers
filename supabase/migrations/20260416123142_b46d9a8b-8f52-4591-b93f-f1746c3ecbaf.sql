
CREATE OR REPLACE FUNCTION public.validate_prediction_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _match_datetime timestamptz;
  _match_status text;
BEGIN
  -- On UPDATE, skip validation if only system fields changed (not user prediction fields)
  IF TG_OP = 'UPDATE' THEN
    IF NEW.predicted_home_score = OLD.predicted_home_score
       AND NEW.predicted_away_score = OLD.predicted_away_score
       AND NEW.predicted_winner IS NOT DISTINCT FROM OLD.predicted_winner
       AND NEW.predicted_total_goals IS NOT DISTINCT FROM OLD.predicted_total_goals
       AND NEW.comment IS NOT DISTINCT FROM OLD.comment
    THEN
      -- Only system fields changed (points_earned, locked_at, etc.) — allow
      RETURN NEW;
    END IF;
  END IF;

  SELECT match_datetime, status INTO _match_datetime, _match_status
  FROM matches WHERE id = NEW.match_id;

  IF _match_status = 'finished' OR _match_status = 'cancelled' THEN
    RAISE EXCEPTION 'Não é possível enviar palpite para partida finalizada ou cancelada.';
  END IF;

  IF _match_datetime - interval '1 hour' <= now() THEN
    RAISE EXCEPTION 'Palpites encerrados. Faltam menos de 1 hora para o início da partida.';
  END IF;

  RETURN NEW;
END;
$function$;

-- Ensure the trigger exists on predictions table
DROP TRIGGER IF EXISTS trg_validate_prediction_lock ON predictions;
CREATE TRIGGER trg_validate_prediction_lock
  BEFORE INSERT OR UPDATE ON predictions
  FOR EACH ROW
  EXECUTE FUNCTION validate_prediction_lock();
