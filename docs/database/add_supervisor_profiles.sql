-- Add supervisor_profiles table to test database
CREATE TABLE IF NOT EXISTS supervisor_profiles (
    id BIGINT PRIMARY KEY REFERENCES users(id),
    supervisor_id BIGINT NOT NULL UNIQUE,
    staff_department TEXT NULL,
    position TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW()
);

ALTER TABLE supervisor_profiles DROP CONSTRAINT IF EXISTS supervisor_profiles_supervisor_id_check;
ALTER TABLE supervisor_profiles ADD CONSTRAINT supervisor_profiles_supervisor_id_check
    CHECK (supervisor_id >= 905020000 AND supervisor_id <= 905029999);

-- Verify
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'supervisor_profiles'::regclass AND conname = 'supervisor_profiles_supervisor_id_check';
