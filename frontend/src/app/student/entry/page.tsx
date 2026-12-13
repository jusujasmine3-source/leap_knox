"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GraduationCap, Building, AlertTriangle, UserPlus, LogIn } from "lucide-react";
import { registerSchema, type RegisterInput } from "@/lib/validation/schemas";
import { loginSchema, type LoginInput } from "@/lib/validation/schemas";
import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/Input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";

const LEVELS = ["Level 3", "Level 4", "Level 5", "Level 6"];

export default function StudentEntryPage() {
  const router = useRouter();
  const toast = useToast();
  const { login, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<string>("login");
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Login form
  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const [loginServerError, setLoginServerError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form
  const registerForm = useForm<RegisterInput>({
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

  const [registerServerError, setRegisterServerError] = useState<string | null>(null);
  const [registerSubmitting, setRegisterSubmitting] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleLogin = async (data: LoginInput) => {
    setLoginServerError(null);
    setLoginSubmitting(true);

    try {
      const user = await login(data);

      if (user.role !== "student") {
        await logout();
        setLoginServerError("This portal is for students only. Please use the appropriate portal for your role.");
        toast.error("Invalid role for this portal.");
        return;
      }

      if (user.accountStatus !== "approved") {
        await logout();
        const statusMessages: Record<string, string> = {
          pending: "Your account is pending coordinator approval. You will be able to sign in once approved.",
          rejected: "Your account registration was rejected. Please contact your coordinator.",
          suspended: "Your account has been suspended. Please contact your coordinator.",
        };
        const status = user.accountStatus ?? "unknown";
        setLoginServerError(statusMessages[status] ?? "Your account is not active.");
        return;
      }

      toast.success(`Welcome back, ${user.firstName}.`);
      router.push("/student");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0 || err.status >= 500) {
          setConnectionError("Unable to connect to the server. Please check your connection and try again.");
        } else {
          setLoginServerError(err.message);
        }
      } else {
        setLoginServerError("Unable to sign in.");
      }
      toast.error("Sign in failed.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegister = async (data: RegisterInput) => {
    setRegisterServerError(null);
    setRegisterSubmitting(true);

    try {
      await api.auth.register(data);
      toast.success("Registration submitted. Your coordinator must approve the account before sign-in.");
      setActiveTab("login");
      registerForm.reset();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0 || err.status >= 500) {
          setConnectionError("Unable to connect to the server. Please check your connection and try again.");
        } else {
          setRegisterServerError(err.message);
        }
      } else {
        setRegisterServerError("Unable to create account.");
      }
      toast.error("Registration failed.");
    } finally {
      setRegisterSubmitting(false);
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
        <div className="max-w-xl w-full">
          <div className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-muted p-1">
                <TabsTrigger value="login" className="flex items-center justify-center gap-2 px-4 py-2.5">
                  <LogIn size={16} aria-hidden="true" />
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="register" className="flex items-center justify-center gap-2 px-4 py-2.5">
                  <UserPlus size={16} aria-hidden="true" />
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="p-6">
                <div className="text-center mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500 mb-3 mx-auto">
                    <GraduationCap size={24} aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-text">Student Sign In</h2>
                  <p className="mt-1 text-sm text-text-muted">Access your internship portal</p>
                </div>

                {connectionError && (
                  <div className="mb-4 rounded-lg bg-warning/10 border border-warning/20 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-sm text-text-muted">{connectionError}</p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={loginForm.handleSubmit(handleLogin)}
                  className="space-y-4"
                  noValidate
                >
                  <FormField
                    label="Email"
                    htmlFor="email"
                    error={loginForm.formState.errors.email?.message}
                    required
                  >
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="student@limkokwing.edu.sl"
                      {...loginForm.register("email")}
                      disabled={loginSubmitting}
                    />
                  </FormField>

                  <FormField
                    label="Password"
                    htmlFor="password"
                    error={loginForm.formState.errors.password?.message}
                    required
                  >
                    <div className="relative">
                      <Input
                        id="password"
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        {...loginForm.register("password")}
                        disabled={loginSubmitting}
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute inset-y-0 right-0 px-3"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        disabled={loginSubmitting}
                      >
                        {showLoginPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
                      </Button>
                    </div>
                  </FormField>

                  {loginServerError && (
                    <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                      {loginServerError}
                    </div>
                  )}

                  <Button type="submit" loading={loginSubmitting} className="w-full" disabled={loginSubmitting}>
                    Sign In
                  </Button>

                  <div className="flex items-center justify-between">
                    <Link
                      href="/recover"
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="register" className="p-6">
                <div className="text-center mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500 mb-3 mx-auto">
                    <UserPlus size={24} aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-text">Student Registration</h2>
                  <p className="mt-1 text-sm text-text-muted">Create your account to apply for internships</p>
                </div>

                {connectionError && (
                  <div className="mb-4 rounded-lg bg-warning/10 border border-warning/20 p-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-sm text-text-muted">{connectionError}</p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={registerForm.handleSubmit(handleRegister)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      label="First name"
                      htmlFor="firstName"
                      error={registerForm.formState.errors.firstName?.message}
                      required
                    >
                      <Input id="firstName" {...registerForm.register("firstName")} disabled={registerSubmitting} />
                    </FormField>
                    <FormField
                      label="Last name"
                      htmlFor="lastName"
                      error={registerForm.formState.errors.lastName?.message}
                      required
                    >
                      <Input id="lastName" {...registerForm.register("lastName")} disabled={registerSubmitting} />
                    </FormField>
                  </div>

                  <FormField
                    label="Email"
                    htmlFor="email"
                    error={registerForm.formState.errors.email?.message}
                    required
                  >
                    <Input id="email" type="email" {...registerForm.register("email")} disabled={registerSubmitting} />
                  </FormField>

                  <FormField
                    label="Student number"
                    htmlFor="studentNumber"
                    error={registerForm.formState.errors.studentNumber?.message}
                    required
                  >
                    <Input
                      id="studentNumber"
                      inputMode="numeric"
                      placeholder="905000000"
                      {...registerForm.register("studentNumber")}
                      disabled={registerSubmitting}
                    />
                  </FormField>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      label="Department"
                      htmlFor="department"
                      error={registerForm.formState.errors.department?.message}
                      required
                    >
                      <Input id="department" {...registerForm.register("department")} disabled={registerSubmitting} />
                    </FormField>
                    <FormField
                      label="Programme"
                      htmlFor="programme"
                      error={registerForm.formState.errors.programme?.message}
                      required
                    >
                      <Input id="programme" {...registerForm.register("programme")} disabled={registerSubmitting} />
                    </FormField>
                  </div>

                  <FormField
                    label="Academic level"
                    htmlFor="academicLevel"
                    error={registerForm.formState.errors.academicLevel?.message}
                    required
                  >
                    <Select id="academicLevel" {...registerForm.register("academicLevel")} disabled={registerSubmitting}>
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
                      error={registerForm.formState.errors.password?.message}
                      required
                    >
                      <div className="relative">
                        <Input
                          id="password"
                          type={showRegisterPassword ? "text" : "password"}
                          autoComplete="new-password"
                          {...registerForm.register("password")}
                          disabled={registerSubmitting}
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute inset-y-0 right-0 px-3"
                          onClick={() => setShowRegisterPassword((prev) => !prev)}
                          aria-label={showRegisterPassword ? "Hide password" : "Show password"}
                          disabled={registerSubmitting}
                        >
                          {showRegisterPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
                        </Button>
                      </div>
                    </FormField>
                    <FormField
                      label="Confirm password"
                      htmlFor="confirmPassword"
                      error={registerForm.formState.errors.confirmPassword?.message}
                      required
                    >
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          {...registerForm.register("confirmPassword")}
                          disabled={registerSubmitting}
                          className="pr-10"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute inset-y-0 right-0 px-3"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                          disabled={registerSubmitting}
                        >
                          {showConfirmPassword ? <span className="text-text-muted">🙈</span> : <span className="text-text-muted">👁</span>}
                        </Button>
                      </div>
                    </FormField>
                  </div>

                  {registerServerError && (
                    <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                      {registerServerError}
                    </div>
                  )}

                  <Button type="submit" loading={registerSubmitting} className="w-full" disabled={registerSubmitting}>
                    Create Account
                  </Button>

                  <p className="text-center text-xs text-text-muted">
                    Your coordinator must approve your account before you can sign in.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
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