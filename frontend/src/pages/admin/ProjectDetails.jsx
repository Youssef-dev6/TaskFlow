import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  
} from "@dnd-kit/core";

import { CSS } from "@dnd-kit/utilities";

import {
  ArrowLeft,
  FolderKanban,
  Users,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Circle,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
  GripVertical,
  MessageCircle,
  Send,
  Loader2,
  ChevronDown,
ChevronUp,
} from "lucide-react";

import api from "../../services/api";

// ======================================================
// CONSTANTS
// ======================================================

const STATUS_COLUMNS = [
  {
    id: "todo",
    title: "To Do",
    icon: Circle,
    color: "text-gray-500",
    background: "bg-gray-100 dark:bg-gray-700/50",
  },
  {
    id: "in_progress",
    title: "In Progress",
    icon: Clock3,
    color: "text-amber-500",
    background: "bg-amber-50 dark:bg-amber-500/10",
  },
  {
    id: "done",
    title: "Done",
    icon: CheckCircle2,
    color: "text-green-500",
    background: "bg-green-50 dark:bg-green-500/10",
  },
];

// ======================================================
// HELPER FUNCTIONS
// ======================================================

function getCollaboratorName(person) {
  return [person.name, person.last_name].filter(Boolean).join(" ");
}

function getParticipantName(participant) {
  return (
    participant.user?.name ||
    participant.name ||
    participant.user_name ||
    "Unknown User"
  );
}

function getParticipantLastName(participant) {
  return (
    participant.user?.last_name ||
    participant.last_name ||
    participant.user_last_name ||
    ""
  );
}

function getTaskParticipantsProgress(todo) {
  const participants = Array.isArray(todo.participants_progress)
    ? todo.participants_progress
    : [];

  const records = Array.isArray(todo.user_progress)
    ? todo.user_progress
    : [];

  const progressByUser = new Map();

  records.forEach((record) => {
    if (record.user_id !== undefined && record.user_id !== null) {
      progressByUser.set(
        Number(record.user_id),
        Number(record.progress) || 0
      );
    }
  });

  return participants.map((participant) => {
    const userId = Number(participant.user_id);

    const savedProgress = progressByUser.has(userId)
      ? progressByUser.get(userId)
      : Number(participant.progress) || 0;

    return {
      ...participant,
      progress: Math.min(100, Math.max(0, savedProgress)),
    };
  });
}

// ======================================================
// ADMIN TASK COMMENTS
// ======================================================

function AdminTaskComments({ todo }) {
  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  async function loadComments() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/todos/${todo.id}/comments`
      );

      setComments(response.data.comments || []);
      setLoaded(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load comments."
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleComments() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen && !loaded) {
      await loadComments();
    }
  }

  async function addComment(event) {
    event.preventDefault();

    const commentText = newComment.trim();

    if (!commentText || sending) return;

    try {
      setSending(true);
      setError("");

      const response = await api.post(
        `/todos/${todo.id}/comments`,
        { comment: commentText }
      );

      if (response.data.comment) {
        setComments((current) => [
          ...current,
          response.data.comment,
        ]);
      }

      setNewComment("");
      setLoaded(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not add comment."
      );
    } finally {
      setSending(false);
    }
  }

  async function deleteComment(comment) {
    if (
      !window.confirm(
        "Are you sure you want to delete this comment?"
      )
    ) {
      return;
    }

    try {
      setError("");

      await api.delete(`/comments/${comment.id}`);

      setComments((current) =>
        current.filter((item) => item.id !== comment.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not delete comment."
      );
    }
  }

  function formatCommentDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">
      <button
        type="button"
        onClick={toggleComments}
        className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm font-semibold text-violet-700 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
      >
        <span className="flex items-center gap-2">
          <MessageCircle size={17} />
          Comments
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs dark:bg-violet-500/15">
            {comments.length}
          </span>
        </span>

        {isOpen ? (
          <ChevronUp size={17} />
        ) : (
          <ChevronDown size={17} />
        )}
      </button>

      {isOpen && (
        <div className="mt-3 space-y-3">
          {error && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <span>{error}</span>

              {!loaded && (
                <button
                  type="button"
                  onClick={loadComments}
                  className="shrink-0 font-semibold underline"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-400">
              <Loader2 size={15} className="animate-spin" />
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-4 text-center text-xs text-gray-400 dark:bg-gray-900/50">
              No comments yet.
            </p>
          ) : (
            <div className="max-h-72 space-y-3 overflow-y-auto">
              {comments.map((comment) => {
                const author = comment.user
                  ? `${comment.user.name || ""} ${
                      comment.user.last_name || ""
                    }`.trim()
                  : "Unknown User";

                return (
                  <div
                    key={comment.id}
                    className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-xs font-semibold text-gray-800 dark:text-gray-200">
                          {author || "Unknown User"}
                        </p>

                        <p className="mt-1 text-[10px] text-gray-400">
                          {formatCommentDate(comment.created_at)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteComment(comment)}
                        className="shrink-0 rounded-lg p-1.5 text-gray-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                        title="Delete comment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
                      {comment.comment}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={addComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(event) =>
                setNewComment(event.target.value)
              }
              placeholder="Write a comment..."
              maxLength={5000}
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />

            <button
              type="submit"
              disabled={!newComment.trim() || sending}
              className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              title="Send comment"
            >
              {sending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ======================================================
// DRAGGABLE TASK CARD
// ======================================================

function ProjectTaskCard({
  todo,
  editingTodo,
  deletingTaskId,
  movingTaskId,
  onEdit,
  onDelete,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: `task-${todo.id}`,
    data: {
      todo,
    },
    disabled:
      editingTodo?.id === todo.id ||
      movingTaskId === todo.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.45 : 1,
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
  };

  const collaborators = Array.isArray(todo.collaborators)
    ? todo.collaborators
    : [];

  const participantsProgress = getTaskParticipantsProgress(todo);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition dark:border-gray-700 dark:bg-gray-800 ${
        isDragging ? "z-50 shadow-xl" : "hover:shadow-md"
      }`}
    >
      {/* TASK HEADER */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-gray-400">
            TASK #{todo.id}
          </p>

          <h3 className="mt-1 break-words font-semibold text-gray-900 dark:text-white">
            {todo.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* DRAG HANDLE - ONLY THIS BUTTON CAN START DRAGGING */}
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            title="Drag task"
            aria-label={`Move ${todo.title}`}
            className="touch-none cursor-grab rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 active:cursor-grabbing dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
          >
            <GripVertical size={19} />
          </button>

          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-medium capitalize text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
            {todo.priority || "medium"}
          </span>
        </div>
      </div>

      {/* DESCRIPTION */}
      {todo.description && (
        <p className="mt-3 whitespace-pre-wrap break-words text-sm text-gray-500 dark:text-gray-400">
          {todo.description}
        </p>
      )}

      {/* OWNER INFORMATION */}
      <div className="mt-4 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
        <Users size={16} className="shrink-0 text-violet-500" />

        <span className="break-words">
          <span className="font-semibold">Owner:</span>{" "}
          {todo.user_name || todo.user?.name || "Unknown"}{" "}
          {todo.user_last_name || todo.user?.last_name || ""}
        </span>
      </div>

      {/* PARTICIPANTS PROGRESS */}
      <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-white">
            Team Progress
          </h4>

          <span className="text-xs text-gray-400">
            {participantsProgress.length} participant(s)
          </span>
        </div>

        {participantsProgress.length > 0 ? (
          <div className="space-y-4">
            {participantsProgress.map((participant, index) => {
              const progress = Math.min(
                100,
                Math.max(0, Number(participant.progress) || 0)
              );

              return (
                <div
                  key={
                    participant.user_id ||
                    participant.id ||
                    index
                  }
                >
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="truncate text-xs font-medium text-gray-700 dark:text-gray-300">
                      {getParticipantName(participant)}{" "}
                      {getParticipantLastName(participant)}
                      {participant.role
                        ? ` (${participant.role})`
                        : ""}
                    </span>

                    <span className="shrink-0 text-xs font-bold text-violet-600 dark:text-violet-400">
                      {progress}%
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all duration-300"
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-gray-400">
            No individual progress recorded yet.
          </p>
        )}
      </div>

      {/* SHARED TASK INFORMATION */}
      {collaborators.length > 0 && (
        <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-500/20 dark:bg-violet-500/5">
          <div className="mb-3 flex items-center gap-2">
            <Users
              size={15}
              className="text-violet-600 dark:text-violet-400"
            />

            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
              Shared Task
            </span>
          </div>

          <p className="break-words text-sm text-gray-600 dark:text-gray-300">
            <span className="font-semibold">Collaborators:</span>{" "}
            {collaborators
              .map(getCollaboratorName)
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      )}
      {/* TASK COMMENTS */}
<AdminTaskComments todo={todo} />

      {/* TASK STATUS AND DATE */}
      <div className="mt-4 space-y-3 border-t border-gray-100 pt-4 dark:border-gray-700">
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          {todo.status === "done" ? (
            <CheckCircle2
              size={16}
              className="text-green-500"
            />
          ) : todo.status === "in_progress" ? (
            <Clock3
              size={16}
              className="text-amber-500"
            />
          ) : (
            <Circle
              size={16}
              className="text-gray-400"
            />
          )}

          <span className="capitalize">
            {(todo.status || "todo").replace("_", " ")}
          </span>
        </div>

        {todo.due_date && (
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <CalendarDays size={16} />
            Due: {String(todo.due_date).slice(0, 10)}
          </div>
        )}
      </div>

      {/* TASK ACTIONS */}
      <div className="mt-5 flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-700">
        <button
          type="button"
          onClick={() => onEdit(todo)}
          className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-50 dark:border-blue-500/30 dark:text-blue-400 dark:hover:bg-blue-500/10"
        >
          <Pencil size={14} />
          Edit Task
        </button>

        <button
          type="button"
          onClick={() => onDelete(todo)}
          disabled={
            deletingTaskId === todo.id ||
            movingTaskId === todo.id
          }
          className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/30 dark:text-red-400"
        >
          <Trash2 size={14} />
          {deletingTaskId === todo.id ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  );
}

// ======================================================
// DROPPABLE STATUS COLUMN
// ======================================================

function ProjectTaskColumn({
  column,
  todos,
  editingTodo,
  deletingTaskId,
  movingTaskId,
  onEdit,
  onDelete,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  const Icon = column.icon;

  return (
    <div className="flex min-w-0 flex-col">
      {/* COLUMN HEADER */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${column.background}`}
          >
            <Icon size={17} className={column.color} />
          </div>

          <h3 className="font-semibold text-gray-800 dark:text-white">
            {column.title}
          </h3>
        </div>

        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
          {todos.length}
        </span>
      </div>

      {/* DROP AREA */}
      <div
        ref={setNodeRef}
        className={`flex min-h-[250px] flex-1 flex-col gap-4 rounded-2xl border-2 border-dashed p-3 transition sm:p-4 ${
          isOver
            ? "border-violet-500 bg-violet-50/70 dark:bg-violet-500/10"
            : "border-gray-200 bg-gray-50/70 dark:border-gray-700 dark:bg-gray-900/30"
        }`}
      >
        {todos.length > 0 ? (
          todos.map((todo) => (
            <ProjectTaskCard
              key={todo.id}
              todo={todo}
              editingTodo={editingTodo}
              deletingTaskId={deletingTaskId}
              movingTaskId={movingTaskId}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        ) : (
          <div className="flex min-h-[210px] flex-1 flex-col items-center justify-center text-center">
            <Icon
              size={27}
              className={`mb-3 ${column.color} opacity-60`}
            />

            <p className="text-sm font-medium text-gray-400">
              No tasks here
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Drag a task here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================================================
// MAIN PROJECT DETAILS PAGE
// ======================================================

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [todos, setTodos] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [editingTodo, setEditingTodo] = useState(null);
  const [savingTask, setSavingTask] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [movingTaskId, setMovingTaskId] = useState(null);
  const [actionError, setActionError] = useState("");

  // DND-KIT SENSORS
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  // ====================================================
  // LOAD PROJECT DATA
  // ====================================================

  const loadProject = useCallback(async (showLoading = true) => {
    try {
      setError("");

      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const [projectsRes, todosRes, usersRes] = await Promise.all([
        api.get("/admin/projects"),
        api.get("/admin/todos"),
        api.get("/admin/users"),
      ]);

      const projects = projectsRes.data.projects || [];
      const allTodos = todosRes.data.todos || [];

      const selectedProject = projects.find(
        (item) => Number(item.id) === Number(id)
      );

      if (!selectedProject) {
        setProject(null);
        setTodos([]);
        setError("Project not found.");
        return;
      }

      const projectTodos = allTodos.filter(
        (todo) => Number(todo.list_id) === Number(id)
      );

      setProject(selectedProject);
      setTodos(projectTodos);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      console.error("Failed to load project:", err);

      setError(
        err.response?.data?.message || "Failed to load project."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  // ====================================================
  // OPEN EDIT FORM
  // ====================================================

  const openEditForm = (todo) => {
    setActionError("");

    setEditingTodo({
      id: todo.id,
      title: todo.title || "",
      description: todo.description || "",
      user_id: String(todo.user_id || ""),
      priority: todo.priority || "medium",
      status: todo.status || "todo",
      due_date: todo.due_date
        ? String(todo.due_date).slice(0, 10)
        : "",
    });
  };

  // ====================================================
  // EDIT TASK
  // ====================================================

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    setActionError("");

    if (!editingTodo.title.trim()) {
      setActionError("Task title is required.");
      return;
    }

    if (!editingTodo.user_id) {
      setActionError("Please select an assigned user.");
      return;
    }

    try {
      setSavingTask(true);

      await api.put(`/admin/todos/${editingTodo.id}`, {
        title: editingTodo.title.trim(),
        description: editingTodo.description,
        user_id: Number(editingTodo.user_id),
        priority: editingTodo.priority,
        status: editingTodo.status,
        due_date: editingTodo.due_date || null,
      });

      setEditingTodo(null);
      await loadProject(false);
    } catch (err) {
      console.error("Failed to update task:", err);

      setActionError(
        err.response?.data?.message || "Failed to update task."
      );
    } finally {
      setSavingTask(false);
    }
  };

  // ====================================================
  // DELETE TASK
  // ====================================================

  const handleDeleteTask = async (todo) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${todo.title}"?`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      setDeletingTaskId(todo.id);

      await api.delete(`/admin/todos/${todo.id}`);
      await loadProject(false);
    } catch (err) {
      console.error("Failed to delete task:", err);

      setActionError(
        err.response?.data?.message || "Failed to delete task."
      );
    } finally {
      setDeletingTaskId(null);
    }
  };

  // ====================================================
  // DRAG AND DROP - UPDATE TASK STATUS
  // ====================================================

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (!over) return;

    const todo = active.data.current?.todo;
    const newStatus = String(over.id);

    if (!todo) return;

    const validStatus = STATUS_COLUMNS.some(
      (column) => column.id === newStatus
    );

    if (!validStatus) return;

    if (todo.status === newStatus) return;

    if (movingTaskId !== null) return;

    const userId = Number(todo.user_id || todo.user?.id);

    if (!userId) {
      setActionError(
        "Cannot move this task because its assigned user was not found."
      );
      return;
    }

    setActionError("");
    setMovingTaskId(todo.id);

    // Optimistic update
    const previousTodos = [...todos];

    setTodos((currentTodos) =>
      currentTodos.map((item) =>
        item.id === todo.id
          ? { ...item, status: newStatus }
          : item
      )
    );

    try {
      await api.put(`/admin/todos/${todo.id}`, {
        title: todo.title,
        description: todo.description || "",
        user_id: userId,
        priority: todo.priority || "medium",
        status: newStatus,
        due_date: todo.due_date
          ? String(todo.due_date).slice(0, 10)
          : null,
      });
    } catch (err) {
      console.error("Failed to move task:", err);

      // Restore old task position if API request fails
      setTodos(previousTodos);

      setActionError(
        err.response?.data?.message ||
          "Failed to update task status. Please try again."
      );
    } finally {
      setMovingTaskId(null);
    }
  };

  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-sm text-gray-500 dark:text-gray-400">
        <RefreshCw size={18} className="animate-spin" />
        Loading project...
      </div>
    );
  }

  // ====================================================
  // ERROR
  // ====================================================

  if (error || !project) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/admin/projects")}
          className="flex items-center gap-2 text-sm text-violet-600"
        >
          <ArrowLeft size={17} />
          Back to Projects
        </button>

        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error || "Project not found."}
        </p>

        <button
          type="button"
          onClick={() => loadProject()}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm text-white hover:bg-violet-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ====================================================
  // PROJECT STATISTICS
  // ====================================================

  const completedTasks = todos.filter(
    (todo) => todo.status === "done"
  ).length;

  const inProgressTasks = todos.filter(
    (todo) => todo.status === "in_progress"
  ).length;

  const membersCount = new Set(
    todos.map((todo) => todo.user_id)
  ).size;

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <div className="min-w-0 space-y-6">
      {/* BACK BUTTON AND REFRESH */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/admin/projects")}
          className="flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-violet-600 dark:text-gray-400"
        >
          <ArrowLeft size={18} />
          Back to Projects
        </button>

        <button
          type="button"
          onClick={() => loadProject(false)}
          disabled={refreshing || movingTaskId !== null}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* PROJECT HEADER */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: `${project.color_code || "#8B5CF6"}20`,
              color: project.color_code || "#8B5CF6",
            }}
          >
            <FolderKanban size={28} />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-violet-600">
              PROJECT #{project.id}
            </p>

            <h1 className="break-words text-2xl font-bold text-gray-900 dark:text-white">
              {project.title}
            </h1>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Total Tasks
            </p>

            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {todos.length}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Completed
            </p>

            <p className="mt-1 text-2xl font-bold text-green-600">
              {completedTasks}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              In Progress
            </p>

            <p className="mt-1 text-2xl font-bold text-amber-500">
              {inProgressTasks}
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Team Members
            </p>

            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {membersCount}
            </p>
          </div>
        </div>
      </div>

      {/* PROJECT TASKS */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Project Tasks
          </h2>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Drag tasks using the six-dot handle to update their status.
          </p>
        </div>

        {/* ACTION ERROR */}
        {actionError && !editingTodo && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <p>{actionError}</p>

            <button
              type="button"
              onClick={() => setActionError("")}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* MOVING TASK INDICATOR */}
        {movingTaskId !== null && (
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
            <RefreshCw size={15} className="animate-spin" />
            Updating task status...
          </div>
        )}

        {/* EMPTY STATE */}
        {todos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
            <FolderKanban
              size={35}
              className="mx-auto mb-3 text-gray-400"
            />

            <p className="text-sm text-gray-500 dark:text-gray-400">
              No tasks assigned to this project yet.
            </p>
          </div>
        ) : (
          /* KANBAN BOARD */
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
              {STATUS_COLUMNS.map((column) => {
                const columnTodos = todos.filter(
                  (todo) =>
                    (todo.status || "todo") === column.id
                );

                return (
                  <ProjectTaskColumn
                    key={column.id}
                    column={column}
                    todos={columnTodos}
                    editingTodo={editingTodo}
                    deletingTaskId={deletingTaskId}
                    movingTaskId={movingTaskId}
                    onEdit={openEditForm}
                    onDelete={handleDeleteTask}
                  />
                );
              })}
            </div>
          </DndContext>
        )}
      </div>

      {/* EDIT TASK MODAL */}
      {editingTodo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-800 sm:p-6">
            {/* MODAL HEADER */}
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Edit Task
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Update task information and assignment.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingTodo(null);
                  setActionError("");
                }}
                disabled={savingTask}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={19} />
              </button>
            </div>

            {/* EDIT FORM */}
            <form onSubmit={handleUpdateTask} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Task Title
                </label>

                <input
                  value={editingTodo.title}
                  onChange={(e) =>
                    setEditingTodo({
                      ...editingTodo,
                      title: e.target.value,
                    })
                  }
                  required
                  placeholder="Task title"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>

                <textarea
                  value={editingTodo.description}
                  onChange={(e) =>
                    setEditingTodo({
                      ...editingTodo,
                      description: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Task description..."
                  className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Assigned User
                </label>

                <select
                  value={editingTodo.user_id}
                  onChange={(e) =>
                    setEditingTodo({
                      ...editingTodo,
                      user_id: e.target.value,
                    })
                  }
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Select a user</option>

                  {users
                    .filter((user) => user.role !== "admin")
                    .map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} {user.last_name || ""} — {user.email}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Priority
                  </label>

                  <select
                    value={editingTodo.priority}
                    onChange={(e) =>
                      setEditingTodo({
                        ...editingTodo,
                        priority: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Status
                  </label>

                  <select
                    value={editingTodo.status}
                    onChange={(e) =>
                      setEditingTodo({
                        ...editingTodo,
                        status: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Due Date
                </label>

                <input
                  type="date"
                  value={editingTodo.due_date}
                  onChange={(e) =>
                    setEditingTodo({
                      ...editingTodo,
                      due_date: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {actionError && (
                <p className="rounded-lg bg-red-100 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                  {actionError}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTodo(null);
                    setActionError("");
                  }}
                  disabled={savingTask}
                  className="rounded-lg px-4 py-2.5 text-sm text-gray-600 transition hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingTask}
                  className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={16} />
                  {savingTask ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
