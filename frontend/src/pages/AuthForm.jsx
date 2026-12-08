
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  ListTodo,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.message || "");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setBusy(true);

    try {
      if (isRegister) {
        const response = await register(
          name,
          lastName,
          email,
          password
        );

        navigate("/login", {
          state: {
            message: response.message || "Account created successfully!",
          },
        });
      } else {
        await login(email, password);
        navigate("/");
      }
    } catch (err) {
      const errors = err.response?.data?.errors;

      if (errors) {
        setError(Object.values(errors).flat().join(" "));
      } else {
        setError(
          err.response?.data?.message || "Something went wrong."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-500/10";

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-3 sm:p-5 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1400px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_80px_rgba(30,27,75,0.08)] sm:min-h-[calc(100vh-40px)] lg:grid-cols-2">

        {/* LEFT SIDE */}
        <section className="relative hidden overflow-hidden bg-[#17152e] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-14">

          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-500 shadow-lg shadow-violet-500/30">
              <ListTodo size={24} />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              TaskFlow<span className="text-violet-400">.</span>
            </span>
          </div>

          <div className="relative z-10 my-12 max-w-lg">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-violet-200">
              <Sparkles size={14} />
              Organize your work, simplify your life
            </div>

            <h1 className="text-4xl font-bold leading-[1.2] xl:text-5xl">
              Make every day
              <br />
              <span className="text-violet-400">more productive.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-gray-400">
              Keep your tasks organized, follow your progress, and
              focus on what really matters.
            </p>

            {/* Dashboard preview */}
            <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">My workspace</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Your productivity overview
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  <span className="h-2 w-2 rounded-full bg-yellow-400" />
                  <span className="h-2 w-2 rounded-full bg-green-400" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <Circle size={11} className="text-blue-400" />
                    <span className="text-[10px] text-gray-300">To do</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 w-full rounded bg-white/20" />
                    <div className="h-2 w-3/4 rounded bg-white/10" />
                  </div>
                  <p className="mt-3 text-lg font-bold">04</p>
                </div>

                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <Circle size={11} className="text-amber-400" />
                    <span className="text-[10px] text-gray-300">Working</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 w-full rounded bg-white/20" />
                    <div className="h-2 w-2/3 rounded bg-white/10" />
                  </div>
                  <p className="mt-3 text-lg font-bold">03</p>
                </div>

                <div className="rounded-xl bg-white/[0.06] p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <CheckCircle2 size={11} className="text-green-400" />
                    <span className="text-[10px] text-gray-300">Done</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 w-full rounded bg-white/20" />
                    <div className="h-2 w-3/4 rounded bg-white/10" />
                  </div>
                  <p className="mt-3 text-lg font-bold">12</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-green-500/15 text-green-400">
                  <Check size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium">Stay on track</p>
                  <p className="mt-1 text-[10px] text-gray-400">
                    Small steps lead to big results.
                  </p>
                </div>
                <Sparkles size={16} className="text-violet-300" />
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-gray-500">
            © 2026 TaskFlow. All rights reserved.
          </p>
        </section>

        {/* RIGHT SIDE */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-20">

          <div className="w-full max-w-[440px]">

            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-white">
                <ListTodo size={22} />
              </div>
              <span className="text-xl font-bold text-gray-900">
                TaskFlow<span className="text-violet-600">.</span>
              </span>
            </div>

            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[2px] text-violet-600">
                {isRegister ? "Get started" : "Welcome back"}
              </p>

              <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                {isRegister ? "Create your account" : "Sign in to TaskFlow"}
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                {isRegister
                  ? "Join TaskFlow and start organizing your work today."
                  : "Enter your details to access your workspace."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {isRegister && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      First name
                    </label>
                    <div className="relative">
                      <UserRound
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="First name"
                        className={fieldClass}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Last name
                    </label>
                    <div className="relative">
                      <UserRound
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Last name"
                        className={fieldClass}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={fieldClass}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${fieldClass} pr-12`}
                    required
                    minLength={isRegister ? 8 : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-violet-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {isRegister && (
                  <p className="mt-2 text-xs text-gray-400">
                    Password must contain at least 8 characters.
                  </p>
                )}
              </div>

              {success && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                  {success}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-violet-600/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}

                {!busy && (
                  <ArrowRight
                    size={17}
                    className="transition group-hover:translate-x-1"
                  />
                )}
              </button>

            </form>

            <div className="my-7 flex items-center gap-4">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs text-gray-400">OR</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            <p className="text-center text-sm text-gray-500">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-violet-600 transition hover:text-violet-800"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  Don't have an account?{" "}
                  <Link
                    to="/register"
                    className="font-semibold text-violet-600 transition hover:text-violet-800"
                  >
                    Create account
                  </Link>
                </>
              )}
            </p>

            <p className="mt-10 text-center text-xs text-gray-400">
              Designed & developed by Youssef Aterchane.
            </p>

          </div>
        </section>
      </div>
    </div>
  );
}
