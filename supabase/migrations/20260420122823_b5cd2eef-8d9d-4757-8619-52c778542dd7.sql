-- Function that inserts default scoring rules for any new company
CREATE OR REPLACE FUNCTION public.create_default_scoring_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.scoring_rules (
    company_id,
    exact_score_points,
    winner_points,
    total_goals_points,
    draw_points,
    tiebreaker_rule
  ) VALUES (
    NEW.id,
    10,
    5,
    3,
    5,
    'most_exact_scores'
  )
  ON CONFLICT (company_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Drop existing trigger if any and create the new one
DROP TRIGGER IF EXISTS trg_create_default_scoring_rules ON public.companies;

CREATE TRIGGER trg_create_default_scoring_rules
AFTER INSERT ON public.companies
FOR EACH ROW
EXECUTE FUNCTION public.create_default_scoring_rules();