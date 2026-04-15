
-- Add optional comment to predictions
ALTER TABLE public.predictions ADD COLUMN comment text;

-- Create feed_reactions table
CREATE TABLE public.feed_reactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  prediction_id uuid NOT NULL REFERENCES public.predictions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reaction_type text NOT NULL CHECK (reaction_type IN ('👍', '🔥', '😂')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (prediction_id, user_id, reaction_type)
);

-- Enable RLS
ALTER TABLE public.feed_reactions ENABLE ROW LEVEL SECURITY;

-- Users in the same company can read reactions
CREATE POLICY "Company users read reactions"
ON public.feed_reactions
FOR SELECT
TO authenticated
USING (
  prediction_id IN (
    SELECT id FROM public.predictions WHERE company_id = get_user_company_id(auth.uid())
  )
);

-- Users can insert their own reactions
CREATE POLICY "Users insert own reactions"
ON public.feed_reactions
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND prediction_id IN (
    SELECT id FROM public.predictions WHERE company_id = get_user_company_id(auth.uid())
  )
);

-- Users can delete their own reactions
CREATE POLICY "Users delete own reactions"
ON public.feed_reactions
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Admin global full access
CREATE POLICY "Admin global full access reactions"
ON public.feed_reactions
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin_global'::app_role));

-- Indexes for performance
CREATE INDEX idx_feed_reactions_prediction ON public.feed_reactions(prediction_id);
CREATE INDEX idx_feed_reactions_user ON public.feed_reactions(user_id);
CREATE INDEX idx_predictions_company_submitted ON public.predictions(company_id, submitted_at DESC);
