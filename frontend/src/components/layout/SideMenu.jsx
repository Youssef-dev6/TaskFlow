
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Trash2,
  User,
  Sun,
  Moon,
  FolderKanban,
  Activity,
} from "lucide-react";

export default function SideMenu({ isAdmin, isMobile = false }) {
  const [dark, setDark] = useState(
    () => localStorage.getItem("theme") === "dark"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const navClass = ({ isActive }) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
      isActive
        ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
        : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
    }`;

  return (
    <aside
      className={`flex h-full min-h-0 flex-col overflow-hidden border-r border-gray-100 bg-white px-5 py-7 transition-colors dark:border-gray-800 dark:bg-[#1c1e22] ${
        isMobile ? "w-full flex-1" : "w-[230px]"
      }`}
    >
      {/* Fixed Logo */}
      <h2 className="mb-10 shrink-0 text-xl font-bold text-gray-900 dark:text-white">
        TaskFlow<span className="text-violet-600">.</span>
      </h2>

      {/* Fixed Menu Label */}
      <p className="mb-3 shrink-0 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Menu
      </p>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {isAdmin ? (
          <>
            <NavLink to="/admin" end className={navClass}>
              <LayoutDashboard size={18} />
              Admin Dashboard
            </NavLink>

            <NavLink to="/admin/users" className={navClass}>
              <Users size={18} />
              All Members
            </NavLink>

            <NavLink to="/admin/projects" className={navClass}>
              <FolderKanban size={18} />
              Projects
            </NavLink>

            <NavLink to="/admin/activity" className={navClass}>
              <Activity size={18} />
              Activity Logs
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/" end className={navClass}>
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>

            <NavLink to="/projects" className={navClass}>
              <FolderKanban size={18} />
              Projects
            </NavLink>

            <NavLink to="/trash" className={navClass}>
              <Trash2 size={18} />
              Trash
            </NavLink>
          </>
        )}

        <NavLink to="/profile" className={navClass}>
          <User size={18} />
          Profile
        </NavLink>
      </nav>

      {/* Fixed Dark Mode */}
      <div className="mt-8 shrink-0 border-t border-gray-100 pt-5 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setDark((current) => !current)}
          className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
        >
          <span className="flex items-center gap-3">
            {dark ? <Moon size={18} /> : <Sun size={18} />}
            {dark ? "Dark Mode" : "Light Mode"}
          </span>

          <span
            className={`relative h-6 w-11 rounded-full transition ${
              dark ? "bg-violet-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
                dark ? "left-6" : "left-1"
              }`}
            />
          </span>
        </button>
      </div>
    </aside>
  );
}
