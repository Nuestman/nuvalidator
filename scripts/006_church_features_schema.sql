-- Create Ministries/Departments table
CREATE TABLE ministries (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  leader_id INTEGER REFERENCES users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Ministry Members mapping table
CREATE TABLE ministry_members (
  id SERIAL PRIMARY KEY,
  ministry_id INTEGER REFERENCES ministries(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
  role VARCHAR(100),
  joined_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(ministry_id, member_id)
);

-- Create Events table
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(100) CHECK (event_type IN ('service', 'meeting', 'conference', 'outreach', 'fellowship', 'other')),
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  location VARCHAR(255),
  organizer_id INTEGER REFERENCES users(id),
  ministry_id INTEGER REFERENCES ministries(id),
  max_attendees INTEGER,
  registration_required BOOLEAN DEFAULT false,
  status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Event Attendance table
CREATE TABLE event_attendance (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
  attendance_status VARCHAR(50) DEFAULT 'registered' CHECK (attendance_status IN ('registered', 'attended', 'absent', 'cancelled')),
  checked_in_at TIMESTAMP,
  checked_in_by INTEGER REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, member_id)
);

-- Create Prayer Requests table
CREATE TABLE prayer_requests (
  id SERIAL PRIMARY KEY,
  member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) CHECK (category IN ('health', 'family', 'financial', 'spiritual', 'thanksgiving', 'other')),
  priority VARCHAR(50) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'answered', 'ongoing', 'closed')),
  is_public BOOLEAN DEFAULT true,
  answered_date DATE,
  answered_testimony TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Prayer Request Prayers (who prayed for what)
CREATE TABLE prayer_responses (
  id SERIAL PRIMARY KEY,
  prayer_request_id INTEGER REFERENCES prayer_requests(id) ON DELETE CASCADE,
  member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
  prayed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Volunteer Schedules table
CREATE TABLE volunteer_schedules (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  ministry_id INTEGER REFERENCES ministries(id),
  member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
  role VARCHAR(100) NOT NULL,
  shift_start TIMESTAMP NOT NULL,
  shift_end TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Announcements table
CREATE TABLE announcements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100) CHECK (category IN ('general', 'urgent', 'event', 'ministry', 'financial')),
  priority VARCHAR(50) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  published_by INTEGER REFERENCES users(id),
  published_at TIMESTAMP,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default ministries
INSERT INTO ministries (name, description) VALUES
  ('Worship & Music', 'Leading congregation in worship and praise'),
  ('Youth Ministry', 'Ministry focused on youth and young adults'),
  ('Children Ministry', 'Teaching and caring for children'),
  ('Outreach & Evangelism', 'Community outreach and evangelism activities'),
  ('Hospitality', 'Welcoming and serving guests and members'),
  ('Media & Technology', 'Audio, video, and technical support'),
  ('Prayer Ministry', 'Organizing and facilitating prayer activities'),
  ('Ushering', 'Guiding and assisting during services');

-- Create indexes for better performance
CREATE INDEX idx_events_date ON events(start_date);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_ministry ON events(ministry_id);
CREATE INDEX idx_attendance_event ON event_attendance(event_id);
CREATE INDEX idx_attendance_member ON event_attendance(member_id);
CREATE INDEX idx_prayer_requests_status ON prayer_requests(status);
CREATE INDEX idx_prayer_requests_member ON prayer_requests(member_id);
CREATE INDEX idx_ministry_members_ministry ON ministry_members(ministry_id);
CREATE INDEX idx_ministry_members_member ON ministry_members(member_id);
CREATE INDEX idx_volunteer_schedules_event ON volunteer_schedules(event_id);
CREATE INDEX idx_volunteer_schedules_member ON volunteer_schedules(member_id);
CREATE INDEX idx_announcements_active ON announcements(is_active, published_at);
