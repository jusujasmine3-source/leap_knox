"use client";

import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Feedback";

export default function OrganizationProfile() {
  const { user } = useAuth();

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;

  return (
    <PortalFrame role="organization">
      <div className="space-y-6">
        <PageHeader
          title="Organization Profile"
          description="Manage your organization's information and contact details."
        />

        <Card>
          <CardHeader title="Organization Details" />
          <CardBody className="space-y-4">
            <div className="rounded-lg border border-border bg-surface p-8 text-center">
              <h3 className="text-lg font-medium text-text">Profile management not available</h3>
              <p className="mt-2 text-sm text-text-muted">
                This feature requires backend support for organization users to manage profiles.
                Please contact your system administrator.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Account Information" />
          <CardBody className="space-y-2">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Organization Type</span>
              <span className="text-sm font-medium text-text">Host Organization</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Contact Person</span>
              <span className="text-sm text-text">{user.firstName} {user.lastName}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-text-muted">Email</span>
              <span className="text-sm text-text">{user.email}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-text-muted">Status</span>
              <span className="text-xs font-medium text-success">Active</span>
            </div>
          </CardBody>
        </Card>
      </div>
    </PortalFrame>
  );
}
