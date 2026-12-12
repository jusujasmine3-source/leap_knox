# End-to-End Testing Plan

## Registration

1. Submit valid frontend registration data.
2. Verify backend validation and pending account state.
3. Verify persistence in the approved PostgreSQL database.
4. Verify the frontend response.

## Login and Session

1. Submit valid credentials.
2. Verify HttpOnly access/refresh cookies.
3. Verify CSRF for unsafe requests.
4. Verify `/auth/me/` restores the role.
5. Verify refresh and logout behavior.

## Role Workflows

- Student: view opportunities, submit/withdraw applications, view placement/reports/evaluations/attendance.
- Coordinator: approve accounts, review applications, create placements, assign supervisors.
- Supervisor: view assigned students/placements, record attendance, review reports, create evaluations.

## Database Verification

Every workflow must verify persistence by a backend read-back, not only by an HTTP success response.

## Current Status

BLOCKED: no approved live Supabase credentials or disposable PostgreSQL runtime are available in this workspace.
