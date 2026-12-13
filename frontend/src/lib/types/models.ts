/**
 * Domain model — the canonical contract for the Digital LEAP system.
 *
 * These types are the agreed shape between the frontend and the (future)
 * Django REST backend. The in-memory development adapter produces and
 * consumes exactly these shapes so the API boundary never leaks.
 */

export type Role =
  | "student"
  | "coordinator"
  | "supervisor"
  | "organization"
  | "admin";

export const ROLE_LABELS: Record<Role, string> = {
  student: "Student",
  coordinator: "LEAP Coordinator",
  supervisor: "Academic Supervisor",
  organization: "Host Organization",
  admin: "LEAP Administrator",
};

export interface User {
  id: string;
  role: Role;
  fullName?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  avatarColor?: string;
  active: boolean;
  createdAt: string | null;
  updatedAt?: string | null;
  accountStatus?: "pending" | "approved" | "rejected" | "suspended";
}

export interface Student extends User {
  role: "student";
  studentNumber: string;
  department?: string | null;
  programme?: string | null;
  yearOfStudy?: number | null;
  academicLevel?: string | null;
  departmentId?: string;
  programmeId?: string;
  level?: string;
  profileCompleted?: boolean;
}

export interface Coordinator extends User {
  role: "coordinator";
  staffDepartment?: string | null;
  departmentScope?: string[];
}

export interface Supervisor extends User {
  role: "supervisor";
  staffDepartment?: string | null;
  position?: string | null;
  departmentId?: string;
  specialization?: string;
}

export interface Organization extends User {
  role: "organization";
  organizationProfileId: string;
}

export interface Admin extends User {
  role: "admin";
}

export type AnyUser = Student | Coordinator | Supervisor | Organization | Admin;

export interface Department {
  id: string;
  name: string;
  code: string;
  created_at?: string | null | undefined;
}

export interface Programme {
  id: string;
  department_id: string;
  department_name: string;
  name: string;
  code: string;
  duration_months: number;
  created_at?: string | null | undefined;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  sector: string;
  location: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  active: boolean;
  createdAt: string;
}

/* ----------------------------- Opportunities ----------------------------- */

export type OpportunityStatus =
  | "draft"
  | "published"
  | "open"
  | "closed"
  | (string & {});

export interface Opportunity {
  id: string;
  organizationProfileId: string;
  organizationName: string;
  title: string;
  description: string | null;
  location: string | null;
  sector: string | null;
  positions: number | null;
  status: OpportunityStatus | null;
  /** Optional policy-driven fields — null when not configured. */
  deadline: string | null;
  createdAt: string | null;
  requirements?: string | null;
}

/* ----------------------------- Applications ------------------------------ */

export type ApplicationStatus =
  | "pending"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "withdrawn"
  | (string & {});

export interface Application {
  id: string;
  studentId: string;
  studentName: string;
  studentNumber: string;
  opportunityId: string;
  opportunityTitle: string;
  organizationProfileId: string;
  organizationName: string;
  status: ApplicationStatus | null;
  coverLetter: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerId: string | null;
  decisionNote: string | null;
}

/* ------------------------------ Placements ------------------------------- */

export type PlacementStatus = string & {};

export interface Placement {
  id: string;
  applicationId: string | null;
  studentId: string;
  studentName: string;
  opportunityId: string | null;
  opportunityTitle: string | null;
  organizationProfileId: string;
  organizationName: string;
  supervisorId: string | null;
  supervisorName: string | null;
  status: PlacementStatus | null;
  startDate: string;
  endDate: string;
}

/* ------------------------------ Assessments ------------------------------ */

export type ReportStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "reviewed"
  | "approved"
  | "revision_required"
  | (string & {});

export interface InternshipReport {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  title: string;
  period: string;
  content: string | null;
  documentName?: string | null;
  status: ReportStatus | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  supervisorId: string | null;
  feedback: string | null;
  reportType?: string;
  reportContent?: string | null;
}

export type AssessmentStatus = string;

export interface Assessment {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  supervisorId: string;
  supervisorName: string;
  status: AssessmentStatus | null;
  overallScore: number | null;
  feedback: string | null;
  completedAt: string | null;
  evaluationType?: string;
  strengths?: string | null;
  weaknesses?: string | null;
  recommendations?: string | null;
  comments?: string | null;
}

export interface EvaluationInput {
  placementId: string;
  evaluationType: string;
  overallScore: number | null;
  strengths?: string | null;
  weaknesses?: string | null;
  recommendations?: string | null;
  comments?: string | null;
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  id: string;
  placementId: string;
  studentId: string;
  studentName: string;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  remarks: string | null;
  recordedById: string | null;
  createdAt: string | null;
}

export interface AttendanceCreateInput {
  placementId: string;
  attendanceDate: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: AttendanceStatus;
  remarks?: string | null;
}

/* ---------------------------- Notifications ------------------------------ */

export type NotificationType =
  | "application"
  | "placement"
  | "supervision"
  | "report"
  | "assessment"
  | "system";

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType | string | null;
  title: string;
  message: string;
  read: boolean | null;
  createdAt: string | null;
  href?: string;
}

export interface DashboardData {
  stats: StatCardData[];
  activities: ActivityItem[];
}

/* ------------------------------- Dashboard ------------------------------- */

export interface StatCardData {
  label: string;
  value: number | string;
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger" | "info";
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string | null;
  tone?: "default" | "success" | "warning" | "danger" | "info";
}

/* --------------------------------- Auth ---------------------------------- */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  studentNumber: string;
  department: string;
  programme: string;
  yearOfStudy?: number | null;
  academicLevel?: string | null;
}

export interface AccountApprovalResult {
  id: string;
  userId: string;
  decision: "approved" | "rejected";
  reviewedAt: string | null;
}

export interface Permission {
  code: string;
  name: string;
  description: string | null;
}

export interface CoordinatorPermissionAssignment {
  id: string;
  coordinatorId: string;
  coordinatorEmail: string | null;
  permissionCode: string;
  permissionName: string;
  department: string | null;
  grantedAt: string | null;
  grantedByEmail: string | null;
}

export interface GrantPermissionInput {
  coordinatorId: string;
  permissionCode: string;
  department?: string | null;
}

export interface AuditLogEntry {
  id: string;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  table_name: string | null;
  record_id: number | null;
  description: string | null;
  created_at: string | null;
}

export interface AuthSession {
  user: AnyUser;
  /** Present only for the in-memory demo adapter; production uses HttpOnly cookies. */
  token?: string;
  expiresAt?: string;
  authenticated?: boolean;
}