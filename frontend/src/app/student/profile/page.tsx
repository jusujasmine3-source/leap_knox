"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/ui/Input";
import { useToast } from "@/components/providers/ToastProvider";
import { Spinner } from "@/components/ui/Feedback";
import { api } from "@/lib/api/client";

export default function StudentProfile() {
  const { user } = useAuth();
  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [level, setLevel] = useState(user?.role === "student" ? user.academicLevel ?? "" : "");

  const onSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await api.students.updateProfile(user.id, {
        fullName,
        phone,
        academicLevel: level,
      });
      toast.success("Profile updated successfully.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!user || user.role !== "student") return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="student">
      <div className="space-y-6">
        <PageHeader
          title="My Profile"
          description="Manage your personal information and student details."
        />

        <Card>
          <CardHeader title="Personal Information" />
          <CardBody className="space-y-4">
            <FormField label="Full Name" required>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </FormField>
            <FormField label="Email" required>
              <Input id="email" value={user.email} readOnly />
            </FormField>
            <FormField label="Student Number">
              <Input id="studentNumber" value={user.studentNumber || ""} readOnly />
            </FormField>
            <FormField label="Phone">
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+232 76 000 000"
              />
            </FormField>
            <FormField label="Level" required>
              <Input
                id="level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="e.g. Level 4"
              />
            </FormField>
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={onSave}
                loading={isSaving}
                disabled={!fullName.trim() || !level}
              >
                Save Changes
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Account Details" />
          <CardBody className="space-y-2">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Role</span>
              <span className="text-sm font-medium text-text">Student</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Department</span>
              <span className="text-sm text-text">
                {user.department || "Not provided"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Programme</span>
              <span className="text-sm text-text">
                {user.programme || "Not provided"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-text-muted">Account Status</span>
              <span className="text-xs font-medium text-text">
                {user.accountStatus ?? "Unknown"}
              </span>
            </div>
          </CardBody>
        </Card>
      </div>
    </PortalFrame>
  );
}