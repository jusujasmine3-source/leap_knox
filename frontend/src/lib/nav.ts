import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  ClipboardCheck,
  FileBarChart,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldCheck,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types/models";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  student: [
    { label: "Dashboard", href: "/student", icon: LayoutDashboard },
    { label: "Opportunities", href: "/student/opportunities", icon: Briefcase },
    { label: "My Applications", href: "/student/applications", icon: FileText },
    { label: "Placements", href: "/student/placements", icon: MapPin },
    { label: "Supervision", href: "/student/supervision", icon: ClipboardCheck },
    { label: "Reports", href: "/student/reports", icon: FileBarChart },
    { label: "Assessments", href: "/student/assessments", icon: Award },
    { label: "Attendance", href: "/student/attendance", icon: Activity },
    { label: "My Profile", href: "/student/profile", icon: User },
  ],
  coordinator: [
    { label: "Dashboard", href: "/coordinator", icon: LayoutDashboard },
    { label: "Students", href: "/coordinator/students", icon: GraduationCap },
    { label: "Account Approvals", href: "/coordinator/account-approvals", icon: ShieldCheck },
    { label: "Applications", href: "/coordinator/applications", icon: FileText },
    { label: "Opportunities", href: "/coordinator/opportunities", icon: Briefcase },
    { label: "Placements", href: "/coordinator/placements", icon: MapPin },
    { label: "Organizations", href: "/coordinator/organizations", icon: Building2 },
    { label: "Supervision", href: "/coordinator/supervision", icon: ClipboardCheck },
    { label: "Reports", href: "/coordinator/reports", icon: FileBarChart },
  ],
  supervisor: [
    { label: "Dashboard", href: "/supervisor", icon: LayoutDashboard },
    { label: "My Students", href: "/supervisor/students", icon: GraduationCap },
    { label: "Attendance", href: "/supervisor/attendance", icon: ClipboardCheck },
    { label: "Visits", href: "/supervisor/visits", icon: MapPin },
    { label: "Reports", href: "/supervisor/reports", icon: FileBarChart },
    { label: "Assessments", href: "/supervisor/assessments", icon: Award },
  ],
  organization: [
    { label: "Dashboard", href: "/organization", icon: LayoutDashboard },
    { label: "Opportunities", href: "/organization/opportunities", icon: Briefcase },
    { label: "Applications", href: "/organization/applications", icon: FileText },
    { label: "Interns", href: "/organization/interns", icon: Users },
    { label: "Organization Profile", href: "/organization/profile", icon: Building2 },
  ],
  admin: [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Roles & Permissions", href: "/admin/roles", icon: ShieldCheck },
    { label: "Departments", href: "/admin/departments", icon: Building },
    { label: "Programmes", href: "/admin/programmes", icon: BookOpen },
    { label: "Organizations", href: "/admin/organizations", icon: Building2 },
    { label: "Settings", href: "/admin/settings", icon: Settings },
    { label: "Activity", href: "/admin/activity", icon: Activity },
  ],
};