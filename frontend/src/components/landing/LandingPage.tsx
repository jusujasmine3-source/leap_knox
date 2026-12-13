"use client";

import Link from "next/link";
import { ShieldCheck, Users, GraduationCap, Building, ArrowRight } from "lucide-react";

const portals = [
  {
    id: "admin",
    label: "LEAP Administrator",
    description: "Full institutional authority. Provision coordinators, manage departments, oversee all internship operations, and configure system permissions.",
    icon: ShieldCheck,
    href: "/admin/entry",
    color: "bg-primary/10 text-primary border-primary/20",
    iconColor: "text-primary",
    badge: "Institutional Control",
    badgeColor: "bg-primary/10 text-primary",
  },
  {
    id: "coordinator",
    label: "LEAP Coordinator",
    description: "Department-scoped management. Approve student registrations, review internship applications, assign supervisors, and manage placements within assigned departments.",
    icon: Users,
    href: "/coordinator/entry",
    color: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    iconColor: "text-blue-500",
    badge: "Department Management",
    badgeColor: "bg-blue-500/10 text-blue-500",
  },
  {
    id: "student",
    label: "Student Portal",
    description: "Register for the internship programme, browse opportunities, submit applications, track placements, and submit reports.",
    icon: GraduationCap,
    href: "/student/entry",
    color: "bg-green-500/10 text-green-500 border-green-500/20",
    iconColor: "text-green-500",
    badge: "Internship Access",
    badgeColor: "bg-green-500/10 text-green-500",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/60 sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Building className="h-8 w-8 text-primary" aria-hidden="true" />
            <span className="text-xl font-semibold tracking-tight text-text">Digital LEAP</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="#portals" className="text-sm font-medium text-text-muted hover:text-text transition-colors">
              Access Portals
            </Link>
            <Link href="#about" className="text-sm font-medium text-text-muted hover:text-text transition-colors">
              About
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden py-20 sm:py-32 lg:py-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                </span>
                Limkokwing University of Creative Technology, Sierra Leone
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-text mb-6">
                Digital LEAP Internship Management System
              </h1>
              <p className="text-lg sm:text-xl text-text-muted mb-10 max-w-2xl mx-auto">
                The institutional platform for managing student internships, coordinator workflows, and administrative oversight at Limkokwing University.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/admin/entry"
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <ShieldCheck size={20} aria-hidden="true" />
                  LEAP Administrator Access
                </Link>
                <Link
                  href="/student/entry"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-6 py-3 text-base font-semibold text-text hover:bg-background transition-colors"
                >
                  <GraduationCap size={20} aria-hidden="true" />
                  Student Portal
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="portals" className="py-20 sm:py-28 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-text mb-4">
                Choose Your Access Portal
              </h2>
              <p className="text-lg text-text-muted max-w-2xl mx-auto">
                Select the portal that matches your role. Each portal provides dedicated tools and workflows for your responsibilities.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {portals.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Link
                    key={portal.id}
                    href={portal.href}
                    className={`group relative flex flex-col h-full rounded-xl border p-6 transition-all duration-200 ${portal.color} hover:shadow-lg hover:-translate-y-1`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${portal.iconColor}`}>
                        <Icon size={24} aria-hidden="true" />
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${portal.badgeColor}`}>
                        {portal.badge}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-text mb-3">{portal.label}</h3>
                    <p className="text-text-muted mb-6 flex-1">{portal.description}</p>
                    <div className="flex items-center gap-2 text-sm font-medium text-primary group-hover:gap-3 transition-colors">
                      <span>Enter portal</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="about" className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <h2 className="text-3xl font-bold tracking-tight text-text mb-6">About Digital LEAP</h2>
                <div className="space-y-4 text-text-muted">
                  <p>
                    Digital LEAP (Limkokwing Enhanced Academic Placement) is the official Internship Management System for
                    <strong className="text-text">Limkokwing University of Creative Technology, Sierra Leone</strong>.
                    The system provides a comprehensive digital platform for managing the complete internship lifecycle.
                  </p>
                  <p>
                    The system operates on a three-tier hierarchy ensuring clear accountability and role-based access:
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><strong>LEAP Administrator</strong> — University-level oversight, coordinator provisioning, system configuration, audit trails</li>
                    <li><strong>LEAP Coordinator</strong> — Department-scoped student approval, application review, supervisor assignment, placement management</li>
                    <li><strong>Student</strong> — Registration, opportunity browsing, application submission, placement tracking, report submission</li>
                  </ul>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-text mb-4">Key Features</h3>
                <ul className="space-y-3 text-sm text-text-muted">
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Role-based access control</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Coordinator department scoping</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Student approval workflow</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Internship opportunity management</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Placement & supervision tracking</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Report submission & evaluation</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Comprehensive audit logging</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Secure authentication (HttpOnly cookies)</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-text">
              <Building className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Digital LEAP</span>
            </div>
            <p className="text-sm text-text-muted">
              Limkokwing University of Creative Technology, Sierra Leone
            </p>
            <p className="text-sm text-text-muted">
              Internship Management System &copy; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}