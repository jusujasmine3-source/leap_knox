"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PortalFrame } from "@/components/layout/PortalFrame";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { FormField } from "@/components/ui/Input";
import { useToast } from "@/components/providers/ToastProvider";
import { Spinner } from "@/components/ui/Feedback";
import { api } from "@/lib/api/client";
import type { OrganizationProfile } from "@/lib/types/models";

export default function OrganizationProfile() {
  const { user } = useAuth();
  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [org, setOrg] = useState<OrganizationProfile | null>(null);
  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [location, setLocation] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [description, setDescription] = useState("");

  const orgId = user && user.role === "organization" ? user.organizationProfileId : null;

  useEffect(() => {
    if (orgId) {
      api.organizations.get(orgId).then((o) => {
        setOrg(o);
        setName(o.name);
        setSector(o.sector);
        setLocation(o.location);
        setContactName(o.contactName);
        setContactEmail(o.contactEmail);
        setContactPhone(o.contactPhone);
        setDescription(o.description);
      });
    }
  }, [orgId]);

  if (!user || user.role !== "organization") return <Spinner label="Loading your portal…" />;

  const onSave = async () => {
    if (!orgId) return;
    setIsSaving(true);
    try {
      await api.organizations.update(orgId, {
        name,
        sector,
        location,
        contactName,
        contactEmail,
        contactPhone,
        description,
      });
      toast.success("Organization profile updated successfully.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!org) return <Spinner label="Loading organization profile…" />;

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
            <FormField label="Organization Name" required>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField label="Sector" required>
              <Input
                id="sector"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
              />
            </FormField>
            <FormField label="Location" required>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </FormField>
            <FormField label="Contact Name" required>
              <Input
                id="contactName"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </FormField>
            <FormField label="Contact Email" required>
              <Input
                id="contactEmail"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </FormField>
            <FormField label="Contact Phone">
              <Input
                id="contactPhone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </FormField>
            <FormField label="Description">
              <Textarea id="description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </FormField>
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={onSave}
                loading={isSaving}
                disabled={!name || !sector || !location}
              >
                Save Changes
              </Button>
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
