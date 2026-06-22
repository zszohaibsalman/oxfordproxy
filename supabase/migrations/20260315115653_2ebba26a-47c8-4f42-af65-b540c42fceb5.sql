
-- Create storage bucket for application documents
INSERT INTO storage.buckets (id, name, public) VALUES ('application-documents', 'application-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to upload to application-documents bucket
CREATE POLICY "Anyone can upload application documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'application-documents');

-- Allow anyone to read application documents
CREATE POLICY "Anyone can read application documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'application-documents');
