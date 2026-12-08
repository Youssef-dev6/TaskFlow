
import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Users,
  RefreshCw,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  name: "",
  last_name: "",
  email: "",
  password: "",
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function fetchUsers() {
    try {
      setLoading(true);
      const response = await api.get("/admin/users");
      setUsers(response.data.users || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load members.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  function openCreateForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(user) {
    setForm({
      name: user.name || "",
      last_name: user.last_name || "",
      email: user.email || "",
      password: "",
    });

    setEditingId(user.id);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = { ...form };

      if (editingId && !data.password) {
        delete data.password;
      }

      if (editingId) {
        await api.put(`/admin/users/${editingId}`, data);
        setMessage("Member updated successfully.");
      } else {
        await api.post("/admin/users", data);
        setMessage("Member created successfully.");
      }

      closeForm();
      await fetchUsers();
    } catch (err) {
      const errors = err.response?.data?.errors;

      setError(
        errors
          ? Object.values(errors).flat().join(" ")
          : err.response?.data?.message || "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(user) {
    if (!window.confirm(`Are you sure you want to delete ${user.name}?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(`/admin/users/${user.id}`);
      setMessage("Member deleted successfully.");
      await fetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete this member."
      );
    }
  }

  const cardClass =
    "rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-[#2c2f36] dark:bg-[#1c1e22]";

  const inputClass =
    "w-full min-w-0 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-[#363941] dark:bg-[#14161a] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-violet-500 dark:focus:ring-violet-500/10";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

  function roleClass(role) {
    return role === "admin"
      ? "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400"
      : "bg-gray-100 text-gray-600 dark:bg-[#292c32] dark:text-gray-300";
  }

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
            All Members
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage all users in your workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 sm:w-auto sm:py-2.5"
        >
          <Plus size={18} />
          Add Member
        </button>
      </div>

      {/* Success Message */}
      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-400">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
          <p>{message}</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <div className={`${cardClass} min-w-0 p-4 sm:p-6`}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 dark:text-white sm:text-lg">
                {editingId ? "Edit Member" : "Create New Member"}
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {editingId
                  ? "Update this member's information."
                  : "Add a new member to your workspace."}
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#292c32] dark:hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid min-w-0 gap-4 sm:grid-cols-2"
          >
            <div className="min-w-0">
              <label className={labelClass}>First Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="First name"
                required
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className={labelClass}>Last Name</label>
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                placeholder="Last name"
                required
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className={labelClass}>Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Email address"
                required
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className={labelClass}>Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={editingId ? "New password (optional)" : "Password"}
                required={!editingId}
                minLength={8}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="w-full rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-[#363941] dark:text-gray-300 dark:hover:bg-[#292c32] sm:w-auto sm:py-2.5"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Member"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Members Container */}
      <div className={`${cardClass} min-w-0 overflow-hidden`}>
        {/* Members Header */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-4 dark:border-[#2c2f36] sm:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
              <Users size={19} />
            </div>

            <div className="min-w-0">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Members
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Workspace users
              </p>
            </div>

            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-[#292c32] dark:text-gray-300">
              {users.length}
            </span>
          </div>

          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            title="Refresh members"
            aria-label="Refresh members"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-gray-500 transition hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-violet-500/10 dark:hover:text-violet-400"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 p-10">
            <RefreshCw size={24} className="animate-spin text-violet-600" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading members...
            </p>
          </div>
        ) : users.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-400">
              <Users size={26} />
            </div>
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">
              No members found
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Add your first member to get started.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Member Cards */}
            <div className="divide-y divide-gray-100 dark:divide-[#2c2f36] md:hidden">
              {users.map((user) => (
                <div key={user.id} className="space-y-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-100 font-bold uppercase text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
                      {user.name?.[0] || "U"}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {user.name} {user.last_name}
                      </p>

                      <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Mail size={13} className="shrink-0" />
                        <span className="truncate">{user.email}</span>
                      </div>
                    </div>

                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${roleClass(user.role)}`}>
                      {user.role}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-gray-50 pt-3 dark:border-[#2c2f36]">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
                      {user.role === "admin" ? (
                        <ShieldCheck size={14} />
                      ) : (
                        <UserRound size={14} />
                      )}
                      <span>
                        {user.role === "admin" ? "Administrator" : "Member"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(user)}
                        title="Edit member"
                        aria-label={`Edit ${user.name}`}
                        className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-600 transition hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      {user.role !== "admin" && (
                        <button
                          type="button"
                          onClick={() => handleDelete(user)}
                          title="Delete member"
                          aria-label={`Delete ${user.name}`}
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-red-50 px-3 text-xs font-semibold text-red-500 transition hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-[#14161a] dark:text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Member</th>
                    <th className="px-5 py-4 font-semibold">Email</th>
                    <th className="px-5 py-4 font-semibold">Role</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-[#2c2f36]">
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="transition hover:bg-gray-50 dark:hover:bg-[#202329]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 font-semibold uppercase text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
                            {user.name?.[0] || "U"}
                          </div>

                          <span className="font-medium text-gray-800 dark:text-gray-100">
                            {user.name} {user.last_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-500 dark:text-gray-400">
                        {user.email}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${roleClass(user.role)}`}>
                          {user.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => openEditForm(user)}
                            title="Edit member"
                            aria-label={`Edit ${user.name}`}
                            className="text-blue-600 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            <Pencil size={17} />
                          </button>

                          {user.role !== "admin" && (
                            <button
                              type="button"
                              onClick={() => handleDelete(user)}
                              title="Delete member"
                              aria-label={`Delete ${user.name}`}
                              className="text-red-500 transition hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                            >
                              <Trash2 size={17} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
