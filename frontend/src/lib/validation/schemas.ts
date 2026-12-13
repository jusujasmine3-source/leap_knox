import { z } from "zod";

const email = z
  .string()
  .min(1, "Email is required")
  .email("Enter a valid email address");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});
export type LoginInput = z.infer<typeof loginSchema>;

const password = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(72, "Password is too long");

export const registerSchema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email,
    studentNumber: z
      .string()
      .regex(/^905\d{6}$/, "Enter your 9-digit registered student number")
      .refine((value) => Number(value) <= 905009999, "Student number is outside the registered range"),
    department: z.string().trim().min(1, "Department is required"),
    programme: z.string().trim().min(1, "Programme is required"),
    academicLevel: z.string().trim().min(1, "Academic level is required"),
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const recoverSchema = z.object({ email });
export type RecoverInput = z.infer<typeof recoverSchema>;

export const activateSchema = z
  .object({
    token: z.string().min(1, "Activation token is required"),
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ActivateInput = z.infer<typeof activateSchema>;

// Strong password policy aligned with the backend password validators
// (minimum 12 characters, not a common/purely-numeric password).
const strongPassword = password
  .min(12, "Password must be at least 12 characters")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a digit")
  .regex(/[^a-zA-Z0-9]/, "Password must contain a symbol");

export const setupAdminSchema = z
  .object({
    fullName: z.string().min(1, "Full name is required").trim().max(255),
    email,
    password: strongPassword,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type SetupAdminInput = z.infer<typeof setupAdminSchema>;

export const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  academicLevel: z.string().min(1, "Select an academic level"),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const opportunitySchema = z.object({
  title: z.string().min(3, "Title is required"),
  description: z.string().min(10, "Add a description"),
  location: z.string().min(1, "Location is required"),
  sector: z.string().min(1, "Sector is required"),
  positions: z.coerce.number().int().min(1, "At least one position"),
});
export type OpportunityInput = z.infer<typeof opportunitySchema>;

export const applicationSchema = z.object({
  coverLetter: z.string().min(20, "Please write at least 20 characters"),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

export const reportSchema = z.object({
  placementId: z
    .string()
    .regex(/^[1-9]\d*$/, "Enter the numeric placement ID"),
  title: z.string().min(3, "Title is required"),
  period: z.string().min(1, "Period is required"),
  content: z.string().min(20, "Please write at least 20 characters"),
});
export type ReportInput = z.infer<typeof reportSchema>;
