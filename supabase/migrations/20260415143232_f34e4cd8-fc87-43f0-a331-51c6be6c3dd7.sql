
-- Fix DELETE policy on feed_reactions to also enforce company isolation
DROP POLICY IF EXISTS "Users delete own reactions" ON public.feed_reactions;

CREATE POLICY "Users delete own reactions"
ON public.feed_reactions
FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  AND prediction_id IN (
    SELECT id FROM predictions WHERE company_id = get_user_company_id(auth.uid())
  )
);
