"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Building, GraduationCap, AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";

export default function AdminEntryPage() {
  const router = useRouter();

  const [status, setStatus] = useState<"loading" | "setup" | "login" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const checkSetupStatus = async () => {
      try {
        const result = await api.auth.setupStatus();
        if (cancelled) return;

        if (result.adminExists === false) {
          setStatus("setup");
        } else {
          setStatus("login");
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof ApiError
          ? err.message
          : "Unable to connect to the server. Please check your connection and try again.";
        setErrorMessage(message);
        setStatus("error");
      }
    };

    checkSetupStatus();

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4 mx-auto">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-text">Checking administrator status…</h2>
          <p className="mt-2 text-sm text-text-muted">Determining whether initial setup is required</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md w-full text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-danger mb-6 mx-auto">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-text mb-2">Unable to Reach Server</h2>
          <p className="text-text-muted mb-6">
            {errorMessage ?? "The backend service is currently unavailable. Please try again later."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => window.location.reload()} className="w-full sm:w-auto">
              <Loader2 className="h-4 w-4 mr-2" aria-hidden="true" />
              Retry
            </Button>
            <Link href="/" className="inline-flex items-center justify-center w-full sm:w-auto rounded-lg border border-border bg-surface px-6 py-3 text-base font-medium text-text hover:bg-background transition-colors">
              <GraduationCap className="h-4 w-4 mr-2" aria-hidden="true" />
              Back to Portals
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === "setup") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <Building className="h-6 w-6 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-tight text-text">Digital LEAP</span>
            </div>
            <Link
              href="/"
              className="text-sm font-medium text-primary hover:underline"
            >
              ← Back to Portals
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="max-w-md w-full">
            <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
              <div className="text-center mb-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3 mx-auto">
                  <ShieldCheck size={24} aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-semibold text-text">Set up LEAP Administrator</h1>
                <p className="mt-2 text-sm text-text-muted">
                  This is the one-time initial setup for Digital LEAP. Create the
                  first LEAP Administrator account with full institutional authority.
                </p>
              </div>

              <AdminSetupForm />
            </div>

            <div className="mt-6 text-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-background transition-colors"
              >
                <GraduationCap size={18} aria-hidden="true" />
                Back to Portals
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (status === "login") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <Building className="h-6 w-6 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-tight text-text">Digital LEAP</span>
            </div>
            <Link
              href="/"
              className="text-sm font-medium text-primary hover:underline"
            >
              ← Back to Portals
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="max-w-md w-full">
            <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
              <div className="text-center mb-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3 mx-auto">
                  <ShieldCheck size={24} aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-semibold text-text">LEAP Administrator Sign In</h1>
                <p className="mt-2 text-sm text-text-muted">
                  Sign in with your administrator credentials to access the institutional management workspace.
                </p>
              </div>

              <AdminLoginForm />

              <div className="mt-6 text-center">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-background transition-colors"
                >
                  <GraduationCap size={18} aria-hidden="true" />
                  Back to Portals
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return null;
}

function AdminSetupForm() {
  const router = useRouter();
  const toast = useToast();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email format";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 12) newErrors.password = "Password must be at least 12 characters";
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setServerError(null);
    setSubmitting(true);

    try {
      await api.auth.provisionInitialAdmin({
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      toast.success("Administrator account created. Signing you in…");

      // The provisioning endpoint doesn't auto-login, so sign in through the
      // shared auth context to establish the portal session state.
      await login({ email: formData.email, password: formData.password });
      toast.success("Welcome to the Digital LEAP administrator portal.");
      router.replace("/admin");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Unable to create administrator account.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-text mb-1">
            Full name <span className="text-danger">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="e.g. Kadi Lansana"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.fullName ? "border-danger focus:border-danger" : "border-border"}`}
            aria-invalid={errors.fullName ? "true" : "false"}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
          />
          {errors.fullName && (
            <p id="fullName-error" className="mt-1 text-sm text-danger">{errors.fullName}</p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-text mb-1">
            Email address <span className="text-danger">*</span>
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="admin@limkokwing.edu.sl"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.email ? "border-danger focus:border-danger" : "border-border"}`}
            aria-invalid={errors.email ? "true" : "false"}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <p id="email-error" className="mt-1 text-sm text-danger">{errors.email}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-text mb-1">
          Password <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••••••"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 pr-10 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.password ? "border-danger focus:border-danger" : "border-border"}`}
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute inset-y-0 right-0 px-3"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
          </Button>
        </div>
        <p id="password-hint" className="mt-1 text-xs text-text-muted">
          At least 12 characters with lowercase, uppercase, a digit and a symbol.
        </p>
        {errors.password && (
          <p id="password-error" className="mt-1 text-sm text-danger">{errors.password}</p>
        )}
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-text mb-1">
          Confirm password <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••••••"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 pr-10 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.confirmPassword ? "border-danger focus:border-danger" : "border-border"}`}
            aria-invalid={errors.confirmPassword ? "true" : "false"}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute inset-y-0 right-0 px-3"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
          >
            {showConfirmPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
          </Button>
        </div>
        {errors.confirmPassword && (
          <p id="confirmPassword-error" className="mt-1 text-sm text-danger">{errors.confirmPassword}</p>
        )}
      </div>

      {serverError && (
        <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {serverError}
        </div>
      )}

      <Button type="submit" loading={submitting} className="w-full" disabled={submitting}>
        Create Administrator Account
      </Button>

      <p className="text-center text-xs text-text-muted">
        Initial administrator setup is only available while no LEAP Administrator account exists.
        Once created, this page is permanently closed.
      </p>
    </form>
  );
}

function AdminLoginForm() {
  const router = useRouter();
  const toast = useToast();
  const { login, logout } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email format";
    if (!formData.password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setServerError(null);
    setSubmitting(true);

    try {
      const user = await login(formData);
      if (user.role !== "admin") {
        await logout();
        setServerError("This portal is for LEAP Administrators only. Please use the appropriate portal for your role.");
        toast.error("Invalid role for this portal.");
        return;
      }
      toast.success(`Welcome back, ${user.firstName}.`);
      router.push("/admin");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Unable to sign in.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-text mb-1">
          Email <span className="text-danger">*</span>
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="admin@limkokwing.edu.sl"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className={`w-full rounded-lg border px-3 py-2 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.email ? "border-danger focus:border-danger" : "border-border"}`}
          aria-invalid={errors.email ? "true" : "false"}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p id="email-error" className="mt-1 text-sm text-danger">{errors.email}</p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-text mb-1">
          Password <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className={`w-full rounded-lg border px-3 py-2 pr-10 text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.password ? "border-danger focus:border-danger" : "border-border"}`}
            aria-invalid={errors.password ? "true" : "false"}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute inset-y-0 right-0 px-3"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
          </Button>
        </div>
        {errors.password && (
          <p id="password-error" className="mt-1 text-sm text-danger">{errors.password}</p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <Link
          href="/recover"
          className="text-sm font-medium text-primary hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      {serverError && (
        <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {serverError}
        </div>
      )}

      <Button type="submit" loading={submitting} className="w-full" disabled={submitting}>
        Sign In
      </Button>
    </form>
  );
}