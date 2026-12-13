"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { loginSchema, type LoginInput } from "@/lib/validation/schemas";
import { useAuth, portalPath } from "@/lib/auth/AuthContext";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Feedback";
import { api, ApiError } from "@/lib/api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  // Before showing the sign-in form, confirm whether the initial Lead
  // Administrator has been provisioned. If none exists, first-time setup is
  // required and the public setup page takes precedence over login.
  const { data: setupStatus, isLoading: setupLoading } = useQuery({
    queryKey: ["loginSetupStatus"],
    queryFn: () => api.auth.setupStatus(),
  });

  useEffect(() => {
    if (setupLoading) return;
    if (setupStatus && setupStatus.adminExists === false) {
      router.replace("/setup");
    }
  }, [setupLoading, setupStatus, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (setupLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Preparing sign-in…" />
      </div>
    );
  }

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      const user = await login(data);
      toast.success(`Welcome back, ${user.firstName}.`);
      router.push(portalPath(user.role));
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Unable to sign in.";
      setServerError(message);
      toast.error(message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-text">Sign in</h1>
      <p className="mt-1 text-sm text-text-muted">
        Access your Digital LEAP portal.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 flex flex-col gap-4"
        noValidate
      >
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@limkokwing.edu.sl"
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
        >
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            {...register("password")}
          />
        </FormField>

        {serverError && (
          <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="flex items-center justify-between">
          <Link
            href="/recover"
            className="text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-sm text-text-muted">
        New student?{" "}
        <Link
          href="/register"
          className="font-medium text-primary hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}