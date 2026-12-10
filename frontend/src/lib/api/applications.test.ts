import { describe, it, expect } from "vitest";
import { api, ApiError } from "./mockDb";

describe("applicationsApi", () => {
  it("lists applications for a student", async () => {
    const apps = await api.applications.listForStudent("u-stu-1");
    expect(Array.isArray(apps)).toBe(true);
    expect(apps.every((a) => a.studentId === "u-stu-1")).toBe(true);
  });

  it("lists all applications", async () => {
    const apps = await api.applications.listAll();
    expect(Array.isArray(apps)).toBe(true);
  });

  it("creates a new application", async () => {
    const appsBefore = await api.applications.listForStudent("u-stu-2");
    const created = await api.applications.create(
      "u-stu-2",
      "opp-2",
      "I am interested in this data analytics internship opportunity."
    );
    expect(created.id).toBeDefined();
    expect(created.status).toBe("pending");

    const appsAfter = await api.applications.listForStudent("u-stu-2");
    expect(appsAfter.length).toBe(appsBefore.length + 1);
  });

  it("rejects duplicate application", async () => {
    await expect(
      api.applications.create("u-stu-1", "opp-1", "Duplicate application attempt.")
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects application to non-published opportunity", async () => {
    await expect(
      api.applications.create("u-stu-2", "opp-4", "Trying to apply to draft.")
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("withdraws a pending application", async () => {
    const created = await api.applications.create(
      "u-stu-3",
      "opp-1",
      "I want to apply but may withdraw later."
    );
    const withdrawn = await api.applications.withdraw("u-stu-3", created.id);
    expect(withdrawn.status).toBe("withdrawn");
  });

  it("rejects withdrawal of already-decided application", async () => {
    await expect(
      api.applications.withdraw("u-stu-1", "app-1")
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("approves an application without inventing placement dates", async () => {
    const created = await api.applications.create(
      "u-stu-3",
      "opp-2",
      "I am interested in this data analytics internship."
    );
    const approved = await api.applications.review(
      "u-coord-1",
      created.id,
      "approved",
      "Strong candidate."
    );
    expect(approved.status).toBe("approved");

    const placements = await api.placements.listForStudent("u-stu-3");
    expect(placements.some((p) => p.applicationId === created.id)).toBe(false);
  });
});