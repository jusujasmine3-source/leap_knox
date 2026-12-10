import { describe, it, expect } from "vitest";
import {
  loginSchema,
  registerSchema,
  opportunitySchema,
  applicationSchema,
  reportSchema,
} from "./schemas";

describe("Zod validation schemas", () => {
  describe("loginSchema", () => {
    it("accepts valid email and password", () => {
      const result = loginSchema.safeParse({
        email: "user@example.com",
        password: "password123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects missing email", () => {
      const result = loginSchema.safeParse({ email: "", password: "password123" });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain("email");
      }
    });

    it("rejects invalid email", () => {
      const result = loginSchema.safeParse({ email: "not-an-email", password: "password123" });
      expect(result.success).toBe(false);
    });

    it("rejects missing password", () => {
      const result = loginSchema.safeParse({ email: "user@example.com", password: "" });
      expect(result.success).toBe(false);
    });
  });

  describe("registerSchema", () => {
    it("accepts valid registration data", () => {
      const result = registerSchema.safeParse({
        firstName: "Aminata",
        lastName: "Koroma",
        email: "aminata@example.com",
        studentNumber: "905000001",
        department: "Computing",
        programme: "Software Engineering",
        academicLevel: "Level 4",
        password: "password123",
        confirmPassword: "password123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects mismatched passwords", () => {
      const result = registerSchema.safeParse({
        firstName: "Aminata",
        lastName: "Koroma",
        email: "aminata@example.com",
        studentNumber: "905000001",
        department: "Computing",
        programme: "Software Engineering",
        academicLevel: "Level 4",
        password: "password123",
        confirmPassword: "different",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain("confirmPassword");
      }
    });

    it("rejects short password", () => {
      const result = registerSchema.safeParse({
        firstName: "Aminata",
        lastName: "Koroma",
        email: "aminata@example.com",
        studentNumber: "905000001",
        department: "Computing",
        programme: "Software Engineering",
        academicLevel: "Level 4",
        password: "short",
        confirmPassword: "short",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("opportunitySchema", () => {
    it("accepts valid opportunity data", () => {
      const result = opportunitySchema.safeParse({
        title: "Software Developer Intern",
        description: "A great internship opportunity for students.",
        location: "Freetown",
        sector: "Information Technology",
        positions: "3",
      });
      expect(result.success).toBe(true);
    });

    it("rejects short title", () => {
      const result = opportunitySchema.safeParse({
        title: "X",
        description: "A great internship opportunity for students.",
        location: "Freetown",
        sector: "IT",
        positions: "1",
      });
      expect(result.success).toBe(false);
    });

    it("rejects short description", () => {
      const result = opportunitySchema.safeParse({
        title: "Software Developer Intern",
        description: "Short",
        location: "Freetown",
        sector: "IT",
        positions: "1",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("applicationSchema", () => {
    it("accepts valid cover letter", () => {
      const result = applicationSchema.safeParse({
        coverLetter: "I am a dedicated student with relevant skills and experience.",
      });
      expect(result.success).toBe(true);
    });

    it("rejects cover letter under 20 characters", () => {
      const result = applicationSchema.safeParse({
        coverLetter: "Too short",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("reportSchema", () => {
    it("accepts valid report data", () => {
      const result = reportSchema.safeParse({
        placementId: "123",
        title: "Month 1 Report",
        period: "Month 1",
        content: "I completed onboarding and set up my development environment.",
      });
      expect(result.success).toBe(true);
    });

    it("rejects a non-numeric placement ID", () => {
      const result = reportSchema.safeParse({
        placementId: "plc-1",
        title: "Month 1 Report",
        period: "Month 1",
        content: "I completed onboarding and set up my development environment.",
      });
      expect(result.success).toBe(false);
    });

    it("rejects short content", () => {
      const result = reportSchema.safeParse({
        title: "Report",
        period: "Month 1",
        content: "Short",
      });
      expect(result.success).toBe(false);
    });
  });

});