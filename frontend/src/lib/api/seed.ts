/**
 * DEVELOPMENT FIXTURES (NOT A DATABASE)
 * =====================================
 * Clearly fictional demo data used by the in-memory development adapter.
 * This is NOT persistent and NOT production data. It exists only so the
 * frontend and backend can be exercised before a real database is authorised.
 */

import type {
  Admin,
  AnyUser,
  AppNotification,
  Application,
  Assessment,
  Coordinator,
  Department,
  InternshipReport,
  Opportunity,
  Organization,
  OrganizationProfile,
  Placement,
  Programme,
  Student,
  Supervisor,
} from "@/lib/types/models";

export interface SeedData {
  departments: Department[];
  programmes: Programme[];
  users: AnyUser[];
  organizationProfiles: OrganizationProfile[];
  opportunities: Opportunity[];
  applications: Application[];
  placements: Placement[];
  reports: InternshipReport[];
  assessments: Assessment[];
  notifications: AppNotification[];
  /** demo-only credential map: email -> password (never used in production) */
  credentials: Record<string, string>;
}

const now = Date.now();
const iso = (daysAgo: number, hoursAgo = 0) =>
  new Date(now - daysAgo * 864e5 - hoursAgo * 36e5).toISOString();

export function buildSeed(): SeedData {
  const departments: Department[] = [
    { id: "dept-cs", name: "Computer Science", code: "CS" },
    { id: "dept-biz", name: "Business Administration", code: "BA" },
    { id: "dept-design", name: "Design & Creative Arts", code: "DCA" },
    { id: "dept-eng", name: "Engineering", code: "ENG" },
  ];

  const programmes: Programme[] = [
    { id: "prog-cs-ds", department_id: "dept-cs", department_name: "Computer Science", name: "BSc Data Science", code: "BDS", duration_months: 36 },
    { id: "prog-cs-se", department_id: "dept-cs", department_name: "Computer Science", name: "BSc Software Engineering", code: "BSE", duration_months: 36 },
    { id: "prog-biz-mkt", department_id: "dept-biz", department_name: "Business Administration", name: "BBA Marketing", code: "BBM", duration_months: 36 },
    { id: "prog-design-gd", department_id: "dept-design", department_name: "Design & Creative Arts", name: "BA Graphic Design", code: "BGD", duration_months: 36 },
    { id: "prog-eng-civ", department_id: "dept-eng", department_name: "Engineering", name: "BEng Civil Engineering", code: "BCE", duration_months: 48 },
  ];

  const users: AnyUser[] = [
    // Students
    {
      id: "u-stu-1",
      role: "student",
      firstName: "Aminata",
      lastName: "Koroma",
      email: "aminata.koroma@limkokwing.edu.sl",
      phone: "+232 76 000 001",
      avatarColor: "#2563eb",
      active: true,
      createdAt: iso(120),
      studentNumber: "LKS-2023-001",
      departmentId: "dept-cs",
      programmeId: "prog-cs-se",
      level: "Level 4",
      profileCompleted: true,
    } as Student,
    {
      id: "u-stu-2",
      role: "student",
      firstName: "Ibrahim",
      lastName: "Bangura",
      email: "ibrahim.bangura@limkokwing.edu.sl",
      phone: "+232 76 000 002",
      avatarColor: "#0891b2",
      active: true,
      createdAt: iso(110),
      studentNumber: "LKS-2023-002",
      departmentId: "dept-biz",
      programmeId: "prog-biz-mkt",
      level: "Level 4",
      profileCompleted: true,
    } as Student,
    {
      id: "u-stu-3",
      role: "student",
      firstName: "Fatmata",
      lastName: "Sesay",
      email: "fatmata.sesay@limkokwing.edu.sl",
      phone: "+232 76 000 003",
      avatarColor: "#7c3aed",
      active: true,
      createdAt: iso(95),
      studentNumber: "LKS-2023-003",
      departmentId: "dept-design",
      programmeId: "prog-design-gd",
      level: "Level 4",
      profileCompleted: true,
    } as Student,
    {
      id: "u-stu-4",
      role: "student",
      firstName: "Mohamed",
      lastName: "Turay",
      email: "mohamed.turay@limkokwing.edu.sl",
      phone: "+232 76 000 004",
      avatarColor: "#16a34a",
      active: true,
      createdAt: iso(40),
      studentNumber: "LKS-2024-004",
      departmentId: "dept-cs",
      programmeId: "prog-cs-ds",
      level: "Level 3",
      profileCompleted: false,
    } as Student,
    // Coordinator
    {
      id: "u-coord-1",
      role: "coordinator",
      firstName: "Samuel",
      lastName: "Conteh",
      email: "samuel.conteh@limkokwing.edu.sl",
      phone: "+232 76 100 001",
      avatarColor: "#1e3a8a",
      active: true,
      createdAt: iso(400),
      departmentScope: departments.map((d) => d.id),
    } as Coordinator,
    // Supervisors
    {
      id: "u-sup-1",
      role: "supervisor",
      firstName: "Dr. Isatu",
      lastName: "Kargbo",
      email: "isatu.kargbo@limkokwing.edu.sl",
      phone: "+232 76 200 001",
      avatarColor: "#be123c",
      active: true,
      createdAt: iso(380),
      departmentId: "dept-cs",
      specialization: "Software Engineering",
    } as Supervisor,
    {
      id: "u-sup-2",
      role: "supervisor",
      firstName: "Mr. Abdul",
      lastName: "Carew",
      email: "abdul.carew@limkokwing.edu.sl",
      phone: "+232 76 200 002",
      avatarColor: "#b45309",
      active: true,
      createdAt: iso(360),
      departmentId: "dept-design",
      specialization: "Visual Communication",
    } as Supervisor,
    // Organization
    {
      id: "u-org-1",
      role: "organization",
      firstName: "Mariama",
      lastName: "Sesay",
      email: "mariama@freetowntech.sl",
      phone: "+232 76 300 001",
      avatarColor: "#0d9488",
      active: true,
      createdAt: iso(300),
      organizationProfileId: "org-1",
    } as Organization,
    // Admin
    {
      id: "u-admin-1",
      role: "admin",
      firstName: "Dr. Kadi",
      lastName: "Lansana",
      email: "kadi.lansana@limkokwing.edu.sl",
      phone: "+232 76 400 001",
      avatarColor: "#334155",
      active: true,
      createdAt: iso(500),
    } as Admin,
  ] as AnyUser[];

  const organizationProfiles: OrganizationProfile[] = [
    {
      id: "org-1",
      name: "Freetown Tech Hub",
      sector: "Information Technology",
      location: "Freetown, Sierra Leone",
      contactName: "Mariama Sesay",
      contactEmail: "mariama@freetowntech.sl",
      contactPhone: "+232 76 300 001",
      description:
        "A technology innovation hub partnering with the university for software and data internships.",
      active: true,
      createdAt: iso(300),
    },
    {
      id: "org-2",
      name: "Atlantic Creative Studio",
      sector: "Design & Media",
      location: "Freetown, Sierra Leone",
      contactName: "Lamine Diallo",
      contactEmail: "lamine@atlanticcreative.sl",
      contactPhone: "+232 76 300 002",
      description: "Creative studio offering graphic and brand design placements.",
      active: true,
      createdAt: iso(280),
    },
  ];

  const opportunities: Opportunity[] = [
    {
      id: "opp-1",
      organizationProfileId: "org-1",
      organizationName: "Freetown Tech Hub",
      title: "Junior Software Developer Intern",
      description:
        "Work with senior engineers on web and mobile products. Build features, write tests, and participate in code reviews.",
      location: "Freetown",
      sector: "Information Technology",
      positions: 3,
      status: "published",
      deadline: null,
      createdAt: iso(20),
    },
    {
      id: "opp-2",
      organizationProfileId: "org-1",
      organizationName: "Freetown Tech Hub",
      title: "Data Analytics Intern",
      description:
        "Support the analytics team with data cleaning, dashboards, and reporting.",
      location: "Freetown",
      sector: "Information Technology",
      positions: 2,
      status: "published",
      deadline: null,
      createdAt: iso(15),
    },
    {
      id: "opp-3",
      organizationProfileId: "org-2",
      organizationName: "Atlantic Creative Studio",
      title: "Graphic Design Intern",
      description:
        "Assist the design team on branding, layout, and digital campaign assets.",
      location: "Freetown",
      sector: "Design & Media",
      positions: 2,
      status: "published",
      deadline: null,
      createdAt: iso(10),
    },
    {
      id: "opp-4",
      organizationProfileId: "org-2",
      organizationName: "Atlantic Creative Studio",
      title: "Brand Strategy Intern (Draft)",
      description: "Draft opportunity — not yet published.",
      location: "Freetown",
      sector: "Design & Media",
      positions: 1,
      status: "draft",
      deadline: null,
      createdAt: iso(3),
    },
  ];

  const applications: Application[] = [
    {
      id: "app-1",
      studentId: "u-stu-1",
      studentName: "Aminata Koroma",
      studentNumber: "LKS-2023-001",
      opportunityId: "opp-1",
      opportunityTitle: "Junior Software Developer Intern",
      organizationProfileId: "org-1",
      organizationName: "Freetown Tech Hub",
      status: "approved",
      coverLetter:
        "I am a Level 4 Software Engineering student eager to apply my skills in a professional setting.",
      submittedAt: iso(18),
      reviewedAt: iso(16),
      reviewerId: "u-coord-1",
      decisionNote: "Strong technical background. Approved for placement.",
    },
    {
      id: "app-2",
      studentId: "u-stu-2",
      studentName: "Ibrahim Bangura",
      studentNumber: "LKS-2023-002",
      opportunityId: "opp-1",
      opportunityTitle: "Junior Software Developer Intern",
      organizationProfileId: "org-1",
      organizationName: "Freetown Tech Hub",
      status: "under_review",
      coverLetter: "Interested in the technical internship to grow my skills.",
      submittedAt: iso(6),
      reviewedAt: null,
      reviewerId: null,
      decisionNote: null,
    },
    {
      id: "app-3",
      studentId: "u-stu-3",
      studentName: "Fatmata Sesay",
      studentNumber: "LKS-2023-003",
      opportunityId: "opp-3",
      opportunityTitle: "Graphic Design Intern",
      organizationProfileId: "org-2",
      organizationName: "Atlantic Creative Studio",
      status: "submitted",
      coverLetter: "I have a strong portfolio in visual design and branding.",
      submittedAt: iso(2),
      reviewedAt: null,
      reviewerId: null,
      decisionNote: null,
    },
  ];

  const placements: Placement[] = [
    {
      id: "plc-1",
      applicationId: "app-1",
      studentId: "u-stu-1",
      studentName: "Aminata Koroma",
      opportunityId: "opp-1",
      opportunityTitle: "Junior Software Developer Intern",
      organizationProfileId: "org-1",
      organizationName: "Freetown Tech Hub",
      supervisorId: "u-sup-1",
      supervisorName: "Dr. Isatu Kargbo",
      status: "active",
      startDate: iso(14),
      endDate: iso(-100),
    },
  ];

  const reports: InternshipReport[] = [
    {
      id: "rep-1",
      placementId: "plc-1",
      studentId: "u-stu-1",
      studentName: "Aminata Koroma",
      title: "Internship Progress Report — Month 1",
      period: "Month 1",
      content:
        "Completed onboarding, set up the development environment, and shipped a small internal tool.",
      documentName: "aminata-month1.pdf",
      status: "submitted",
      submittedAt: iso(5),
      reviewedAt: null,
      supervisorId: null,
      feedback: null,
    },
  ];

  const assessments: Assessment[] = [];

  const notifications: AppNotification[] = [
    {
      id: "ntf-1",
      userId: "u-stu-1",
      type: "placement",
      title: "Placement Confirmed",
      message: "Your placement at Freetown Tech Hub is active.",
      read: false,
      createdAt: iso(13),
      href: "/student/placements",
    },
    {
      id: "ntf-2",
      userId: "u-stu-1",
      type: "report",
      title: "Report Under Review",
      message: "Your Month 1 report is awaiting supervisor review.",
      read: false,
      createdAt: iso(5),
      href: "/student/reports",
    },
    {
      id: "ntf-3",
      userId: "u-coord-1",
      type: "application",
      title: "New Application",
      message: "Ibrahim Bangura applied for Junior Software Developer Intern.",
      read: false,
      createdAt: iso(6),
      href: "/coordinator/applications",
    },
  ];

  const credentials: Record<string, string> = {
    "aminata.koroma@limkokwing.edu.sl": "demo1234",
    "ibrahim.bangura@limkokwing.edu.sl": "demo1234",
    "fatmata.sesay@limkokwing.edu.sl": "demo1234",
    "mohamed.turay@limkokwing.edu.sl": "demo1234",
    "samuel.conteh@limkokwing.edu.sl": "demo1234",
    "isatu.kargbo@limkokwing.edu.sl": "demo1234",
    "abdul.carew@limkokwing.edu.sl": "demo1234",
    "mariama@freetowntech.sl": "demo1234",
    "kadi.lansana@limkokwing.edu.sl": "demo1234",
  };

  return {
    departments,
    programmes,
    users,
    organizationProfiles,
    opportunities,
    applications,
    placements,
    reports,
    assessments,
    notifications,
    credentials,
  };
}