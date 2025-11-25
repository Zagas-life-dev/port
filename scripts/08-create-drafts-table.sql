-- Create contact_drafts table for storing draft responses
CREATE TABLE IF NOT EXISTS contact_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_submission_id UUID REFERENCES contact_submissions(id) ON DELETE CASCADE,
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  draft_message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(contact_submission_id, admin_user_id)
);

-- Add RLS policies
ALTER TABLE contact_drafts ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage their own drafts
CREATE POLICY "Users can view their own contact drafts" ON contact_drafts
  FOR SELECT USING (auth.uid() = admin_user_id);

CREATE POLICY "Users can create their own contact drafts" ON contact_drafts
  FOR INSERT WITH CHECK (auth.uid() = admin_user_id);

CREATE POLICY "Users can update their own contact drafts" ON contact_drafts
  FOR UPDATE USING (auth.uid() = admin_user_id);

CREATE POLICY "Users can delete their own contact drafts" ON contact_drafts
  FOR DELETE USING (auth.uid() = admin_user_id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_contact_drafts_submission_id ON contact_drafts(contact_submission_id);
CREATE INDEX IF NOT EXISTS idx_contact_drafts_admin_user_id ON contact_drafts(admin_user_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_contact_draft_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contact_draft_updated_at
  BEFORE UPDATE ON contact_drafts
  FOR EACH ROW
  EXECUTE FUNCTION update_contact_draft_updated_at();
