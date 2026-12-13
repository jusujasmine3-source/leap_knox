"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Eye, EyeOff, ShieldCheck, Building, GraduationCap } from "lucide-react";

import { setupAdminSchema, type SetupAdminInput } from "@/lib/validation/schemas";
import { useAuth, portalPath } from "@/lib/auth/AuthContext";
import { api, ApiError } from "@/lib/api/client";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Feedback";

export default function SetupPage() {
  const { login } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [setupLoading, setSetupLoading] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Determine whether the first-time administrator setup is still required.
  // This reads the real backend/database state, never localStorage.
  useEffect(() => {
    let cancelled = false;
    api.auth.setupStatus()
      .then((status) => {
        if (cancelled) return;
        setAdminExists(status.adminExists);
        if (status.adminExists) {
          // Initial administrator already exists: close public setup.
          router.replace("/login");
        }
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        const message =
          reason instanceof ApiError
            ? reason.message
            : "Unable to determine setup status.";
        setSetupError(message);
      })
      .finally(() => {
        if (!cancelled) setSetupLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SetupAdminInput>({
    resolver: zodResolver(setupAdminSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: SetupAdminInput) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await api.auth.provisionInitialAdmin({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
      });

      toast.success("Administrator account created. Signing you in…");

      // Authenticate the newly created administrator immediately and open the
      // administrative dashboard. This does not expose the password.
      await login({ email: data.email, password: data.password });
      toast.success("Welcome to the Digital LEAP administrator portal.");
      router.replace(portalPath("admin"));
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Unable to create administrator account.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (setupLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Checking administrator setup status…" />
      </div>
    );
  }

  // Backend reported that an administrator already exists; setup is closed.
  if (adminExists === true) {
    router.replace("/login");
    return null;
  }
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Building className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight text-text">Digital LEAP</span>
          </div>
          <Link
            href="/login"
            className="text-sm font-medium text-primary hover:underline"
          >
            Already have an account? Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-md w-full">
          <div className="rounded-card border border-border bg-surface p-8 shadow-sm">
            <div className="text-center mb-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3 mx-auto">
                <ShieldCheck size={24} aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold text-text">Set up your administrator account</h1>
              <p className="mt-2 text-sm text-text-muted">
                This is the one-time initial setup for Digital LEAP. Create the
                first Lead Administrator account, which has full authority over
                the system.
              </p>
            </div>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mt-8 flex flex-col gap-5"
              noValidate
            >
              <div className="grid gap-5 md:grid-cols-2">
                <FormField
                  label="Full name"
                  htmlFor="fullName"
                  error={errors.fullName?.message}
                  required
                >
                  <Input
                    id="fullName"
                    autoComplete="name"
                    placeholder="e.g. Kadi Lansana"
                    {...register("fullName")}
                  />
                </FormField>
                <FormField
                  label="Email address"
                  htmlFor="email"
                  error={errors.email?.message}
                  required
                >
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@leap-university.edu"
                    {...register("email")}
                  />
                </FormField>
              </div>

              <FormField
                label="Password"
                htmlFor="password"
                error={errors.password?.message}
                required
                hint="At least 12 characters with lowercase, uppercase, a digit and a symbol."
              >
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    {...register("password")}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute inset-y-0 right-0 px-3"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </div>
              </FormField>

              <FormField
                label="Confirm password"
                htmlFor="confirmPassword"
                error={errors.confirmPassword?.message}
                required
              >
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    {...register("confirmPassword")}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute inset-y-0 right-0 px-3"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </div>
              </FormField>

              {serverError && (
                <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
                  {serverError}
                </p>
              )}

              <Button type="submit" loading={isSubmitting || submitting} className="w-full">
                Create administrator account
              </Button>

              {setupError && (
                <p className="mt-4 rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
                  {setupError}
                </p>
              )}
            </form>

            <p className="mt-8 text-center text-sm text-text-muted">
              Initial administrator setup is only available while no Lead
              Administrator account exists. Once created, this page is
              permanently closed.
            </p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <a
              href="/login"
              className="flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-background"
              aria-label="Go to sign in"
            >
              <GraduationCap size={18} aria-hidden="true" />
              Student sign-in
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}

export function RoleHint() {
  return (
    <div className="flex items-center gap-2 text-xs font-medium text-text-muted">
      <GraduationCap size={14} aria-hidden="true" />
      Lead Administrator &bull; highest system authority
    </div>
  );
}