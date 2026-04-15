ALTER TABLE public.rankings_cache
ADD CONSTRAINT rankings_cache_company_participant_round_unique
UNIQUE (company_id, participant_id, round_id);