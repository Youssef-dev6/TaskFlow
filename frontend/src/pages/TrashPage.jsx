
import { useEffect, useState } from "react";
import {
  Trash2,
  RotateCcw,
  Loader2,
  FileText,
  Folder,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";

function TrashPage() {
  const [activeTab, setActiveTab] = useState("tasks");
  const [tasks, setTasks] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null);

  async function fetchTrash() {
    setLoading(true);
    setError("");

    try {
      const [tasksResponse, listsResponse] = await Promise.all([
        api.get("/todos/trash"),
        api.get("/lists/trash"),
      ]);

      setTasks(tasksResponse.data.todos ?? tasksResponse.data.data ?? []);
      setLists(listsResponse.data.data ?? listsResponse.data.lists ?? []);
    } catch (err) {
      console.log("Trash loading error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Failed to load trash.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTrash();
  }, []);

  async function restoreItem(type, id) {
    setActionId(`${type}-${id}`);

    try {
      await api.post(`/${type}/${id}/restore`);

      if (type === "todos") {
        setTasks((previous) => previous.filter((item) => item.id !== id));
      } else {
        setLists((previous) => previous.filter((item) => item.id !== id));
      }
    } catch (err) {
      console.log("Restore error:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to restore item.");
    } finally {
      setActionId(null);
    }
  }

  async function deletePermanently(type, id) {
    const confirmed = window.confirm(
      "Are you sure? This item will be permanently deleted."
    );

    if (!confirmed) return;

    setActionId(`${type}-${id}`);

    try {
      await api.delete(`/${type}/${id}/force`);

      if (type === "todos") {
        setTasks((previous) => previous.filter((item) => item.id !== id));
      } else {
        setLists((previous) => previous.filter((item) => item.id !== id));
      }
    } catch (err) {
      console.log("Permanent delete error:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to delete item.");
    } finally {
      setActionId(null);
    }
  }

  const items = activeTab === "tasks" ? tasks : lists;
  const currentType = activeTab === "tasks" ? "todos" : "lists";

  const cardClass =
    "rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-[#2c2f36] dark:bg-[#1c1e22]";

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Trash
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Restore deleted items or permanently remove them.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 overflow-x-auto border-b border-gray-200 dark:border-[#2c2f36]">
        <button
          onClick={() => setActiveTab("tasks")}
          className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "tasks"
              ? "border-violet-600 text-violet-600 dark:text-violet-400"
              : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          <FileText size={17} />
          Deleted Tasks ({tasks.length})
        </button>

        <button
          onClick={() => setActiveTab("lists")}
          className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "lists"
              ? "border-violet-600 text-violet-600 dark:text-violet-400"
              : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
          }`}
        >
          <Folder size={17} />
          Deleted Lists ({lists.length})
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            onClick={fetchTrash}
            className="ml-auto font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-500 dark:text-gray-400">
          <Loader2 className="animate-spin" size={20} />
          Loading trash...
        </div>
      ) : items.length === 0 ? (
        /* Empty State */
        <div className={`${cardClass} border-dashed py-16 text-center`}>
          <Trash2
            className="mx-auto mb-3 text-gray-300 dark:text-gray-600"
            size={38}
          />
          <h3 className="font-semibold text-gray-800 dark:text-gray-100">
            Trash is empty
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            No deleted {activeTab} found.
          </p>
        </div>
      ) : (
        /* Deleted Items */
        <div className="space-y-3">
          {items.map((item) => {
            const busy = actionId === `${currentType}-${item.id}`;

            return (
              <div
                key={item.id}
                className={`${cardClass} flex flex-wrap items-center justify-between gap-4 p-4`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gray-100 text-gray-500 dark:bg-[#292c32] dark:text-gray-300">
                    {activeTab === "tasks" ? (
                      <FileText size={19} />
                    ) : (
                      <Folder size={19} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-gray-800 dark:text-gray-100">
                      {item.title || item.name || "Untitled"}
                    </h3>

                    <p className="mt-1 truncate text-sm text-gray-500 dark:text-gray-400">
                      {activeTab === "tasks"
                        ? item.description || "No description"
                        : "Deleted project list"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => restoreItem(currentType, item.id)}
                    disabled={busy}
                    className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-600 transition hover:bg-violet-100 disabled:opacity-50 dark:bg-violet-500/10 dark:text-violet-400 dark:hover:bg-violet-500/20"
                  >
                    <RotateCcw size={15} />
                    Restore
                  </button>

                  <button
                    onClick={() => deletePermanently(currentType, item.id)}
                    disabled={busy}
                    className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                  {busy && (
                    <Loader2
                      size={16}
                      className="animate-spin text-gray-400"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TrashPage;
