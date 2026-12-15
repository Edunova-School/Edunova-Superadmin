
import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { logout } from "../lib/api";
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
  LogOut,
  Settings as SettingsIcon,
} from "lucide-react";

import logo from "../assets/EDUNOVA VERTICAL.webp";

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
    ],
  },
];

export default function Sidebar({ open, onNavigate }) {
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
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}
    >
      {/* Brand */}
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

            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors duration-200 ${
                        isActive
                          ? "bg-[#14263F] text-white font-medium"
                          : "text-black/65 hover:bg-[#14263F]/5 hover:text-[#14263F]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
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

      {/* Settings */}
      <div className="px-3 pb-3 pt-2 border-t border-black/5">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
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
    </aside>
  );
}
