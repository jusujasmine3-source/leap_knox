import { describe, it, expect } from "vitest";
import { api, ApiError } from "./mockDb";

describe("opportunitiesApi", () => {
  it("lists all opportunities", async () => {
    const ops = await api.opportunities.list();
    expect(Array.isArray(ops)).toBe(true);
    expect(ops.length).toBeGreaterThan(0);
  });

  it("filters by status", async () => {
    const published = await api.opportunities.list({ status: "published" });
    expect(published.every((o) => o.status === "published")).toBe(true);
  });

  it("searches by title", async () => {
    const results = await api.opportunities.list({ search: "developer" });
    expect(results.length).toBeGreaterThan(0);
    expect(
      results.some((o) => o.title.toLowerCase().includes("developer"))
    ).toBe(true);
  });

  it("gets a single opportunity by id", async () => {
    const ops = await api.opportunities.list();
    const first = ops[0];
    const fetched = await api.opportunities.get(first.id);
    expect(fetched.id).toBe(first.id);
  });

  it("throws 404 for unknown opportunity", async () => {
    await expect(api.opportunities.get("nonexistent-id")).rejects.toBeInstanceOf(ApiError);
  });

  it("creates a new opportunity", async () => {
    const created = await api.opportunities.create({
      organizationProfileId: "org-1",
      organizationName: "Test Org",
      title: "Test Internship",
      description: "A test internship opportunity.",
      location: "Freetown",
      sector: "IT",
      positions: 2,
      deadline: null,
      status: "draft",
    });
    expect(created.title).toBe("Test Internship");
    expect(created.id).toBeDefined();
    expect(created.positions).toBe(2);
  });

  it("sets opportunity status", async () => {
    const ops = await api.opportunities.list({ status: "draft" });
    if (ops.length > 0) {
      const updated = await api.opportunities.setStatus(ops[0].id, "published");
      expect(updated.status).toBe("published");
    }
  });

  it("rejects re-publishing a closed opportunity", async () => {
    const ops = await api.opportunities.list({ status: "published" });
    if (ops.length > 0) {
      await api.opportunities.setStatus(ops[0].id, "closed");
      await expect(
        api.opportunities.setStatus(ops[0].id, "published")
      ).rejects.toBeInstanceOf(ApiError);
    }
  });
});