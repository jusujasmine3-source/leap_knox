-- ============================================================================
-- Digital LEAP Test Database Schema Setup
-- Isolated local PostgreSQL for testing only — NOT production Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop tables for clean re-run (test database only)
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS account_approvals;
DROP TABLE IF EXISTS coordinator_profiles;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS django_session;
DROP TABLE IF EXISTS django_migrations;
DROP TABLE IF EXISTS auth_permission;
DROP TABLE IF EXISTS django_content_type;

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

-- Domain table: account_approvals
DROP TABLE IF EXISTS account_approvals;
CREATE TABLE account_approvals (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    coordinator_id BIGINT NOT NULL REFERENCES coordinator_profiles(id),
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
    remarks TEXT NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Domain table: audit_logs
DROP TABLE IF EXISTS audit_logs;
CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NULL REFERENCES users(id),
    action TEXT NOT NULL,
    table_name TEXT NULL,
    record_id BIGINT NULL,
    description TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

-- Verification
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'student_profiles', COUNT(*) FROM student_profiles
UNION ALL SELECT 'coordinator_profiles', COUNT(*) FROM coordinator_profiles
UNION ALL SELECT 'account_approvals', COUNT(*) FROM account_approvals
UNION ALL SELECT 'audit_logs', COUNT(*) FROM audit_logs;

-- Show the role constraint
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'users'::regclass AND conname = 'users_role_check';
