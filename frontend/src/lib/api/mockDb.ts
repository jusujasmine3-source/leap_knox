/**
 * IN-MEMORY DEVELOPMENT ADAPTER  (NOT A DATABASE)
 * ==============================================
 * Emulates the REST API surface with an isolated in-memory store so the
 * frontend can be built and demonstrated before any database is authorised.
 *
 * Design intent:
 *  - Every function returns the same shapes the future DRF endpoints will.
 *  - Latency is simulated so loading/empty/error states are real.
 *  - This module is the ONLY place that touches the fixture store. Swapping
 *    to a real HTTP backend means re-pointing `client.ts`, not rewriting UI.
 *  - Nothing here is persistent. A page refresh resets all mutations.
 */

import { buildSeed, type SeedData } from "./seed";
import type {
  AnyUser,
  AccountApprovalResult,
  AppNotification,
  Application,
  AttendanceCreateInput,
  AttendanceRecord,
  Assessment,
  AuthSession,
  Department,
  InternshipReport,
  LoginRequest,
  Opportunity,
  Organization,
  OrganizationProfile,
  Placement,
  Programme,
  RegisterRequest,
  Role,
  StatCardData,
  Student,
  Supervisor,
  ActivityItem,
  EvaluationInput,
  Permission,
  CoordinatorPermissionAssignment,
  GrantPermissionInput,
  AuditLogEntry,
} from "@/lib/types/models";

const db: SeedData = buildSeed();

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Simulated network latency (ms). */
const LATENCY = 220;
const wait = () => new Promise((r) => setTimeout(r, LATENCY));

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Demo-only session token -> user id. Real impl uses httpOnly cookies + JWT. */
const sessions = new Map<string, string>();

export { ApiError } from "./errors";
import { ApiError } from "./errors";

/* ================================ AUTH ================================== */

export const authApi = {
  async login(req: LoginRequest): Promise<AuthSession> {
    await wait();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === req.email.toLowerCase(),
    );
    if (!user) throw new ApiError(401, "Invalid email or password.");
    if (!user.active)
      throw new ApiError(403, "This account is inactive. Contact the administrator.");
    const pw = db.credentials[user.email];
    if (pw !== req.password) throw new ApiError(401, "Invalid email or password.");
    const token = uid("tok");
    sessions.set(token, user.id);
    return {
      user: clone(user),
      token,
      expiresAt: new Date(Date.now() + 8 * 36e5).toISOString(),
    };
  },

  async register(req: RegisterRequest): Promise<AuthSession> {
    await wait();
    if (
      db.users.some((u) => u.email.toLowerCase() === req.email.toLowerCase())
    )
      throw new ApiError(409, "An account with this email already exists.");
    if (
      db.users.some(
        (u) => (u as Student).studentNumber === req.studentNumber,
      )
    )
      throw new ApiError(409, "This student number is already registered.");

    const student: Student = {
      id: uid("u-stu"),
      role: "student",
      firstName: req.firstName,
      lastName: req.lastName,
      email: req.email,
      avatarColor: "#2563eb",
      active: true,
      createdAt: new Date().toISOString(),
      studentNumber: req.studentNumber,
      department: req.department,
      programme: req.programme,
      academicLevel: req.academicLevel,
      profileCompleted: true,
    };
    db.users.push(student);
    db.credentials[req.email] = req.password;
    const token = uid("tok");
    sessions.set(token, student.id);
    return {
      user: clone(student),
      token,
      expiresAt: new Date(Date.now() + 8 * 36e5).toISOString(),
    };
  },

  async requestPasswordReset(email: string): Promise<{ ok: true }> {
    await wait();
    // Demo: always succeed without revealing whether the email exists.
    void email;
    return { ok: true };
  },

  async activateAccount(token: string): Promise<{ ok: true }> {
    await wait();
    void token;
    return { ok: true };
  },

  /** Resolve the current user from the active demo session token. */
  async currentUser(token: string | null): Promise<AnyUser | null> {
    await wait();
    if (!token) return null;
    const id = sessions.get(token);
    if (!id) return null;
    const user = db.users.find((u) => u.id === id);
    return user ? clone(user) : null;
  },

  async logout(token: string | null): Promise<{ ok: true }> {
    if (token) sessions.delete(token);
    return { ok: true };
  },

  /** Resolve whether an initial Lead Administrator already exists (real DB state). */
  async setupStatus(): Promise<{ adminExists: boolean }> {
    await wait();
    return {
      adminExists: db.users.some((u) => u.role === "admin"),
    };
  },

  /** Not available through the in-memory demo adapter (the demo seed already includes an administrator). */
  async provisionInitialAdmin(_input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ ok: true }> {
    await wait();
    void _input;
    throw new ApiError(
      503,
      "Initial administrator provisioning is not available through the in-memory demo adapter.",
    );
  },
};

/* ============================== REFERENCE =============================== */

export const referenceApi = {
  async departments(): Promise<Department[]> {
    await wait();
    return clone(db.departments);
  },
  async programmes(): Promise<Programme[]> {
    await wait();
    return clone(db.programmes);
  },
};

/* ============================== STUDENTS ================================ */

export const studentsApi = {
  async list(): Promise<Student[]> {
    await wait();
    return clone(db.users.filter((u) => u.role === "student")) as Student[];
  },
  async get(id: string): Promise<Student> {
    await wait();
    const s = db.users.find((u) => u.id === id && u.role === "student");
    if (!s) throw new ApiError(404, "Student not found.");
    return clone(s) as Student;
  },
  async updateProfile(
    id: string,
    patch: Partial<Pick<Student, "fullName" | "phone" | "programme" | "department" | "yearOfStudy" | "academicLevel">>,
  ): Promise<Student> {
    await wait();
    const s = db.users.find((u) => u.id === id && u.role === "student") as
      | Student
      | undefined;
    if (!s) throw new ApiError(404, "Student not found.");
    Object.assign(s, patch, { profileCompleted: true });
    return clone(s);
  },
};

export const supervisorsApi = {
  async listForCoordinator(coordinatorId: string): Promise<Supervisor[]> {
    await wait();
    const coordinator = db.users.find((user) => user.id === coordinatorId);
    if (!coordinator || coordinator.role !== "coordinator") {
      throw new ApiError(403, "Coordinator access is required.");
    }
    const departments = coordinator.departmentScope ?? [];
    return clone(
      db.users.filter(
        (user): user is Supervisor =>
          user.role === "supervisor" &&
          user.active &&
          departments.includes(user.departmentId ?? ""),
      ),
    );
  },
};

/* ============================ ORGANIZATIONS ============================= */

export const organizationsApi = {
  async list(): Promise<OrganizationProfile[]> {
    await wait();
    return clone(db.organizationProfiles);
  },
  async get(id: string): Promise<OrganizationProfile> {
    await wait();
    const o = db.organizationProfiles.find((p) => p.id === id);
    if (!o) throw new ApiError(404, "Organization not found.");
    return clone(o);
  },
  async update(
    id: string,
    patch: Partial<OrganizationProfile>,
  ): Promise<OrganizationProfile> {
    await wait();
    const o = db.organizationProfiles.find((p) => p.id === id);
    if (!o) throw new ApiError(404, "Organization not found.");
    Object.assign(o, patch);
    return clone(o);
  },
};

/* ============================ OPPORTUNITIES ============================= */

export interface OpportunityFilter {
  search?: string;
  sector?: string;
  status?: Opportunity["status"];
}

export const opportunitiesApi = {
  async list(filter: OpportunityFilter = {}): Promise<Opportunity[]> {
    await wait();
    let items = clone(db.opportunities);
    if (filter.status) items = items.filter((o) => o.status === filter.status);
    if (filter.sector) items = items.filter((o) => o.sector === filter.sector);
    if (filter.search) {
      const q = filter.search.toLowerCase();
      items = items.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.organizationName.toLowerCase().includes(q),
      );
    }
    return items;
  },
  async get(id: string): Promise<Opportunity> {
    await wait();
    const o = db.opportunities.find((x) => x.id === id);
    if (!o) throw new ApiError(404, "Opportunity not found.");
    return clone(o);
  },
  async create(
    input: Omit<Opportunity, "id" | "createdAt">,
  ): Promise<Opportunity> {
    await wait();
    const opp: Opportunity = {
      ...input,
      id: uid("opp"),
      createdAt: new Date().toISOString(),
    };
    db.opportunities.push(opp);
    return clone(opp);
  },
  async setStatus(
    id: string,
    status: Opportunity["status"],
  ): Promise<Opportunity> {
    await wait();
    const o = db.opportunities.find((x) => x.id === id);
    if (!o) throw new ApiError(404, "Opportunity not found.");
    if (o.status === "closed" && status === "published")
      throw new ApiError(409, "A closed opportunity cannot be re-published.");
    o.status = status;
    return clone(o);
  },
};

/* ============================= APPLICATIONS ============================= */

export const applicationsApi = {
  async listForStudent(studentId: string): Promise<Application[]> {
    await wait();
    return clone(
      db.applications.filter((a) => a.studentId === studentId),
    );
  },
  async listAll(): Promise<Application[]> {
    await wait();
    return clone(db.applications);
  },
  async listForOrganization(orgProfileId: string): Promise<Application[]> {
    await wait();
    return clone(
      db.applications.filter(
        (a) => a.organizationProfileId === orgProfileId,
      ),
    );
  },
  async create(
    studentId: string,
    opportunityId: string,
    coverLetter: string,
  ): Promise<Application> {
    await wait();
    const student = db.users.find((u) => u.id === studentId) as
      | Student
      | undefined;
    const opp = db.opportunities.find((o) => o.id === opportunityId);
    if (!student || !opp) throw new ApiError(404, "Student or opportunity not found.");
    if (opp.status !== "open" && opp.status !== "published")
      throw new ApiError(409, "This opportunity is not open for applications.");
    const dup = db.applications.find(
      (a) => a.studentId === studentId && a.opportunityId === opportunityId,
    );
    if (dup)
      throw new ApiError(409, "You have already applied to this opportunity.");
    const app: Application = {
      id: uid("app"),
      studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      studentNumber: student.studentNumber,
      opportunityId,
      opportunityTitle: opp.title,
      organizationProfileId: opp.organizationProfileId,
      organizationName: opp.organizationName,
      status: "pending",
      coverLetter,
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      reviewerId: null,
      decisionNote: null,
    };
    db.applications.push(app);
    return clone(app);
  },
  async withdraw(studentId: string, id: string): Promise<Application> {
    await wait();
    const app = db.applications.find((a) => a.id === id);
    if (!app) throw new ApiError(404, "Application not found.");
    if (app.studentId !== studentId)
      throw new ApiError(403, "You cannot withdraw another student's application.");
    if (!["pending", "under_review"].includes(app.status ?? ""))
      throw new ApiError(409, "Only pending applications can be withdrawn.");
    app.status = "withdrawn";
    return clone(app);
  },
  async review(
    reviewerId: string,
    id: string,
    decision: "approved" | "rejected",
    note: string,
  ): Promise<Application> {
    await wait();
    const app = db.applications.find((a) => a.id === id);
    if (!app) throw new ApiError(404, "Application not found.");
    if (!["pending", "under_review"].includes(app.status ?? ""))
      throw new ApiError(409, "This application has already been decided.");
    if (app.studentId === reviewerId)
      throw new ApiError(403, "You cannot review your own application.");
    app.status = decision;
    app.reviewedAt = new Date().toISOString();
    app.reviewerId = reviewerId;
    app.decisionNote = note || null;

    if (decision === "approved") {
      db.notifications.unshift({
        id: uid("ntf"),
        userId: app.studentId,
        type: "placement",
        title: "Application Approved",
        message: `Your application for ${app.opportunityTitle} was approved.`,
        read: false,
        createdAt: new Date().toISOString(),
        href: "/student/placements",
      });
    }
    return clone(app);
  },
};

/* ============================== PLACEMENTS ============================== */

export const placementsApi = {
  async listForStudent(studentId: string): Promise<Placement[]> {
    await wait();
    return clone(db.placements.filter((p) => p.studentId === studentId));
  },
  async listForSupervisor(supervisorId: string): Promise<Placement[]> {
    await wait();
    return clone(db.placements.filter((p) => p.supervisorId === supervisorId));
  },
  async listForOrganization(orgProfileId: string): Promise<Placement[]> {
    await wait();
    return clone(
      db.placements.filter((p) => p.organizationProfileId === orgProfileId),
    );
  },
  async listAll(): Promise<Placement[]> {
    await wait();
    return clone(db.placements);
  },
  async create(
    _coordinatorId: string,
    applicationId: string,
    startDate: string,
    endDate: string,
  ): Promise<Placement> {
    await wait();
    const application = db.applications.find(
      (item) => item.id === applicationId && item.status === "approved",
    );
    if (!application) throw new ApiError(404, "Approved application not found.");
    if (endDate <= startDate) {
      throw new ApiError(400, "Placement end date must be after its start date.");
    }
    if (db.placements.some((item) => item.applicationId === applicationId)) {
      throw new ApiError(409, "A placement already exists for this application.");
    }
    const placement: Placement = {
      id: uid("plc"),
      applicationId,
      studentId: application.studentId,
      studentName: application.studentName,
      opportunityId: application.opportunityId,
      opportunityTitle: application.opportunityTitle,
      organizationProfileId: application.organizationProfileId,
      organizationName: application.organizationName,
      supervisorId: null,
      supervisorName: null,
      status: "active",
      startDate,
      endDate,
    };
    db.placements.push(placement);
    return clone(placement);
  },
  async assignSupervisor(
    id: string,
    supervisorId: string,
  ): Promise<Placement> {
    await wait();
    const p = db.placements.find((x) => x.id === id);
    if (!p) throw new ApiError(404, "Placement not found.");
    const sup = db.users.find((u) => u.id === supervisorId) as
      | Supervisor
      | undefined;
    if (!sup) throw new ApiError(404, "Supervisor not found.");
    p.supervisorId = supervisorId;
    p.supervisorName = `${sup.firstName} ${sup.lastName}`;
    return clone(p);
  },
};

/* =============================== REPORTS ================================ */

export const reportsApi = {
  async listForStudent(studentId: string): Promise<InternshipReport[]> {
    await wait();
    return clone(db.reports.filter((r) => r.studentId === studentId));
  },
  async listForSupervisor(supervisorId: string): Promise<InternshipReport[]> {
    await wait();
    const placementStudentIds = db.placements
      .filter((p) => p.supervisorId === supervisorId)
      .map((p) => p.studentId);
    return clone(
      db.reports.filter((r) => placementStudentIds.includes(r.studentId)),
    );
  },
  async listAll(): Promise<InternshipReport[]> {
    await wait();
    return clone(db.reports);
  },
  async create(
    studentId: string,
    input: Pick<InternshipReport, "placementId" | "title" | "period" | "content" | "documentName">,
  ): Promise<InternshipReport> {
    await wait();
    const student = db.users.find((u) => u.id === studentId) as
      | Student
      | undefined;
    const placement = db.placements.find(
      (p) => p.id === input.placementId && p.studentId === studentId,
    );
    if (!student || !placement)
      throw new ApiError(404, "Student or placement not found.");
    const report: InternshipReport = {
      id: uid("rep"),
      placementId: input.placementId,
      studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      title: input.title,
      period: input.period,
      content: input.content,
      documentName: input.documentName ?? null,
      status: "submitted",
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      supervisorId: null,
      feedback: null,
    };
    db.reports.push(report);
    return clone(report);
  },
  async review(
    supervisorId: string,
    id: string,
    feedback: string,
    decision: "approved" | "revision_required",
  ): Promise<InternshipReport> {
    await wait();
    const r = db.reports.find((x) => x.id === id);
    if (!r) throw new ApiError(404, "Report not found.");
    const placement = db.placements.find((p) => p.id === r.placementId);
    if (!placement || placement.supervisorId !== supervisorId)
      throw new ApiError(403, "You are not the assigned supervisor.");
    if (r.status !== "submitted" && r.status !== "under_review")
      throw new ApiError(409, "Only reports awaiting review can be reviewed.");
    r.status = decision;
    r.reviewedAt = new Date().toISOString();
    r.supervisorId = supervisorId;
    r.feedback = feedback || null;
    return clone(r);
  },
};

/* ============================= ASSESSMENTS ============================== */

export const assessmentsApi = {
  async listForSupervisor(supervisorId: string): Promise<Assessment[]> {
    await wait();
    return clone(db.assessments.filter((a) => a.supervisorId === supervisorId));
  },
  async listForStudent(studentId: string): Promise<Assessment[]> {
    await wait();
    return clone(db.assessments.filter((a) => a.studentId === studentId));
  },
  async listAll(): Promise<Assessment[]> {
    await wait();
    return clone(db.assessments);
  },
  async create(
    supervisorId: string,
    input: EvaluationInput,
  ): Promise<Assessment> {
    await wait();
    const placement = db.placements.find(
      (p) => p.id === input.placementId && p.supervisorId === supervisorId,
    );
    if (!placement)
      throw new ApiError(403, "You are not the assigned supervisor for this placement.");
    const assessment: Assessment = {
      id: uid("asmt"),
      placementId: input.placementId,
      studentId: placement.studentId,
      studentName: placement.studentName,
      supervisorId,
      supervisorName: placement.supervisorName ?? "Supervisor",
      status: "completed",
      overallScore: input.overallScore,
      feedback: input.comments ?? null,
      evaluationType: input.evaluationType,
      strengths: input.strengths,
      weaknesses: input.weaknesses,
      recommendations: input.recommendations,
      comments: input.comments,
      completedAt: new Date().toISOString(),
    };
    db.assessments.push(assessment);
    return clone(assessment);
  },
  async update(
    supervisorId: string,
    id: string,
    input: Partial<EvaluationInput>,
  ): Promise<Assessment> {
    await wait();
    const assessment = db.assessments.find((item) => item.id === id);
    if (!assessment) throw new ApiError(404, "Evaluation not found.");
    if (assessment.supervisorId !== supervisorId) {
      throw new ApiError(403, "You can update only your own assigned evaluations.");
    }
    const placement = db.placements.find(
      (item) => item.id === assessment.placementId && item.supervisorId === supervisorId,
    );
    if (!placement) throw new ApiError(403, "You are not the assigned supervisor.");
    Object.assign(assessment, input, { completedAt: new Date().toISOString() });
    return clone(assessment);
  },
};

export const attendanceApi = {
  async list(): Promise<AttendanceRecord[]> {
    throw new ApiError(
      503,
      "Attendance is available through the backend API but not the in-memory demo adapter.",
    );
  },
  async create(input: AttendanceCreateInput): Promise<AttendanceRecord> {
    void input;
    throw new ApiError(
      503,
      "Attendance is available through the backend API but not the in-memory demo adapter.",
    );
  },
};

export const accountApprovalsApi = {
  async listPending(coordinatorId: string): Promise<Student[]> {
    void coordinatorId;
    throw new ApiError(
      503,
      "Account approvals are available through the backend API but not the in-memory demo adapter.",
    );
  },
  async decide(
    coordinatorId: string,
    userId: string,
    decision: "approved" | "rejected",
    remarks?: string,
  ): Promise<AccountApprovalResult> {
    void [coordinatorId, userId, decision, remarks];
    throw new ApiError(
      503,
      "Account approvals are available through the backend API but not the in-memory demo adapter.",
    );
  },
};

/* ============================ NOTIFICATIONS ============================= */

export const notificationsApi = {
  async listForUser(userId: string): Promise<AppNotification[]> {
    await wait();
    return clone(
      db.notifications
        .filter((n) => n.userId === userId)
        .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    );
  },
  async markRead(userId: string, id: string): Promise<AppNotification> {
    await wait();
    const n = db.notifications.find((x) => x.id === id && x.userId === userId);
    if (!n) throw new ApiError(404, "Notification not found.");
    n.read = true;
    return clone(n);
  },
  async markAllRead(userId: string): Promise<{ ok: true }> {
    await wait();
    db.notifications.filter((n) => n.userId === userId).forEach((n) => (n.read = true));
    return { ok: true };
  },
};

/* =============================== ANALYTICS ============================== */

export interface DashboardData {
  stats: StatCardData[];
  activities: ActivityItem[];
}

export const analyticsApi = {
  async dashboard(role: Role, userId: string): Promise<DashboardData> {
    await wait();
    switch (role) {
      case "student":
        return studentDashboard(userId);
      case "coordinator":
        return coordinatorDashboard();
      case "supervisor":
        return supervisorDashboard(userId);
      case "organization":
        return organizationDashboard(userId);
      case "admin":
        return adminDashboard();
    }
  },
};

function studentDashboard(userId: string): DashboardData {
  const apps = db.applications.filter((a) => a.studentId === userId);
  const plcs = db.placements.filter((p) => p.studentId === userId);
  const reps = db.reports.filter((r) => r.studentId === userId);
  const asmt = db.assessments.filter((a) => a.studentId === userId);
  return {
    stats: [
      { label: "Applications", value: apps.length, tone: "info" },
      {
        label: "Active Placements",
        value: plcs.filter((p) => p.status === "active").length,
        tone: "success",
      },
      {
        label: "Reports Submitted",
        value: reps.filter((r) => r.status !== "draft").length,
        tone: "default",
      },
      {
        label: "Assessments",
        value: asmt.filter((a) => a.status === "completed").length,
        tone: "success",
      },
    ],
    activities: apps.slice(0, 4).map((a) => ({
      id: a.id,
      title: `Application ${(a.status ?? "unknown").replace("_", " ")}`,
      description: a.opportunityTitle,
      timestamp: a.submittedAt,
      tone:
        a.status === "approved"
          ? "success"
          : a.status === "rejected"
            ? "danger"
            : "info",
    })),
  };
}

function coordinatorDashboard(): DashboardData {
  const apps = db.applications;
  const pending = apps.filter((a) =>
    ["pending", "under_review"].includes(a.status ?? ""),
  ).length;
  const activePlacements = db.placements.filter(
    (p) => p.status === "active",
  ).length;
  const outstanding = db.reports.filter((r) => r.status === "submitted").length;
  return {
    stats: [
      { label: "Total Students", value: db.users.filter((u) => u.role === "student").length, tone: "info" },
      { label: "Pending Applications", value: pending, tone: "warning" },
      { label: "Active Placements", value: activePlacements, tone: "success" },
      { label: "Reports to Review", value: outstanding, tone: "warning" },
    ],
    activities: apps.slice(0, 5).map((a) => ({
      id: a.id,
      title: `${a.studentName} — ${(a.status ?? "unknown").replace("_", " ")}`,
      description: a.opportunityTitle,
      timestamp: a.submittedAt,
      tone: a.status === "approved" ? "success" : "info",
    })),
  };
}

function supervisorDashboard(userId: string): DashboardData {
  const plcs = db.placements.filter((p) => p.supervisorId === userId);
  const reps = db.reports.filter((r) =>
    plcs.some((p) => p.studentId === r.studentId),
  );
  return {
    stats: [
      { label: "Assigned Students", value: plcs.length, tone: "info" },
      {
        label: "Reports to Review",
        value: reps.filter((r) => r.status === "submitted").length,
        tone: "warning",
      },
      {
        label: "Assessments Done",
        value: db.assessments.filter((a) => a.supervisorId === userId).length,
        tone: "default",
      },
    ],
    activities: reps.slice(0, 4).map((r) => ({
      id: r.id,
      title: `Report: ${r.title}`,
      description: r.studentName,
      timestamp: r.submittedAt ?? new Date().toISOString(),
      tone: r.status === "reviewed" ? "success" : "info",
    })),
  };
}

function organizationDashboard(userId: string): DashboardData {
  const org = db.users.find((u) => u.id === userId) as Organization | undefined;
  const orgId = org?.organizationProfileId;
  const opps = db.opportunities.filter((o) => o.organizationProfileId === orgId);
  const apps = db.applications.filter(
    (a) => a.organizationProfileId === orgId,
  );
  const plcs = db.placements.filter(
    (p) => p.organizationProfileId === orgId,
  );
  return {
    stats: [
      {
        label: "Published Opportunities",
        value: opps.filter((o) => o.status === "published").length,
        tone: "info",
      },
      { label: "Applications", value: apps.length, tone: "default" },
      {
        label: "Active Interns",
        value: plcs.filter((p) => p.status === "active").length,
        tone: "success",
      },
      {
        label: "Pending Review",
        value: apps.filter((a) => a.status === "pending").length,
        tone: "warning",
      },
    ],
    activities: apps.slice(0, 4).map((a) => ({
      id: a.id,
      title: `${a.studentName} applied`,
      description: a.opportunityTitle,
      timestamp: a.submittedAt,
      tone: "info",
    })),
  };
}

function adminDashboard(): DashboardData {
  return {
    stats: [
      { label: "Total Users", value: db.users.length, tone: "info" },
      {
        label: "Active Accounts",
        value: db.users.filter((u) => u.active).length,
        tone: "success",
      },
      { label: "Departments", value: db.departments.length, tone: "default" },
      {
        label: "Organizations",
        value: db.organizationProfiles.length,
        tone: "default",
      },
    ],
    activities: db.users.filter((u) => u.createdAt !== null).slice(0, 5).map((u) => ({
      id: u.id,
      title: `${u.firstName} ${u.lastName}`,
      description: `${u.role} · ${u.email}`,
      timestamp: u.createdAt,
      tone: "info",
    })),
  };
}

/* ================================ ADMIN ================================= */

export const adminApi = {
  async listUsers(): Promise<AnyUser[]> {
    await wait();
    return clone(db.users);
  },
  async setUserActive(id: string, active: boolean): Promise<AnyUser> {
    await wait();
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new ApiError(404, "User not found.");
    u.active = active;
    return clone(u);
  },
  async createCoordinator(input: {
    email: string;
    password: string;
    fullName: string;
    department?: string;
  }): Promise<AnyUser> {
    await wait();
    throw new ApiError(503, "Coordinator provisioning is not available through the in-memory demo adapter.");
  },
  async departments(): Promise<Department[]> {
    await wait();
    return clone(db.departments);
  },
  async programmes(): Promise<Programme[]> {
    await wait();
    return clone(db.programmes);
  },
  async listPermissions(): Promise<Permission[]> {
    await wait();
    throw new ApiError(503, "Permission management is not available through the in-memory demo adapter.");
  },
  async listCoordinatorPermissions(): Promise<CoordinatorPermissionAssignment[]> {
    await wait();
    throw new ApiError(503, "Permission management is not available through the in-memory demo adapter.");
  },
  async grantCoordinatorPermission(input: GrantPermissionInput): Promise<unknown> {
    await wait();
    throw new ApiError(503, "Permission management is not available through the in-memory demo adapter.");
  },
  async updateCoordinatorPermission(id: string, input: { department?: string | null }): Promise<unknown> {
    await wait();
    throw new ApiError(503, "Permission management is not available through the in-memory demo adapter.");
  },
  async revokeCoordinatorPermission(id: string): Promise<unknown> {
    await wait();
    throw new ApiError(503, "Permission management is not available through the in-memory demo adapter.");
  },
  async listAuditLogs(): Promise<AuditLogEntry[]> {
    await wait();
    throw new ApiError(503, "Audit logs are not available through the in-memory demo adapter.");
  },
  async listSupervisors(): Promise<AnyUser[]> {
    await wait();
    return clone(db.users.filter((u) => u.role === "supervisor"));
  },
  async createDepartment(input: { name: string; code: string }): Promise<Department> {
    await wait();
    throw new ApiError(503, "Department management is not available through the in-memory demo adapter.");
  },
  async createProgramme(input: { name: string; code: string; department_id: string; duration_months: number }): Promise<Programme> {
    await wait();
    throw new ApiError(503, "Programme management is not available through the in-memory demo adapter.");
  },
};

/* ============================ AGGREGATE API ============================= */

export const api = {
  auth: authApi,
  reference: referenceApi,
  students: studentsApi,
  supervisors: supervisorsApi,
  organizations: organizationsApi,
  opportunities: opportunitiesApi,
  applications: applicationsApi,
  placements: placementsApi,
  reports: reportsApi,
  assessments: assessmentsApi,
  attendance: attendanceApi,
  accountApprovals: accountApprovalsApi,
  notifications: notificationsApi,
  analytics: analyticsApi,
  admin: adminApi,
};

export type Api = typeof api;