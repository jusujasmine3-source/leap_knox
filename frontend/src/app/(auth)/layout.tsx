import Link from "next/link";
import { GraduationCap, ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-500/40"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-primary-700/50"
          aria-hidden
        />
        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <GraduationCap size={22} />
          </span>
          <span className="text-lg font-semibold">Digital LEAP</span>
        </Link>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight">
            Internship Management, reimagined for Limkokwing University.
          </h2>
          <p className="mt-4 text-white/80">
            A single, secure platform connecting students, coordinators,
            academic supervisors, host organizations and administrators.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/90">
            {[
              "Centralized applications & placements",
              "Transparent supervision & assessment",
              "Role-based access for every stakeholder",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-white/70" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          Limkokwing University of Creative Technology · Sierra Leone
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-background px-6 py-10">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-8 flex items-center gap-2 text-primary lg:hidden"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <GraduationCap size={20} />
            </span>
            <span className="text-base font-semibold text-text">Digital LEAP</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}