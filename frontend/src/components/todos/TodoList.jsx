import { useEffect, useState } from "react";
import {
  Search,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  Circle,
  Clock,
  Folder,
  ListTodo,
  GripVertical,
  Flag,
  CalendarDays,
  Users,
  Activity,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";

import { CSS } from "@dnd-kit/utilities";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
// import AssignedProjects from "./AssignedProjects";
import CreateTodo from "./CreateTodo";
import UpdateTodo from "./UpdateTodo";
import CreateList from "../lists/CreateList";
import TodoAttachments from "./TodoAttachments";
import TodoComments from "./TodoComments";

// ==============================
// STATUS CONFIGURATION
// ==============================

const statusInfo = {
  todo: {
    label: "To Do",
    color:
      "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
    icon: Circle,
    dot: "bg-orange-500",
  },
  in_progress: {
    label: "In Progress",
    color:
      "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300",
    icon: Clock,
    dot: "bg-blue-500",
  },
  done: {
    label: "Done",
    color:
      "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-300",
    icon: CheckCircle2,
    dot: "bg-green-500",
  },
};

// ==============================
// PRIORITY CONFIGURATION
// ==============================

const priorityInfo = {
  low: {
    label: "Low Priority",
    color:
      "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-300",
  },
  medium: {
    label: "Medium Priority",
    color:
      "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
  },
  high: {
    label: "High Priority",
    color:
      "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300",
  },
};

const cardClass =
  "rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-gray-800 dark:bg-[#1c1e22]";

const headingClass = "font-bold text-gray-900 dark:text-white";
const mutedClass = "text-gray-500 dark:text-gray-400";

const gridColumnsClass = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
};

function getStatus(todo) {
  if (todo.status) return todo.status;
  return todo.is_completed ? "done" : "todo";
}

// ==============================
// TASK DRAG PREVIEW
// ==============================

function TaskDragPreview({ todo, lists }) {
  const status = getStatus(todo);
  const info = statusInfo[status] || statusInfo.todo;
  const StatusIcon = info.icon;

  const priority =
    priorityInfo[todo.priority] || priorityInfo.medium;

  const taskList = lists.find(
    (list) => String(list.id) === String(todo.list_id)
  );

  const dueDate = todo.due_date
    ? String(todo.due_date).slice(0, 10)
    : null;

  const isOverdue =
    dueDate &&
    status !== "done" &&
    !todo.is_completed &&
    new Date(`${dueDate}T00:00:00`) <
      new Date(new Date().toDateString());

  const formattedDueDate = dueDate
    ? new Date(`${dueDate}T00:00:00`).toLocaleDateString()
    : null;

  return (
    <div
      className={`${cardClass} w-full min-w-0 p-4 sm:p-5 ring-2 ring-violet-500 shadow-xl`}
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div
          className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${info.color}`}
        >
          <StatusIcon size={15} />
          {info.label}
        </div>

        <GripVertical
          size={18}
          className="shrink-0 text-violet-500"
        />
      </div>

      <h3 className={`break-words text-base sm:text-lg ${headingClass}`}>
        {todo.title}
      </h3>

      <p className={`mt-2 min-h-10 break-words text-sm ${mutedClass}`}>
        {todo.description || "No description"}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${priority.color}`}
        >
          <Flag size={13} />
          {priority.label}
        </span>
      </div>

      {formattedDueDate && (
        <div
          className={`mt-3 flex items-center gap-2 text-xs font-medium ${
            isOverdue
              ? "text-red-500 dark:text-red-400"
              : mutedClass
          }`}
        >
          <CalendarDays size={15} />
          <span>
            {isOverdue ? "Overdue: " : "Due: "}
            {formattedDueDate}
          </span>
        </div>
      )}

      {taskList && (
        <div
          className={`mt-3 flex min-w-0 items-center gap-2 text-xs font-medium ${mutedClass}`}
        >
          <Folder
            size={14}
            className="shrink-0"
            style={{
              color: taskList.color_code || "#8B5CF6",
            }}
          />
          <span className="break-words">{taskList.title}</span>
        </div>
      )}

      {todo.created_at && (
        <p className="mt-5 break-words border-t border-gray-100 pt-3 text-xs text-gray-400 dark:border-gray-700">
          Created: {new Date(todo.created_at).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}

// ==============================
// TODO SUBTASKS
// ==============================

function SubtasksPanel({ todo, onHasSubtasksChange }) {
  const [expanded, setExpanded] = useState(false);
  const [subtasks, setSubtasks] = useState([]);
  const [progress, setProgress] = useState({
    total: 0,
    completed: 0,
    percentage: 0,
  });
  const [loading, setLoading] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [error, setError] = useState("");

  async function loadSubtasks() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/todos/${todo.id}/subtasks`);

      const loadedSubtasks = response.data.subtasks || [];

      setSubtasks(loadedSubtasks);

      onHasSubtasksChange?.(loadedSubtasks.length > 0);

      setProgress(
        response.data.progress || {
          total: loadedSubtasks.length,
          completed: loadedSubtasks.filter(
            (item) => item.is_completed
          ).length,
          percentage:
            loadedSubtasks.length > 0
              ? Math.round(
                  (loadedSubtasks.filter(
                    (item) => item.is_completed
                  ).length /
                    loadedSubtasks.length) *
                    100
                )
              : 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load subtasks"
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleExpanded() {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);

    if (nextExpanded) {
      await loadSubtasks();
    }
  }

  async function addSubtask(e) {
    e.preventDefault();

    const title = newTitle.trim();
    if (!title) return;

    setError("");

    try {
      const response = await api.post(`/todos/${todo.id}/subtasks`, {
        title,
      });

      const newSubtask = response.data.subtask;

      setSubtasks((prev) => [newSubtask, ...prev]);

      onHasSubtasksChange?.(true);

      setProgress(
        response.data.progress || {
          total: subtasks.length + 1,
          completed: progress.completed,
          percentage:
            subtasks.length + 1 > 0
              ? Math.round(
                  (progress.completed / (subtasks.length + 1)) * 100
                )
              : 0,
        }
      );

      setNewTitle("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to add subtask"
      );
    }
  }

  async function toggleSubtask(subtask) {
    const nextCompleted = !subtask.is_completed;

    setSubtasks((prev) =>
      prev.map((item) =>
        item.id === subtask.id
          ? { ...item, is_completed: nextCompleted }
          : item
      )
    );

    try {
      const response = await api.put(
        `/todos/${todo.id}/subtasks/${subtask.id}`,
        { is_completed: nextCompleted }
      );

      if (response.data.subtask) {
        setSubtasks((prev) =>
          prev.map((item) =>
            item.id === subtask.id ? response.data.subtask : item
          )
        );
      }

      if (response.data.progress) {
        setProgress(response.data.progress);
      }
    } catch (err) {
      setSubtasks((prev) =>
        prev.map((item) =>
          item.id === subtask.id
            ? { ...item, is_completed: subtask.is_completed }
            : item
        )
      );

      setError(
        err.response?.data?.message || "Failed to update subtask"
      );
    }
  }

  async function saveSubtaskTitle(subtaskId) {
    const title = editingTitle.trim();

    if (!title) {
      setError("Subtask title cannot be empty");
      return;
    }

    try {
      const response = await api.put(
        `/todos/${todo.id}/subtasks/${subtaskId}`,
        { title }
      );

      setSubtasks((prev) =>
        prev.map((item) =>
          item.id === subtaskId
            ? response.data.subtask || { ...item, title }
            : item
        )
      );

      setEditingId(null);
      setEditingTitle("");
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to edit subtask"
      );
    }
  }

  async function deleteSubtask(subtaskId) {
    try {
      const response = await api.delete(
        `/todos/${todo.id}/subtasks/${subtaskId}`
      );

      const remainingSubtasks = subtasks.filter(
        (item) => item.id !== subtaskId
      );

      setSubtasks(remainingSubtasks);

      onHasSubtasksChange?.(remainingSubtasks.length > 0);

      if (response.data.progress) {
        setProgress(response.data.progress);
      } else {
        const completed = remainingSubtasks.filter(
          (item) => item.is_completed
        ).length;

        setProgress({
          total: remainingSubtasks.length,
          completed,
          percentage:
            remainingSubtasks.length > 0
              ? Math.round(
                  (completed / remainingSubtasks.length) * 100
                )
              : 0,
        });
      }

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete subtask"
      );
    }
  }

  return (
    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">
      <button
        type="button"
        onClick={toggleExpanded}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <ListTodo size={16} className="text-violet-500" />
          Subtasks

          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
            {progress.completed}/{progress.total}
          </span>
        </span>

        <span className="text-xs font-medium text-violet-600 dark:text-violet-300">
          {expanded ? "Hide" : "Show"}
        </span>
      </button>

      {(progress.total > 0 || expanded) && (
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className={mutedClass}>Progress</span>

            <span className="font-semibold text-violet-600 dark:text-violet-300">
              {progress.percentage}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
            <div
              className="h-full rounded-full bg-violet-600 transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, progress.percentage)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-3 space-y-3">
          <form onSubmit={addSubtask} className="flex gap-2">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add a subtask..."
              maxLength={255}
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
            />

            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="flex shrink-0 items-center justify-center rounded-lg bg-violet-600 px-3 text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
              title="Add subtask"
            >
              <Plus size={17} />
            </button>
          </form>

          {loading ? (
            <p className={`py-2 text-center text-xs ${mutedClass}`}>
              Loading subtasks...
            </p>
          ) : subtasks.length === 0 ? (
            <p className={`py-2 text-center text-xs ${mutedClass}`}>
              No subtasks yet. Add your first one above.
            </p>
          ) : (
            <div className="space-y-2">
              {subtasks.map((subtask) => (
                <div
                  key={subtask.id}
                  className="flex min-w-0 items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-2 dark:bg-[#252830]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(subtask.is_completed)}
                    onChange={() => toggleSubtask(subtask)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-violet-600"
                    aria-label={`Complete ${subtask.title}`}
                  />

                  {editingId === subtask.id ? (
                    <input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          saveSubtaskTitle(subtask.id);
                        }

                        if (e.key === "Escape") {
                          setEditingId(null);
                          setEditingTitle("");
                        }
                      }}
                      className="min-w-0 flex-1 rounded border border-violet-300 bg-white px-2 py-1 text-sm text-gray-800 outline-none dark:bg-[#1c1e22] dark:text-white"
                    />
                  ) : (
                    <span
                      className={`min-w-0 flex-1 break-words text-sm ${
                        subtask.is_completed
                          ? "text-gray-400 line-through"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {subtask.title}
                    </span>
                  )}

                  {editingId === subtask.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => saveSubtaskTitle(subtask.id)}
                        className="shrink-0 rounded p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10"
                        title="Save"
                      >
                        <CheckCircle2 size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingTitle("");
                        }}
                        className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                        title="Cancel"
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(subtask.id);
                          setEditingTitle(subtask.title);
                        }}
                        className="shrink-0 rounded p-1 text-gray-400 hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10"
                        title="Edit subtask"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSubtask(subtask.id)}
                        className="shrink-0 rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                        title="Delete subtask"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-500 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}


function ActivityTimeline({ todo }) {
  const [expanded, setExpanded] = useState(false);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  async function loadActivities(page = 1) {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/todos/${todo.id}/activities`,
        {
          params: { page },
        }
      );

      const paginator = response.data.activities;

      setActivities(paginator?.data || []);
      setCurrentPage(paginator?.current_page || 1);
      setLastPage(paginator?.last_page || 1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load activity history."
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleExpanded() {
    const next = !expanded;
    setExpanded(next);

    if (next) {
      await loadActivities(1);
    }
  }

  function getActivityStyle(action) {
    const styles = {
      task_created: {
        label: "Task Created",
        color: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
      },
      task_updated: {
        label: "Task Updated",
        color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
      },
      status_changed: {
        label: "Status Changed",
        color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
      },
      task_deleted: {
        label: "Task Deleted",
        color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
      },
      task_restored: {
        label: "Task Restored",
        color: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
      },
      comment_added: {
        label: "Comment Added",
        color: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
      },
      comment_deleted: {
        label: "Comment Deleted",
        color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
      },
      collaborator_added: {
        label: "Collaborator Added",
        color: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
      },
      collaborator_removed: {
        label: "Collaborator Removed",
        color: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
      },
      progress_updated: {
        label: "Progress Updated",
        color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
      },
    };

    return styles[action] || {
      label: action?.replaceAll("_", " ") || "Activity",
      color: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    };
  }

  function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">
      <button
        type="button"
        onClick={toggleExpanded}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <Activity size={16} className="text-violet-500" />
          Activity History

          {activities.length > 0 && (
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
              {activities.length}
            </span>
          )}
        </span>

        <span className="text-violet-600 dark:text-violet-300">
          {expanded ? (
            <ChevronUp size={17} />
          ) : (
            <ChevronDown size={17} />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              History of actions performed on this task
            </p>

            <button
              type="button"
              onClick={() => loadActivities(1)}
              disabled={loading}
              title="Refresh activities"
              className="rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 disabled:opacity-40 dark:hover:bg-violet-500/10"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>

          {loading ? (
            <p className="py-4 text-center text-xs text-gray-400">
              Loading activities...
            </p>
          ) : error ? (
            <div className="rounded-lg bg-red-50 p-3 text-xs text-red-500 dark:bg-red-500/10 dark:text-red-300">
              {error}
              <button
                type="button"
                onClick={() => loadActivities(1)}
                className="ml-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : activities.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-4 text-center text-xs text-gray-400 dark:bg-[#252830]">
              No activities recorded yet.
            </p>
          ) : (
            <>
              <div className="space-y-3">
                {activities.map((item) => {
                  const style = getActivityStyle(item.action);

                  const userName = item.user
                    ? [
                        item.user.name,
                        item.user.last_name,
                      ]
                        .filter(Boolean)
                        .join(" ")
                    : "Unknown user";

                  return (
                    <div
                      key={item.id}
                      className="relative flex gap-3"
                    >
                      <div className="flex shrink-0 flex-col items-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                          <Activity size={15} />
                        </div>

                        <div className="mt-1 h-full w-px bg-gray-200 dark:bg-gray-700" />
                      </div>

                      <div className="min-w-0 flex-1 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${style.color}`}
                          >
                            {style.label}
                          </span>

                          <span className="text-[11px] text-gray-400">
                            {formatDate(item.created_at)}
                          </span>
                        </div>

                        <p className="mt-2 break-words text-sm font-medium text-gray-700 dark:text-gray-200">
                          {item.description}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          By {userName}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {lastPage > 1 && (
                <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-700">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || loading}
                    onClick={() => loadActivities(currentPage - 1)}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
                  >
                    Previous
                  </button>

                  <span className="text-xs text-gray-400">
                    {currentPage} / {lastPage}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= lastPage || loading}
                    onClick={() => loadActivities(currentPage + 1)}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}


// ==============================
// DRAGGABLE TASK
// ==============================

function DraggableTask({
  todo,
  lists,
  editingTodo,
  setEditingTodo,
  deleteTodo,
  onTodoUpdated,
}) {
  const [taskProgress, setTaskProgress] = useState(
    Math.min(100, Math.max(0, Number(todo.my_progress) || 0))
  );

  const [progressSaving, setProgressSaving] = useState(false);
  const [progressError, setProgressError] = useState("");

  const [hasSubtasks, setHasSubtasks] = useState(
    Array.isArray(todo.subtasks)
      ? todo.subtasks.length > 0
      : Number(todo.subtasks_count || 0) > 0
  );

  useEffect(() => {
    setTaskProgress(
      Math.min(100, Math.max(0, Number(todo.my_progress) || 0))
    );
  }, [todo.id, todo.my_progress]);

  useEffect(() => {
    setHasSubtasks(
      Array.isArray(todo.subtasks)
        ? todo.subtasks.length > 0
        : Number(todo.subtasks_count || 0) > 0
    );
  }, [todo.id, todo.subtasks, todo.subtasks_count]);

  async function saveProgress(value) {
    const newProgress = Math.min(
      100,
      Math.max(0, Number(value) || 0)
    );

    const oldProgress = Number(todo.my_progress) || 0;

    if (newProgress === oldProgress || progressSaving) return;

    setProgressSaving(true);
    setProgressError("");

    try {
      const response = await api.put(
        `/todos/${todo.id}/my-progress`,
        {
          progress: newProgress,
        }
      );

      const savedProgress = Number(
        response.data.progress ??
          response.data.my_progress ??
          response.data.data?.progress ??
          newProgress
      );

      setTaskProgress(savedProgress);

      onTodoUpdated({
        ...todo,
        my_progress: savedProgress,
      });
    } catch (error) {
      setTaskProgress(oldProgress);

      setProgressError(
        error.response?.data?.message ||
          "Failed to update your progress"
      );
    } finally {
      setProgressSaving(false);
    }
  }

  const status = getStatus(todo);
  const info = statusInfo[status] || statusInfo.todo;
  const StatusIcon = info.icon;

  const priority =
    priorityInfo[todo.priority] || priorityInfo.medium;

  const taskList = lists.find(
    (list) => String(list.id) === String(todo.list_id)
  );

  const dueDate = todo.due_date
    ? String(todo.due_date).slice(0, 10)
    : null;

  const isOverdue =
    dueDate &&
    status !== "done" &&
    !todo.is_completed &&
    new Date(`${dueDate}T00:00:00`) <
      new Date(new Date().toDateString());

  const formattedDueDate = dueDate
    ? new Date(`${dueDate}T00:00:00`).toLocaleDateString()
    : null;

  const {
  attributes,
  listeners,
  setNodeRef,
  setActivatorNodeRef,
  transform,
  isDragging,
} = useDraggable({
  id: `task-${todo.id}`,
  data: { todo },
  disabled: editingTodo?.id === todo.id,
});

  // FIX: Do not disable touch gestures on the whole task card.
  // Dragging is handled only by the GripVertical button.
  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0 : 1,
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${cardClass} w-full min-w-0 p-4 sm:p-5`}
    >
      {editingTodo?.id === todo.id ? (
        <UpdateTodo
          todo={todo}
          lists={lists}
          onTodoUpdated={onTodoUpdated}
          onCancel={() => setEditingTodo(null)}
        />
      ) : (
        <>
          <div className="mb-4 flex items-start justify-between gap-2">
            <div
              className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${info.color}`}
            >
              <StatusIcon size={15} />
              {info.label}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
  type="button"
  ref={setActivatorNodeRef}
  {...attributes}
  {...listeners}
  title="Drag task"
  aria-label={`Move ${todo.title}`}
  className="cursor-grab touch-none rounded-lg p-2 text-gray-400 hover:bg-violet-50 hover:text-violet-600 active:cursor-grabbing dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
>
  <GripVertical size={18} />
</button>

              <button
                type="button"
                onClick={() => setEditingTodo(todo)}
                title="Edit"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10"
              >
                <Pencil size={16} />
              </button>

              <button
                type="button"
                onClick={() => deleteTodo(todo.id)}
                title="Move to Trash"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          <h3 className={`break-words text-base sm:text-lg ${headingClass}`}>
            {todo.title}
          </h3>

          <p className={`mt-2 min-h-10 break-words text-sm ${mutedClass}`}>
            {todo.description || "No description"}
          </p>

          {/* SHARING INFORMATION */}
          {(todo.is_shared || (todo.collaborators || []).length > 0) && (
            <div className="mt-3 space-y-2 rounded-xl border border-violet-100 bg-violet-50/70 p-3 dark:border-violet-500/20 dark:bg-violet-500/5">
              {todo.is_shared && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  <Users size={13} />
                  Shared with you
                </div>
              )}

              {todo.user && (
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-semibold">Owner:</span>{" "}
                  {[todo.user.name, todo.user.last_name]
                    .filter(Boolean)
                    .join(" ")}
                </p>
              )}

              {(todo.collaborators || []).length > 0 && (
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-semibold">Collaborators:</span>{" "}
                  {todo.collaborators
                    .map((person) =>
                      [person.name, person.last_name]
                        .filter(Boolean)
                        .join(" ")
                    )
                    .join(", ")}
                </p>
              )}
            </div>
          )}

          {/* SUBTASKS */}
          <SubtasksPanel
  todo={todo}
  onHasSubtasksChange={setHasSubtasks}
/>

<TodoAttachments todo={todo} />

<TodoComments todo={todo} />

<ActivityTimeline todo={todo} />
          {/* INDIVIDUAL TASK PROGRESS */}
          {!hasSubtasks && (
            <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-3 dark:border-violet-500/20 dark:bg-violet-500/5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  My Progress
                </span>

                <span className="text-sm font-bold text-violet-600 dark:text-violet-300">
                  {taskProgress}%
                </span>
              </div>

              <div
                className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
                role="progressbar"
                aria-valuenow={taskProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-violet-600 transition-all duration-300"
                  style={{ width: `${taskProgress}%` }}
                />
              </div>

              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={taskProgress}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  saveProgress(e.currentTarget.value);
                }}
                onPointerCancel={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onChange={(e) =>
                  setTaskProgress(Number(e.target.value))
                }
                onKeyDown={(e) => e.stopPropagation()}
                onKeyUp={(e) => {
                  e.stopPropagation();
                  saveProgress(e.currentTarget.value);
                }}
                disabled={progressSaving}
                className="mt-3 w-full cursor-pointer accent-violet-600 disabled:cursor-wait"
                aria-label="Update my task progress"
              />

              <div className="mt-1 flex items-center justify-between text-xs text-gray-400">
                <span>0%</span>

                <span>
                  {progressSaving
                    ? "Saving..."
                    : "Adjust my progress"}
                </span>

                <span>100%</span>
              </div>

              {progressError && (
                <p className="mt-2 text-xs text-red-500 dark:text-red-400">
                  {progressError}
                </p>
              )}
            </div>
          )}

          {/* PRIORITY */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${priority.color}`}
            >
              <Flag size={13} />
              {priority.label}
            </span>
          </div>

          {/* DUE DATE */}
          {formattedDueDate && (
            <div
              className={`mt-3 flex items-center gap-2 text-xs font-medium ${
                isOverdue
                  ? "text-red-500 dark:text-red-400"
                  : mutedClass
              }`}
            >
              <CalendarDays size={15} />

              <span>
                {isOverdue ? "Overdue: " : "Due: "}
                {formattedDueDate}
              </span>
            </div>
          )}

          {/* TASK LIST */}
          {taskList && (
            <div
              className={`mt-3 flex min-w-0 items-center gap-2 text-xs font-medium ${mutedClass}`}
            >
              <Folder
                size={14}
                className="shrink-0"
                style={{
                  color: taskList.color_code || "#8B5CF6",
                }}
              />

              <span className="break-words">{taskList.title}</span>
            </div>
          )}

          {/* CREATED DATE */}
          {todo.created_at && (
            <p className="mt-5 break-words border-t border-gray-100 pt-3 text-xs text-gray-400 dark:border-gray-700">
              Created: {new Date(todo.created_at).toLocaleDateString()}
            </p>
          )}
        </>
      )}
    </div>
  );
}

// ==============================
// DROPPABLE STATUS COLUMN
// ==============================

function StatusColumn({
  status,
  todos,
  lists,
  editingTodo,
  setEditingTodo,
  deleteTodo,
  onTodoUpdated,
  columns,
}) {
  const info = statusInfo[status];
  const StatusIcon = info.icon;

  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  return (
    <div
      ref={setNodeRef}
      className={`min-w-0 rounded-2xl border p-3 transition-colors sm:p-4 ${
        isOver
          ? "border-violet-400 bg-violet-50/70 dark:border-violet-500 dark:bg-violet-500/10"
          : "border-gray-200 bg-gray-50/70 dark:border-gray-800 dark:bg-[#17191d]"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${info.dot}`}
          />

          <h3
            className={`truncate text-sm font-bold sm:text-base ${headingClass}`}
          >
            {info.label}
          </h3>
        </div>

        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-gray-600 dark:bg-[#252830] dark:text-gray-300">
          {todos.length}
        </span>
      </div>

      <div
        className={`grid min-h-32 ${
          gridColumnsClass[columns] || gridColumnsClass[3]
        } gap-3`}
      >
        {todos.length === 0 ? (
          <div className="col-span-full flex min-h-28 items-center justify-center rounded-xl border border-dashed border-gray-300 px-3 text-center text-xs text-gray-400 dark:border-gray-700">
            Drop a task here
          </div>
        ) : (
          todos.map((todo) => (
            <DraggableTask
              key={todo.id}
              todo={todo}
              lists={lists}
              editingTodo={editingTodo}
              setEditingTodo={setEditingTodo}
              deleteTodo={deleteTodo}
              onTodoUpdated={onTodoUpdated}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ==============================
// MAIN TODO LIST
// ==============================

function TodoList() {
  const { user } = useAuth();

  const [todos, setTodos] = useState([]);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingTodo, setEditingTodo] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showCreateList, setShowCreateList] = useState(false);

  // DRAG OVERLAY STATE
  const [activeTodo, setActiveTodo] = useState(null);
  const [activeTodoWidth, setActiveTodoWidth] = useState(0);

  const [selectedListId, setSelectedListId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [layoutColumns, setLayoutColumns] = useState(3);
  const [pageSize, setPageSize] = useState("12");
  const [currentPage, setCurrentPage] = useState(1);
  const [loadedUserId, setLoadedUserId] = useState(null);

  const preferenceKey = user?.id
    ? `taskflow_preferences_${user.id}`
    : null;

  // ==============================
  // LOAD USER PREFERENCES
  // ==============================

  useEffect(() => {
    if (!user?.id) return;

    const key = `taskflow_preferences_${user.id}`;

    try {
      const savedPreferences = localStorage.getItem(key);

      if (savedPreferences) {
        const preferences = JSON.parse(savedPreferences);

        setLayoutColumns(
          [2, 3, 4].includes(Number(preferences.layoutColumns))
            ? Number(preferences.layoutColumns)
            : 3
        );

        setPageSize(
          ["12", "24", "48", "all"].includes(
            String(preferences.pageSize)
          )
            ? String(preferences.pageSize)
            : "12"
        );
      } else {
        setLayoutColumns(3);
        setPageSize("12");
      }
    } catch (error) {
      console.error("Preferences loading error:", error);
      setLayoutColumns(3);
      setPageSize("12");
    }

    setCurrentPage(1);
    setLoadedUserId(String(user.id));
  }, [user?.id]);

  // ==============================
  // SAVE USER PREFERENCES
  // ==============================

  useEffect(() => {
    if (!preferenceKey) return;
    if (loadedUserId !== String(user?.id)) return;

    localStorage.setItem(
      preferenceKey,
      JSON.stringify({
        layoutColumns,
        pageSize,
      })
    );
  }, [
    layoutColumns,
    pageSize,
    preferenceKey,
    loadedUserId,
    user?.id,
  ]);

  // ==============================
  // DRAG AND DROP SENSORS
  // ==============================

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  // ==============================
  // DRAG START
  // ==============================

  function handleDragStart(event) {
    const todo = event.active.data.current?.todo;

    if (!todo) return;

    const originalWidth = event.active.rect.current?.initial?.width;

    setActiveTodo(todo);
    setActiveTodoWidth(originalWidth || 300);
  }

  // ==============================
  // FETCH LISTS
  // ==============================

  useEffect(() => {
    async function fetchLists() {
      try {
        const response = await api.get("/lists");
        setLists(response.data.data || []);
      } catch (error) {
        console.log(
          "Fetch lists error:",
          error.response?.data || error.message
        );

        setError("Failed to load lists");
      }
    }

    fetchLists();
  }, []);

  // ==============================
  // FETCH TODOS
  // ==============================

  useEffect(() => {
    async function fetchTodos() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/todos", {
          params: selectedListId
            ? { list_id: selectedListId }
            : {},
        });

        setTodos(response.data.todos || []);
      } catch (error) {
        console.log(
          "Fetch todos error:",
          error.response?.data || error.message
        );

        setError("Failed to load todos");
      } finally {
        setLoading(false);
      }
    }

    fetchTodos();
  }, [selectedListId]);

  // ==============================
  // STATISTICS
  // ==============================

  const total = todos.length;

  const todoCount = todos.filter(
    (todo) => getStatus(todo) === "todo"
  ).length;

  const inProgressCount = todos.filter(
    (todo) => getStatus(todo) === "in_progress"
  ).length;

  const doneCount = todos.filter(
    (todo) => getStatus(todo) === "done"
  ).length;

  // ==============================
  // SEARCH AND FILTER
  // ==============================

  const filteredTodos = todos.filter((todo) => {
    const matchesSearch = String(todo.title || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    const status = getStatus(todo);

    const matchesFilter =
      filter === "all" || status === filter;

    return matchesSearch && matchesFilter;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter, selectedListId, pageSize]);

  // ==============================
  // PAGINATION
  // ==============================

  const pageCount =
    pageSize === "all"
      ? 1
      : Math.max(
          1,
          Math.ceil(filteredTodos.length / Number(pageSize))
        );

  const safeCurrentPage = Math.min(currentPage, pageCount);

  const paginatedTodos =
    pageSize === "all"
      ? filteredTodos
      : filteredTodos.slice(
          (safeCurrentPage - 1) * Number(pageSize),
          safeCurrentPage * Number(pageSize)
        );

  // ==============================
  // LIST FUNCTIONS
  // ==============================

  function handleListCreated(newList) {
    setLists((prev) => [
      { ...newList, todos_count: 0 },
      ...prev,
    ]);

    setSelectedListId(String(newList.id));
    setShowCreateList(false);
  }

  async function renameList(list) {
    const newTitle = window.prompt(
      "Enter the new list name:",
      list.title
    );

    if (newTitle === null) return;

    if (!newTitle.trim()) {
      alert("List name cannot be empty.");
      return;
    }

    setError("");

    try {
      await api.put(`/lists/${list.id}`, {
        title: newTitle.trim(),
        color_code: list.color_code,
      });

      setLists((prev) =>
        prev.map((item) =>
          String(item.id) === String(list.id)
            ? { ...item, title: newTitle.trim() }
            : item
        )
      );
    } catch (error) {
      console.log(
        "Rename list error:",
        error.response?.data || error.message
      );

      setError(
        error.response?.data?.message ||
          "Failed to rename list"
      );
    }
  }

  async function deleteList(id, title) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${title}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await api.delete(`/lists/${id}`);

      setLists((prev) =>
        prev.filter((list) => String(list.id) !== String(id))
      );

      if (selectedListId === String(id)) {
        setSelectedListId("");
      }
    } catch (error) {
      console.log(
        "Delete list error:",
        error.response?.data || error.message
      );

      setError(
        error.response?.data?.message ||
          "Failed to delete list"
      );
    }
  }

  // ==============================
  // UPDATE LIST TASK COUNT
  // ==============================

  function updateListCount(listId, amount) {
    if (!listId) return;

    setLists((prev) =>
      prev.map((list) =>
        String(list.id) === String(listId)
          ? {
              ...list,
              todos_count: Math.max(
                0,
                (Number(list.todos_count) || 0) + amount
              ),
            }
          : list
      )
    );
  }

  // ==============================
  // CHANGE TASK STATUS
  // ==============================

  async function changeStatus(id, newStatus) {
    const previousTodos = todos;

    setError("");

    setTodos((prev) =>
      prev.map((todo) =>
        String(todo.id) === String(id)
          ? {
              ...todo,
              status: newStatus,
              is_completed: newStatus === "done",
            }
          : todo
      )
    );

    try {
      const response = await api.put(`/todos/${id}`, {
        status: newStatus,
      });

      if (response.data.todo) {
        setTodos((prev) =>
          prev.map((todo) =>
            String(todo.id) === String(id)
              ? {
                  ...todo,
                  ...response.data.todo,
                  my_progress: todo.my_progress,
                }
              : todo
          )
        );
      }
    } catch (error) {
      setTodos(previousTodos);

      setError(
        error.response?.data?.message ||
          "Failed to update task status"
      );
    }
  }

  // ==============================
  // DELETE TASK
  // ==============================

  async function deleteTodo(id) {
    if (!window.confirm("Move this task to Trash?")) {
      return;
    }

    const deletedTodo = todos.find(
      (todo) => String(todo.id) === String(id)
    );

    try {
      await api.delete(`/todos/${id}`);

      setTodos((prev) =>
        prev.filter(
          (todo) => String(todo.id) !== String(id)
        )
      );

      if (deletedTodo?.list_id) {
        updateListCount(deletedTodo.list_id, -1);
      }
    } catch (error) {
      console.log(
        "Delete task error:",
        error.response?.data || error.message
      );

      setError(
        error.response?.data?.message ||
          "Failed to delete task"
      );
    }
  }

  // ==============================
  // DRAG END
  // ==============================

  function handleDragEnd(event) {
    const { active, over } = event;

    if (!over) return;

    const todo = active.data.current?.todo;
    const newStatus = String(over.id);

    if (!todo || !statusInfo[newStatus]) return;

    const currentStatus = getStatus(todo);

    if (currentStatus === newStatus) return;

    changeStatus(todo.id, newStatus);
  }

  // ==============================
  // SELECTED LIST
  // ==============================

  const selectedList = lists.find(
    (list) => String(list.id) === selectedListId
  );

  // ==============================
  // UPDATE TASK CALLBACK
  // ==============================

  function handleTodoUpdated(updatedTodo) {
    const previousTodo = todos.find(
      (item) =>
        String(item.id) === String(updatedTodo.id)
    );

    if (previousTodo) {
      const oldListId = previousTodo.list_id ?? null;
      const newListId = updatedTodo.list_id ?? null;

      if (
        String(oldListId ?? "") !==
        String(newListId ?? "")
      ) {
        if (oldListId) {
          updateListCount(oldListId, -1);
        }

        if (newListId) {
          updateListCount(newListId, 1);
        }
      }
    }

    setTodos((prev) =>
      prev
        .map((item) =>
          String(item.id) === String(updatedTodo.id)
            ? {
                ...item,
                ...updatedTodo,
                my_progress:
                  updatedTodo.my_progress ?? item.my_progress,
              }
            : item
        )
        .filter((item) =>
          selectedListId
            ? String(item.list_id) === selectedListId
            : true
        )
    );

    setEditingTodo(null);
  }

  // ==============================
  // HANDLE TASK CREATED
  // ==============================

  function handleTodoCreated(newTodo) {
    if (
      !selectedListId ||
      String(newTodo.list_id) === selectedListId
    ) {
      setTodos((prev) => [newTodo, ...prev]);
    }

    if (newTodo.list_id) {
      updateListCount(newTodo.list_id, 1);
    }

    setShowCreate(false);
    setCurrentPage(1);
  }

  // ==============================
  // RENDER
  // ==============================

  return (
    <div className="min-w-0 space-y-5 sm:space-y-7">

      {/* HEADER */}
      <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Workspace / Tasks
          </p>

          <h2
            className={`mt-1 break-words text-2xl sm:text-3xl ${headingClass}`}
          >
            {selectedList ? selectedList.title : "My Tasks"}
          </h2>

          <p className={`mt-1 text-sm ${mutedClass}`}>
            Manage and organize your daily tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 sm:w-auto"
        >
          <Plus size={18} />
          Add New Task
        </button>
      </div>

      {/* ASSIGNED PROJECTS */}
      {/* <AssignedProjects /> */}

      {/* LISTS */}
      <div className="min-w-0 space-y-4">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className={`text-lg ${headingClass}`}>
              My Lists
            </h3>

            <p className={`text-sm ${mutedClass}`}>
              Organize your tasks into different lists.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setShowCreateList(!showCreateList)
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-600 transition hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20 sm:w-auto"
          >
            <Plus size={17} />
            Create List
          </button>
        </div>

        {showCreateList && (
          <div className={`${cardClass} p-4 sm:p-6`}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className={headingClass}>
                Create a new list
              </h3>

              <button
                type="button"
                onClick={() => setShowCreateList(false)}
                className="text-gray-400 hover:text-gray-800 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <CreateList
              onListCreated={handleListCreated}
              onCancel={() => setShowCreateList(false)}
            />
          </div>
        )}

        {/* LIST CARDS */}
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => setSelectedListId("")}
            className={`min-w-0 rounded-2xl border p-4 text-left transition ${
              selectedListId === ""
                ? "border-violet-400 bg-violet-50 dark:border-violet-500 dark:bg-violet-500/10"
                : "border-gray-100 bg-white hover:border-violet-200 dark:border-gray-800 dark:bg-[#1c1e22] dark:hover:border-violet-500/50"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-violet-100 p-2.5 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                <ListTodo size={20} />
              </div>

              <span className={`text-sm font-semibold ${mutedClass}`}>
                All
              </span>
            </div>

            <h4 className={`mt-4 ${headingClass}`}>
              All Tasks
            </h4>

            <p className={`mt-1 text-sm ${mutedClass}`}>
              View all your tasks
            </p>
          </button>

          {lists.map((list) => (
            <div
              key={list.id}
              className={`min-w-0 rounded-2xl border p-4 transition ${
                selectedListId === String(list.id)
                  ? "border-violet-400 bg-violet-50 dark:border-violet-500 dark:bg-violet-500/10"
                  : "border-gray-100 bg-white hover:border-violet-200 dark:border-gray-800 dark:bg-[#1c1e22] dark:hover:border-violet-500/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="shrink-0 rounded-xl p-2.5"
                  style={{
                    backgroundColor: `${
                      list.color_code || "#8B5CF6"
                    }20`,
                    color: list.color_code || "#8B5CF6",
                  }}
                >
                  <Folder size={20} />
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => renameList(list)}
                    title="Rename List"
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      deleteList(list.id, list.title)
                    }
                    title="Delete List"
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedListId(String(list.id))
                }
                className="mt-4 w-full min-w-0 text-left"
              >
                <h4 className={`break-words ${headingClass}`}>
                  {list.title}
                </h4>

                <p className={`mt-1 text-sm ${mutedClass}`}>
                  View this list
                </p>
              </button>

              <div className="mt-3 flex justify-end">
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                  {list.todos_count ?? 0} Tasks
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* STATISTICS */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          {
            label: "Total Tasks",
            count: total,
            color: "text-gray-900 dark:text-white",
          },
          {
            label: "To Do",
            count: todoCount,
            color: "text-orange-500",
          },
          {
            label: "In Progress",
            count: inProgressCount,
            color: "text-blue-500",
          },
          {
            label: "Done",
            count: doneCount,
            color: "text-green-600 dark:text-green-400",
          },
        ].map((item) => (
          <div
            key={item.label}
            className={`${cardClass} p-3 sm:p-5`}
          >
            <p className={`text-xs sm:text-sm ${mutedClass}`}>
              {item.label}
            </p>

            <h3
              className={`mt-2 text-2xl font-bold sm:text-3xl ${item.color}`}
            >
              {item.count}
            </h3>
          </div>
        ))}
      </div>

      {/* CREATE TASK MODAL */}
      {showCreate && (
        <CreateTodo
          lists={lists}
          selectedListId={selectedListId}
          onCancel={() => setShowCreate(false)}
          onTodoCreated={handleTodoCreated}
        />
      )}

      {/* SEARCH AND FILTERS */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap gap-2">
          {[
            { value: "all", label: "All" },
            { value: "todo", label: "To Do" },
            { value: "in_progress", label: "In Progress" },
            { value: "done", label: "Done" },
          ].map((item) => (
            <button
              type="button"
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition sm:px-4 sm:text-sm ${
                filter === item.value
                  ? "bg-violet-600 text-white"
                  : "bg-white text-gray-500 hover:bg-gray-100 dark:bg-[#1c1e22] dark:text-gray-300 dark:hover:bg-white/10"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 dark:border-gray-700 dark:bg-[#1c1e22] sm:w-auto">
          <Search
            size={17}
            className="shrink-0 text-gray-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white sm:w-40 sm:flex-none"
          />
        </div>
      </div>

      {/* TASK DISPLAY SETTINGS */}
      <div
        className={`${cardClass} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div>
          <h3 className={headingClass}>
            Task Display Settings
          </h3>

          <p className={`mt-1 text-sm ${mutedClass}`}>
            Customize your task layout and pagination.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedClass}`}>
              Grid Layout
            </label>

            <select
              value={layoutColumns}
              onChange={(e) =>
                setLayoutColumns(Number(e.target.value))
              }
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
            >
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedClass}`}>
              Tasks per page
            </label>

            <select
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
            >
              <option value="12">12 Tasks</option>
              <option value="24">24 Tasks</option>
              <option value="48">48 Tasks</option>
              <option value="all">All Tasks</option>
            </select>
          </div>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-500 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      {/* KANBAN BOARD */}
      {loading ? (
        <p className={`py-10 text-center ${mutedClass}`}>
          Loading tasks...
        </p>
      ) : filteredTodos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-14 text-center dark:border-gray-700 dark:bg-[#1c1e22]">
          <p className="font-semibold text-gray-700 dark:text-gray-200">
            No tasks found
          </p>

          <p className={`mt-1 text-sm ${mutedClass}`}>
            Add a task or change your search.
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={(event) => {
            handleDragEnd(event);
            setActiveTodo(null);
            setActiveTodoWidth(0);
          }}
          onDragCancel={() => {
            setActiveTodo(null);
            setActiveTodoWidth(0);
          }}
        >
          <div className="min-w-0 space-y-4">
            {Object.keys(statusInfo).map((status) => (
              <StatusColumn
                key={status}
                status={status}
                todos={paginatedTodos.filter(
                  (todo) => getStatus(todo) === status
                )}
                lists={lists}
                editingTodo={editingTodo}
                setEditingTodo={setEditingTodo}
                deleteTodo={deleteTodo}
                onTodoUpdated={handleTodoUpdated}
                columns={layoutColumns}
              />
            ))}
          </div>

          {/* FIXED SIZE DRAG OVERLAY */}
          <DragOverlay>
            {activeTodo && (
              <div
                style={{
                  width: activeTodoWidth || 300,
                  maxWidth: "100%",
                  boxSizing: "border-box",
                }}
              >
                <TaskDragPreview
                  todo={activeTodo}
                  lists={lists}
                />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {/* PAGINATION */}
      {!loading &&
        pageSize !== "all" &&
        filteredTodos.length > 0 && (
          <div
            className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}
          >
            <p className={`text-sm ${mutedClass}`}>
              Showing{" "}
              {Math.min(
                (safeCurrentPage - 1) * Number(pageSize) + 1,
                filteredTodos.length
              )}
              {" - "}
              {Math.min(
                safeCurrentPage * Number(pageSize),
                filteredTodos.length
              )}
              {" of "}
              {filteredTodos.length} tasks
            </p>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.max(1, prev - 1)
                  )
                }
                disabled={safeCurrentPage === 1}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/10"
              >
                Previous
              </button>

              <span
                className={`px-3 text-sm font-semibold ${mutedClass}`}
              >
                {safeCurrentPage} / {pageCount}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(pageCount, prev + 1)
                  )
                }
                disabled={safeCurrentPage >= pageCount}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/10"
              >
                Next
              </button>
            </div>
          </div>
        )}
    </div>
  );
}

export default TodoList;
