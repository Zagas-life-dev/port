-- Create contact_responses table for storing admin responses
CREATE TABLE IF NOT EXISTS contact_responses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_submission_id UUID REFERENCES contact_submissions(id) ON DELETE CASCADE,
  admin_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  response_message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add RLS policies
ALTER TABLE contact_responses ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to read their own responses
CREATE POLICY "Users can view contact responses" ON contact_responses
  FOR SELECT USING (auth.uid() = admin_user_id);

-- Policy for authenticated users to insert responses
CREATE POLICY "Users can create contact responses" ON contact_responses
  FOR INSERT WITH CHECK (auth.uid() = admin_user_id);

-- Policy for authenticated users to update their own responses
CREATE POLICY "Users can update their own contact responses" ON contact_responses
  FOR UPDATE USING (auth.uid() = admin_user_id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_contact_responses_submission_id ON contact_responses(contact_submission_id);
CREATE INDEX IF NOT EXISTS idx_contact_responses_admin_user_id ON contact_responses(admin_user_id);

-- Add responded status to contact_submissions table
ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS responded BOOLEAN DEFAULT FALSE;
ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS responded_at TIMESTAMP WITH TIME ZONE;

-- Create trigger to update responded status when response is added
CREATE OR REPLACE FUNCTION update_contact_submission_responded()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE contact_submissions 
  SET responded = TRUE, responded_at = NOW()
  WHERE id = NEW.contact_submission_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contact_submission_responded
  AFTER INSERT ON contact_responses
  FOR EACH ROW
  EXECUTE FUNCTION update_contact_submission_responded();
