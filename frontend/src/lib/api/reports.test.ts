import { describe, it, expect } from "vitest";
import { api } from "./mockDb";

describe("reportsApi", () => {
  it("lists reports for a student", async () => {
    const reports = await api.reports.listForStudent("u-stu-1");
    expect(Array.isArray(reports)).toBe(true);
  });

  it("creates a report for a placement owned by the student", async () => {
    const report = await api.reports.create("u-stu-1", {
      placementId: "plc-1",
      title: "Test Report",
      period: "Month 1",
      content: "This is a test internship report with sufficient content.",
    });
    expect(report.id).toBeDefined();
    expect(report.status).toBe("submitted");
  });

  it("reviews a submitted report", async () => {
    const reports = await api.reports.listForStudent("u-stu-1");
    const submitted = reports.find((r) => r.status === "submitted");
    if (submitted) {
      const reviewed = await api.reports.review("u-sup-1", submitted.id, "Good work.", "approved");
      expect(reviewed.status).toBe("approved");
      expect(reviewed.feedback).toBe("Good work.");
    }
  });
});