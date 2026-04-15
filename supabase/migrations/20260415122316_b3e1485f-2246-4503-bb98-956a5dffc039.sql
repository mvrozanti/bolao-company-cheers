
-- Performance indexes for scaling to 350+ users per company

-- predictions indexes
CREATE INDEX IF NOT EXISTS idx_predictions_company_id ON public.predictions(company_id);
CREATE INDEX IF NOT EXISTS idx_predictions_participant_id ON public.predictions(participant_id);
CREATE INDEX IF NOT EXISTS idx_predictions_match_id ON public.predictions(match_id);
CREATE INDEX IF NOT EXISTS idx_predictions_company_participant ON public.predictions(company_id, participant_id);
CREATE INDEX IF NOT EXISTS idx_predictions_company_match ON public.predictions(company_id, match_id);

-- participants indexes
CREATE INDEX IF NOT EXISTS idx_participants_company_id ON public.participants(company_id);
CREATE INDEX IF NOT EXISTS idx_participants_email ON public.participants(email);
CREATE INDEX IF NOT EXISTS idx_participants_company_active ON public.participants(company_id, active);

-- matches indexes
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_datetime ON public.matches(match_datetime);
CREATE INDEX IF NOT EXISTS idx_matches_round_id ON public.matches(round_id);
CREATE INDEX IF NOT EXISTS idx_matches_status_datetime ON public.matches(status, match_datetime);

-- rankings_cache indexes
CREATE INDEX IF NOT EXISTS idx_rankings_company_round ON public.rankings_cache(company_id, round_id);
CREATE INDEX IF NOT EXISTS idx_rankings_company_position ON public.rankings_cache(company_id, position);

-- company_users indexes
CREATE INDEX IF NOT EXISTS idx_company_users_user_id ON public.company_users(user_id);
CREATE INDEX IF NOT EXISTS idx_company_users_company_id ON public.company_users(company_id);

-- user_roles index
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- Backend validation: prevent prediction updates when match is locked (< 1 hour or finished)
CREATE OR REPLACE FUNCTION public.validate_prediction_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _match_datetime timestamptz;
  _match_status text;
BEGIN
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
$$;

CREATE TRIGGER trg_validate_prediction_lock
  BEFORE INSERT OR UPDATE ON public.predictions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_prediction_lock();
