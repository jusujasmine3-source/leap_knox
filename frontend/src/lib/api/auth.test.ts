import { describe, it, expect } from "vitest";
import { api, ApiError } from "./mockDb";

describe("authApi", () => {
  it("login succeeds with valid demo credentials", async () => {
    const session = await api.auth.login({
      email: "aminata.koroma@limkokwing.edu.sl",
      password: "demo1234",
    });
    expect(session.user).toBeDefined();
    expect(session.user.email).toBe("aminata.koroma@limkokwing.edu.sl");
    expect(session.user.role).toBe("student");
    expect(session.token).toBeDefined();
  });

  it("login fails with wrong password", async () => {
    await expect(
      api.auth.login({
        email: "aminata.koroma@limkokwing.edu.sl",
        password: "wrongpassword",
      })
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("login fails with unknown email", async () => {
    await expect(
      api.auth.login({ email: "unknown@example.com", password: "demo1234" })
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("register creates a new student", async () => {
    const session = await api.auth.register({
      firstName: "Test",
      lastName: "User",
      email: "test.new@example.com",
      studentNumber: "905000999",
      department: "Computer Science",
      programme: "Software Engineering",
      academicLevel: "Level 3",
      password: "password123",
    });
    expect(session.user.role).toBe("student");
    expect(session.user.firstName).toBe("Test");
  });

  it("register fails with duplicate email", async () => {
    await expect(
      api.auth.register({
        firstName: "Duplicate",
        lastName: "User",
        email: "aminata.koroma@limkokwing.edu.sl",
        studentNumber: "905000998",
        department: "Computer Science",
        programme: "Software Engineering",
        academicLevel: "Level 3",
        password: "password123",
      })
    ).rejects.toBeInstanceOf(ApiError);
  });
});