# Bug Fix Report

## Fixed: Frontend TypeScript Build Failures

### Root Cause

Three local type defects prevented the frontend static gate:

1. `Role` was used in `src/lib/api/client.ts` without a type import.
2. Supervisor attendance used a resolver-inferred Zod output that was incompatible with an explicitly narrower form type.
3. React Query error values were handled as `Error` in attendance pages without a `unknown`-safe helper.

### Solution

- Imported `Role` in the API client.
- Added `AttendanceFormValues = z.infer<typeof attendanceSchema>` for the attendance form.
- Added `errorMessage(error: unknown, fallback: string)` helpers to attendance pages.

### Validation

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `npm test`: 65/65 passed.
- `npm run build`: passed.
