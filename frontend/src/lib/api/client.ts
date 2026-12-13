/**
 * API CLIENT BOUNDARY
 * ===================
 * The UI depends only on this module. Production uses HTTP backend;
 * authentication tokens are carried only in HttpOnly cookies.
 * Mock adapter is test-only and not bundled in production.
 */

import { ApiError } from "./errors";
import type {
  AccountApprovalResult,
  AnyUser,
  AppNotification,
  Application,
  AttendanceCreateInput,
  AttendanceRecord,
  Assessment,
  DashboardData,
  Department,
  EvaluationInput,
  InternshipReport,
  Opportunity,
  Placement,
  Programme,
  Role,
  Student,
  Permission,
  CoordinatorPermissionAssignment,
  GrantPermissionInput,
  AuditLogEntry,
  AuthSession,
  LoginRequest,
  RegisterRequest,
} from "@/lib/types/models";

export interface OpportunityFilter {
  search?: string;
  status?: Opportunity["status"];
}

export interface AdminApi {
  listUsers: () => Promise<AnyUser[]>;
  setUserActive: (id: string, active: boolean) => Promise<AnyUser>;
  createCoordinator: (input: { email: string; password: string; fullName: string; department?: string }) => Promise<AnyUser>;
  listPermissions: () => Promise<Permission[]>;
  listCoordinatorPermissions: () => Promise<CoordinatorPermissionAssignment[]>;
  grantCoordinatorPermission: (input: GrantPermissionInput) => Promise<unknown>;
  updateCoordinatorPermission: (id: string, input: { department?: string | null }) => Promise<unknown>;
  revokeCoordinatorPermission: (id: string) => Promise<unknown>;
  listAuditLogs: () => Promise<AuditLogEntry[]>;
  listSupervisors: () => Promise<AnyUser[]>;
  departments: () => Promise<Department[]>;
  programmes: () => Promise<Programme[]>;
  createDepartment: (input: { name: string; code: string }) => Promise<Department>;
  createProgramme: (input: { name: string; code: string; department_id: string; duration_months: number }) => Promise<Programme>;
}

export interface HttpApi {
  auth: {
    login: (req: LoginRequest) => Promise<AuthSession>;
    register: (req: RegisterRequest) => Promise<AuthSession & { authenticated: boolean }>;
    requestPasswordReset: (email: string) => Promise<{ ok: true }>;
    activateAccount: (token: string) => Promise<{ ok: true }>;
    currentUser: () => Promise<AnyUser | null>;
    logout: () => Promise<{ ok: true }>;
    setupStatus: () => Promise<{ adminExists: boolean; setupAvailable: boolean }>;
    provisionInitialAdmin: (input: { fullName: string; email: string; password: string; confirmPassword: string }) => Promise<{ ok: true }>;
  };
  reference: {
    departments: () => Promise<Department[]>;
    programmes: () => Promise<Programme[]>;
  };
  students: {
    list: () => Promise<Student[]>;
    get: (id: string) => Promise<Student>;
    updateProfile: (id: string, patch: Partial<Pick<Student, "fullName" | "phone" | "programme" | "department" | "yearOfStudy" | "academicLevel">>) => Promise<Student>;
  };
  supervisors: {
    listForCoordinator: () => Promise<AnyUser[]>;
  };
  organizations: {
    list: () => Promise<never>;
    get: () => Promise<never>;
    update: () => Promise<never>;
  };
  opportunities: {
    list: (filter?: OpportunityFilter) => Promise<Opportunity[]>;
    get: (id: string) => Promise<Opportunity>;
    create: () => Promise<never>;
    setStatus: () => Promise<never>;
  };
  applications: {
    listForStudent: (studentId: string) => Promise<Application[]>;
    listAll: () => Promise<Application[]>;
    listForOrganization: () => Promise<never>;
    create: (studentId: string, opportunityId: string, coverLetter: string) => Promise<Application>;
    withdraw: (studentId: string, id: string) => Promise<Application>;
    review: (reviewerId: string, id: string, decision: "approved" | "rejected", note: string) => Promise<Application>;
  };
  placements: {
    listForStudent: (studentId: string) => Promise<Placement[]>;
    listForSupervisor: (supervisorId: string) => Promise<Placement[]>;
    listForOrganization: () => Promise<never>;
    listAll: () => Promise<Placement[]>;
    create: (coordinatorId: string, applicationId: string, startDate: string, endDate: string) => Promise<Placement>;
    assignSupervisor: (id: string, supervisorId: string) => Promise<Placement>;
  };
  reports: {
    listForStudent: (studentId: string) => Promise<InternshipReport[]>;
    listForSupervisor: () => Promise<InternshipReport[]>;
    listAll: () => Promise<InternshipReport[]>;
    create: (studentId: string, input: Pick<InternshipReport, "placementId" | "title" | "period" | "content" | "documentName">) => Promise<InternshipReport>;
    review: (supervisorId: string, id: string, feedback: string, decision: "approved" | "revision_required") => Promise<InternshipReport>;
  };
  assessments: {
    listForSupervisor: (supervisorId: string) => Promise<Assessment[]>;
    listForStudent: (studentId: string) => Promise<Assessment[]>;
    listAll: () => Promise<Assessment[]>;
    create: (supervisorId: string, input: EvaluationInput) => Promise<Assessment>;
    update: (supervisorId: string, id: string, input: Partial<EvaluationInput>) => Promise<Assessment>;
  };
  attendance: {
    list: () => Promise<AttendanceRecord[]>;
    create: (input: AttendanceCreateInput) => Promise<AttendanceRecord>;
  };
  accountApprovals: {
    listPending: (coordinatorId: string) => Promise<Student[]>;
    decide: (coordinatorId: string, userId: string, decision: "approved" | "rejected", remarks?: string) => Promise<AccountApprovalResult>;
  };
  notifications: {
    listForUser: () => Promise<AppNotification[]>;
    markRead: (userId: string, id: string) => Promise<AppNotification>;
    markAllRead: () => Promise<{ ok: true }>;
  };
  analytics: {
    dashboard: (role: Role, userId: string) => Promise<DashboardData>;
  };
  admin: AdminApi;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const API_ORIGIN = API_BASE.replace(/\/+$/, "");

function snakeCase(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(snakeCase);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
        snakeCase(item),
      ]),
    );
  }
  return value;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function responseError(status: number, data: unknown): ApiError {
  if (isRecord(data)) {
    const detail = typeof data.detail === "string" ? data.detail : "The request failed.";
    const errors = isRecord(data.errors) ? data.errors : undefined;
    return new ApiError(status, detail, errors);
  }
  return new ApiError(status, typeof data === "string" ? data : "The server returned an error.");
}

async function decodeResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

let csrfToken: string | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const response = await fetch(`${API_ORIGIN}/auth/csrf/`, {
    credentials: "include",
  });
  const data = await decodeResponse(response);
  if (!response.ok) throw responseError(response.status, data);
  if (!isRecord(data) || typeof data.csrfToken !== "string") {
    throw new ApiError(502, "The server did not return a CSRF token.");
  }
  csrfToken = data.csrfToken;
  return csrfToken;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    headers.set("X-CSRFToken", await getCsrfToken());
  }
  const response = await fetch(`${API_ORIGIN}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const data = await decodeResponse(response);
  if (
    response.status === 401 &&
    retryAfterRefresh &&
    !path.startsWith("/auth/")
  ) {
    await request("/auth/refresh/", { method: "POST", body: "{}" }, false);
    return request<T>(path, options, false);
  }
  if (!response.ok) {
    throw responseError(response.status, data);
  }
  return data as T;
}

async function requestList(path: string): Promise<unknown[]> {
  const apiUrl = new URL(API_ORIGIN);
  const results: unknown[] = [];
  const visited = new Set<string>();
  let currentUrl = new URL(path, API_ORIGIN);
  let requestPath = path;

  while (true) {
    if (visited.has(currentUrl.href)) {
      throw new ApiError(502, "The server returned a pagination loop.");
    }
    visited.add(currentUrl.href);

    const data = await request<unknown>(requestPath);
    if (Array.isArray(data)) {
      results.push(...data);
      return results;
    }
    if (!isRecord(data) || !Array.isArray(data.results)) {
      throw new ApiError(502, "The server returned an invalid list response.");
    }
    results.push(...data.results);

    if (data.next === null || data.next === undefined) return results;
    if (typeof data.next !== "string") {
      throw new ApiError(502, "The server returned an invalid pagination link.");
    }

    currentUrl = new URL(data.next, currentUrl);
    if (
      currentUrl.origin !== apiUrl.origin ||
      !currentUrl.pathname.startsWith(`${apiUrl.pathname}/`)
    ) {
      throw new ApiError(502, "The server returned a pagination link outside the API.");
    }
    requestPath = `${currentUrl.pathname.slice(apiUrl.pathname.length)}${currentUrl.search}`;
  }
}

function requiredString(record: JsonRecord, key: string): string {
  const value = record[key];
  if (typeof value !== "string") {
    throw new ApiError(502, `The server returned an invalid ${key} value.`);
  }
  return value;
}

function nullableString(record: JsonRecord, key: string): string | null {
  if (!(key in record)) {
    throw new ApiError(502, `The server omitted the ${key} field.`);
  }
  const value = record[key];
  if (value === null) return null;
  if (typeof value !== "string") {
    throw new ApiError(502, `The server returned an invalid ${key} value.`);
  }
  return value;
}

function isAccountStatus(value: unknown): value is NonNullable<AnyUser["accountStatus"]> {
  return value === "pending" || value === "approved" || value === "rejected" || value === "suspended";
}

function unsupported(feature: string): never {
  throw new ApiError(
    503,
    `${feature} is unavailable because the protected database schema does not support it.`,
  );
}

function isOrganizationOrAdminRole(role: unknown): role is "organization" | "admin" {
  return role === "organization" || role === "admin";
}

function adaptUser(value: unknown): AnyUser {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid user.");
  const role = value.role;
  const validRoles: Role[] = [
    "student",
    "coordinator",
    "supervisor",
    "organization",
    "admin",
  ];
  if (!validRoles.includes(role as Role)) {
    throw new ApiError(403, "This account role is not supported by the approved database schema.");
  }
  if (!isAccountStatus(value.accountStatus)) {
    throw new ApiError(502, "The server returned an invalid account status.");
  }
  const accountStatus = value.accountStatus;
  if (typeof value.active !== "boolean") {
    throw new ApiError(502, "The server returned an invalid active status.");
  }
  const base = {
    id: requiredString(value, "id"),
    role,
    fullName: requiredString(value, "fullName"),
    firstName: requiredString(value, "firstName"),
    lastName: requiredString(value, "lastName"),
    email: requiredString(value, "email"),
    phone: nullableString(value, "phone"),
    active: value.active,
    accountStatus,
    createdAt: nullableString(value, "createdAt"),
    updatedAt: nullableString(value, "updatedAt"),
  };
  if (role === "student") {
    const yearOfStudy = value.yearOfStudy;
    if (yearOfStudy !== null && yearOfStudy !== undefined && typeof yearOfStudy !== "number") {
      throw new ApiError(502, "The server returned an invalid yearOfStudy value.");
    }
    return {
      ...base,
      role,
      studentNumber: requiredString(value, "studentId"),
      department: nullableString(value, "department"),
      programme: nullableString(value, "programme"),
      yearOfStudy: yearOfStudy ?? null,
      academicLevel: nullableString(value, "academicLevel"),
    };
  }
  if (role === "coordinator") {
    return { ...base, role, staffDepartment: nullableString(value, "staffDepartment") };
  }
  if (role === "supervisor") {
    return { ...base, role, staffDepartment: nullableString(value, "staffDepartment"), position: nullableString(value, "position") };
  }
  if (isOrganizationOrAdminRole(role)) {
    const organizationProfileId = value.organizationProfileId;
    return {
      ...base,
      role,
      organizationProfileId:
        typeof organizationProfileId === "string" ? organizationProfileId : "",
    };
  }
  // Exhaustiveness guard: unreachable due to validRoles check above.
  throw new ApiError(502, "The server returned an invalid user role.");
}

function mapOpportunity(value: unknown): Opportunity {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid internship.");
  return {
    id: requiredString(value, "id"),
    organizationProfileId: requiredString(value, "organisationId"),
    organizationName: requiredString(value, "organisationName"),
    title: requiredString(value, "title"),
    description: nullableString(value, "description"),
    location: nullableString(value, "location"),
    sector: nullableString(value, "industry"),
    positions: typeof value.availablePositions === "number" ? value.availablePositions : null,
    status: nullableString(value, "status"),
    deadline: nullableString(value, "applicationDeadline"),
    createdAt: nullableString(value, "createdAt"),
    requirements: nullableString(value, "requirements"),
  };
}

function mapApplication(value: unknown): Application {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid application.");
  return {
    id: requiredString(value, "id"),
    studentId: requiredString(value, "studentId"),
    studentName: requiredString(value, "studentName"),
    studentNumber: requiredString(value, "studentNumber"),
    opportunityId: requiredString(value, "internshipId"),
    opportunityTitle: requiredString(value, "internshipTitle"),
    organizationProfileId: requiredString(value, "organisationId"),
    organizationName: requiredString(value, "organisationName"),
    status: nullableString(value, "status"),
    coverLetter: nullableString(value, "coverLetter"),
    submittedAt: nullableString(value, "submittedAt"),
    reviewedAt: nullableString(value, "reviewedAt"),
    reviewerId: nullableString(value, "reviewedById"),
    decisionNote: nullableString(value, "reviewRemarks"),
  };
}

function mapPlacement(value: unknown): Placement {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid placement.");
  return {
    id: requiredString(value, "id"),
    applicationId: nullableString(value, "applicationId"),
    studentId: requiredString(value, "studentId"),
    studentName: requiredString(value, "studentName"),
    opportunityId: nullableString(value, "internshipId"),
    opportunityTitle: nullableString(value, "internshipTitle"),
    organizationProfileId: requiredString(value, "organisationId"),
    organizationName: requiredString(value, "organisationName"),
    supervisorId: nullableString(value, "supervisorId"),
    supervisorName: nullableString(value, "supervisorName"),
    status: nullableString(value, "status"),
    startDate: requiredString(value, "startDate"),
    endDate: requiredString(value, "endDate"),
  };
}

function mapReport(value: unknown): InternshipReport {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid report.");
  return {
    id: requiredString(value, "id"),
    placementId: requiredString(value, "placementId"),
    studentId: requiredString(value, "studentId"),
    studentName: requiredString(value, "studentName"),
    title: requiredString(value, "reportTitle"),
    period: requiredString(value, "reportType"),
    content: nullableString(value, "reportContent"),
    documentName: null,
    status: nullableString(value, "status"),
    submittedAt: nullableString(value, "submittedAt"),
    reviewedAt: nullableString(value, "reviewedAt"),
    supervisorId: nullableString(value, "reviewedById"),
    feedback: nullableString(value, "supervisorFeedback"),
    reportType: requiredString(value, "reportType"),
    reportContent: nullableString(value, "reportContent"),
  };
}

function mapAssessment(value: unknown): Assessment {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid evaluation.");
  const score = value.performanceScore;
  if (score !== null && score !== undefined && typeof score !== "number" && typeof score !== "string") {
    throw new ApiError(502, "The server returned an invalid performanceScore value.");
  }
  return {
    id: requiredString(value, "id"),
    placementId: requiredString(value, "placementId"),
    studentId: requiredString(value, "studentId"),
    studentName: requiredString(value, "studentName"),
    supervisorId: requiredString(value, "supervisorId"),
    supervisorName: requiredString(value, "supervisorName"),
    status: nullableString(value, "status"),
    overallScore: score == null ? null : Number(score),
    feedback: nullableString(value, "comments"),
    completedAt: nullableString(value, "evaluatedAt"),
    evaluationType: requiredString(value, "evaluationType"),
    strengths: nullableString(value, "strengths"),
    weaknesses: nullableString(value, "weaknesses"),
    recommendations: nullableString(value, "recommendations"),
    comments: nullableString(value, "comments"),
  };
}

function mapNotification(value: unknown): AppNotification {
  if (!isRecord(value)) throw new ApiError(502, "The server returned an invalid notification.");
  return {
    id: requiredString(value, "id"),
    userId: requiredString(value, "userId"),
    type: typeof value.notificationType === "string" ? value.notificationType : null,
    title: requiredString(value, "title"),
    message: requiredString(value, "message"),
    read: typeof value.isRead === "boolean" ? value.isRead : null,
    createdAt: nullableString(value, "createdAt"),
  };
}

function mapAttendance(value: unknown): AttendanceRecord {
  if (!isRecord(value)) throw new ApiError(502, "The server returned invalid attendance.");
  const status = value.status;
  if (status !== "present" && status !== "absent" && status !== "late" && status !== "excused") {
    throw new ApiError(502, "The server returned an invalid attendance status.");
  }
  return {
    id: requiredString(value, "id"),
    placementId: requiredString(value, "placementId"),
    studentId: requiredString(value, "studentId"),
    studentName: requiredString(value, "studentName"),
    attendanceDate: requiredString(value, "attendanceDate"),
    checkIn: nullableString(value, "checkIn"),
    checkOut: nullableString(value, "checkOut"),
    status,
    remarks: nullableString(value, "remarks"),
    recordedById: nullableString(value, "recordedById"),
    createdAt: nullableString(value, "createdAt"),
  };
}

function evaluationRequest(input: Partial<EvaluationInput>): JsonRecord {
  const { overallScore, ...fields } = input;
  const mapped = snakeCase(fields);
  if (!isRecord(mapped)) {
    throw new ApiError(500, "Unable to serialize evaluation input.");
  }
  if ("overallScore" in input) {
    mapped.performance_score = overallScore;
  }
  return mapped;
}

const httpApi: HttpApi = {
  auth: {
    login: async (req) => {
      const result = await request<{ user: unknown; expiresAt: string }>(
        "/auth/login/",
        { method: "POST", body: JSON.stringify(snakeCase(req)) },
      );
      if (typeof result.expiresAt !== "string") {
        throw new ApiError(502, "The server did not return token expiration metadata.");
      }
      return { user: adaptUser(result.user), expiresAt: result.expiresAt };
    },
    register: async (req) => {
      const result = await request<{ user: unknown; authenticated: boolean }>(
        "/auth/register/",
        { method: "POST", body: JSON.stringify(snakeCase(req)) },
      );
      if (typeof result.authenticated !== "boolean") {
        throw new ApiError(502, "The server did not return registration state.");
      }
      return {
        user: adaptUser(result.user),
        authenticated: result.authenticated,
      };
    },
    requestPasswordReset: (email) => request("/auth/password-reset/", { method: "POST", body: JSON.stringify({ email }) }),
    activateAccount: (token) => request("/auth/activate/", { method: "POST", body: JSON.stringify({ token }) }),
    currentUser: async () => {
      try {
        const result = await request<unknown>("/auth/me/");
        return adaptUser(result);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        try {
          const refreshed = await request<{ user: unknown }>("/auth/refresh/", {
            method: "POST",
            body: "{}",
          });
          return adaptUser(refreshed.user);
        } catch (refreshError) {
          if (refreshError instanceof ApiError && refreshError.status === 401) return null;
          throw refreshError;
        }
      }
    },
    logout: async () => {
      try {
        await request("/auth/logout/", { method: "POST", body: "{}" });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        await request("/auth/refresh/", { method: "POST", body: "{}" });
        await request("/auth/logout/", { method: "POST", body: "{}" });
      }
      return { ok: true };
    },

    setupStatus: async () => {
      const result = await request<{ adminExists: boolean; setupAvailable: boolean; admin_exists: boolean; setup_available: boolean }>(
        "/admin/setup/status/",
      );
      return {
        adminExists: Boolean(result.adminExists ?? result.admin_exists),
        setupAvailable: Boolean(result.setupAvailable ?? result.setup_available),
      };
    },

    provisionInitialAdmin: async (input: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      await request<{ ok: true }>("/admin/setup/provision/", {
        method: "POST",
      body: JSON.stringify({
        full_name: input.fullName,
        email: input.email,
        password: input.password,
        confirm_password: input.confirmPassword,
      }),
      });
      return { ok: true };
    },
  },
  reference: {
    departments: async () => unsupported("Department catalogs"),
    programmes: async () => unsupported("Programme catalogs"),
  },
  students: {
    list: () => requestList("/students/").then((v) => v.map(adaptUser) as Student[]),
    get: async (id) => adaptUser(await request(`/students/${id}/`)) as Student,
    updateProfile: async (id, input) => adaptUser(await request(`/students/${id}/`, { method: "PATCH", body: JSON.stringify(snakeCase(input)) })) as Student,
  },
  supervisors: {
    listForCoordinator: async () =>
      requestList("/supervisors/").then((value) =>
        value.map((item) => {
          const supervisor = adaptUser(item);
          if (supervisor.role !== "supervisor") {
            throw new ApiError(502, "The server returned a non-supervisor record.");
          }
          return supervisor;
        }),
      ),
  },
  organizations: {
    list: async () => unsupported("Organization accounts and memberships"),
    get: async () => unsupported("Organization accounts and memberships"),
    update: async () => unsupported("Organization accounts and memberships"),
  },
  opportunities: {
    list: (filter = {}) => {
      const params = new URLSearchParams();
      if (filter.status) params.set("status", filter.status);
      if (filter.search) params.set("search", filter.search);
      const query = params.toString();
      return requestList(`/opportunities/${query ? `?${query}` : ""}`).then((v) => v.map(mapOpportunity));
    },
    get: async (id) => mapOpportunity(await request(`/opportunities/${id}/`)),
    create: async () => unsupported("Internship creation and editing"),
    setStatus: async () => unsupported("Internship status changes"),
  },
  applications: {
    listForStudent: (studentId) =>
      requestList("/applications/")
        .then((v) => v.map(mapApplication))
        .then((items) => items.filter((item) => item.studentId === studentId)),
    listAll: () => requestList("/applications/").then((v) => v.map(mapApplication)),
    listForOrganization: async () => unsupported("Organization application access"),
    create: (_studentId, opportunityId, coverLetter) =>
      request<unknown>("/applications/", {
        method: "POST",
        body: JSON.stringify({ internship_id: opportunityId, cover_letter: coverLetter }),
      }).then(mapApplication),
    withdraw: (_studentId, id) =>
      request<unknown>(`/applications/${id}/withdraw/`, {
        method: "POST",
        body: "{}",
      }).then(mapApplication),
    review: (_reviewerId, id, decision, note) =>
      request<unknown>(`/applications/${id}/review/`, {
        method: "POST",
        body: JSON.stringify({ decision, remarks: note }),
      }).then(mapApplication),
  },
  placements: {
    listForStudent: (studentId) =>
      requestList("/placements/")
        .then((v) => v.map(mapPlacement))
        .then((items) => items.filter((item) => item.studentId === studentId)),
    listForSupervisor: (supervisorId) =>
      requestList("/placements/")
        .then((v) => v.map(mapPlacement))
        .then((items) => items.filter((item) => item.supervisorId === supervisorId)),
    listForOrganization: async () => unsupported("Organization placement access"),
    listAll: () => requestList("/placements/").then((v) => v.map(mapPlacement)),
    create: (_coordinatorId, applicationId, startDate, endDate) =>
      request<unknown>("/placements/", {
        method: "POST",
        body: JSON.stringify({
          application_id: applicationId,
          start_date: startDate,
          end_date: endDate,
        }),
      }).then(mapPlacement),
    assignSupervisor: (id, supervisorId) =>
      request<unknown>(`/placements/${id}/assign-supervisor/`, {
        method: "POST",
        body: JSON.stringify({ supervisor_id: supervisorId }),
      }).then(mapPlacement),
  },
  reports: {
    listForStudent: (studentId) =>
      requestList("/reports/")
        .then((v) => v.map(mapReport))
        .then((items) => items.filter((item) => item.studentId === studentId)),
    listForSupervisor: () => requestList("/reports/").then((v) => v.map(mapReport)),
    listAll: () => requestList("/reports/").then((v) => v.map(mapReport)),
    create: (_studentId, input) =>
      request<unknown>("/reports/", {
        method: "POST",
        body: JSON.stringify({
          placement_id: input.placementId,
          report_title: input.title,
          report_type: input.period,
          report_content: input.content,
        }),
      }).then(mapReport),
    review: (_supervisorId, id, feedback, decision) =>
      request<unknown>(`/reports/${id}/review/`, {
        method: "POST",
        body: JSON.stringify({ decision, feedback }),
      }).then(mapReport),
  },
  assessments: {
    listForSupervisor: (supervisorId) =>
      requestList("/evaluations/")
        .then((v) => v.map(mapAssessment))
        .then((items) => items.filter((item) => item.supervisorId === supervisorId)),
    listForStudent: (studentId) =>
      requestList("/evaluations/")
        .then((v) => v.map(mapAssessment))
        .then((items) => items.filter((item) => item.studentId === studentId)),
    listAll: () => requestList("/evaluations/").then((v) => v.map(mapAssessment)),
    create: (_supervisorId, input: EvaluationInput) =>
      request<unknown>("/evaluations/", {
        method: "POST",
        body: JSON.stringify(evaluationRequest(input)),
      }).then(mapAssessment),
    update: (_supervisorId, id, input: Partial<EvaluationInput>) =>
      request<unknown>(`/evaluations/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(evaluationRequest(input)),
      }).then(mapAssessment),
  },
  attendance: {
    list: () =>
      requestList("/attendance/").then((value) => value.map(mapAttendance)),
    create: (input: AttendanceCreateInput) =>
      request<unknown>("/attendance/", {
        method: "POST",
        body: JSON.stringify(snakeCase(input)),
      }).then(mapAttendance),
  },
  accountApprovals: {
    listPending: (coordinatorId) => {
      void coordinatorId;
      return requestList("/account-approvals/").then((value) =>
        value.map((user) => {
          const adapted = adaptUser(user);
          if (adapted.role !== "student") {
            throw new ApiError(502, "The server returned a non-student approval record.");
          }
          return adapted;
        }),
      );
    },
    decide: (coordinatorId, userId, decision, remarks) => {
      void coordinatorId;
      return request<AccountApprovalResult>("/account-approvals/", {
        method: "POST",
        body: JSON.stringify({
          user_id: userId,
          decision,
          remarks,
        }),
      });
    },
  },
  notifications: {
    listForUser: () => requestList("/notifications/").then((v) => v.map(mapNotification)),
    markRead: (_userId, id) =>
      request<unknown>(`/notifications/${id}/mark-read/`, {
        method: "POST",
        body: "{}",
      }).then(mapNotification),
    markAllRead: () => request("/notifications/mark-all-read/", { method: "POST", body: "{}" }),
  },
  analytics: {
    dashboard: async () => {
      const result = await request<{ stats: DashboardData["stats"] }>("/analytics/dashboard/");
      return { stats: result.stats, activities: [] };
    },
  },
  admin: {
    listUsers: async () =>
      requestList("/admin/users/").then((v) => v.map(adaptUser) as AnyUser[]),
    setUserActive: async (id: string, active: boolean) => {
      const result = await request<unknown>(`/admin/users/${id}/set-account-status/`, {
        method: "POST",
        body: JSON.stringify({ account_status: active ? "approved" : "suspended" }),
      });
      return adaptUser(result) as AnyUser;
    },
    createCoordinator: async (input: { email: string; password: string; fullName: string; department?: string }) => {
      const result = await request<unknown>("/admin/coordinators/", {
        method: "POST",
        body: JSON.stringify({
          email: input.email,
          password: input.password,
          full_name: input.fullName,
          department: input.department,
        }),
      });
      return adaptUser(result) as AnyUser;
    },
    listPermissions: async () =>
      requestList("/admin/permissions/").then((v) => v.map((p: unknown) => {
        if (!isRecord(p)) throw new ApiError(502, "Invalid permission record");
        return {
          code: requiredString(p, "code"),
          name: requiredString(p, "name"),
          description: nullableString(p, "description"),
        };
      })),
    listCoordinatorPermissions: async () =>
      requestList("/admin/coordinator-permissions/").then((v) => v.map((p: unknown) => {
        if (!isRecord(p)) throw new ApiError(502, "Invalid coordinator permission record");
        const coordinator = p.coordinator;
        return {
          id: requiredString(p, "id"),
          coordinatorId:
            typeof coordinator === "string" ? coordinator : String(coordinator),
          coordinatorEmail: nullableString(p, "coordinatorEmail"),
          permissionCode: requiredString(p, "permissionCode"),
          permissionName: requiredString(p, "permissionName"),
          department: nullableString(p, "department"),
          grantedAt: nullableString(p, "grantedAt"),
          grantedByEmail: nullableString(p, "grantedByEmail"),
        };
      })),
    grantCoordinatorPermission: async (input: GrantPermissionInput) =>
      request<unknown>("/admin/coordinator-permissions/", {
        method: "POST",
        body: JSON.stringify({
          coordinator_id: input.coordinatorId,
          permission_code: input.permissionCode,
          department: input.department,
        }),
      }),
    updateCoordinatorPermission: async (id: string, input: { department?: string | null }) =>
      request<unknown>(`/admin/coordinator-permissions/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({
          department: input.department,
        }),
      }),
    revokeCoordinatorPermission: async (id: string) =>
      request<unknown>(`/admin/coordinator-permissions/${id}/`, {
        method: "DELETE",
      }),
    listAuditLogs: async () =>
      requestList("/admin/audit-logs/").then((v) => v.map((log: unknown) => {
        if (!isRecord(log)) throw new ApiError(502, "Invalid audit log record");
        return {
          id: requiredString(log, "id"),
          actor_email: nullableString(log, "actorEmail"),
          actor_role: nullableString(log, "actorRole"),
          action: requiredString(log, "action"),
          table_name: nullableString(log, "tableName"),
          record_id: log.recordId ? Number(log.recordId) : null,
          description: nullableString(log, "description"),
          created_at: nullableString(log, "createdAt"),
        };
      })),
    listSupervisors: async () =>
      requestList("/admin/supervisors/").then((v) => v.map(adaptUser) as AnyUser[]),
    departments: async () => unsupported("Department catalogs"),
    programmes: async () => unsupported("Programme catalogs"),
    createDepartment: async () => unsupported("Department catalogs"),
    createProgramme: async () => unsupported("Programme catalogs"),
  },
};

export const api = httpApi;

export { ApiError };



