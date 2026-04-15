
-- Drop existing INSERT, UPDATE, and SELECT policies for non-admin users
DROP POLICY IF EXISTS "Users insert own predictions" ON public.predictions;
DROP POLICY IF EXISTS "Users update unlocked predictions" ON public.predictions;
DROP POLICY IF EXISTS "Company users see own predictions" ON public.predictions;

-- INSERT: participant_id must belong to auth.uid()
CREATE POLICY "Users insert own predictions"
ON public.predictions
FOR INSERT
TO authenticated
WITH CHECK (
  company_id = get_user_company_id(auth.uid())
  AND participant_id IN (
    SELECT id FROM public.participants WHERE user_id = auth.uid() AND active = true
  )
);

-- UPDATE: participant_id must belong to auth.uid() and not locked
CREATE POLICY "Users update own unlocked predictions"
ON public.predictions
FOR UPDATE
TO authenticated
USING (
  company_id = get_user_company_id(auth.uid())
  AND locked_at IS NULL
  AND participant_id IN (
    SELECT id FROM public.participants WHERE user_id = auth.uid()
  )
);

-- SELECT: own predictions always visible; others only for finished matches
CREATE POLICY "Users see own predictions"
ON public.predictions
FOR SELECT
TO authenticated
USING (
  participant_id IN (
    SELECT id FROM public.participants WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users see others predictions after match finished"
ON public.predictions
FOR SELECT
TO authenticated
USING (
  company_id = get_user_company_id(auth.uid())
  AND match_id IN (
    SELECT id FROM public.matches WHERE status = 'finished'
  )
);
