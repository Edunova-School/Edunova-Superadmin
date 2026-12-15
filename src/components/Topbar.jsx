
import { Menu, Bell } from "lucide-react";
import { Link } from "react-router-dom";
import { notificationsList } from "../data/mockData.js";

export default function Topbar({ onMenuClick }) {
  const unread = notificationsList.filter((n) => !n.read).length;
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

        </div>
      </div>
    </header>
  );
}
