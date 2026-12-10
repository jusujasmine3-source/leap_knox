import { describe, it, expect } from "vitest";
import { api } from "./mockDb";

describe("analyticsApi", () => {
  it("returns student dashboard data", async () => {
    const data = await api.analytics.dashboard("student", "u-stu-1");
    expect(data.stats).toBeDefined();
    expect(data.activities).toBeDefined();
    expect(Array.isArray(data.stats)).toBe(true);
    expect(data.stats.length).toBeGreaterThan(0);
  });

  it("returns coordinator dashboard data", async () => {
    const data = await api.analytics.dashboard("coordinator", "u-coord-1");
    expect(data.stats.length).toBeGreaterThan(0);
  });

  it("returns supervisor dashboard data", async () => {
    const data = await api.analytics.dashboard("supervisor", "u-sup-1");
    expect(data.stats.length).toBeGreaterThan(0);
  });

  it("returns organization dashboard data", async () => {
    const data = await api.analytics.dashboard("organization", "u-org-1");
    expect(data.stats.length).toBeGreaterThan(0);
  });

  it("returns admin dashboard data", async () => {
    const data = await api.analytics.dashboard("admin", "u-admin-1");
    expect(data.stats.length).toBeGreaterThan(0);
  });
});