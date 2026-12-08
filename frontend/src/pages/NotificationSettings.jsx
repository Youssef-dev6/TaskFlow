
import { useEffect, useState } from "react";
import { Bell, Mail, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import api from "../services/api";

const notificationTypes = [
  {
    key: "task_assigned",
    title: "Task Assigned",
    description: "Receive an email when a task is assigned to you.",
  },
  {
    key: "new_comment",
    title: "New Comment",
    description: "Receive an email when someone comments on your task.",
  },
  {
    key: "task_status_changed",
    title: "Task Status Changed",
    description: "Receive an email when the status of a task changes.",
  },
  {
    key: "project_added",
    title: "Project Added",
    description: "Receive an email when you are added to a project.",
  },
  {
    key: "collaborator_added",
    title: "Collaborator Added",
    description: "Receive an email when you are added as a collaborator.",
  },
];

const defaultSettings = {
  task_assigned: true,
  new_comment: true,
  task_status_changed: true,
  project_added: true,
  collaborator_added: true,
};

function NotificationSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Get notification settings from Laravel
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/email-settings");

        setSettings({
          ...defaultSettings,
          ...response.data.email_notifications,
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Failed to load notification settings."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // Update one setting
  const handleToggle = async (key) => {
    if (saving) return;

    const previousValue = settings[key];
    const newValue = !previousValue;

    setSaving(key);
    setError("");
    setSuccess("");

    // Optimistic update
    setSettings((prev) => ({
      ...prev,
      [key]: newValue,
    }));

    try {
      const response = await api.put("/email-settings", {
        [key]: newValue,
      });

      setSettings({
        ...defaultSettings,
        ...response.data.email_notifications,
      });

      setSuccess("Your notification settings have been saved.");
    } catch (err) {
      // Restore previous value if request fails
      setSettings((prev) => ({
        ...prev,
        [key]: previousValue,
      }));

      setError(
        err.response?.data?.message ||
        "Failed to update notification settings."
      );
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" size={30} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div>
        <div className="mb-2 flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-600 dark:bg-violet-500/10">
            <Bell size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Notification Settings
            </h1>

            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage the email notifications you receive.
            </p>
          </div>
        </div>
      </div>

      {/* Information */}
      <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-500/20 dark:bg-violet-500/5">
        <Mail className="mt-0.5 shrink-0 text-violet-600" size={20} />

        <p className="text-sm text-gray-700 dark:text-gray-300">
          These settings control email notifications only.
          Your in-app notifications will continue to work
          even when you turn off an email notification.
        </p>
      </div>

      {/* Success Message */}
      {success && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-500/10 dark:text-green-400">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Settings */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="border-b border-gray-200 p-5 dark:border-gray-700">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Email Notifications
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Turn each notification on or off individually.
          </p>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {notificationTypes.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 p-5"
            >
              <div className="min-w-0">
                <h3 className="font-medium text-gray-900 dark:text-white">
                  {item.title}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {item.description}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                aria-label={`Toggle ${item.title}`}
                disabled={saving !== null}
                onClick={() => handleToggle(item.key)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  settings[item.key]
                    ? "bg-violet-600"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    settings[item.key]
                      ? "translate-x-6"
                      : "translate-x-1"
                  }`}
                />

                {saving === item.key && (
                  <span className="absolute -right-6">
                    <Loader2
                      size={15}
                      className="animate-spin text-violet-600"
                    />
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-gray-400">
        Your preferences are saved automatically.
      </p>
    </div>
  );
}

export default NotificationSettings;
