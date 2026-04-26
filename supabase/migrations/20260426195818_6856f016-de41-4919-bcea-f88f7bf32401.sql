-- Função auxiliar: retorna o company_id de uma prediction ignorando RLS
CREATE OR REPLACE FUNCTION public.get_prediction_company_id(_prediction_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM public.predictions WHERE id = _prediction_id;
$$;

-- Remove políticas antigas
DROP POLICY IF EXISTS "Users insert own reactions" ON public.feed_reactions;
DROP POLICY IF EXISTS "Users delete own reactions" ON public.feed_reactions;
DROP POLICY IF EXISTS "Company users read reactions" ON public.feed_reactions;

-- Recria políticas usando a função SECURITY DEFINER
CREATE POLICY "Company users read reactions"
ON public.feed_reactions
FOR SELECT
TO authenticated
USING (
  public.get_prediction_company_id(prediction_id) = public.get_user_company_id(auth.uid())
);

CREATE POLICY "Users insert own reactions"
ON public.feed_reactions
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND public.get_prediction_company_id(prediction_id) = public.get_user_company_id(auth.uid())
);

CREATE POLICY "Users delete own reactions"
ON public.feed_reactions
FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
);