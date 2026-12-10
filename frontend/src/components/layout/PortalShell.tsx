"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  GraduationCap,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { portalPath } from "@/lib/auth/AuthContext";
import { NAV_BY_ROLE } from "@/lib/nav";
import { ROLE_LABELS } from "@/lib/types/models";
import { api } from "@/lib/api/client";
import { Avatar } from "@/components/ui/Avatar";
import { relativeTime } from "@/lib/utils/format";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user || !role) return null;
  const nav = NAV_BY_ROLE[role];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform border-r border-border bg-surface transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
            <GraduationCap size={22} />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-text">Digital LEAP</p>
            <p className="text-[10px] text-text-muted">Internship Management</p>
          </div>
          <button
            className="ml-auto text-text-muted lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex flex-col gap-0.5 p-4">
          {nav.map((item) => {
            const active =
              item.href === `/${role}`
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-50 text-primary-600"
                    : "text-text-muted hover:bg-background hover:text-text"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-xl px-3 py-3">
            <Avatar
              firstName={user.firstName}
              lastName={user.lastName}
              color={user.avatarColor ?? "#2563eb"}
              size={40}
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-text">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-text-muted">
                {ROLE_LABELS[role]}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-md lg:px-6">
          <button
            className="text-text-muted lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <NotificationsBell userId={user.id} />
            <ProfileMenu
              firstName={user.firstName}
              lastName={user.lastName}
              color={user.avatarColor ?? "#2563eb"}
              portalBase={portalPath(role)}
              onLogout={handleLogout}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NotificationsBell({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const { data: items = [] } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: () => api.notifications.listForUser(userId),
  });
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-text-muted hover:bg-background"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-danger" />
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-in fade-in zoom-in duration-200">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold text-text">
              Notifications
            </div>
            <div className="max-h-80 overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-text-muted">
                  No notifications
                </p>
              ) : (
                items.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href ?? "#"}
                    onClick={() => setOpen(false)}
                    className="flex gap-3 border-b border-border px-4 py-3 last:border-0 hover:bg-background"
                  >
                    <span
                      className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-primary-500"}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text">{n.title}</p>
                      <p className="text-xs text-text-muted">{n.message}</p>
                      <p className="mt-1 text-[11px] text-text-subtle">
                        {relativeTime(n.createdAt)}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ProfileMenu({
  firstName,
  lastName,
  color,
  portalBase,
  onLogout,
}: {
  firstName: string;
  lastName: string;
  color: string;
  portalBase: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 hover:bg-background"
        aria-label="Open profile menu"
      >
        <Avatar firstName={firstName} lastName={lastName} color={color} />
        <ChevronDown size={16} className="text-text-muted" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-in fade-in zoom-in duration-200">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-medium text-text">
                {firstName} {lastName}
              </p>
            </div>
            <Link
              href={`${portalBase}/profile`}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm text-text hover:bg-background"
            >
              My Profile
            </Link>
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-danger hover:bg-danger-bg"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}