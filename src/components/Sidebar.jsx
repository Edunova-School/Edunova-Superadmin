<<<<<<< HEAD

import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { logout } from "../lib/api";
=======
// import React from "react";
import { NavLink } from "react-router-dom";
>>>>>>> origin/main
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  FileCheck2,
  Wallet,
  GraduationCap,
  Bell,
  BarChart3,
  ShieldCheck,
  KeyRound,
  History,
  Landmark,
  Building2,
  BookOpen,
  CalendarRange,
  SlidersHorizontal,
  CreditCard,
  MessageSquareText,
  FileClock,
  Monitor,
  Siren,
<<<<<<< HEAD
  LogOut,
  Settings as SettingsIcon,
} from "lucide-react";

import logo from "../assets/EDUNOVA VERTICAL.webp";

=======
  Settings as SettingsIcon,
} from "lucide-react";

>>>>>>> origin/main
const NAV = [
  {
    section: null,
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/applicants", label: "Applicants", icon: Users },
      { to: "/applications", label: "Applications", icon: ClipboardList },
      { to: "/documents", label: "Documents", icon: FileCheck2 },
      { to: "/payments", label: "Payments", icon: Wallet },
      { to: "/admissions", label: "Admissions", icon: GraduationCap },
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    section: "Administration",
    items: [
      { to: "/administration/admins", label: "Admins", icon: ShieldCheck },
      { to: "/administration/roles", label: "Roles & Permissions", icon: KeyRound },
      { to: "/administration/activity-logs", label: "Activity Logs", icon: History },
    ],
  },
  {
    section: "System",
    items: [
      { to: "/system/faculties", label: "Faculties", icon: Landmark },
      { to: "/system/departments", label: "Departments", icon: Building2 },
      { to: "/system/programmes", label: "Programmes", icon: BookOpen },
      { to: "/system/course-policy", label: "Course Policy", icon: BookOpen },
      { to: "/system/course-catalogue", label: "Course Catalogue", icon: BookOpen },
      { to: "/system/academic-sessions", label: "Academic Sessions", icon: CalendarRange },
      { to: "/system/application-settings", label: "Application Settings", icon: SlidersHorizontal },
      { to: "/system/program-changes", label: "Program Change Request", icon: MessageSquareText },
      { to: "/system/payment-settings", label: "Payment Settings", icon: CreditCard },
      { to: "/system/notification-settings", label: "Notification Settings", icon: MessageSquareText },
    ],
  },
  {
    section: "Security",
    items: [
      { to: "/security/account-management", label: "Account Management", icon: Siren },
      { to: "/security/audit-logs", label: "Audit Logs", icon: FileClock },
      { to: "/security/login-sessions", label: "Login Sessions", icon: Monitor },
      { to: "/security/security-events", label: "Security Events", icon: Siren },
<<<<<<< HEAD
=======

>>>>>>> origin/main
    ],
  },
];

export default function Sidebar({ open, onNavigate }) {
<<<<<<< HEAD
const navigate = useNavigate();
const [confirmingLogout, setConfirmingLogout] = useState(false)

  // const [loggingOut, setLoggingOut] = useState(false)

const handleLogout = async () => {
  try {
    await logout();
    setConfirmingLogout(false);
    navigate("/login", { replace: true });
  } catch (error) {
    console.error("Logout failed:", error);
  }
};
  return (
    <aside
      className={`fixed lg:sticky top-0 z-40 h-screen w-[268px] shrink-0 bg-white text-black flex flex-col shadow-2xl transition-transform duration-300 ${
=======
  return (
    <aside
      className={`fixed lg:sticky top-0 z-40 h-screen w-[268px] shrink-0 bg-navy-950 text-white flex flex-col transition-transform duration-300 ${
>>>>>>> origin/main
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}
    >
      {/* Brand */}
<<<<<<< HEAD
      <div className="flex items-center justify-center px-6 py-6 border-b border-black/5">
        <div className="w-fit h-fit bg-white">
          <img
            src={logo}
            alt="EduNova"
            className="block w-auto h-20"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {NAV.map((group, i) => (
          <div
            key={group.section || "root"}
            className={i > 0 ? "mt-5 pt-5 border-t border-black/5" : ""}
          >
            {group.section && (
              <p className="px-3 mb-2 font-mono text-[10px] tracking-[0.2em] uppercase text-black/35">
                {group.section}
              </p>
            )}

=======
      <div className="px-6 pt-7 pb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold/15 border border-gold/30 flex items-center justify-center">
            <span className="font-serif font-semibold text-gold text-sm">E</span>
          </div>
          <div>
            <p className="font-serif font-semibold text-white text-[0.95rem] leading-none">EduNova</p>
            <p className="font-mono text-[10px] tracking-[0.12em] text-white/35 mt-1 uppercase">Superadmin</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 pb-6">
        {NAV.map((group, i) => (
          <div key={group.section || "root"} className={i > 0 ? "mt-6 pt-6 border-t border-white/[0.07]" : ""}>
            {group.section && (
              <p className="px-3 mb-2 font-mono text-[10px] tracking-[0.12em] text-white/30 uppercase">
                {group.section}
              </p>
            )}
>>>>>>> origin/main
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
<<<<<<< HEAD
                      `relative flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors duration-200 ${
                        isActive
                          ? "bg-[#14263F] text-white font-medium"
                          : "text-black/65 hover:bg-[#14263F]/5 hover:text-[#14263F]"
=======
                      `group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 ${
                        isActive
                          ? "bg-white/[0.08] text-white"
                          : "text-white/55 hover:text-white hover:bg-white/[0.04]"
>>>>>>> origin/main
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
<<<<<<< HEAD
                        {isActive && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#B8901F] rounded-r-full" />
                        )}

                        <item.icon
                          size={18}
                          strokeWidth={1.75}
                          className={
                            isActive ? "text-white" : "text-black/40"
                          }
                        />

=======
                        <span
                          className={`absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-full transition-opacity duration-150 ${
                            isActive ? "bg-gold opacity-100" : "opacity-0"
                          }`}
                        />
                        <item.icon size={16} strokeWidth={1.6} className={isActive ? "text-gold" : "text-white/35"} />
>>>>>>> origin/main
                        {item.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

<<<<<<< HEAD
      {/* Settings */}
      <div className="px-3 pb-3 pt-2 border-t border-black/5">
=======
      <div className="px-4 pb-5 pt-4 border-t border-white/[0.07]">
>>>>>>> origin/main
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
<<<<<<< HEAD
            `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors duration-200 ${
              isActive
                ? "bg-[#14263F] text-white font-medium"
                : "text-black/65 hover:bg-[#14263F]/5 hover:text-[#14263F]"
            }`
          }
        >
          <SettingsIcon
            size={18}
            strokeWidth={1.75}
            className="text-black/40"
          />
          Settings
        </NavLink>
      </div>
<div className="px-3 pb-3 pt-2 border-t border-black/5">
  {!confirmingLogout ? (
    <button
      onClick={() => setConfirmingLogout(true)}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-red-500 hover:bg-red-50 transition-colors duration-200"
    >
      <LogOut size={18} strokeWidth={1.75} />
      Log Out
    </button>
  ) : (
    <div className="px-4 py-3 rounded-lg bg-red-50 flex flex-col gap-2.5">
      <p className="text-xs text-black/60">
        Are you sure you want to log out?
      </p>

      <div className="flex gap-2">
        <button
          onClick={handleLogout}
          className="flex-1 bg-red-500 text-white text-xs font-medium py-2 rounded-md hover:bg-red-600 transition-colors"
        >
          Yes, Log Out
        </button>

        <button
          onClick={() => setConfirmingLogout(false)}
          className="flex-1 bg-white text-black/60 text-xs font-medium py-2 rounded-md border border-black/10 hover:bg-black/5 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )}
</div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-black/5">
        <p className="font-mono text-[10px] text-black/30 tracking-wide">
          © 2026 EduNova University
        </p>
      </div>
=======
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 ${
              isActive ? "bg-white/[0.08] text-white" : "text-white/55 hover:text-white hover:bg-white/[0.04]"
            }`
          }
        >
          <SettingsIcon size={16} strokeWidth={1.6} className="text-white/35" />
          Settings
        </NavLink>
      </div>
>>>>>>> origin/main
    </aside>
  );
}
