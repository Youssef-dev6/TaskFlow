
import { useEffect, useState } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  MessageCircle,
  ListPlus,
  ChartLine,
  Filter,
  Users,
  Download,
  FileText,
  ClipboardList,
  RotateCcw,
} from "lucide-react";

import api from "../../services/api";

export default function AdminActivity() {
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [userId, setUserId] = useState("all");
  const [taskId, setTaskId] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const [stats, setStats] = useState({
    total: 0,
    comments: 0,
    tasks_created: 0,
    progress_updates: 0,
  });

  async function loadActivities(
    page = 1,
    selectedType = type,
    searchText = search,
    selectedUser = userId,
    selectedTask = taskId
  ) {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/activities", {
        params: {
          page,
          type: selectedType,
          search: searchText.trim() || undefined,
          user_id:
            selectedUser !== "all" ? selectedUser : undefined,
          task_id:
            selectedTask !== "all" ? selectedTask : undefined,
        },
      });

      const paginator = response.data.activities;

      setStats(
        response.data.stats || {
          total: 0,
          comments: 0,
          tasks_created: 0,
          progress_updates: 0,
        }
      );

      setUsers(response.data.users || []);
      setTasks(response.data.tasks || []);
      setActivities(paginator?.data || []);
      setCurrentPage(paginator?.current_page || 1);
      setLastPage(paginator?.last_page || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load activities."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivities(1, "all", "", "all", "all");
  }, []);

  function handleSearchChange(value) {
    setSearch(value);
    loadActivities(1, type, value, userId, taskId);
  }

  function handleTypeChange(value) {
    setType(value);
    loadActivities(1, value, search, userId, taskId);
  }

  function handleUserChange(value) {
    setUserId(value);
    loadActivities(1, type, search, value, taskId);
  }

  function handleTaskChange(value) {
    setTaskId(value);
    loadActivities(1, type, search, userId, value);
  }

  function resetFilters() {
    setSearch("");
    setType("all");
    setUserId("all");
    setTaskId("all");

    loadActivities(1, "all", "", "all", "all");
  }

  async function handleExportCsv() {
    setExporting(true);
    setError("");

    try {
      const response = await api.get("/activities/export", {
        params: {
          type,
          search: search.trim() || undefined,
          user_id: userId !== "all" ? userId : undefined,
          task_id: taskId !== "all" ? taskId : undefined,
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.setAttribute(
        "download",
        `taskflow-activity-logs-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`
      );

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        "Failed to export activity logs. Please try again."
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleExportPdf() {
    setExportingPdf(true);
    setError("");

    try {
      const response = await api.get("/activities/export/pdf", {
        params: {
          type,
          search: search.trim() || undefined,
          user_id: userId !== "all" ? userId : undefined,
          task_id: taskId !== "all" ? taskId : undefined,
        },
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.setAttribute(
        "download",
        `taskflow-activity-report-${new Date()
          .toISOString()
          .slice(0, 10)}.pdf`
      );

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF EXPORT ERROR:", err);
      console.error("PDF STATUS:", err.response?.status);
      console.error("PDF RESPONSE:", err.response?.data);

      setError(
        `PDF Error: ${err.response?.status || "Unknown"} - Check browser console and Laravel terminal.`
      );
    } finally {
      setExportingPdf(false);
    }
  }

  function formatDate(date) {
    if (!date) return "";
    return new Date(date).toLocaleString();
  }

  function getActionStyle(action) {
    const styles = {
      task_created:
        "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",

      task_updated:
        "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",

      status_changed:
        "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",

      task_deleted:
        "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",

      task_restored:
        "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",

      task_permanently_deleted:
        "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",

      comment_added:
        "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",

      comment_deleted:
        "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",

      collaborator_added:
        "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",

      collaborator_removed:
        "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",

      progress_updated:
        "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    };

    return (
      styles[action] ||
      "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200"
    );
  }

  const selectedTaskTitle =
    tasks.find((task) => String(task.id) === String(taskId))
      ?.title;

  const selectedUserName = users.find(
    (user) => String(user.id) === String(userId)
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white">
            <Activity className="text-violet-500" size={25} />
            Activity Logs
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Monitor all actions performed across your tasks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || loading || exportingPdf}
            className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf || loading || exporting}
            className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={16} />
            {exportingPdf ? "Generating PDF..." : "Export PDF"}
          </button>

          <button
            type="button"
            onClick={() => loadActivities(currentPage)}
            disabled={loading || exporting || exportingPdf}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#1e2028]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Total Activities
            </p>
            <div className="rounded-xl bg-violet-100 p-3 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
              <Activity size={20} />
            </div>
          </div>
          <h3 className="mt-4 text-3xl font-bold text-gray-800 dark:text-white">
            {stats.total}
          </h3>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#1e2028]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Comments
            </p>
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <MessageCircle size={20} />
            </div>
          </div>
          <h3 className="mt-4 text-3xl font-bold text-gray-800 dark:text-white">
            {stats.comments}
          </h3>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#1e2028]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Tasks Created
            </p>
            <div className="rounded-xl bg-green-100 p-3 text-green-600 dark:bg-green-500/15 dark:text-green-300">
              <ListPlus size={20} />
            </div>
          </div>
          <h3 className="mt-4 text-3xl font-bold text-gray-800 dark:text-white">
            {stats.tasks_created}
          </h3>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#1e2028]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Progress Updates
            </p>
            <div className="rounded-xl bg-orange-100 p-3 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300">
              <ChartLine size={20} />
            </div>
          </div>
          <h3 className="mt-4 text-3xl font-bold text-gray-800 dark:text-white">
            {stats.progress_updates}
          </h3>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">

        {/* SEARCH */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by user, task or activity..."
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
          />
        </div>

        {/* ACTIVITY TYPE */}
        <div className="relative">
          <Filter
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <select
            value={type}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
          >
            <option value="all">All Activities</option>
            <option value="tasks_created">Tasks Created</option>
            <option value="tasks_updated">Tasks Updated</option>
            <option value="comments">Comments</option>
            <option value="collaborators">Collaborators</option>
            <option value="progress_updates">Progress Updates</option>
            <option value="status_changes">Status Changes</option>
          </select>
        </div>

        {/* USER FILTER */}
        <div className="relative">
          <Users
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <select
            value={userId}
            onChange={(e) => handleUserChange(e.target.value)}
            className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
          >
            <option value="all">All Users</option>

            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {[user.name, user.last_name]
                  .filter(Boolean)
                  .join(" ")}
              </option>
            ))}
          </select>
        </div>

        {/* TASK FILTER */}
        <div className="relative">
          <ClipboardList
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <select
            value={taskId}
            onChange={(e) => handleTaskChange(e.target.value)}
            className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
          >
            <option value="all">All Tasks</option>

            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                #{task.id} - {task.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* RESET FILTERS */}
      {(search || type !== "all" || userId !== "all" || taskId !== "all") && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={resetFilters}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-violet-400 hover:text-violet-600 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:text-violet-400"
          >
            <RotateCcw size={14} />
            Reset Filters
          </button>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* ACTIVITIES */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-[#1e2028]">

        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 px-5 py-4 dark:border-gray-700 sm:flex-row sm:items-center">
          <h2 className="font-semibold text-gray-800 dark:text-white">
            Recent Activities
          </h2>

          <span className="text-xs text-gray-400">
            {type === "all"
              ? "All activity types"
              : type.replaceAll("_", " ")}

            {userId !== "all" &&
              ` • ${
                selectedUserName
                  ? [selectedUserName.name, selectedUserName.last_name]
                      .filter(Boolean)
                      .join(" ")
                  : "Selected user"
              }`}

            {taskId !== "all" &&
              ` • Task: ${selectedTaskTitle || `#${taskId}`}`}
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">
            Loading activities...
          </div>
        ) : activities.length === 0 ? (
          <div className="py-12 text-center">
            <Activity
              size={35}
              className="mx-auto mb-3 text-gray-300"
            />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No activities found.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {activities.map((item) => {
              const userName = [
                item.user?.name,
                item.user?.last_name,
              ]
                .filter(Boolean)
                .join(" ") || "Unknown User";

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-5 transition hover:bg-gray-50 dark:hover:bg-[#252830] sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                      <Activity size={18} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${getActionStyle(item.action)}`}
                        >
                          {item.action?.replaceAll("_", " ")}
                        </span>

                        <span className="text-xs text-gray-400">
                          {formatDate(item.created_at)}
                        </span>
                      </div>

                      <p className="mt-2 break-words text-sm font-medium text-gray-800 dark:text-gray-200">
                        {item.description}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        By: {userName}
                      </p>

                      {item.todo?.title && (
                        <p className="mt-1 text-xs text-violet-600 dark:text-violet-400">
                          Task: {item.todo.title}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* PAGINATION */}
        {!loading && lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-700">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => loadActivities(currentPage - 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
            >
              Previous
            </button>

            <span className="text-xs text-gray-500 dark:text-gray-400">
              Page {currentPage} of {lastPage}
            </span>

            <button
              type="button"
              disabled={currentPage >= lastPage}
              onClick={() => loadActivities(currentPage + 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
