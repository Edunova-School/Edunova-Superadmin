<<<<<<< HEAD

import { Menu, Bell } from "lucide-react";
=======
// import React from "react";
import { Menu, Search, Bell } from "lucide-react";
>>>>>>> origin/main
import { Link } from "react-router-dom";
import { notificationsList } from "../data/mockData.js";

export default function Topbar({ onMenuClick }) {
  const unread = notificationsList.filter((n) => !n.read).length;
<<<<<<< HEAD
  const today = new Date();

  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="sticky top-0 z-30 bg-[#14263F] w-full">
      <div className="flex items-center justify-between px-4 md:px-6 lg:px-6 py-4">

        {/* Left: Menu and welcome */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="text-white/70 lg:hidden hover:text-white transition-colors"
            aria-label="Open menu"
          >
            <Menu size={24} strokeWidth={1.75} />
          </button>

          <div>
            <div className="flex items-baseline gap-1.5">
              <p className="font-sans text-white/70 text-sm">
                Welcome,
              </p>

              <p className="font-serif font-semibold text-white text-sm md:text-lg leading-none">
                Superadmin
              </p>
            </div>

            <p className="font-mono text-white/60 text-xs mt-1">
              {formattedDate}
            </p>
          </div>
        </div>

        {/* Right: Notifications and profile */}
        <div className="flex items-center gap-2 md:gap-3">

          <Link
            to="/notifications"
            className="relative p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={20} strokeWidth={1.75} />

            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B8901F] ring-2 ring-[#14263F]" />
            )}
          </Link>

          <div className="h-7 w-px bg-white/20 mx-1" />

          <Link
            to="/settings"
            className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-white/10 transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center">
              <span className="font-serif font-semibold text-white text-xs">
                SA
              </span>
            </div>

            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-white leading-none">
                Superadmin
              </p>

              <p className="text-[11px] text-white/50 mt-1">
                superadmin@edunova.edu.ng
              </p>
            </div>
          </Link>

=======

  return (
    <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur border-b border-black/[0.06]">
      <div className="flex items-center gap-4 px-5 md:px-8 h-16">
        <button
          onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-black/50 hover:bg-black/5"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <div className="flex-1 max-w-sm relative hidden sm:block">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/30" />
          <input
            type="text"
            placeholder="Search applicants, applications, admins…"
            className="w-full bg-black/[0.03] border border-transparent focus:border-black/10 focus:bg-white rounded-full pl-9 pr-4 py-2 text-sm placeholder:text-black/30 transition-colors"
          />
        </div>

        <div className="flex-1 sm:hidden" />

        <div className="flex items-center gap-2 ml-auto">
          <Link
            to="/notifications"
            className="relative w-9 h-9 rounded-full flex items-center justify-center text-black/50 hover:bg-black/5 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={17} strokeWidth={1.6} />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-gold ring-2 ring-canvas" />
            )}
          </Link>

          <div className="w-px h-6 bg-black/10 mx-1" />

          <Link to="/settings" className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full hover:bg-black/5 transition-colors">
            <div className="w-8 h-8 rounded-full bg-navy-900 flex items-center justify-center">
              <span className="font-serif font-semibold text-white text-xs">SA</span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-medium text-black leading-none">Superadmin</p>
              <p className="text-[11px] text-black/35 mt-0.5">superadmin@edunova.edu.ng</p>
            </div>
          </Link>
>>>>>>> origin/main
        </div>
      </div>
    </header>
  );
}
