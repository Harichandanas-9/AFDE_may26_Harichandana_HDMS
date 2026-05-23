-- =====================================================================
-- Helpdesk Ticket Management System — Database Schema (SQLite)
-- ---------------------------------------------------------------------
-- The application creates this table automatically on first startup
-- (via SQLAlchemy `Base.metadata.create_all`). This file is provided
-- for reference / portability to other engines.
-- =====================================================================

CREATE TABLE IF NOT EXISTS tickets (
    ticket_id        INTEGER       PRIMARY KEY AUTOINCREMENT,
    employee_name    VARCHAR(120)  NOT NULL,
    department       VARCHAR(120)  NOT NULL,
    issue_category   VARCHAR(80)   NOT NULL,
    description      TEXT          NOT NULL,
    priority         VARCHAR(20)   NOT NULL DEFAULT 'Medium'
                     CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
    status           VARCHAR(20)   NOT NULL DEFAULT 'Open'
                     CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
    resolution_notes TEXT,
    created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tickets_employee   ON tickets (employee_name);
CREATE INDEX IF NOT EXISTS idx_tickets_department ON tickets (department);
CREATE INDEX IF NOT EXISTS idx_tickets_category   ON tickets (issue_category);
CREATE INDEX IF NOT EXISTS idx_tickets_priority   ON tickets (priority);
CREATE INDEX IF NOT EXISTS idx_tickets_status     ON tickets (status);

-- Optional sample data (uncomment to seed):
-- INSERT INTO tickets (employee_name, department, issue_category, description, priority, status) VALUES
--   ('Ananya Kapoor', 'Engineering', 'VPN Issue',             'Cannot connect to corporate VPN from home network.',     'High',     'Open'),
--   ('Rahul Verma',   'Finance',     'Password Reset',        'Locked out of SAP after entering wrong password 5 times.','Medium',   'In Progress'),
--   ('Karthik Iyer',  'HR',          'Software Installation', 'Need Adobe Acrobat Pro license for contract review.',     'Low',      'Resolved'),
--   ('Meera Singh',   'Sales',       'Laptop Issue',          'Laptop screen flickers when on battery; replace LCD.',    'Critical', 'Open');
