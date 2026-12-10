"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { registerSchema, type RegisterInput } from "@/lib/validation/schemas";
import { useAuth, portalPath } from "@/lib/auth/AuthContext";
import { useToast } from "@/components/providers/ToastProvider";
import { ApiError, API_MODE } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/Input";

const LEVELS = ["Level 3", "Level 4", "Level 5", "Level 6"];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      studentNumber: "",
      department: "",
      programme: "",
      academicLevel: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    setServerError(null);
    try {
      const user = await registerUser(data);
      if (API_MODE === "http") {
        toast.success("Registration submitted. Your coordinator must approve the account before sign-in.");
        router.push("/login");
        return;
      }
      toast.success("Account created. Welcome to Digital LEAP.");
      router.push(portalPath(user.role));
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Unable to create account.";
      setServerError(message);
      toast.error(message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-text">Student registration</h1>
      <p className="mt-1 text-sm text-text-muted">
        Create your student account to apply for internships.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 flex flex-col gap-4"
        noValidate
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="First name"
            htmlFor="firstName"
            error={errors.firstName?.message}
            required
          >
            <Input id="firstName" {...register("firstName")} />
          </FormField>
          <FormField
            label="Last name"
            htmlFor="lastName"
            error={errors.lastName?.message}
            required
          >
            <Input id="lastName" {...register("lastName")} />
          </FormField>
        </div>

        <FormField
          label="Email"
          htmlFor="email"
          error={errors.email?.message}
          required
        >
          <Input id="email" type="email" {...register("email")} />
        </FormField>

        <FormField
          label="Student number"
          htmlFor="studentNumber"
          error={errors.studentNumber?.message}
          required
        >
          <Input
            id="studentNumber"
            inputMode="numeric"
            placeholder="905000000"
            {...register("studentNumber")}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Department"
            htmlFor="department"
            error={errors.department?.message}
            required
          >
            <Input id="department" {...register("department")} />
          </FormField>
          <FormField
            label="Programme"
            htmlFor="programme"
            error={errors.programme?.message}
            required
          >
            <Input id="programme" {...register("programme")} />
          </FormField>
        </div>

        <FormField
          label="Academic level"
          htmlFor="academicLevel"
          error={errors.academicLevel?.message}
          required
        >
          <Select id="academicLevel" {...register("academicLevel")}>
            <option value="">Select academic level</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="Password"
            htmlFor="password"
            error={errors.password?.message}
            required
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
          </FormField>
          <FormField
            label="Confirm password"
            htmlFor="confirmPassword"
            error={errors.confirmPassword?.message}
            required
          >
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
          </FormField>
        </div>

        {serverError && (
          <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
            {serverError}
          </p>
        )}

        <Button type="submit" loading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-sm text-text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}