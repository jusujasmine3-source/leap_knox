"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users, Building, GraduationCap, AlertTriangle } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Input";

export default function CoordinatorEntryPage() {
  const router = useRouter();
  const toast = useToast();
  const { login, logout } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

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

      if (user.role !== "coordinator") {
        await logout();
        setServerError("This portal is for LEAP Coordinators only. Please use the appropriate portal for your role.");
        toast.error("Invalid role for this portal.");
        return;
      }

      toast.success(`Welcome back, ${user.firstName}.`);
      router.push("/coordinator");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0 || err.status >= 500) {
          setConnectionError("Unable to connect to the server. Please check your connection and try again.");
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError("Unable to sign in.");
      }
      toast.error("Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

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
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-500 mb-3 mx-auto">
                <Users size={24} aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold text-text">LEAP Coordinator Sign In</h1>
              <p className="mt-2 text-sm text-text-muted">
                Sign in with your provisioned coordinator credentials to access your department workspace.
              </p>
            </div>

            {connectionError && (
              <div className="mb-6 rounded-lg bg-warning/10 border border-warning/20 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-warning">Service Unavailable</p>
                    <p className="mt-1 text-sm text-text-muted">{connectionError}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <FormField
                label="Email"
                htmlFor="email"
                error={errors.email}
                required
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="coordinator@limkokwing.edu.sl"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={submitting}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="password"
                error={errors.password}
                required
              >
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    disabled={submitting}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute inset-y-0 right-0 px-3"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={submitting}
                  >
                    {showPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
                  </Button>
                </div>
              </FormField>

              {serverError && (
                <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                  {serverError}
                </div>
              )}

              <Button type="submit" loading={submitting} className="w-full" disabled={submitting}>
                Sign In
              </Button>
            </form>

            <div className="mt-6 text-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-text hover:bg-background transition-colors"
              >
                <GraduationCap size={18} aria-hidden="true" />
                Back to Portals
              </Link>
            </div>

            <div className="mt-6 p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-text-muted text-center">
                <strong className="text-text">Note:</strong> Coordinator accounts are provisioned by the LEAP Administrator.
                There is no public coordinator registration. Contact your administrator if you need access.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-surface/50 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm text-text-muted">
            Digital LEAP — Limkokwing University of Creative Technology, Sierra Leone
          </p>
        </div>
      </footer>
    </div>
  );
}