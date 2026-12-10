"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { recoverSchema, type RecoverInput } from "@/lib/validation/schemas";
import { api, ApiError } from "@/lib/api/client";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Input";

export default function RecoverPage() {
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecoverInput>({
    resolver: zodResolver(recoverSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: RecoverInput) => {
    try {
      await api.auth.requestPasswordReset(data.email);
      setSent(true);
      toast.success("If the account exists, a reset link has been sent.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Request failed.");
    }
  };

  if (sent) {
    return (
      <div>
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success">
          <CheckCircle2 size={24} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-text">Check your inbox</h1>
        <p className="mt-2 text-sm text-text-muted">
          If an account exists for that email, you will receive a password reset
          link shortly. For this demo, no email is actually sent.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-text">Forgot password</h1>
      <p className="mt-1 text-sm text-text-muted">
        Enter your email and we&apos;ll send a reset link.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 flex flex-col gap-4"
        noValidate
      >
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </FormField>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-sm text-text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}