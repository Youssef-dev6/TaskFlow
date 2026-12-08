
import { useEffect, useState } from "react";
import {
  FolderKanban,
  CalendarDays,
  GripVertical,
  CheckCircle2,
  Clock3,
  Circle,
  Users,
  UserRound,
  MessageCircle,
  Send,
  Loader2,
  Trash2,
} from "lucide-react";

import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";

import { CSS } from "@dnd-kit/utilities";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const columns = [
  {
    id: "todo",
    title: "To Do",
    icon: Circle,
    color: "text-gray-500",
    style: "border-gray-200 dark:border-gray-700",
  },
  {
    id: "in_progress",
    title: "In Progress",
    icon: Clock3,
    color: "text-blue-500",
    style: "border-blue-200 dark:border-blue-500/30",
  },
  {
    id: "done",
    title: "Done",
    icon: CheckCircle2,
    color: "text-green-500",
    style: "border-green-200 dark:border-green-500/30",
  },
];

function DraggableTask({ todo, disabled, children }) {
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
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.4 : 1,
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
  };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        title="Drag task"
        aria-label={`Move ${todo.title}`}
        disabled={disabled}
        className="absolute right-3 top-3 z-20 flex cursor-grab touch-none items-center justify-center rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600 active:cursor-grabbing disabled:cursor-not-allowed dark:hover:bg-violet-500/10 dark:hover:text-violet-300"
      >
        <GripVertical size={18} />
      </button>

      {children}
    </div>
  );
}

function DroppableColumn({ id, status, className, children }) {
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { status },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${className} ${
        isOver
          ? "ring-2 ring-violet-400 ring-offset-2 dark:ring-offset-gray-900"
          : ""
      }`}
    >
      {children}
    </div>
  );
}

function AssignedProjects() {
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingTodo, setUpdatingTodo] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const [savingProgress, setSavingProgress] = useState({});
  const [progressErrors, setProgressErrors] = useState({});

  const [openComments, setOpenComments] = useState({});
  const [commentsByTodo, setCommentsByTodo] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [sendingComment, setSendingComment] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [deletingComment, setDeletingComment] = useState({});

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await api.get("/my-projects");
        setProjects(response.data.projects || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load assigned projects.");
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const formatCommentDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleString();
  };

  const updateTaskProgress = async (todoId, newProgress) => {
    const progress = Math.min(
      100,
      Math.max(0, Number(newProgress) || 0)
    );

    if (savingProgress[todoId]) return;

    setProjects((prevProjects) =>
      prevProjects.map((project) => ({
        ...project,
        todos: (project.todos || []).map((todo) =>
          todo.id === todoId
            ? { ...todo, progress, my_progress: progress }
            : todo
        ),
      }))
    );

    setSavingProgress((prev) => ({
      ...prev,
      [todoId]: true,
    }));

    setProgressErrors((prev) => ({
      ...prev,
      [todoId]: "",
    }));

    try {
      const response = await api.put(
        `/todos/${todoId}/my-progress`,
        { progress }
      );

      const savedProgress = Number(
        response.data.progress ?? progress
      );

      setProjects((prevProjects) =>
        prevProjects.map((project) => ({
          ...project,
          todos: (project.todos || []).map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
                  progress: savedProgress,
                  my_progress: savedProgress,
                }
              : todo
          ),
        }))
      );
    } catch (err) {
      console.error("Failed to update task progress:", err);

      setProgressErrors((prev) => ({
        ...prev,
        [todoId]:
          err.response?.data?.message ||
          "Failed to save progress. Please try again.",
      }));
    } finally {
      setSavingProgress((prev) => ({
        ...prev,
        [todoId]: false,
      }));
    }
  };

  const fetchComments = async (todoId) => {
    setLoadingComments((prev) => ({
      ...prev,
      [todoId]: true,
    }));

    setCommentErrors((prev) => ({
      ...prev,
      [todoId]: "",
    }));

    try {
      const response = await api.get(
        `/todos/${todoId}/comments`
      );

      setCommentsByTodo((prev) => ({
        ...prev,
        [todoId]: response.data.comments || [],
      }));
    } catch (err) {
      console.error("Failed to load comments:", err);

      setCommentErrors((prev) => ({
        ...prev,
        [todoId]:
          err.response?.data?.message ||
          "Failed to load comments. Please try again.",
      }));
    } finally {
      setLoadingComments((prev) => ({
        ...prev,
        [todoId]: false,
      }));
    }
  };

  const toggleComments = async (todoId) => {
    const willOpen = !openComments[todoId];

    setOpenComments((prev) => ({
      ...prev,
      [todoId]: willOpen,
    }));

    if (
      willOpen &&
      !Object.prototype.hasOwnProperty.call(
        commentsByTodo,
        todoId
      )
    ) {
      await fetchComments(todoId);
    }
  };

  const addComment = async (todoId) => {
    const commentText = (
      commentInputs[todoId] || ""
    ).trim();

    if (!commentText || sendingComment[todoId]) return;

    setSendingComment((prev) => ({
      ...prev,
      [todoId]: true,
    }));

    setCommentErrors((prev) => ({
      ...prev,
      [todoId]: "",
    }));

    try {
      const response = await api.post(
        `/todos/${todoId}/comments`,
        { comment: commentText }
      );

      const newComment = response.data.comment;

      if (newComment) {
        setCommentsByTodo((prev) => ({
          ...prev,
          [todoId]: [
            ...(prev[todoId] || []),
            newComment,
          ],
        }));
      }

      setCommentInputs((prev) => ({
        ...prev,
        [todoId]: "",
      }));
    } catch (err) {
      console.error("Failed to add comment:", err);

      setCommentErrors((prev) => ({
        ...prev,
        [todoId]:
          err.response?.data?.message ||
          "Failed to send comment. Please try again.",
      }));
    } finally {
      setSendingComment((prev) => ({
        ...prev,
        [todoId]: false,
      }));
    }
  };

  // Only comment author or admin can delete.
  const canDeleteComment = (comment) => {
    return (
      Number(comment.user_id) === Number(user?.id) ||
      user?.role === "admin"
    );
  };

  const deleteComment = async (todoId, comment) => {
    if (!canDeleteComment(comment)) return;
    if (deletingComment[comment.id]) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?"
    );

    if (!confirmed) return;

    setDeletingComment((prev) => ({
      ...prev,
      [comment.id]: true,
    }));

    setCommentErrors((prev) => ({
      ...prev,
      [todoId]: "",
    }));

    try {
      await api.delete(`/comments/${comment.id}`);

      setCommentsByTodo((prev) => ({
        ...prev,
        [todoId]: (prev[todoId] || []).filter(
          (item) => item.id !== comment.id
        ),
      }));
    } catch (err) {
      console.error("Failed to delete comment:", err);

      setCommentErrors((prev) => ({
        ...prev,
        [todoId]:
          err.response?.data?.message ||
          "Failed to delete comment. Please try again.",
      }));
    } finally {
      setDeletingComment((prev) => ({
        ...prev,
        [comment.id]: false,
      }));
    }
  };

  const updateTaskStatus = async (todoId, newStatus) => {
    let previousStatus = null;

    setProjects((prevProjects) =>
      prevProjects.map((project) => ({
        ...project,
        todos: (project.todos || []).map((todo) => {
          if (todo.id === todoId) {
            previousStatus = todo.status;

            return {
              ...todo,
              status: newStatus,
              is_completed: newStatus === "done",
            };
          }

          return todo;
        }),
      }))
    );

    setUpdatingTodo(todoId);

    try {
      await api.put(`/todos/${todoId}`, {
        status: newStatus,
      });
    } catch (err) {
      console.error("Failed to update task status:", err);

      setProjects((prevProjects) =>
        prevProjects.map((project) => ({
          ...project,
          todos: (project.todos || []).map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
                  status: previousStatus,
                  is_completed: previousStatus === "done",
                }
              : todo
          ),
        }))
      );

      alert("Failed to update task status.");
    } finally {
      setUpdatingTodo(null);
    }
  };

  const handleDragStart = ({ active }) => {
    console.log(
      "Dragging task:",
      active.data.current?.todo?.id
    );
  };

  const handleDragEnd = async ({ active, over }) => {
    if (!over) return;

    const todo = active.data.current?.todo;
    const newStatus = over.data.current?.status;

    if (!todo || !newStatus) return;
    if (todo.status === newStatus) return;
    if (updatingTodo === todo.id) return;

    await updateTaskStatus(todo.id, newStatus);
  };

  if (loading) {
    return (
      <div className="py-6 text-sm text-gray-500">
        Loading projects...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
        {error}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
        <FolderKanban
          size={40}
          className="mx-auto mb-3 text-gray-400"
        />

        <h3 className="font-semibold text-gray-800 dark:text-white">
          No Assigned Projects
        </h3>

        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Projects assigned to you by Admin will appear here.
        </p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <section className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            My Projects
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Drag tasks using the handle to update their status and adjust
            their progress.
          </p>
        </div>

        {projects.map((project) => {
          const todos = project.todos || [];

          const completedTasks = todos.filter(
            (todo) => todo.status === "done"
          ).length;

          return (
            <div key={project.id} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${
                        project.color_code || "#8B5CF6"
                      }20`,
                      color: project.color_code || "#8B5CF6",
                    }}
                  >
                    <FolderKanban size={22} />
                  </div>

                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white">
                      {project.title}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {todos.length} tasks · {completedTasks} completed
                    </p>
                  </div>
                </div>

                <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${
                        todos.length
                          ? (completedTasks / todos.length) * 100
                          : 0
                      }%`,
                      backgroundColor:
                        project.color_code || "#8B5CF6",
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {columns.map((column) => {
                  const Icon = column.icon;

                  const columnTasks = todos.filter(
                    (todo) => todo.status === column.id
                  );

                  return (
                    <DroppableColumn
                      key={`${project.id}-${column.id}`}
                      id={`project-${project.id}-column-${column.id}`}
                      status={column.id}
                      className={`min-h-[300px] min-w-0 rounded-2xl border bg-gray-50/80 p-3 transition dark:bg-gray-900/40 ${column.style}`}
                    >
                      <div className="mb-4 flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          <Icon size={18} className={column.color} />

                          <h4 className="font-semibold text-gray-800 dark:text-gray-100">
                            {column.title}
                          </h4>
                        </div>

                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 shadow-sm dark:bg-gray-800 dark:text-gray-300">
                          {columnTasks.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {columnTasks.map((todo) => {
                          const taskProgress = Math.min(
                            100,
                            Math.max(
                              0,
                              Number(
                                todo.my_progress ?? todo.progress
                              ) || 0
                            )
                          );

                          const completedSubtasks = (
                            todo.subtasks || []
                          ).filter(
                            (subtask) => subtask.is_completed
                          ).length;

                          return (
                            <DraggableTask
                              key={todo.id}
                              todo={todo}
                              disabled={updatingTodo === todo.id}
                            >
                              <div className="group min-h-[180px] shrink-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
                                <div className="mb-3 flex items-start justify-between gap-2 pr-8">
                                  <h5 className="font-semibold text-gray-800 dark:text-white">
                                    {todo.title}
                                  </h5>
                                </div>

                                {(todo.is_shared ||
                                  todo.collaborators?.length > 0) && (
                                  <div className="mb-3 space-y-2 rounded-lg border border-violet-200 bg-violet-50 p-3 dark:border-violet-500/30 dark:bg-violet-500/10">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                                      <Users size={13} />
                                      Shared with you
                                    </span>

                                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                                      <UserRound
                                        size={14}
                                        className="shrink-0"
                                      />

                                      <span>
                                        Owner:{" "}
                                        {todo.user?.name ||
                                          todo.user_name ||
                                          "Unknown"}{" "}
                                        {todo.user?.last_name ||
                                          todo.user_last_name ||
                                          ""}
                                      </span>
                                    </div>

                                    {todo.collaborators?.length > 0 && (
                                      <div className="text-xs text-gray-600 dark:text-gray-300">
                                        <div className="mb-1 flex items-center gap-2">
                                          <Users size={14} />
                                          <span>Collaborators:</span>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                          {todo.collaborators.map(
                                            (collaborator) => (
                                              <span
                                                key={collaborator.id}
                                                className="rounded-full bg-white px-2 py-1 text-xs text-violet-700 dark:bg-gray-800 dark:text-violet-300"
                                              >
                                                {collaborator.name}{" "}
                                                {collaborator.last_name || ""}
                                              </span>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {todo.description && (
                                  <p className="mb-3 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                                    {todo.description}
                                  </p>
                                )}

                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-medium capitalize text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                                    {todo.priority || "medium"}
                                  </span>

                                  {todo.due_date && (
                                    <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                                      <CalendarDays size={13} />
                                      {todo.due_date}
                                    </span>
                                  )}
                                </div>

                                {todo.subtasks?.length > 0 && (
                                  <div className="mb-3 flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-gray-900/60">
                                    <span className="text-gray-500 dark:text-gray-400">
                                      Subtasks
                                    </span>

                                    <span className="font-semibold text-gray-700 dark:text-gray-200">
                                      {completedSubtasks} /{" "}
                                      {todo.subtasks.length} completed
                                    </span>
                                  </div>
                                )}

                                <div className="mb-4 rounded-xl border border-violet-100 bg-violet-50/60 p-3 dark:border-violet-500/20 dark:bg-violet-500/5">
                                  <div className="mb-2 flex items-center justify-between">
                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                      Task Progress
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
                                      style={{
                                        width: `${taskProgress}%`,
                                      }}
                                    />
                                  </div>

                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    value={taskProgress}
                                    onChange={(e) => {
                                      const value = Number(e.target.value);

                                      setProjects((prevProjects) =>
                                        prevProjects.map((project) => ({
                                          ...project,
                                          todos: (project.todos || []).map(
                                            (task) =>
                                              task.id === todo.id
                                                ? {
                                                    ...task,
                                                    progress: value,
                                                    my_progress: value,
                                                  }
                                                : task
                                          ),
                                        }))
                                      );
                                    }}
                                    onPointerUp={(e) =>
                                      updateTaskProgress(
                                        todo.id,
                                        e.currentTarget.value
                                      )
                                    }
                                    onKeyUp={(e) => {
                                      if (
                                        [
                                          "ArrowLeft",
                                          "ArrowRight",
                                          "Home",
                                          "End",
                                        ].includes(e.key)
                                      ) {
                                        updateTaskProgress(
                                          todo.id,
                                          e.currentTarget.value
                                        );
                                      }
                                    }}
                                    disabled={savingProgress[todo.id]}
                                    className="mt-3 w-full cursor-pointer accent-violet-600 disabled:cursor-wait"
                                    aria-label="Update task progress"
                                  />

                                  <div className="mt-1 flex items-center justify-between text-xs text-gray-400">
                                    <span>0%</span>

                                    <span>
                                      {savingProgress[todo.id]
                                        ? "Saving..."
                                        : "Adjust progress"}
                                    </span>

                                    <span>100%</span>
                                  </div>

                                  {progressErrors[todo.id] && (
                                    <p className="mt-2 text-xs text-red-500 dark:text-red-400">
                                      {progressErrors[todo.id]}
                                    </p>
                                  )}
                                </div>

                                {/* Comments Section */}
                                <div className="mb-3 border-t border-gray-100 pt-3 dark:border-gray-700">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleComments(todo.id)
                                    }
                                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm font-medium text-violet-600 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
                                  >
                                    <span className="flex items-center gap-2">
                                      <MessageCircle size={16} />
                                      Comments

                                      {commentsByTodo[todo.id] && (
                                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs dark:bg-violet-500/20">
                                          {commentsByTodo[todo.id].length}
                                        </span>
                                      )}
                                    </span>

                                    <span>
                                      {openComments[todo.id] ? "−" : "+"}
                                    </span>
                                  </button>

                                  {openComments[todo.id] && (
                                    <div className="mt-3 space-y-3">
                                      {loadingComments[todo.id] && (
                                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-500">
                                          <Loader2
                                            size={15}
                                            className="animate-spin"
                                          />
                                          Loading comments...
                                        </div>
                                      )}

                                      {commentErrors[todo.id] && (
                                        <div className="rounded-lg bg-red-50 p-2 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                                          {commentErrors[todo.id]}

                                          <button
                                            type="button"
                                            onClick={() =>
                                              fetchComments(todo.id)
                                            }
                                            className="ml-2 font-semibold underline"
                                          >
                                            Retry
                                          </button>
                                        </div>
                                      )}

                                      {!loadingComments[todo.id] &&
                                        !commentErrors[todo.id] && (
                                          <div className="max-h-64 space-y-3 overflow-y-auto">
                                            {commentsByTodo[todo.id]?.length >
                                            0 ? (
                                              commentsByTodo[todo.id].map(
                                                (comment) => (
                                                  <div
                                                    key={comment.id}
                                                    className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900/70"
                                                  >
                                                    <div className="mb-2 flex items-start justify-between gap-2">
                                                      <div>
                                                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                                          {comment.user?.name ||
                                                            "User"}{" "}
                                                          {comment.user?.last_name ||
                                                            ""}
                                                        </span>

                                                        <p className="mt-1 text-[10px] text-gray-400">
                                                          {formatCommentDate(
                                                            comment.created_at
                                                          )}
                                                        </p>
                                                      </div>

                                                      {canDeleteComment(
                                                        comment
                                                      ) && (
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            deleteComment(
                                                              todo.id,
                                                              comment
                                                            )
                                                          }
                                                          disabled={
                                                            deletingComment[
                                                              comment.id
                                                            ]
                                                          }
                                                          title="Delete comment"
                                                          aria-label="Delete comment"
                                                          className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-red-100 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-500/10"
                                                        >
                                                          {deletingComment[
                                                            comment.id
                                                          ] ? (
                                                            <Loader2
                                                              size={15}
                                                              className="animate-spin"
                                                            />
                                                          ) : (
                                                            <Trash2 size={15} />
                                                          )}
                                                        </button>
                                                      )}
                                                    </div>

                                                    <p className="whitespace-pre-wrap break-words text-sm text-gray-600 dark:text-gray-300">
                                                      {comment.comment}
                                                    </p>
                                                  </div>
                                                )
                                              )
                                            ) : (
                                              <p className="py-3 text-center text-xs text-gray-400">
                                                No comments yet. Be the first to
                                                comment!
                                              </p>
                                            )}
                                          </div>
                                        )}

                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          addComment(todo.id);
                                        }}
                                        className="flex items-end gap-2"
                                      >
                                        <textarea
                                          rows={2}
                                          value={
                                            commentInputs[todo.id] || ""
                                          }
                                          onChange={(e) =>
                                            setCommentInputs((prev) => ({
                                              ...prev,
                                              [todo.id]: e.target.value,
                                            }))
                                          }
                                          placeholder="Write a comment..."
                                          className="min-w-0 flex-1 resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none transition focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                        />

                                        <button
                                          type="submit"
                                          disabled={
                                            sendingComment[todo.id] ||
                                            !(commentInputs[todo.id] || "").trim()
                                          }
                                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                                          title="Send comment"
                                        >
                                          {sendingComment[todo.id] ? (
                                            <Loader2
                                              size={17}
                                              className="animate-spin"
                                            />
                                          ) : (
                                            <Send size={17} />
                                          )}
                                        </button>
                                      </form>
                                    </div>
                                  )}
                                </div>

                                <div className="border-t border-gray-100 pt-3 dark:border-gray-700">
                                  <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">
                                    Change status
                                  </label>

                                  <select
                                    value={todo.status}
                                    disabled={updatingTodo === todo.id}
                                    onChange={(e) =>
                                      updateTaskStatus(
                                        todo.id,
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-violet-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                  >
                                    <option value="todo">To Do</option>
                                    <option value="in_progress">
                                      In Progress
                                    </option>
                                    <option value="done">Done</option>
                                  </select>

                                  {updatingTodo === todo.id && (
                                    <p className="mt-1 text-xs text-violet-500">
                                      Updating...
                                    </p>
                                  )}
                                </div>
                              </div>
                            </DraggableTask>
                          );
                        })}

                        {columnTasks.length === 0 && (
                          <div className="flex min-h-[130px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 text-center dark:border-gray-700">
                            <Icon
                              size={24}
                              className="mb-2 text-gray-400"
                            />

                            <p className="text-xs text-gray-400">
                              Drop tasks here
                            </p>
                          </div>
                        )}
                      </div>
                    </DroppableColumn>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </DndContext>
  );
}

export default AssignedProjects;
