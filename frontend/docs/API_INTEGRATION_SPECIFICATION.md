# API Integration Specification — Digital LEAP Frontend

This document identifies every existing frontend API operation, the corresponding service function, expected payloads/responses, authentication requirements, role permissions, and suggested backend routes. These are **frontend integration requirements**, not confirmation that backend endpoints exist. Distinguish existing frontend functionality from mock API operations and proposed backend endpoints.

Source of truth for types: `src/lib/types/models.ts`.  
Mock implementation: `src/lib/api/mockDb.ts`.  
API seam: `src/lib/api/client.ts`.

---

## 1. Authentication

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 1.1 | Login | `api.auth.login(req)` | POST | `/api/v1/auth/login` | No | All |
| 1.2 | Register (student) | `api.auth.register(req)` | POST | `/api/v1/auth/register` | No | Student |
| 1.3 | Password reset request | `api.auth.requestPasswordReset(email)` | POST | `/api/v1/auth/password-reset` | No | All |
| 1.4 | Account activation | `api.auth.activateAccount(token)` | POST | `/api/v1/auth/activate` | No | Student |
| 1.5 | Resolve current user | `api.auth.currentUser(token)` | GET | `/api/v1/auth/me` | Yes (cookie) | All |
| 1.6 | Logout | `api.auth.logout(token)` | POST | `/api/v1/auth/logout` | Yes | All |

**Request payloads:**
- `LoginRequest`: `{ email: string, password: string }`
- `RegisterRequest`: `{ firstName, lastName, email, password, studentNumber, departmentId, programmeId, level }`
- `RecoverInput`: `{ email: string }`
- `ActivateInput`: `{ token, password, confirmPassword }`

**Response:** `AuthSession`: `{ user: AnyUser, token: string, expiresAt: string }` (demo only — real impl uses httpOnly cookie).

**Errors:** `ApiError` with `status` (401 invalid creds, 403 inactive, 409 duplicate email/student number).

## 2. Users and Roles

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 2.1 | List all users | `api.admin.listUsers()` | GET | `/api/v1/admin/users` | Yes | Admin |
| 2.2 | Activate/deactivate user | `api.admin.setUserActive(id, active)` | PATCH | `/api/v1/admin/users/:id/active` | Yes | Admin |

**Types:** `AnyUser = Student \| Coordinator \| Supervisor \| Organization \| Admin`.

**Role fields:**
- `Student`: `studentNumber, departmentId, programmeId, level, profileCompleted`
- `Coordinator`: `departmentScope: string[]`
- `Supervisor`: `departmentId, specialization`
- `Organization`: `organizationProfileId`
- `Admin`: (none extra)

## 3. Reference Data

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 3.1 | List departments | `api.reference.departments()` | GET | `/api/v1/reference/departments` | Yes | All |
| 3.2 | List programmes | `api.reference.programmes()` | GET | `/api/v1/reference/programmes` | Yes | All |

**Types:** `Department { id, name, code }`, `Programme { id, departmentId, name, code, durationMonths }`.

## 4. Students

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 4.1 | List students | `api.students.list()` | GET | `/api/v1/students` | Yes | Coordinator |
| 4.2 | Get student | `api.students.get(id)` | GET | `/api/v1/students/:id` | Yes | Coordinator, Supervisor, Organization |
| 4.3 | Update profile | `api.students.updateProfile(id, patch)` | PATCH | `/api/v1/students/:id/profile` | Yes | Student (own) |

**Patch fields:** `firstName, lastName, phone, level`.

## 5. Organizations

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 5.1 | List organizations | `api.organizations.list()` | GET | `/api/v1/organizations` | Yes | Coordinator, Admin |
| 5.2 | Get organization | `api.organizations.get(id)` | GET | `/api/v1/organizations/:id` | Yes | Organization (own), Coordinator, Admin |
| 5.3 | Update organization | `api.organizations.update(id, patch)` | PATCH | `/api/v1/organizations/:id` | Yes | Organization (own) |

**Type:** `OrganizationProfile { id, name, sector, location, contactName, contactEmail, contactPhone, description, active, createdAt }`.

## 6. Internship Opportunities

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 6.1 | List (with filter) | `api.opportunities.list(filter)` | GET | `/api/v1/opportunities` | Yes | Student, Coordinator, Organization |
| 6.2 | Get opportunity | `api.opportunities.get(id)` | GET | `/api/v1/opportunities/:id` | Yes | Student, Coordinator, Organization |
| 6.3 | Create opportunity | `api.opportunities.create(input)` | POST | `/api/v1/opportunities` | Yes | Organization |
| 6.4 | Set status | `api.opportunities.setStatus(id, status)` | PATCH | `/api/v1/opportunities/:id/status` | Yes | Organization (own), Coordinator |

**Filter:** `{ search?, sector?, status? }` where `status: "draft" \| "published" \| "closed"`.

**Type:** `Opportunity { id, organizationProfileId, organizationName, title, description, location, sector, positions, filledPositions, status, deadline: string\|null, createdAt }`.

**Constraints:** Closed opportunities cannot be re-published. Only published opportunities with remaining positions accept applications.


## 7. Applications

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 7.1 | List (student) | `api.applications.listForStudent(studentId)` | GET | `/api/v1/applications?studentId=` | Yes | Student (own) |
| 7.2 | List all | `api.applications.listAll()` | GET | `/api/v1/applications` | Yes | Coordinator |
| 7.3 | List (organization) | `api.applications.listForOrganization(orgId)` | GET | `/api/v1/applications?orgId=` | Yes | Organization (own) |
| 7.4 | Create application | `api.applications.create(studentId, opportunityId, coverLetter)` | POST | `/api/v1/applications` | Yes | Student |
| 7.5 | Withdraw | `api.applications.withdraw(studentId, id)` | PATCH/DELETE | `/api/v1/applications/:id/withdraw` | Yes | Student (own) |
| 7.6 | Review (approve/reject) | `api.applications.review(reviewerId, id, decision, note)` | PATCH | `/api/v1/applications/:id/review` | Yes | Coordinator |

**Type:** `Application { id, studentId, studentName, studentNumber, opportunityId, opportunityTitle, organizationProfileId, organizationName, status, coverLetter, submittedAt, reviewedAt, reviewerId, decisionNote }`.

**Status:** `submitted \| under_review \| approved \| rejected \| withdrawn`.

**Constraints:** Duplicate applications to same opportunity rejected; only submitted/under_review can be withdrawn or reviewed; reviewing own application rejected; approval creates a placement and notification.

## 8. Placements

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 8.1 | List (student) | `api.placements.listForStudent(studentId)` | GET | `/api/v1/placements?studentId=` | Yes | Student (own) |
| 8.2 | List (supervisor) | `api.placements.listForSupervisor(supervisorId)` | GET | `/api/v1/placements?supervisorId=` | Yes | Supervisor (own) |
| 8.3 | List (organization) | `api.placements.listForOrganization(orgId)` | GET | `/api/v1/placements?orgId=` | Yes | Organization (own) |
| 8.4 | List all | `api.placements.listAll()` | GET | `/api/v1/placements` | Yes | Coordinator |
| 8.5 | Assign supervisor | `api.placements.assignSupervisor(id, supervisorId)` | PATCH | `/api/v1/placements/:id/supervisor` | Yes | Coordinator |
| 8.6 | Confirm | `api.placements.confirm(studentId, id)` | PATCH | `/api/v1/placements/:id/confirm` | Yes | Student (own) |
| 8.7 | Decline | `api.placements.decline(studentId, id)` | PATCH | `/api/v1/placements/:id/decline` | Yes | Student (own) |

**Type:** `Placement { id, applicationId, studentId, studentName, opportunityId, opportunityTitle, organizationProfileId, organizationName, supervisorId, supervisorName, status, startDate, endDate, confirmedAt }`.

**Status:** `pending_confirmation \| confirmed \| declined`.


## 9. Supervision Visits

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 9.1 | List (supervisor) | `api.visits.listForSupervisor(supervisorId)` | GET | `/api/v1/visits?supervisorId=` | Yes | Supervisor (own) |
| 9.2 | List (student) | `api.visits.listForStudent(studentId)` | GET | `/api/v1/visits?studentId=` | Yes | Student (own) |
| 9.3 | List all | `api.visits.listAll()` | GET | `/api/v1/visits` | Yes | Coordinator |
| 9.4 | Create visit | `api.visits.create(input)` | POST | `/api/v1/visits` | Yes | Supervisor |

**Type:** `SupervisionVisit { id, placementId, studentId, studentName, supervisorId, supervisorName, visitDate, mode, observations, rating: number\|null, createdAt }`.

**Mode:** `on_site \| virtual \| phone`. Rating: 1..5.

**Note:** Frontend UI for visit creation is a placeholder ("coming in next iteration"); the API method exists in the mock adapter.

## 10. Internship Reports

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 10.1 | List (student) | `api.reports.listForStudent(studentId)` | GET | `/api/v1/reports?studentId=` | Yes | Student (own) |
| 10.2 | List (supervisor) | `api.reports.listForSupervisor(supervisorId)` | GET | `/api/v1/reports?supervisorId=` | Yes | Supervisor (own placements) |
| 10.3 | List all | `api.reports.listAll()` | GET | `/api/v1/reports` | Yes | Coordinator |
| 10.4 | Create report | `api.reports.create(studentId, input)` | POST | `/api/v1/reports` | Yes | Student |
| 10.5 | Review report | `api.reports.review(supervisorId, id, feedback)` | PATCH | `/api/v1/reports/:id/review` | Yes | Supervisor (assigned) |

**Type:** `InternshipReport { id, placementId, studentId, studentName, title, period, content, documentName, status, submittedAt, reviewedAt, supervisorId, feedback }`.

**Status:** `draft \| submitted \| under_review \| reviewed`.

**Constraint:** Reports only for confirmed placements; only the assigned supervisor can review.

## 11. Assessments

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 11.1 | List (supervisor) | `api.assessments.listForSupervisor(supervisorId)` | GET | `/api/v1/assessments?supervisorId=` | Yes | Supervisor (own) |
| 11.2 | List (student) | `api.assessments.listForStudent(studentId)` | GET | `/api/v1/assessments?studentId=` | Yes | Student (own) |
| 11.3 | List all | `api.assessments.listAll()` | GET | `/api/v1/assessments` | Yes | Coordinator |
| 11.4 | Upsert assessment | `api.assessments.upsert(supervisorId, input)` | POST/PUT | `/api/v1/assessments` | Yes | Supervisor (assigned placement) |

**Type:** `Assessment { id, placementId, studentId, studentName, supervisorId, supervisorName, status, criteria: Record<string, number>, overallScore, feedback, completedAt }`.

**Status:** `pending \| completed`. Criteria scores 0..100; weighting is policy-driven.

**Note:** Frontend UI shows a demo toast ("Assessment saved (demo)"); the `upsert` method exists in the mock adapter but is not yet wired from the dialog.


## 12. Notifications

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 12.1 | List (user) | `api.notifications.listForUser(userId)` | GET | `/api/v1/notifications?userId=` | Yes | All (own) |
| 12.2 | Mark read | `api.notifications.markRead(userId, id)` | PATCH | `/api/v1/notifications/:id/read` | Yes | All (own) |
| 12.3 | Mark all read | `api.notifications.markAllRead(userId)` | PATCH | `/api/v1/notifications/read-all` | Yes | All (own) |

**Type:** `AppNotification { id, userId, type, title, message, read, createdAt, href? }`.

**Type:** `application \| placement \| supervision \| report \| assessment \| system`.

## 13. Analytics (Dashboard)

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 13.1 | Dashboard data | `api.analytics.dashboard(role, userId)` | GET | `/api/v1/analytics/dashboard?role=&userId=` | Yes | All |

**Response:** `DashboardData { stats: StatCardData[], activities: ActivityItem[] }`.

Role-specific stats are computed per role (student, coordinator, supervisor, organization, admin).

## 14. Admin Operations

| # | Frontend operation | Service function | HTTP method | Suggested route | Auth required | Roles |
|---|-------------------|-----------------|-------------|-----------------|---------------|-------|
| 14.1 | List users | `api.admin.listUsers()` | GET | `/api/v1/admin/users` | Yes | Admin |
| 14.2 | Set user active | `api.admin.setUserActive(id, active)` | PATCH | `/api/v1/admin/users/:id/active` | Yes | Admin |
| 14.3 | List departments | `api.admin.departments()` | GET | `/api/v1/admin/departments` | Yes | Admin |
| 14.4 | List programmes | `api.admin.programmes()` | GET | `/api/v1/admin/programmes` | Yes | Admin |

## 15. Error Contract

All operations throw `ApiError { status: number, message: string }`. Common statuses:
- `400` validation failure
- `401` unauthenticated
- `403` forbidden / wrong role
- `404` not found
- `409` conflict (duplicate, already decided, closed)
- `501` HTTP mode not implemented (demo only)

UI catches these and renders toasts or inline error messages.

## 16. Frontend vs Mock vs Proposed

| Category | Examples |
|----------|----------|
| **Existing frontend functionality** | All pages, components, auth context, route guards, validation schemas, Zod tests, mock adapter, policy config |
| **Mock API operations** | Every `api.*` method in `mockDb.ts` (fully functional in-memory, non-persistent) |
| **Proposed backend endpoints** | Suggested routes in Sections 1–14 (to be agreed with backend developer) |
| **Items requiring agreement** | Exact route paths, base URL config, cookie names, DB field mappings, policy values |

**Do not** assume proposed endpoints are implemented. **Do not** invent Supabase database structure — confirm with the backend developer.

