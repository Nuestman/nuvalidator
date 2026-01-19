-- Create Users table for authentication
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'finance_manager', 'treasurer', 'member')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Members table
CREATE TABLE members (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  phone VARCHAR(50),
  address TEXT,
  date_of_birth DATE,
  membership_status VARCHAR(50) DEFAULT 'active' CHECK (membership_status IN ('active', 'inactive', 'suspended')),
  joined_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Income Categories table
CREATE TABLE income_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Income Transactions table
CREATE TABLE income_transactions (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES income_categories(id),
  member_id INTEGER REFERENCES members(id),
  amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  transaction_date DATE NOT NULL,
  payment_method VARCHAR(50) CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'mobile_money', 'card')),
  reference_number VARCHAR(255),
  description TEXT,
  receipt_number VARCHAR(255),
  recorded_by INTEGER REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  approval_status VARCHAR(50) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_date TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Expense Categories table
CREATE TABLE expense_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  budget_limit DECIMAL(15, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Expense Transactions table
CREATE TABLE expense_transactions (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES expense_categories(id),
  amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
  transaction_date DATE NOT NULL,
  payment_method VARCHAR(50) CHECK (payment_method IN ('cash', 'check', 'bank_transfer', 'mobile_money', 'card')),
  payee VARCHAR(255) NOT NULL,
  reference_number VARCHAR(255),
  description TEXT NOT NULL,
  invoice_number VARCHAR(255),
  recorded_by INTEGER REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  approval_status VARCHAR(50) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_date TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Budgets table
CREATE TABLE budgets (
  id SERIAL PRIMARY KEY,
  fiscal_year INTEGER NOT NULL,
  category_type VARCHAR(50) NOT NULL CHECK (category_type IN ('income', 'expense')),
  category_id INTEGER NOT NULL,
  allocated_amount DECIMAL(15, 2) NOT NULL,
  notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(fiscal_year, category_type, category_id)
);

-- Create Audit Logs table
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(255) NOT NULL,
  table_name VARCHAR(255) NOT NULL,
  record_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Sessions table for auth
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default income categories
INSERT INTO income_categories (name, description) VALUES
  ('Tithes', 'Regular tithes from members'),
  ('Offerings', 'General offerings and donations'),
  ('Special Offerings', 'Special offerings for specific purposes'),
  ('Fundraising', 'Income from fundraising events'),
  ('Grants', 'Grants and external funding'),
  ('Rental Income', 'Income from property rentals'),
  ('Other Income', 'Miscellaneous income');

-- Insert default expense categories
INSERT INTO expense_categories (name, description) VALUES
  ('Utilities', 'Electricity, water, and other utilities'),
  ('Salaries', 'Staff salaries and wages'),
  ('Ministry Programs', 'Programs and ministry activities'),
  ('Building Maintenance', 'Maintenance and repairs'),
  ('Outreach', 'Outreach and evangelism activities'),
  ('Administrative', 'Office supplies and administrative costs'),
  ('Benevolence', 'Charitable giving and assistance'),
  ('Other Expenses', 'Miscellaneous expenses');

-- Create indexes for better performance
CREATE INDEX idx_income_trans_date ON income_transactions(transaction_date);
CREATE INDEX idx_income_trans_category ON income_transactions(category_id);
CREATE INDEX idx_income_trans_member ON income_transactions(member_id);
CREATE INDEX idx_income_trans_status ON income_transactions(approval_status);
CREATE INDEX idx_expense_trans_date ON expense_transactions(transaction_date);
CREATE INDEX idx_expense_trans_category ON expense_transactions(category_id);
CREATE INDEX idx_expense_trans_status ON expense_transactions(approval_status);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_date ON audit_logs(created_at);
CREATE INDEX idx_sessions_token ON sessions(session_token);
CREATE INDEX idx_sessions_user ON sessions(user_id);
