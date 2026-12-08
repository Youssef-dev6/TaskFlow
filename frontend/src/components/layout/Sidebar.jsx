
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  Trash2,
  Bell,
  Settings,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
  Plus,
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar({ onLogout }) {
  const navClass = ({ isActive }) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 transition ${
      isActive
        ? "bg-violet-50 font-semibold text-violet-700"
        : "text-gray-600 hover:bg-gray-50"
    }`;

  return (
    <aside className="flex min-h-screen w-[280px] shrink-0 bg-white">

      {/* Dark Icon Bar */}
      <div className="flex w-[68px] flex-col items-center justify-between bg-[#202127] py-6 text-gray-400">

        <div className="flex flex-col items-center gap-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-xl font-bold text-white">
            T
          </div>

          <NavLink
            to="/"
            title="Dashboard"
            className={({ isActive }) =>
              `rounded-xl p-3 transition ${
                isActive
                  ? "bg-violet-600 text-white"
                  : "hover:bg-[#35363d] hover:text-white"
              }`
            }
          >
            <LayoutDashboard size={21} />
          </NavLink>

          <button
            title="Projects"
            className="rounded-xl p-3 transition hover:bg-[#35363d] hover:text-white"
          >
            <FolderKanban size={21} />
          </button>

          <NavLink
            to="/"
            title="Tasks"
            className="rounded-xl p-3 transition hover:bg-[#35363d] hover:text-white"
          >
            <CheckSquare size={21} />
          </NavLink>

          <button
            title="Team"
            className="rounded-xl p-3 transition hover:bg-[#35363d] hover:text-white"
          >
            <Users size={21} />
          </button>

          <button
            title="Notifications"
            className="rounded-xl p-3 transition hover:bg-[#35363d] hover:text-white"
          >
            <Bell size={21} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-6">
          <button
            title="Settings"
            className="rounded-xl p-3 transition hover:bg-[#35363d] hover:text-white"
          >
            <Settings size={21} />
          </button>

          <button
            onClick={onLogout}
            title="Logout"
            className="rounded-xl p-3 text-red-400 transition hover:bg-red-500/10"
          >
            <LogOut size={21} />
          </button>
        </div>
      </div>

      {/* White Navigation */}
      <div className="flex flex-1 flex-col justify-between border-r border-gray-100 px-5 py-7">

        <div>
          <h2 className="mb-10 text-xl font-bold tracking-tight text-gray-900">
            Task<span className="text-violet-600">Flow</span>
          </h2>

          <button className="mb-9 flex w-full items-center justify-between rounded-xl border border-gray-200 p-3 text-left transition hover:bg-gray-50">
            <div>
              <p className="text-xs text-gray-400">Workspace</p>
              <p className="mt-1 text-sm font-semibold text-gray-800">
                My Team
              </p>
            </div>
            <ChevronDown size={17} className="text-gray-400" />
          </button>

          <nav className="space-y-8 text-sm">

            {/* Menu */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Menu
              </p>

              <NavLink to="/" end className={navClass}>
                <LayoutDashboard size={18} />
                Dashboard
              </NavLink>
            </div>

            {/* Projects */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Projects
                </p>
                <Plus size={16} className="text-gray-400" />
              </div>

              <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                All projects
              </button>
            </div>

            {/* Tasks */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Tasks
              </p>

              <div className="space-y-1">
                <NavLink to="/" end className={navClass}>
                  All tasks
                </NavLink>

                <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                  To do
                </button>

                <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                  In progress
                </button>

                <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                  Completed
                </button>

                <NavLink to="/trash" className={navClass}>
                  <Trash2 size={17} />
                  Trash
                </NavLink>
              </div>
            </div>

            {/* Team */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Team
              </p>

              <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                All members
              </button>

              <button className="w-full rounded-lg px-3 py-2.5 text-left text-gray-600 transition hover:bg-gray-50">
                Add member
              </button>
            </div>
          </nav>
        </div>

        {/* Theme */}
        <div className="rounded-xl bg-gray-100 p-1">
          <div className="flex items-center gap-1">
            <button className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-white py-2 text-xs font-semibold text-gray-800 shadow-sm">
              <Sun size={15} />
              Light
            </button>

            <button className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs text-gray-500">
              <Moon size={15} />
              Dark
            </button>
          </div>
        </div>

      </div>
    </aside>
  );
}

export default Sidebar;
