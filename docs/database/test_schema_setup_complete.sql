-- ============================================================================
-- Digital LEAP Complete Test Database Schema Setup
-- Isolated local PostgreSQL for testing only — NOT production Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop tables for clean re-run (test database only)
DROP TABLE IF EXISTS student_attendance CASCADE;
DROP TABLE IF EXISTS evaluations CASCADE;
DROP TABLE IF EXISTS reports CASCADE;
DROP TABLE IF EXISTS placements CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS internships CASCADE;
DROP TABLE IF EXISTS organisations CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS coordinator_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS supervisor_profiles CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS account_approvals CASCADE;
DROP TABLE IF EXISTS coordinator_profiles CASCADE;
DROP TABLE IF EXISTS student_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS django_session CASCADE;
DROP TABLE IF EXISTS django_migrations CASCADE;
DROP TABLE IF EXISTS auth_permission CASCADE;
DROP TABLE IF EXISTS django_content_type CASCADE;

-- Django framework tables (minimal set for auth/sessions)
CREATE TABLE django_content_type (
    id SERIAL PRIMARY KEY,
    app_label VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_permission (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    content_type_id INTEGER NOT NULL REFERENCES django_content_type(id),
    codename VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS django_migrations (
    id SERIAL PRIMARY KEY,
    app VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    applied TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS django_session (
    session_key VARCHAR(40) PRIMARY KEY,
    session_data TEXT NOT NULL,
    expire_date TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Domain table: users (with EXPANDED role constraint)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NULL,
    phone TEXT NULL,
    role TEXT NOT NULL,
    account_status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('student', 'coordinator', 'supervisor', 'organization', 'admin'));

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_account_status_check;
ALTER TABLE users ADD CONSTRAINT users_account_status_check
    CHECK (account_status IN ('pending', 'approved', 'rejected', 'suspended'));

-- Domain table: student_profiles
CREATE TABLE IF NOT EXISTS student_profiles (
    id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL UNIQUE,
    programme TEXT NOT NULL,
    department TEXT NULL,
    year_of_study INTEGER NULL,
    academic_level TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

ALTER TABLE student_profiles DROP CONSTRAINT IF EXISTS student_profiles_student_id_check;
ALTER TABLE student_profiles ADD CONSTRAINT student_profiles_student_id_check
    CHECK (student_id >= 905000000 AND student_id <= 905009999);

-- Domain table: coordinator_profiles
CREATE TABLE IF NOT EXISTS coordinator_profiles (
    id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    coordinator_id BIGINT NOT NULL UNIQUE,
    staff_department TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

ALTER TABLE coordinator_profiles DROP CONSTRAINT IF EXISTS coordinator_profiles_coordinator_id_check;
ALTER TABLE coordinator_profiles ADD CONSTRAINT coordinator_profiles_coordinator_id_check
    CHECK (coordinator_id >= 905010000 AND coordinator_id <= 905019999);

-- Domain table: supervisor_profiles
CREATE TABLE IF NOT EXISTS supervisor_profiles (
    id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    supervisor_id BIGINT NOT NULL UNIQUE,
    staff_department TEXT NULL,
    position TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

ALTER TABLE supervisor_profiles DROP CONSTRAINT IF EXISTS supervisor_profiles_supervisor_id_check;
ALTER TABLE supervisor_profiles ADD CONSTRAINT supervisor_profiles_supervisor_id_check
    CHECK (supervisor_id >= 905020000 AND supervisor_id <= 905029999);

-- Domain table: permissions
CREATE TABLE IF NOT EXISTS permissions (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NULL
);

-- Domain table: coordinator_permissions
CREATE TABLE IF NOT EXISTS coordinator_permissions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    coordinator_id BIGINT NOT NULL REFERENCES coordinator_profiles(id) ON DELETE CASCADE,
    permission_code TEXT NOT NULL REFERENCES permissions(code) ON DELETE CASCADE,
    department TEXT NULL,
    granted_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    granted_by_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE (coordinator_id, permission_code, department)
);

-- Domain table: account_approvals
DROP TABLE IF EXISTS account_approvals;
CREATE TABLE account_approvals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coordinator_id BIGINT NOT NULL REFERENCES coordinator_profiles(id) ON DELETE CASCADE,
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
    remarks TEXT NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: audit_logs
DROP TABLE IF EXISTS audit_logs;
CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    table_name TEXT NULL,
    record_id BIGINT NULL,
    description TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: organisations
CREATE TABLE IF NOT EXISTS organisations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organisation_name TEXT NOT NULL,
    industry TEXT NULL,
    address TEXT NULL,
    city TEXT NULL,
    country TEXT NULL DEFAULT 'Sierra Leone',
    email TEXT NULL,
    phone TEXT NULL,
    website TEXT NULL,
    description TEXT NULL,
    status TEXT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: internships
CREATE TABLE IF NOT EXISTS internships (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organisation_id BIGINT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NULL,
    requirements TEXT NULL,
    location TEXT NULL,
    available_positions INTEGER NULL DEFAULT 1,
    application_deadline DATE NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    status TEXT NULL DEFAULT 'open',
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: applications
-- Note: reviewed_by column (not reviewed_by_id) per Django db_column="reviewed_by"
CREATE TABLE IF NOT EXISTS applications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    internship_id BIGINT NOT NULL REFERENCES internships(id) ON DELETE CASCADE,
    cover_letter TEXT NULL,
    cv_url TEXT NULL,
    status TEXT NULL DEFAULT 'pending',
    reviewed_by BIGINT NULL REFERENCES coordinator_profiles(id) ON DELETE SET NULL,
    review_remarks TEXT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE NULL,
    UNIQUE (student_id, internship_id)
);

-- Domain table: placements
-- Note: assigned_by column (not assigned_by_id) per Django db_column="assigned_by"
-- Note: organisation_id column (not organisation) per Django db_column="organisation_id"
CREATE TABLE IF NOT EXISTS placements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id BIGINT UNIQUE NULL REFERENCES applications(id) ON DELETE SET NULL,
    student_id BIGINT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    organisation_id BIGINT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    supervisor_id BIGINT NULL REFERENCES supervisor_profiles(id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NULL DEFAULT 'active',
    assigned_by BIGINT NULL REFERENCES coordinator_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CHECK (end_date > start_date)
);

-- Domain table: reports
-- Note: reviewed_by column (not reviewed_by_id) per Django db_column="reviewed_by"
-- Note: placement_id column (not placement) per Django db_column="placement_id"
-- Note: student_id column (not student) per Django db_column="student_id"
CREATE TABLE IF NOT EXISTS reports (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placement_id BIGINT NOT NULL REFERENCES placements(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    report_title TEXT NOT NULL,
    report_type TEXT NOT NULL,
    report_content TEXT NULL,
    file_url TEXT NULL,
    status TEXT NULL DEFAULT 'draft',
    supervisor_feedback TEXT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE NULL,
    reviewed_by BIGINT NULL REFERENCES supervisor_profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: evaluations
CREATE TABLE IF NOT EXISTS evaluations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placement_id BIGINT NOT NULL REFERENCES placements(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    supervisor_id BIGINT NOT NULL REFERENCES supervisor_profiles(id) ON DELETE CASCADE,
    evaluation_type TEXT NOT NULL,
    performance_score NUMERIC NULL,
    strengths TEXT NULL,
    weaknesses TEXT NULL,
    recommendations TEXT NULL,
    comments TEXT NULL,
    status TEXT NULL DEFAULT 'pending',
    evaluated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    CHECK (performance_score IS NULL OR (performance_score >= 0 AND performance_score <= 100))
);

-- Domain table: notifications
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NULL,
    is_read BOOLEAN NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: student_attendance
-- Note: recorded_by column (not recorded_by_id) per Django db_column="recorded_by"
DROP TABLE IF EXISTS student_attendance;
CREATE TABLE student_attendance (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    placement_id BIGINT NOT NULL REFERENCES placements(id) ON DELETE CASCADE,
    student_id BIGINT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    check_in TIME NULL,
    check_out TIME NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
    remarks TEXT NULL,
    recorded_by BIGINT NULL REFERENCES supervisor_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
    UNIQUE (placement_id, attendance_date),
    CHECK (
        check_out IS NULL
        OR check_in IS NULL
        OR check_out >= check_in
    )
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_account_status ON users(account_status);
CREATE INDEX IF NOT EXISTS idx_student_profiles_department ON student_profiles(department);
CREATE INDEX IF NOT EXISTS idx_coordinator_profiles_staff_department ON coordinator_profiles(staff_department);
CREATE INDEX IF NOT EXISTS idx_supervisor_profiles_staff_department ON supervisor_profiles(staff_department);
CREATE INDEX IF NOT EXISTS idx_coordinator_permissions_coordinator ON coordinator_permissions(coordinator_id);
CREATE INDEX IF NOT EXISTS idx_coordinator_permissions_permission ON coordinator_permissions(permission_code);
CREATE INDEX IF NOT EXISTS idx_account_approvals_user ON account_approvals(user_id);
CREATE INDEX IF NOT EXISTS idx_account_approvals_coordinator ON account_approvals(coordinator_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_internships_organisation ON internships(organisation_id);
CREATE INDEX IF NOT EXISTS idx_internships_status ON internships(status);
CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
CREATE INDEX IF NOT EXISTS idx_applications_internship ON applications(internship_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_placements_student ON placements(student_id);
CREATE INDEX IF NOT EXISTS idx_placements_organisation ON placements(organisation_id);
CREATE INDEX IF NOT EXISTS idx_placements_supervisor ON placements(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_reports_placement ON reports(placement_id);
CREATE INDEX IF NOT EXISTS idx_reports_student ON reports(student_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_evaluations_placement ON evaluations(placement_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_student ON evaluations(student_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_supervisor ON evaluations(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_student_attendance_placement ON student_attendance(placement_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_student ON student_attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_date ON student_attendance(attendance_date);

-- Verification
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'student_profiles', COUNT(*) FROM student_profiles
UNION ALL SELECT 'coordinator_profiles', COUNT(*) FROM coordinator_profiles
UNION ALL SELECT 'supervisor_profiles', COUNT(*) FROM supervisor_profiles
UNION ALL SELECT 'permissions', COUNT(*) FROM permissions
UNION ALL SELECT 'coordinator_permissions', COUNT(*) FROM coordinator_permissions
UNION ALL SELECT 'account_approvals', COUNT(*) FROM account_approvals
UNION ALL SELECT 'audit_logs', COUNT(*) FROM audit_logs
UNION ALL SELECT 'organisations', COUNT(*) FROM organisations
UNION ALL SELECT 'internships', COUNT(*) FROM internships
UNION ALL SELECT 'applications', COUNT(*) FROM applications
UNION ALL SELECT 'placements', COUNT(*) FROM placements
UNION ALL SELECT 'reports', COUNT(*) FROM reports
UNION ALL SELECT 'evaluations', COUNT(*) FROM evaluations
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'student_attendance', COUNT(*) FROM student_attendance;

-- Show the role constraint
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'users'::regclass AND conname = 'users_role_check';

-- Show permissions table
SELECT * FROM permissions;