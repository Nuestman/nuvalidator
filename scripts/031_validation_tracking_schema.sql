-- Validation Tracking Schema for Customer Discovery
-- This schema supports tracking customer interviews, insights, and validation data

-- Customer Interviews Table
CREATE TABLE IF NOT EXISTS customer_interviews (
  id SERIAL PRIMARY KEY,
  interview_type VARCHAR(50) NOT NULL CHECK (interview_type IN ('one_on_one', 'online_form')),
  interviewee_name VARCHAR(255),
  interviewee_email VARCHAR(255),
  interviewee_role VARCHAR(100) CHECK (interviewee_role IN ('pastor', 'administrator', 'treasurer', 'board_member', 'other')),
  church_name VARCHAR(255),
  church_size VARCHAR(50) CHECK (church_size IN ('<50', '50-100', '100-250', '250-500', '500+')),
  location VARCHAR(255),
  interview_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  interviewer_id INTEGER REFERENCES users(id),
  status VARCHAR(50) DEFAULT 'completed' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  validation_score INTEGER CHECK (validation_score >= 0 AND validation_score <= 10),
  commitment_level VARCHAR(50) CHECK (commitment_level IN ('none', 'low', 'medium', 'high')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Interview Responses Table (for structured data from interviews)
CREATE TABLE IF NOT EXISTS interview_responses (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  question_category VARCHAR(100) NOT NULL,
  question_text TEXT NOT NULL,
  response_text TEXT,
  response_type VARCHAR(50) CHECK (response_type IN ('text', 'select', 'multi_select', 'number', 'date')),
  response_value JSONB, -- For structured responses (selected options, etc.)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Pain Points Table
CREATE TABLE IF NOT EXISTS interview_pain_points (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  pain_point_description TEXT NOT NULL,
  specific_example TEXT,
  frequency VARCHAR(50) CHECK (frequency IN ('daily', 'weekly', 'monthly', 'occasionally')),
  impact VARCHAR(50) CHECK (impact IN ('low', 'medium', 'high', 'critical')),
  emotional_language TEXT,
  workarounds_created TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Current Solutions Table
CREATE TABLE IF NOT EXISTS interview_current_solutions (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  solution_type VARCHAR(100) NOT NULL, -- 'financial_management', 'member_management', 'reporting', etc.
  tool_name VARCHAR(255),
  what_they_like TEXT,
  what_they_hate TEXT,
  why_they_chose_it TEXT,
  why_they_stay TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Key Quotes Table
CREATE TABLE IF NOT EXISTS interview_quotes (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  quote_text TEXT NOT NULL,
  context TEXT,
  category VARCHAR(100), -- 'pain_point', 'commitment', 'feature_request', etc.
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Follow-up Actions Table
CREATE TABLE IF NOT EXISTS interview_follow_ups (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES customer_interviews(id) ON DELETE CASCADE,
  action_type VARCHAR(100) NOT NULL, -- 'send_thank_you', 'request_introduction', 'schedule_follow_up', etc.
  action_description TEXT,
  due_date DATE,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Validation Insights Table (aggregated insights across interviews)
CREATE TABLE IF NOT EXISTS validation_insights (
  id SERIAL PRIMARY KEY,
  insight_type VARCHAR(100) NOT NULL, -- 'pain_point_pattern', 'feature_priority', 'pricing_signal', etc.
  category VARCHAR(100), -- 'financial_management', 'member_management', etc.
  title VARCHAR(255) NOT NULL,
  description TEXT,
  frequency INTEGER DEFAULT 0, -- How many interviews mentioned this
  severity VARCHAR(50) CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  validation_status VARCHAR(50) DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'invalidated')),
  metadata JSONB, -- Additional structured data
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Online Form Submissions Table
CREATE TABLE IF NOT EXISTS online_form_submissions (
  id SERIAL PRIMARY KEY,
  form_type VARCHAR(50) NOT NULL CHECK (form_type IN ('pastor', 'administrator', 'treasurer')),
  submitter_name VARCHAR(255),
  submitter_email VARCHAR(255),
  submitter_role VARCHAR(100),
  church_name VARCHAR(255),
  church_size VARCHAR(50),
  location VARCHAR(255),
  responses JSONB NOT NULL, -- All form responses stored as JSON
  status VARCHAR(50) DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed', 'followed_up', 'archived')),
  reviewed_by INTEGER REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_customer_interviews_interviewer ON customer_interviews(interviewer_id);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_date ON customer_interviews(interview_date);
CREATE INDEX IF NOT EXISTS idx_customer_interviews_status ON customer_interviews(status);
CREATE INDEX IF NOT EXISTS idx_interview_responses_interview ON interview_responses(interview_id);
CREATE INDEX IF NOT EXISTS idx_interview_pain_points_interview ON interview_pain_points(interview_id);
CREATE INDEX IF NOT EXISTS idx_validation_insights_type ON validation_insights(insight_type);
CREATE INDEX IF NOT EXISTS idx_validation_insights_category ON validation_insights(category);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_status ON online_form_submissions(status);
CREATE INDEX IF NOT EXISTS idx_online_form_submissions_type ON online_form_submissions(form_type);

-- Add updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_customer_interviews_updated_at
  BEFORE UPDATE ON customer_interviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_interview_follow_ups_updated_at
  BEFORE UPDATE ON interview_follow_ups
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_validation_insights_updated_at
  BEFORE UPDATE ON validation_insights
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_online_form_submissions_updated_at
  BEFORE UPDATE ON online_form_submissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

