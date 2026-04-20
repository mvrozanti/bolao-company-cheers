
-- Drop and recreate INSERT/SELECT/DELETE policies for feed_reactions
DROP POLICY IF EXISTS "Users insert own reactions" ON public.feed_reactions;
DROP POLICY IF EXISTS "Users delete own reactions" ON public.feed_reactions;
DROP POLICY IF EXISTS "Company users read reactions" ON public.feed_reactions;

-- INSERT: user must own the reaction AND prediction must belong to a company
-- where the user is either a company_user OR an active participant
CREATE POLICY "Users insert own reactions"
ON public.feed_reactions
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.predictions p
    WHERE p.id = feed_reactions.prediction_id
      AND (
        EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.user_id = auth.uid() AND cu.company_id = p.company_id)
        OR EXISTS (SELECT 1 FROM public.participants pa WHERE pa.user_id = auth.uid() AND pa.active = true AND pa.company_id = p.company_id)
      )
  )
);

-- DELETE: same rule, scoped to own reactions
CREATE POLICY "Users delete own reactions"
ON public.feed_reactions
FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.predictions p
    WHERE p.id = feed_reactions.prediction_id
      AND (
        EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.user_id = auth.uid() AND cu.company_id = p.company_id)
        OR EXISTS (SELECT 1 FROM public.participants pa WHERE pa.user_id = auth.uid() AND pa.active = true AND pa.company_id = p.company_id)
      )
  )
);

-- SELECT: anyone in the same company can see reactions on company predictions
CREATE POLICY "Company users read reactions"
ON public.feed_reactions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.predictions p
    WHERE p.id = feed_reactions.prediction_id
      AND (
        EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.user_id = auth.uid() AND cu.company_id = p.company_id)
        OR EXISTS (SELECT 1 FROM public.participants pa WHERE pa.user_id = auth.uid() AND pa.active = true AND pa.company_id = p.company_id)
      )
  )
);
