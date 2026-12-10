import { describe, it, expect } from "vitest";
import { api } from "./mockDb";

describe("placementsApi", () => {
  it("lists placements for a student", async () => {
    const placements = await api.placements.listForStudent("u-stu-1");
    expect(Array.isArray(placements)).toBe(true);
  });

  it("lists placements for a supervisor", async () => {
    const placements = await api.placements.listForSupervisor("u-sup-1");
    expect(Array.isArray(placements)).toBe(true);
  });

  it("creates a placement from an approved application with dates", async () => {
    const application = await api.applications.create(
      "u-stu-3",
      "opp-2",
      "I am interested in this internship opportunity.",
    );
    await api.applications.review("u-coord-1", application.id, "approved", "");
    const placement = await api.placements.create(
      "u-coord-1",
      application.id,
      "2026-09-01",
      "2027-01-31",
    );
    expect(placement.applicationId).toBe(application.id);
    expect(placement.studentId).toBe(application.studentId);
    expect(placement.status).toBe("active");
  });

  it("assigns a supervisor to a placement", async () => {
    const placements = await api.placements.listAll();
    const unassigned = placements.find((p) => !p.supervisorId);
    if (unassigned) {
      const assigned = await api.placements.assignSupervisor(unassigned.id, "u-sup-1");
      expect(assigned.supervisorId).toBe("u-sup-1");
    }
  });
});