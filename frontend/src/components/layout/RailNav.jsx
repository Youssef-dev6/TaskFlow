
import { NavLink } from "react-router-dom";
import {
  Box,
  LayoutGrid,
  User,
  LogOut,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const L = ({ to, icon: I, label }) => (
  <NavLink
    to={to}
    end
    title={label}
    aria-label={label}
    className={({ isActive }) =>
      `grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-all duration-200 ${
        isActive
          ? "bg-[#33363d] text-white shadow-md"
          : "text-gray-400 hover:bg-white/10 hover:text-white"
      }`
    }
  >
    <I size={20} strokeWidth={2} />
  </NavLink>
);

export default function RailNav() {
  const { logout, user } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[66px] shrink-0 flex-col items-center bg-ink px-2 py-6">

      {/* Logo */}
      <div className="mb-10 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-600 text-white">
        <Box size={22} strokeWidth={2} />
      </div>

      {/* Navigation */}
      <nav className="flex w-full flex-1 flex-col items-center gap-4">
        <L
          to={isAdmin ? "/admin" : "/"}
          icon={LayoutGrid}
          label="Dashboard"
        />

        {isAdmin && (
          <L
            to="/admin/users"
            icon={Users}
            label="Members"
          />
        )}

        <L
          to="/profile"
          icon={User}
          label="Profile"
        />
      </nav>

      {/* Logout */}
      <button
        type="button"
        onClick={logout}
        title="Logout"
        aria-label="Logout"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-gray-400 transition hover:bg-red-500/15 hover:text-red-400"
      >
        <LogOut size={20} strokeWidth={2} />
      </button>

    </aside>
  );
}
