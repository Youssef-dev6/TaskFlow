
import { useState } from "react";
import {
  User,
  Mail,
  Lock,
  Save,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function Profile() {
  const { user, setUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || "",
    last_name: user?.last_name || "",
    email: user?.email || "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const data = {
        name: form.name,
        last_name: form.last_name,
        email: form.email,
      };

      if (form.password.trim()) {
        data.password = form.password;
      }

      const response = await api.put("/profile", data);

      setUser(response.data.user);

      setForm({
        name: response.data.user.name,
        last_name: response.data.user.last_name,
        email: response.data.user.email,
        password: "",
      });

      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      const errors = err.response?.data?.errors;

      setError(
        errors
          ? Object.values(errors).flat().join(" ")
          : err.response?.data?.message || "Could not update your profile."
      );
    } finally {
      setLoading(false);
    }
  }

  const cardClass =
    "rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-[#2c2f36] dark:bg-[#1c1e22]";

  const inputClass =
    "w-full min-w-0 rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-[#363941] dark:bg-[#14161a] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-violet-500 dark:focus:ring-violet-500/10";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300";

  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
          My Profile
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage your personal information and account settings.
        </p>
      </div>

      {/* Profile Header */}
      <div className={`${cardClass} flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-6`}>
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-violet-100 text-2xl font-bold uppercase text-violet-700 dark:bg-violet-500/15 dark:text-violet-400 sm:h-20 sm:w-20 sm:text-3xl">
          {user?.name?.[0] || "U"}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg font-bold text-gray-900 dark:text-white sm:text-xl">
            {user?.name} {user?.last_name}
          </h3>

          <p className="mt-1 break-all text-sm text-gray-500 dark:text-gray-400">
            {user?.email}
          </p>

          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold capitalize text-violet-700 dark:bg-violet-500/10 dark:text-violet-400">
            <ShieldCheck size={14} />
            {user?.role || "user"}
          </span>
        </div>

        <div className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-gray-50 text-gray-400 dark:bg-[#292c32] dark:text-gray-500 sm:grid">
          <User size={23} />
        </div>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSubmit}
        className={`${cardClass} min-w-0 space-y-6 p-4 sm:p-6`}
      >
        {/* Form Header */}
        <div>
          <h3 className="font-bold text-gray-900 dark:text-white sm:text-lg">
            Personal Information
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Update your account details.
          </p>
        </div>

        {/* Success Message */}
        {message && (
          <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-400">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Personal Information Fields */}
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="min-w-0">
            <label className={labelClass}>First Name</label>
            <div className="relative">
              <User
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={17}
              />
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="First name"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className={labelClass}>Last Name</label>
            <div className="relative">
              <User
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={17}
              />
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Last name"
              />
            </div>
          </div>

          <div className="min-w-0 sm:col-span-2">
            <label className={labelClass}>Email Address</label>
            <div className="relative">
              <Mail
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={17}
              />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Email address"
              />
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="border-t border-gray-100 pt-5 dark:border-[#2c2f36]">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">
              Change Password
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Leave this field empty if you don't want to change your password.
            </p>
          </div>

          <div className="relative mt-4">
            <Lock
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={17}
            />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              className={`${inputClass} pr-12`}
              placeholder="New password (minimum 8 characters)"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-violet-600 dark:hover:text-violet-400"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Submit */}
        <div className="border-t border-gray-100 pt-5 dark:border-[#2c2f36]">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto sm:w-auto"
          >
            <Save size={17} />
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
