
-- Create the storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-assets', 'company-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Public read access for all authenticated users
CREATE POLICY "Company assets are publicly readable"
ON storage.objects FOR SELECT
USING (bucket_id = 'company-assets');

-- Company admins can upload to their company folder
CREATE POLICY "Company admins upload own assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'company-assets'
  AND (
    (storage.foldername(name))[1] = get_user_company_id(auth.uid())::text
    OR has_role(auth.uid(), 'admin_global'::app_role)
  )
);

-- Company admins can update their own assets
CREATE POLICY "Company admins update own assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'company-assets'
  AND (
    (storage.foldername(name))[1] = get_user_company_id(auth.uid())::text
    OR has_role(auth.uid(), 'admin_global'::app_role)
  )
);

-- Company admins can delete their own assets
CREATE POLICY "Company admins delete own assets"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'company-assets'
  AND (
    (storage.foldername(name))[1] = get_user_company_id(auth.uid())::text
    OR has_role(auth.uid(), 'admin_global'::app_role)
  )
);
