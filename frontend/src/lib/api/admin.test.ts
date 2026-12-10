import { describe, it, expect } from "vitest";
import { api } from "./mockDb";

describe("adminApi", () => {
  it("lists all users", async () => {
    const users = await api.admin.listUsers();
    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);
  });

  it("sets user active status", async () => {
    const users = await api.admin.listUsers();
    const target = users.find((u) => u.role === "student" && u.active === true);
    if (target) {
      const deactivated = await api.admin.setUserActive(target.id, false);
      expect(deactivated.active).toBe(false);
      // Re-activate for other tests
      await api.admin.setUserActive(target.id, true);
    }
  });

  it("lists departments", async () => {
    const depts = await api.admin.departments();
    expect(Array.isArray(depts)).toBe(true);
    expect(depts.length).toBeGreaterThan(0);
  });

  it("lists programmes", async () => {
    const progs = await api.admin.programmes();
    expect(Array.isArray(progs)).toBe(true);
    expect(progs.length).toBeGreaterThan(0);
  });
});