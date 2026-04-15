
ALTER TABLE public.matches 
  ADD COLUMN IF NOT EXISTS next_match_id uuid REFERENCES public.matches(id),
  ADD COLUMN IF NOT EXISTS bracket_position integer;
