
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Save,
  X,
  Folder,
  ListTodo,
  AlignLeft,
  Loader2,
  CheckCircle2,
  Flag,
  CalendarDays,
} from "lucide-react";
import api from "../../services/api";

function UpdateTodo({
  todo,
  onTodoUpdated,
  onCancel,
  lists = [],
}) {
  const [title, setTitle] = useState(todo.title || "");
  const [description, setDescription] = useState(
    todo.description || ""
  );
  const [status, setStatus] = useState(
    todo.status || (todo.is_completed ? "done" : "todo")
  );
  const [listId, setListId] = useState(todo.list_id || "");
  const [priority, setPriority] = useState(todo.priority || "medium");
  const [dueDate, setDueDate] = useState(
    todo.due_date ? String(todo.due_date).slice(0, 10) : ""
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await api.put(`/todos/${todo.id}`, {
        title: title.trim(),
        description,
        status,
        list_id: listId || null,
        priority,
        due_date: dueDate || null,
      });

      onTodoUpdated(response.data.todo);
    } catch (error) {
      console.log(
        "Update todo error:",
        error.response?.data || error.message
      );

      setError(
        error.response?.data?.message || "Failed to update task."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100 dark:border-[#353841] dark:bg-[#24262d] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:bg-[#292c34] dark:focus:ring-violet-500/10";

  const labelClass =
    "mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-gray-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-task-title"
        className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-[#353841] dark:bg-[#1c1e22]"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5 dark:border-[#353841] sm:px-7">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <ListTodo size={22} />
            </div>

            <div>
              <h2
                id="edit-task-title"
                className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl"
              >
                Edit Task
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Update your task information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl p-2.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:hover:bg-[#292c34] dark:hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
            <div>
              <label className={labelClass}>
                <ListTodo size={16} className="text-violet-600" />
                Task Title
                <span className="text-red-500">*</span>
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter task title"
                required
                maxLength={255}
                autoFocus
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                <AlignLeft size={16} className="text-violet-600" />
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add details, notes or instructions..."
                rows={4}
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  <Folder size={16} className="text-violet-600" />
                  Select List
                </label>

                <select
                  value={listId}
                  onChange={(e) => setListId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">No List</option>

                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  <CheckCircle2 size={16} className="text-violet-600" />
                  Task Status
                </label>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={inputClass}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            </div>

            {/* PRIORITY AND DUE DATE */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  <Flag size={16} className="text-violet-600" />
                  Priority
                </label>

                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={inputClass}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  <CalendarDays size={16} className="text-violet-600" />
                  Due Date
                </label>

                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
                {error}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 dark:border-[#353841] dark:bg-[#191b20] sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 disabled:opacity-50 dark:border-[#353841] dark:text-gray-300 dark:hover:bg-[#292c34]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || !title.trim()}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export default UpdateTodo;
