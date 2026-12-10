import { describe, it, expect } from "vitest";
import { api } from "./mockDb";

describe("assessmentsApi", () => {
  it("lists assessments for a supervisor", async () => {
    const assessments = await api.assessments.listForSupervisor("u-sup-1");
    expect(Array.isArray(assessments)).toBe(true);
  });

  it("creates and updates an evaluation using the supported fields", async () => {
    const assessment = await api.assessments.create("u-sup-1", {
      placementId: "plc-1",
      evaluationType: "Internship evaluation",
      overallScore: 85,
      comments: "Great performance overall.",
      strengths: "Strong problem-solving.",
    });
    expect(assessment.status).toBe("completed");
    expect(assessment.overallScore).toBeGreaterThan(0);
    expect(assessment.overallScore).toBeLessThanOrEqual(100);

    const updated = await api.assessments.update("u-sup-1", assessment.id, {
      overallScore: 90,
      comments: "Improved performance.",
    });
    expect(updated.id).toBe(assessment.id);
    expect(updated.overallScore).toBe(90);
    expect(updated.comments).toBe("Improved performance.");
  });
});