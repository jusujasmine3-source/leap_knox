import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const evaluationResponse = {
  id: "14",
  placementId: "8",
  studentId: "5",
  studentName: "Aminata Koroma",
  supervisorId: "3",
  supervisorName: "Isatu Kargbo",
  evaluationType: "Internship evaluation",
  performanceScore: "86.50",
  strengths: "Reliable",
  weaknesses: null,
  recommendations: null,
  comments: "Good progress",
  status: "completed",
  evaluatedAt: "2026-12-01T10:00:00Z",
};

describe("HTTP API contracts", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "http");
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/api/v1");
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("creates an evaluation with POST and serializes backend fields", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(jsonResponse(evaluationResponse, 201));

    const { api } = await import("./client");
    const result = await api.assessments.create("3", {
      placementId: "8",
      evaluationType: "Internship evaluation",
      overallScore: 86.5,
      strengths: "Reliable",
      comments: "Good progress",
    });

    expect(result.id).toBe("14");
    expect(result.overallScore).toBe(86.5);
    expect(fetchMock.mock.calls[1][0]).toBe("http://api.test/api/v1/evaluations/");
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      placement_id: "8",
      evaluation_type: "Internship evaluation",
      performance_score: 86.5,
      strengths: "Reliable",
      comments: "Good progress",
    });
  });

  it("updates an evaluation with PATCH to its detail route", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(jsonResponse({ ...evaluationResponse, performanceScore: "92.00" }));

    const { api } = await import("./client");
    const result = await api.assessments.update("3", "14", {
      overallScore: 92,
      comments: "Updated review",
    });

    expect(result.overallScore).toBe(92);
    expect(fetchMock.mock.calls[1][0]).toBe("http://api.test/api/v1/evaluations/14/");
    expect(fetchMock.mock.calls[1][1].method).toBe("PATCH");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      performance_score: 92,
      comments: "Updated review",
    });
  });

  it("follows backend pagination without dropping later pages", async () => {
    const firstOpportunity = {
      id: "3",
      organisationId: "2",
      organisationName: "Freetown Tech Hub",
      industry: "Technology",
      title: "First page",
      description: null,
      requirements: null,
      location: null,
      availablePositions: 1,
      applicationDeadline: null,
      startDate: null,
      endDate: null,
      status: "open",
      createdAt: null,
    };
    const secondOpportunity = { ...firstOpportunity, id: "4", title: "Second page" };
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          count: 2,
          next: "http://api.test/api/v1/opportunities/?page=2",
          previous: null,
          results: [firstOpportunity],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          count: 2,
          next: null,
          previous: "http://api.test/api/v1/opportunities/",
          results: [secondOpportunity],
        }),
      );

    const { api } = await import("./client");
    const opportunities = await api.opportunities.list();

    expect(opportunities.map(({ id }) => id)).toEqual(["3", "4"]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://api.test/api/v1/opportunities/",
      "http://api.test/api/v1/opportunities/?page=2",
    ]);
  });

  it("rejects pagination links outside the configured API", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        count: 0,
        next: "https://untrusted.example/api/v1/opportunities/?page=2",
        previous: null,
        results: [],
      }),
    );

    const { api } = await import("./client");
    await expect(api.opportunities.list()).rejects.toMatchObject({
      status: 502,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps application creation responses to the frontend model", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            id: "21",
            studentId: "5",
            studentName: "Aminata Koroma",
            studentNumber: "905000123",
            internshipId: "8",
            internshipTitle: "Software Internship",
            organisationId: "2",
            organisationName: "Freetown Tech Hub",
            coverLetter: "A detailed application letter.",
            status: "pending",
            submittedAt: "2026-12-01T10:00:00Z",
            reviewedAt: null,
            reviewedById: null,
            reviewRemarks: null,
          },
          201,
        ),
      );

    const { api } = await import("./client");
    const application = await api.applications.create(
      "5",
      "8",
      "A detailed application letter.",
    );

    expect(application.id).toBe("21");
    expect(application.opportunityId).toBe("8");
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      internship_id: "8",
      cover_letter: "A detailed application letter.",
    });
  });

  it("loads department-scoped pending students and submits an approval decision", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: "25",
            fullName: "Aminata Koroma",
            firstName: "Aminata",
            lastName: "Koroma",
            email: "aminata@example.test",
            phone: null,
            role: "student",
            accountStatus: "pending",
            active: false,
            createdAt: null,
            updatedAt: null,
            studentId: "905000123",
            programme: "Computer Science",
            department: "Engineering",
            yearOfStudy: 4,
            academicLevel: null,
          },
        ]),
      )
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(
        jsonResponse({
          id: "40",
          userId: "25",
          decision: "approved",
          reviewedAt: "2026-12-01T10:00:00Z",
        }, 201),
      );

    const { api } = await import("./client");
    const pending = await api.accountApprovals.listPending("17");
    const decision = await api.accountApprovals.decide(
      "17",
      "25",
      "approved",
      "Verified.",
    );

    expect(pending[0].studentNumber).toBe("905000123");
    expect(decision.userId).toBe("25");
    expect(fetchMock.mock.calls[2][0]).toBe(
      "http://api.test/api/v1/account-approvals/",
    );
    expect(JSON.parse(fetchMock.mock.calls[2][1].body as string)).toEqual({
      user_id: "25",
      decision: "approved",
      remarks: "Verified.",
    });
  });

  it("refreshes an expired access session before retrying logout", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(jsonResponse({ detail: "Authentication expired." }, 401))
      .mockResolvedValueOnce(jsonResponse({ user: {}, expiresAt: "2026-12-08T13:00:00Z" }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const { api } = await import("./client");
    await expect(api.auth.logout()).resolves.toEqual({ ok: true });

    const paths = fetchMock.mock.calls.map(([url]) => url);
    expect(paths).toEqual([
      "http://api.test/api/v1/auth/csrf/",
      "http://api.test/api/v1/auth/logout/",
      "http://api.test/api/v1/auth/refresh/",
      "http://api.test/api/v1/auth/logout/",
    ]);
  });

  it("reports whether an initial administrator already exists", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ admin_exists: false, setup_available: true }),
    );

    const { api } = await import("./client");
    const status = await api.auth.setupStatus();

    expect(status).toEqual({ adminExists: false, setupAvailable: true });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://api.test/api/v1/admin/setup/status/",
    );
  });

  it("provisions the initial administrator with snake_case payload", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }, 201));

    const { api } = await import("./client");
    await api.auth.provisionInitialAdmin({
      fullName: "Kadi Lansana",
      email: "admin@leap-university.edu",
      password: "Str0ng!Pass1234",
      confirmPassword: "Str0ng!Pass1234",
    });

    expect(fetchMock.mock.calls[1][0]).toBe(
      "http://api.test/api/v1/admin/setup/provision/",
    );
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      full_name: "Kadi Lansana",
      email: "admin@leap-university.edu",
      password: "Str0ng!Pass1234",
      confirm_password: "Str0ng!Pass1234",
    });
  });

  it("adapts an administrator user without an organization profile field", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "csrf-test" }))
      .mockResolvedValueOnce(
        jsonResponse({
          user: {
            id: "1",
            fullName: "Lead Admin",
            firstName: "Lead",
            lastName: "Admin",
            email: "admin@leap-university.edu",
            phone: null,
            role: "admin",
            accountStatus: "approved",
            active: true,
            createdAt: null,
            updatedAt: null,
          },
          expiresAt: "2026-12-08T13:00:00Z",
        }),
      );

    const { api } = await import("./client");
    const session = await api.auth.login({
      email: "admin@leap-university.edu",
      password: "Str0ng!Pass1234",
    });

    expect(session.user.role).toBe("admin");
  });

  it("maps camelCase coordinator permission and audit log payloads", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          count: 1,
          next: null,
          previous: null,
          results: [
            {
              id: "9",
              coordinator: 17,
              coordinatorEmail: "coord@leap-university.edu",
              permissionCode: "approve_students",
              permissionName: "Approve Students",
              department: "Engineering",
              grantedAt: "2026-12-01T10:00:00Z",
              grantedByEmail: "admin@leap-university.edu",
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          count: 1,
          next: null,
          previous: null,
          results: [
            {
              id: "3",
              actorEmail: "admin@leap-university.edu",
              actorRole: "admin",
              action: "coordinator_permission_granted",
              tableName: "coordinator_permissions",
              recordId: 9,
              description: "Granted.",
              createdAt: "2026-12-01T10:00:00Z",
            },
          ],
        }),
      );

    const { api } = await import("./client");
    const permissions = await api.admin.listCoordinatorPermissions();
    const logs = await api.admin.listAuditLogs();

    expect(permissions[0]).toMatchObject({
      coordinatorId: "17",
      permissionCode: "approve_students",
      grantedAt: "2026-12-01T10:00:00Z",
    });
    expect(logs[0]).toMatchObject({
      actor_email: "admin@leap-university.edu",
      record_id: 9,
    });
  });

  it("reports department catalogs as unavailable instead of calling a missing endpoint", async () => {
    const { api } = await import("./client");
    await expect(api.admin.departments()).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});


