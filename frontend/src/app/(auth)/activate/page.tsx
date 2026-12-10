"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { activateSchema, type ActivateInput } from "@/lib/validation/schemas";
import { api, ApiError } from "@/lib/api/client";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Input";

export default function ActivatePage() {
  const router = useRouter();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActivateInput>({
    resolver: zodResolver(activateSchema),
    defaultValues: { token: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: ActivateInput) => {
    try {
      await api.auth.activateAccount(data.token);
      toast.success("Account activated. You can now sign in.");
      router.push("/login");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Activation failed.");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-text">Activate account</h1>
      <p className="mt-1 text-sm text-text-muted">
        Enter the token from your activation email and set a password.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 flex flex-col gap-4"
        noValidate
      >
        <FormField
          label="Activation token"
          htmlFor="token"
          error={errors.token?.message}
        >
          <Input id="token" {...register("token")} />
        </FormField>
        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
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
        >
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
        </FormField>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Activate account
        </Button>
      </form>

      <p className="mt-6 text-sm text-text-muted">
        Already activated?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}