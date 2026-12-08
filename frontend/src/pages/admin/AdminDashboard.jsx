
import { useEffect, useState } from "react";
import {
  Users,
  CheckCircle2,
  Clock3,
  ListTodo,
  Plus,
  ArrowRight,
  CalendarDays,
  RefreshCw,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  X,
  Save,
  Search,
  Eye,
  Paperclip,
  Upload,
  Download,
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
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

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getTodoStatus(todo) {
  if (todo.status) return todo.status;
  return todo.is_completed ? "done" : "todo";
}

function hasSubtasks(todo) {
  return (
    (Array.isArray(todo.subtasks) && todo.subtasks.length > 0) ||
    Number(todo.subtasks_count || 0) > 0
  );
}

// --------------------------------------------------
// Task Progress
// --------------------------------------------------


function TaskProgress({ todo }) {
  // Tasks with subtasks use the Subtasks progress instead.
  if (hasSubtasks(todo)) return null;

  const participants = Array.isArray(todo.participants_progress)
    ? todo.participants_progress
    : [];

  // Fallback if participants_progress is empty.
  if (participants.length === 0) {
    const progress = Math.min(
      100,
      Math.max(0, Number(todo.progress || 0))
    );

    return (
      <div className="mb-3 rounded-lg bg-white p-3 dark:bg-[#1c1e22]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            Task Progress
          </span>

          <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
            {progress}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-[#363941]">
          <div
            className="h-full rounded-full bg-violet-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mb-3 rounded-lg bg-white p-3 dark:bg-[#1c1e22]">
      <p className="mb-3 text-xs font-semibold text-gray-500 dark:text-gray-400">
        Team Progress
      </p>

      <div className="space-y-3">
        {participants.map((participant) => {
          const progress = Math.min(
            100,
            Math.max(0, Number(participant.progress || 0))
          );

          const fullName = [
            participant.name || participant.user_name,
            participant.last_name || participant.user_last_name,
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <div key={participant.user_id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-gray-700 dark:text-gray-300">
                  {fullName || participant.email || `User ${participant.user_id}`}
                </span>

                <span className="shrink-0 text-xs font-bold text-violet-600 dark:text-violet-400">
                  {progress}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-[#363941]">
                <div
                  className="h-full rounded-full bg-violet-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


// --------------------------------------------------
// Drag Preview
// --------------------------------------------------

function AdminTaskPreview({ todo, formatDate }) {
  return (
    <div className="min-w-0 box-border w-full rounded-xl border border-violet-300 bg-gray-50 p-3 shadow-sm dark:border-violet-500/50 dark:bg-[#14161a] sm:p-4">
      <div className="mb-2 flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <GripVertical
            size={17}
            className="mt-0.5 shrink-0 text-violet-500"
          />

          <h5 className="min-w-0 break-words text-sm font-semibold leading-5 text-gray-800 dark:text-gray-100 sm:text-base">
            {todo.title}
          </h5>
        </div>

        <span className="shrink-0 text-xs text-gray-400 dark:text-gray-500">
          #{todo.id}
        </span>
      </div>

      {todo.description && (
        <p className="mb-3 break-words pl-8 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {todo.description}
        </p>
      )}

      <div className="flex min-w-0 flex-col justify-between gap-3 border-t border-gray-200 pt-3 dark:border-[#2c2f36] sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-violet-700 dark:text-violet-400">
            {todo.user_name || "Unknown"}{" "}
            {todo.user_last_name || ""}
          </p>

          <p className="truncate text-[11px] text-gray-400 dark:text-gray-500">
            {todo.user_email || ""}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1 text-[11px] text-gray-400 dark:text-gray-500">
          <CalendarDays size={12} />
          {formatDate(todo.created_at)}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Admin Subtasks Panel
// --------------------------------------------------

function AdminSubtasksPanel({ todo }) {
  const [isOpen, setIsOpen] = useState(false);
  const [subtasks, setSubtasks] = useState([]);
  const [progress, setProgress] = useState({
    total: 0,
    completed: 0,
    percentage: 0,
  });
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [subtaskError, setSubtaskError] = useState("");

  async function loadSubtasks() {
    try {
      setLoading(true);
      setSubtaskError("");

      const response = await api.get(
        `/admin/todos/${todo.id}/subtasks`
      );

      setSubtasks(response.data.subtasks || []);

      if (response.data.progress) {
        setProgress(response.data.progress);
      }
    } catch (err) {
      setSubtaskError(
        err.response?.data?.message || "Could not load subtasks."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleToggleOpen() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      loadSubtasks();
    }
  }

  async function addSubtask(event) {
    event.preventDefault();

    const title = newTitle.trim();

    if (!title || saving) return;

    try {
      setSaving(true);
      setSubtaskError("");

      const response = await api.post(
        `/admin/todos/${todo.id}/subtasks`,
        { title }
      );

      if (response.data.subtask) {
        setSubtasks((current) => [
          ...current,
          response.data.subtask,
        ]);
      } else {
        await loadSubtasks();
      }

      if (response.data.progress) {
        setProgress(response.data.progress);
      }

      setNewTitle("");
    } catch (err) {
      setSubtaskError(
        err.response?.data?.message || "Could not create subtask."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleSubtask(subtask) {
    const nextCompleted = !subtask.is_completed;

    setSubtasks((current) =>
      current.map((item) =>
        item.id === subtask.id
          ? { ...item, is_completed: nextCompleted }
          : item
      )
    );

    try {
      setSubtaskError("");

      const response = await api.put(
        `/admin/todos/${todo.id}/subtasks/${subtask.id}`,
        { is_completed: nextCompleted }
      );

      if (response.data.subtask) {
        setSubtasks((current) =>
          current.map((item) =>
            item.id === subtask.id
              ? response.data.subtask
              : item
          )
        );
      }

      if (response.data.progress) {
        setProgress(response.data.progress);
      } else {
        await loadSubtasks();
      }
    } catch (err) {
      setSubtasks((current) =>
        current.map((item) =>
          item.id === subtask.id
            ? {
                ...item,
                is_completed: subtask.is_completed,
              }
            : item
        )
      );

      setSubtaskError(
        err.response?.data?.message || "Could not update subtask."
      );
    }
  }

  function startEditing(subtask) {
    setEditingId(subtask.id);
    setEditingTitle(subtask.title);
  }

  async function saveSubtaskTitle(subtaskId) {
    const title = editingTitle.trim();

    if (!title) {
      setSubtaskError("Subtask title cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      setSubtaskError("");

      const response = await api.put(
        `/admin/todos/${todo.id}/subtasks/${subtaskId}`,
        { title }
      );

      setSubtasks((current) =>
        current.map((item) =>
          item.id === subtaskId
            ? response.data.subtask || { ...item, title }
            : item
        )
      );

      setEditingId(null);
      setEditingTitle("");

      if (response.data.progress) {
        setProgress(response.data.progress);
      }
    } catch (err) {
      setSubtaskError(
        err.response?.data?.message ||
          "Could not update subtask title."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubtask(subtaskId) {
    if (
      !window.confirm(
        "Are you sure you want to delete this subtask?"
      )
    ) {
      return;
    }

    try {
      setSubtaskError("");

      const response = await api.delete(
        `/admin/todos/${todo.id}/subtasks/${subtaskId}`
      );

      setSubtasks((current) =>
        current.filter((item) => item.id !== subtaskId)
      );

      if (response.data.progress) {
        setProgress(response.data.progress);
      } else {
        await loadSubtasks();
      }
    } catch (err) {
      setSubtaskError(
        err.response?.data?.message || "Could not delete subtask."
      );
    }
  }

  return (
    <div className="mt-3 border-t border-gray-200 pt-3 dark:border-[#2c2f36]">
      <button
        type="button"
        onClick={handleToggleOpen}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-violet-700 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
      >
        <span className="flex min-w-0 items-center gap-2">
          <ListTodo size={16} />
          <span>Subtasks</span>

          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-[#292c32] dark:text-gray-300">
            {progress.completed}/{progress.total}
          </span>
        </span>

        {isOpen ? (
          <ChevronUp size={17} />
        ) : (
          <ChevronDown size={17} />
        )}
      </button>

      {isOpen && (
        <div className="mt-2 space-y-3 px-1">
          {progress.total > 0 && (
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>Subtasks Progress</span>
                <span>{progress.percentage}%</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-[#363941]">
                <div
                  className="h-full rounded-full bg-violet-600 transition-all"
                  style={{
                    width: `${progress.percentage}%`,
                  }}
                />
              </div>
            </div>
          )}

          {subtaskError && (
            <p className="rounded-lg bg-red-50 p-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {subtaskError}
            </p>
          )}

          {loading ? (
            <p className="py-2 text-center text-xs text-gray-400">
              Loading subtasks...
            </p>
          ) : subtasks.length === 0 ? (
            <p className="py-2 text-center text-xs text-gray-400">
              No subtasks yet.
            </p>
          ) : (
            <div className="space-y-2">
              {subtasks.map((subtask) => (
                <div
                  key={subtask.id}
                  className="flex min-w-0 items-center gap-2 rounded-lg bg-gray-50 p-2 dark:bg-[#191b20]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(subtask.is_completed)}
                    onChange={() => toggleSubtask(subtask)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-violet-600"
                    aria-label={`Complete ${subtask.title}`}
                  />

                  {editingId === subtask.id ? (
                    <>
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(event) =>
                          setEditingTitle(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            saveSubtaskTitle(subtask.id);
                          }

                          if (event.key === "Escape") {
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                        className="min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-800 outline-none focus:border-violet-500 dark:border-[#363941] dark:bg-[#202329] dark:text-gray-100"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          saveSubtaskTitle(subtask.id)
                        }
                        disabled={saving}
                        className="rounded p-1 text-green-600 hover:bg-green-50 disabled:opacity-50 dark:hover:bg-green-500/10"
                        title="Save"
                      >
                        <Save size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-200 dark:hover:bg-[#363941]"
                        title="Cancel"
                      >
                        <X size={15} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span
                        className={`min-w-0 flex-1 break-words text-xs ${
                          subtask.is_completed
                            ? "text-gray-400 line-through"
                            : "text-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {subtask.title}
                      </span>

                      <button
                        type="button"
                        onClick={() => startEditing(subtask)}
                        className="rounded p-1 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10"
                        title="Edit subtask"
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSubtask(subtask.id)}
                        className="rounded p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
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

          <form
            onSubmit={addSubtask}
            className="flex min-w-0 gap-2"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(event) =>
                setNewTitle(event.target.value)
              }
              placeholder="Add a subtask..."
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 outline-none transition focus:border-violet-500 dark:border-[#363941] dark:bg-[#202329] dark:text-gray-100"
            />

            <button
              type="submit"
              disabled={!newTitle.trim() || saving}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} />
              Add
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// Task Details Modal
// --------------------------------------------------

function AdminTaskAttachments({ todo }) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function loadAttachments() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/todos/${todo.id}/attachments`
      );

      setAttachments(response.data.attachments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load attachments."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttachments();
  }, [todo.id]);

  async function handleUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("Maximum file size is 10 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setError("");

      const response = await api.post(
        `/todos/${todo.id}/attachments`,
        formData
      );

      if (response.data.attachment) {
        setAttachments((current) => [
          response.data.attachment,
          ...current,
        ]);
      } else {
        await loadAttachments();
      }

      event.target.value = "";
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not upload this file."
      );
      event.target.value = "";
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(attachment) {
    try {
      setError("");

      const response = await api.get(
        `/todos/${todo.id}/attachments/${attachment.id}/download`,
        { responseType: "blob" }
      );

      const blobUrl = window.URL.createObjectURL(
        response.data
      );

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = attachment.original_name;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError("Could not download this file.");
    }
  }

  async function handleDelete(attachment) {
    if (
      !window.confirm(
        `Delete "${attachment.original_name}"?`
      )
    ) {
      return;
    }

    try {
      setError("");

      await api.delete(
        `/todos/${todo.id}/attachments/${attachment.id}`
      );

      setAttachments((current) =>
        current.filter((item) => item.id !== attachment.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not delete this file."
      );
    }
  }

  function formatSize(bytes) {
    if (!bytes) return "0 KB";

    return bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;
  }

  return (
    <div className="mt-5 rounded-xl border border-gray-100 p-4 dark:border-[#363941]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h4 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
            <Paperclip size={17} className="text-violet-500" />
            Attachments
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-700 dark:bg-violet-500/10 dark:text-violet-400">
              {attachments.length}
            </span>
          </h4>

          <p className="mt-1 text-xs text-gray-400">
            Upload and manage task files (max 10 MB).
          </p>
        </div>

        <label className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 ${
          uploading ? "pointer-events-none opacity-50" : ""
        }`}>
          {uploading ? (
            <RefreshCw size={15} className="animate-spin" />
          ) : (
            <Upload size={15} />
          )}

          {uploading ? "Uploading..." : "Upload"}

          <input
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
            className="hidden"
            disabled={uploading}
            onChange={handleUpload}
          />
        </label>
      </div>

      {error && (
        <div className="mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-4 text-center text-xs text-gray-400">
          Loading attachments...
        </p>
      ) : attachments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center dark:border-[#363941]">
          <FileText
            size={28}
            className="mx-auto mb-2 text-gray-300"
          />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No files attached yet.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 dark:bg-[#14161a]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
                  <FileText size={19} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                    {attachment.original_name}
                  </p>

                  <p className="text-xs text-gray-400">
                    {formatSize(attachment.file_size)}
                    {" · "}
                    {attachment.user
                      ? `${attachment.user.name || ""} ${attachment.user.last_name || ""}`.trim()
                      : "Unknown user"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDownload(attachment)}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-violet-100 hover:text-violet-600 dark:hover:bg-violet-500/10 dark:hover:text-violet-400"
                  title="Download file"
                >
                  <Download size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(attachment)}
                  className="rounded-lg p-2 text-gray-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  title="Delete file"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminTaskDetailsModal({ todo, onClose, formatDate }) {
  if (!todo) return null;

  const statusLabels = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };

  const status = getTodoStatus(todo);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-[#363941] dark:bg-[#1c1e22] sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Task Details
            </p>

            <h3 className="break-words text-xl font-bold text-gray-900 dark:text-white">
              {todo.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#292c32] dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-5 rounded-xl bg-gray-50 p-4 dark:bg-[#14161a]">
          <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
            DESCRIPTION
          </p>

          <p className="break-words text-sm leading-6 text-gray-700 dark:text-gray-200">
            {todo.description || "No description provided."}
          </p>
        </div>

        {/* Progress for tasks without subtasks */}
        <TaskProgress todo={todo} />

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941]">
            <p className="mb-1 text-xs text-gray-400">Assigned User</p>
            <p className="break-words text-sm font-semibold text-gray-800 dark:text-gray-100">
              {todo.user_name || "Unknown"}{" "}
              {todo.user_last_name || ""}
            </p>
            <p className="break-all text-xs text-gray-500">
              {todo.user_email || "No email"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941]">
            <p className="mb-1 text-xs text-gray-400">Status</p>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {statusLabels[status] || status}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941]">
            <p className="mb-1 text-xs text-gray-400">Priority</p>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {todo.priority || "Not specified"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941]">
            <p className="mb-1 text-xs text-gray-400">Due Date</p>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {todo.due_date
                ? formatDate(todo.due_date)
                : "No due date"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941] sm:col-span-2">
            <p className="mb-1 text-xs text-gray-400">Created At</p>
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {formatDate(todo.created_at)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 p-3 dark:border-[#363941]">
  <h4 className="mb-2 font-bold text-gray-900 dark:text-white">
    Subtasks
  </h4>

  <AdminSubtasksPanel todo={todo} />
</div>

{/* File Attachments */}
<AdminTaskAttachments todo={todo} />

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Close Details
        </button>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Draggable Task Card
// --------------------------------------------------

function DraggableAdminTask({ todo, formatDate, onViewDetails }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: String(todo.id),
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0 : 1,
    touchAction: "pan-y",
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="min-w-0 w-full rounded-xl border border-gray-100 bg-gray-50 p-3 transition-colors hover:border-violet-200 hover:bg-white dark:border-[#2c2f36] dark:bg-[#14161a] dark:hover:border-violet-500/40 dark:hover:bg-[#202329] sm:p-4"
    >
      <div className="mb-2 flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="mt-0.5 shrink-0 cursor-grab touch-none rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-violet-600 active:cursor-grabbing dark:hover:bg-[#363941] dark:hover:text-violet-400"
            title="Drag task"
            aria-label={`Move task ${todo.title}`}
          >
            <GripVertical size={17} />
          </button>

          <h5 className="min-w-0 break-words text-sm font-semibold leading-5 text-gray-800 dark:text-gray-100 sm:text-base">
            {todo.title}
          </h5>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span className="text-xs text-gray-400 dark:text-gray-500">
            #{todo.id}
          </span>

          <button
            type="button"
            onClick={() => onViewDetails(todo)}
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/10 dark:hover:text-violet-400"
            title="View task details"
          >
            <Eye size={16} />
          </button>
        </div>
      </div>

      {todo.description && (
        <p className="mb-3 break-words pl-8 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {todo.description}
        </p>
      )}

      {/* Admin can see progress for tasks without subtasks */}
      <TaskProgress todo={todo} />

      <div className="flex min-w-0 flex-col justify-between gap-3 border-t border-gray-200 pt-3 dark:border-[#2c2f36] sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-violet-700 dark:text-violet-400">
            {todo.user_name || "Unknown"}{" "}
            {todo.user_last_name || ""}
          </p>

          <p className="truncate text-[11px] text-gray-400 dark:text-gray-500">
            {todo.user_email || ""}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1 text-[11px] text-gray-400 dark:text-gray-500">
          <CalendarDays size={12} />
          {formatDate(todo.created_at)}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Kanban Status Column
// --------------------------------------------------

function AdminStatusColumn({ column, formatDate, onViewDetails }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.status,
  });

  return (
    <div
      ref={setNodeRef}
      className={`min-w-0 rounded-2xl border border-gray-200 border-t-4 ${column.color} ${
        isOver
          ? "bg-violet-50 ring-2 ring-violet-400/50 dark:bg-violet-500/10"
          : "bg-white"
      } p-3 shadow-sm transition-colors dark:border-[#2c2f36] dark:bg-[#1c1e22] sm:p-4`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h4 className="font-bold text-gray-800 dark:text-gray-100">
          {column.title}
        </h4>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${column.badge}`}
        >
          {column.tasks.length}
        </span>
      </div>

      <div className="min-h-32 space-y-3">
        {column.tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-400 dark:border-[#363941] dark:bg-[#14161a] dark:text-gray-500">
            Drop tasks here
          </div>
        ) : (
          column.tasks.map((todo) => (
            <DraggableAdminTask
              key={todo.id}
              todo={todo}
              formatDate={formatDate}
              onViewDetails={onViewDetails}
            />
          ))
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------
// Admin Dashboard
// --------------------------------------------------

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);

  // Search and filter users
  const [userSearch, setUserSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  // Drag Overlay
  const [activeTodo, setActiveTodo] = useState(null);
  const [activeTodoWidth, setActiveTodoWidth] = useState(0);

  const navigate = useNavigate();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [usersResponse, todosResponse] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/todos"),
      ]);

      setUsers(usersResponse.data.users || []);
      setTodos(todosResponse.data.todos || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const members = users.filter(
    (user) => user.role !== "admin"
  ).length;

  const admins = users.filter(
    (user) => user.role === "admin"
  ).length;

  const filteredUsers = users.filter((user) => {
    const fullName = [
      user.name || user.first_name || "",
      user.last_name || user.lastName || "",
    ]
      .join(" ")
      .toLowerCase();

    const email = (user.email || "").toLowerCase();
    const search = userSearch.toLowerCase().trim();

    return (
      fullName.includes(search) ||
      email.includes(search)
    );
  });

  const selectedUser = users.find(
    (user) => String(user.id) === String(selectedUserId)
  );

  const displayedTodos = selectedUserId
    ? todos.filter(
        (todo) => String(todo.user_id) === String(selectedUserId)
      )
    : todos;

  const todoTasks = displayedTodos.filter(
    (todo) => getTodoStatus(todo) === "todo"
  );

  const progressTasks = displayedTodos.filter(
    (todo) => getTodoStatus(todo) === "in_progress"
  );

  const doneTasks = displayedTodos.filter(
    (todo) => getTodoStatus(todo) === "done"
  );

  const stats = [
    {
      title: "Total Members",
      value: members,
      icon: Users,
      color:
        "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400",
    },
    {
      title: "Total Tasks",
      value: displayedTodos.length,
      icon: ListTodo,
      color:
        "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
    },
    {
      title: "Completed Tasks",
      value: doneTasks.length,
      icon: CheckCircle2,
      color:
        "bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400",
    },
    {
      title: "In Progress",
      value: progressTasks.length,
      icon: Clock3,
      color:
        "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
  ];

  const columns = [
    {
      title: "To do",
      status: "todo",
      tasks: todoTasks,
      color: "border-t-amber-400",
      badge:
        "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    },
    {
      title: "In progress",
      status: "in_progress",
      tasks: progressTasks,
      color: "border-t-blue-500",
      badge:
        "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    },
    {
      title: "Done",
      status: "done",
      tasks: doneTasks,
      color: "border-t-green-500",
      badge:
        "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400",
    },
  ];

  function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function handleDragStart(event) {
    const todo = todos.find(
      (item) => String(item.id) === String(event.active.id)
    );

    if (!todo) return;

    const originalWidth =
      event.active.rect.current?.initial?.width || 300;

    setActiveTodo(todo);
    setActiveTodoWidth(originalWidth);
  }

  async function handleDragEnd(event) {
    const { active, over } = event;

    if (!over) return;

    const todoId = Number(active.id);
    const newStatus = String(over.id);

    if (!["todo", "in_progress", "done"].includes(newStatus)) {
      return;
    }

    const currentTodo = todos.find(
      (todo) => Number(todo.id) === todoId
    );

    if (!currentTodo || getTodoStatus(currentTodo) === newStatus) {
      return;
    }

    const previousStatus = getTodoStatus(currentTodo);

    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        Number(todo.id) === todoId
          ? {
              ...todo,
              status: newStatus,
              is_completed: newStatus === "done",
            }
          : todo
      )
    );

    try {
      await api.put(`/admin/todos/${todoId}`, {
        status: newStatus,
        is_completed: newStatus === "done",
      });
    } catch (err) {
      setTodos((currentTodos) =>
        currentTodos.map((todo) =>
          Number(todo.id) === todoId
            ? {
                ...todo,
                status: previousStatus,
                is_completed: previousStatus === "done",
              }
            : todo
        )
      );

      setError(
        err.response?.data?.message ||
          "Could not update this task. Please check the API permissions."
      );
    }
  }

  function clearDragPreview() {
    setActiveTodo(null);
    setActiveTodoWidth(0);
  }

  const cardClass =
    "min-w-0 rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-[#2c2f36] dark:bg-[#1c1e22]";

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      {/* Heading */}
      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h2 className="break-words text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            Admin Dashboard
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Monitor your team and manage your workspace.
          </p>
        </div>

        <div className="flex w-full shrink-0 gap-2 sm:w-auto">
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-[#363941] dark:bg-[#1c1e22] dark:text-gray-300 dark:hover:bg-[#292c32]"
            title="Refresh"
            aria-label="Refresh dashboard"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>

          <button
            onClick={() => navigate("/admin/users")}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 sm:flex-none"
          >
            <Plus size={18} />
            Add Member
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="break-words rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`${cardClass} p-3 sm:p-5`}
            >
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                    {stat.title}
                  </p>

                  <h3 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white sm:mt-3 sm:text-3xl">
                    {loading ? "..." : stat.value}
                  </h3>
                </div>

                <div
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${stat.color}`}
                >
                  <Icon size={20} className="sm:hidden" />
                  <Icon size={23} className="hidden sm:block" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Team Management */}
      <div className="flex min-w-0 flex-col items-start justify-between gap-4 rounded-2xl border border-violet-100 bg-violet-50 p-4 transition-colors dark:border-violet-500/20 dark:bg-violet-500/[0.07] sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          <h3 className="font-bold text-gray-900 dark:text-white">
            Team Management
          </h3>

          <p className="mt-1 break-words text-sm leading-6 text-gray-600 dark:text-gray-400">
            {admins} administrator(s) and {members} member(s) in your workspace.
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/users")}
          className="flex shrink-0 items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-900 dark:text-violet-400 dark:hover:text-violet-300"
        >
          Manage Members
          <ArrowRight size={17} />
        </button>
      </div>

      {/* Search User */}
      <div className="relative mb-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-[#2c2f36] dark:bg-[#1c1e22]">
        <div className="mb-3">
          <h3 className="font-bold text-gray-900 dark:text-white">
            Search User Tasks
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Search for a member to see only their tasks.
          </p>
        </div>

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={userSearch}
            onChange={(event) => {
              setUserSearch(event.target.value);
              setSelectedUserId("");
            }}
            placeholder="Search by user name or email..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm text-gray-800 outline-none transition focus:border-violet-500 dark:border-[#363941] dark:bg-[#14161a] dark:text-white"
          />
        </div>

        {/* Search Results */}
        {userSearch.trim() && !selectedUserId && (
          <div className="mt-2 max-h-60 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 dark:border-[#363941] dark:bg-[#202329]">
            {filteredUsers.filter((user) => user.role !== "admin").length > 0 ? (
              filteredUsers
                .filter((user) => user.role !== "admin")
                .map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(String(user.id));
                      setUserSearch(
                        `${user.name || user.first_name || ""} ${
                          user.last_name || user.lastName || ""
                        }`.trim()
                      );
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left transition hover:bg-violet-50 dark:hover:bg-violet-500/10"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                        {user.name || user.first_name}{" "}
                        {user.last_name || user.lastName || ""}
                      </p>

                      <p className="truncate text-xs text-gray-400">
                        {user.email}
                      </p>
                    </div>

                    <ArrowRight
                      size={16}
                      className="shrink-0 text-violet-500"
                    />
                  </button>
                ))
            ) : (
              <p className="p-3 text-center text-sm text-gray-400">
                No users found.
              </p>
            )}
          </div>
        )}

        {/* Selected User */}
        {selectedUser && (
          <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-500/20 dark:bg-violet-500/10 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs text-violet-600 dark:text-violet-400">
                Showing tasks for
              </p>

              <p className="truncate font-bold text-gray-900 dark:text-white">
                {selectedUser.name || selectedUser.first_name}{" "}
                {selectedUser.last_name || selectedUser.lastName || ""}
              </p>

              <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                {selectedUser.email}
              </p>

              <p className="mt-1 text-xs font-medium text-violet-600 dark:text-violet-400">
                {displayedTodos.length} task(s) found
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedUserId("");
                setUserSearch("");
              }}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-500/30 dark:bg-[#202329] dark:text-violet-400 dark:hover:bg-violet-500/10"
            >
              <X size={16} />
              Clear Filter
            </button>
          </div>
        )}
      </div>

      {/* Kanban Board */}
      <div className="min-w-0">
        <div className="mb-5">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            Task Overview
          </h3>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Drag tasks between columns to update their status.
          </p>
        </div>

        {loading ? (
          <div
            className={`${cardClass} p-10 text-center text-sm text-gray-500 dark:text-gray-400`}
          >
            Loading tasks...
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={(event) => {
              handleDragEnd(event);
              clearDragPreview();
            }}
            onDragCancel={clearDragPreview}
          >
            <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              {columns.map((column) => (
                <AdminStatusColumn
                  key={column.status}
                  column={column}
                  formatDate={formatDate}
                  onViewDetails={setSelectedTask}
                />
              ))}
            </div>

            <DragOverlay>
              {activeTodo && (
                <div
                  style={{
                    width: activeTodoWidth || 300,
                    maxWidth: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  <AdminTaskPreview
                    todo={activeTodo}
                    formatDate={formatDate}
                  />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* Task Details Modal */}
      <AdminTaskDetailsModal
        todo={selectedTask}
        onClose={() => setSelectedTask(null)}
        formatDate={formatDate}
      />
    </div>
  );
}
