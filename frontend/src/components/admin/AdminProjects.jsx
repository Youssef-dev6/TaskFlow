
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderKanban, Plus, Users, CalendarDays, RefreshCw, Eye,
  ChevronDown, ChevronUp, X, Pencil, Trash2, Save,
} from "lucide-react";
import api from "../../services/api";

function getCollaboratorName(person) {
  return [person.name, person.last_name].filter(Boolean).join(" ");
}

// GET PARTICIPANT PROGRESS FOR A TASK
function getTaskProgress(todo) {
  if (todo.status === "done") return 100;

  const participants = Array.isArray(todo.participants_progress)
    ? todo.participants_progress
    : [];

  if (participants.length > 0) {
    const total = participants.reduce((sum, participant) => {
      const progress = Number(participant.progress ?? 0);
      return sum + (
        Number.isFinite(progress)
          ? Math.min(100, Math.max(0, progress))
          : 0
      );
    }, 0);

    return Math.round(total / participants.length);
  }

  const userProgress = Array.isArray(todo.user_progress)
    ? todo.user_progress
    : [];

  if (userProgress.length > 0) {
    const total = userProgress.reduce((sum, item) => {
      const progress = Number(item.progress ?? 0);
      return sum + (
        Number.isFinite(progress)
          ? Math.min(100, Math.max(0, progress))
          : 0
      );
    }, 0);

    return Math.round(total / userProgress.length);
  }

  const value = Number(todo.progress ?? 0);

  if (!Number.isFinite(value)) return 0;

  return Math.min(100, Math.max(0, value));
}

// CHECK IF TASK HAS SUBTASKS
function hasSubtasks(todo) {
  if (Array.isArray(todo.subtasks)) {
    return todo.subtasks.length > 0;
  }

  if (todo.subtasks_count !== undefined && todo.subtasks_count !== null) {
    return Number(todo.subtasks_count) > 0;
  }

  return false;
}

// TASK PROGRESS BAR
function TaskProgress({ todo }) {
  if (hasSubtasks(todo)) return null;

  const progress = getTaskProgress(todo);

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Progress
        </span>

        <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
          {progress}%
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className="h-full rounded-full bg-violet-600 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

// PROJECT OVERALL PROGRESS
function ProjectProgress({ tasks }) {
  if (tasks.length === 0) {
    return (
      <div className="border-b border-gray-100 p-4 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Overall Project Progress
          </span>
          <span className="text-sm font-bold text-gray-500">0%</span>
        </div>
        <div className="mt-2 h-2.5 w-full rounded-full bg-gray-200 dark:bg-gray-700" />
      </div>
    );
  }

  const totalProgress = Math.round(
    tasks.reduce((total, task) => {
      return total + getTaskProgress(task);
    }, 0) / tasks.length
  );

  return (
    <div className="border-b border-gray-100 p-4 dark:border-gray-700">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Overall Project Progress
        </span>

        <span className="text-sm font-bold text-violet-600 dark:text-violet-400">
          {totalProgress}%
        </span>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className="h-full rounded-full bg-violet-600 transition-all duration-500"
          style={{ width: `${totalProgress}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Average progress across {tasks.length} tasks
      </p>
    </div>
  );
}

function ProjectCard({ project, users, todos, onTaskCreated }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [userId, setUserId] = useState("");
  const [selectedCollaboratorIds, setSelectedCollaboratorIds] = useState([]);
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");

  const [editTitle, setEditTitle] = useState(project.title);
  const [editColor, setEditColor] = useState(project.color_code || "#8B5CF6");

  const [showForm, setShowForm] = useState(false);
  const [showTasks, setShowTasks] = useState(true);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [membersSaving, setMembersSaving] = useState(false);
  const [memberActionLoading, setMemberActionLoading] = useState(null);
  const [membersError, setMembersError] = useState("");
  const [membersSuccess, setMembersSuccess] = useState("");

  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const projectTasks = todos.filter(
    (todo) => Number(todo.list_id) === Number(project.id)
  );

  const projectMembers = project.members || [];
  const membersCount = projectMembers.length;

  const availableUsers = users.filter(
    (user) =>
      user.role !== "admin" &&
      !projectMembers.some((member) => Number(member.id) === Number(user.id))
  );

  const completedCount = projectTasks.filter(
    (todo) => todo.status === "done"
  ).length;

  // ASSIGN TASK
  const handleAssignTask = async (e) => {
    e.preventDefault();
    setError("");

    if (!userId) {
      setError("Please select a task owner.");
      return;
    }

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.post(
        `/admin/projects/${project.id}/todos`,
        {
          user_id: Number(userId),
          title: title.trim(),
          description,
          priority,
          due_date: dueDate || null,
        }
      );

      const taskId = response.data.task?.id;

      if (!taskId) {
        throw new Error(
          "The task was created, but the server did not return its ID."
        );
      }

      const collaboratorIds = selectedCollaboratorIds
        .map(Number)
        .filter((id) => id !== Number(userId));

      if (collaboratorIds.length > 0) {
        try {
          await api.post(`/admin/todos/${taskId}/collaborators`, {
            user_ids: collaboratorIds,
          });
        } catch (shareError) {
          setTitle("");
          setDescription("");
          setUserId("");
          setSelectedCollaboratorIds([]);
          setPriority("medium");
          setDueDate("");
          setShowForm(false);
          await onTaskCreated();

          setError(
            shareError.response?.data?.message ||
              "Task created successfully, but sharing it with collaborators failed."
          );
          return;
        }
      }

      setTitle("");
      setDescription("");
      setUserId("");
      setSelectedCollaboratorIds([]);
      setPriority("medium");
      setDueDate("");
      setShowForm(false);

      await onTaskCreated();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to assign task."
      );
    } finally {
      setSaving(false);
    }
  };

  // MANAGE PROJECT MEMBERS
  const handleAddMembers = async (e) => {
    e.preventDefault();
    setMembersError("");
    setMembersSuccess("");

    if (selectedMemberIds.length === 0) {
      setMembersError("Please select at least one user.");
      return;
    }

    try {
      setMembersSaving(true);

      await api.post(`/admin/projects/${project.id}/members`, {
        user_ids: selectedMemberIds.map(Number),
      });

      setSelectedMemberIds([]);
      setMembersSuccess("Members added successfully.");
      await onTaskCreated();
    } catch (err) {
      setMembersError(
        err.response?.data?.message || "Failed to add project members."
      );
    } finally {
      setMembersSaving(false);
    }
  };

  const handleRemoveMember = async (member) => {
    const confirmed = window.confirm(
      `Remove ${member.name} from "${project.title}"?`
    );

    if (!confirmed) return;

    setMembersError("");
    setMembersSuccess("");

    try {
      setMemberActionLoading(member.id);

      await api.delete(
        `/admin/projects/${project.id}/members/${member.id}`
      );

      setMembersSuccess("Member removed successfully.");
      await onTaskCreated();
    } catch (err) {
      setMembersError(
        err.response?.data?.message ||
          "Could not remove this member. They may have assigned tasks."
      );
    } finally {
      setMemberActionLoading(null);
    }
  };

  // EDIT PROJECT
  const handleEditProject = async (e) => {
    e.preventDefault();
    setError("");

    if (!editTitle.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      setEditing(true);

      await api.put(`/admin/projects/${project.id}`, {
        title: editTitle.trim(),
        color_code: editColor,
      });

      setShowEditForm(false);
      await onTaskCreated();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update project."
      );
    } finally {
      setEditing(false);
    }
  };

  // DELETE PROJECT
  const handleDeleteProject = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.title}"?\n\nAll tasks inside this project will also be deleted.`
    );

    if (!confirmed) return;

    setError("");

    try {
      setDeleting(true);
      await api.delete(`/admin/projects/${project.id}`);
      await onTaskCreated();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete project."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
      {/* PROJECT HEADER */}
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-5 dark:border-gray-700">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${project.color_code || "#8B5CF6"}20`,
              color: project.color_code || "#8B5CF6",
            }}
          >
            <FolderKanban size={23} />
          </span>

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-gray-900 dark:text-white">
              {project.title}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Project #{project.id}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
          {projectTasks.length} Tasks
        </span>
      </div>

      {/* PROJECT OVERALL PROGRESS */}
      <ProjectProgress tasks={projectTasks} />

      {/* PROJECT STATISTICS */}
      <div className="grid grid-cols-3 gap-2 border-b border-gray-100 p-4 dark:border-gray-700">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Members</p>
          <p className="mt-1 flex items-center gap-1.5 font-semibold text-gray-900 dark:text-white">
            <Users size={15} className="text-violet-500" />
            {membersCount}
          </p>
          <button
            type="button"
            onClick={() => {
              setShowMembersModal(true);
              setMembersError("");
              setMembersSuccess("");
            }}
            className="mt-2 text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
          >
            Manage Members
          </button>
        </div>

        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Completed</p>
          <p className="mt-1 font-semibold text-green-600">{completedCount}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Remaining</p>
          <p className="mt-1 font-semibold text-gray-900 dark:text-white">
            {projectTasks.length - completedCount}
          </p>
        </div>
      </div>

      {/* PROJECT ACTIONS */}
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            Project Tasks
          </h4>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/admin/projects/${project.id}`)}
              className="flex items-center gap-1.5 rounded-lg border border-violet-200 px-3 py-2 text-xs font-medium text-violet-700 transition hover:bg-violet-50 dark:border-violet-500/30 dark:text-violet-300 dark:hover:bg-violet-500/10"
            >
              <Eye size={14} />
              View Details
            </button>

            <button
              type="button"
              onClick={() => {
                setShowMembersModal(true);
                setMembersError("");
                setMembersSuccess("");
              }}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
            >
              <Users size={14} />
              Members ({membersCount})
            </button>

            <button
              type="button"
              onClick={() => {
                setEditTitle(project.title);
                setEditColor(project.color_code || "#8B5CF6");
                setShowEditForm(!showEditForm);
                setShowForm(false);
                setError("");
              }}
              className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-50 dark:border-blue-500/30 dark:text-blue-400"
            >
              <Pencil size={14} />
              Edit
            </button>

            <button
              type="button"
              onClick={handleDeleteProject}
              disabled={deleting}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/30 dark:text-red-400"
            >
              <Trash2 size={14} />
              {deleting ? "Deleting..." : "Delete"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(!showForm);
                setShowEditForm(false);
                setError("");
              }}
              className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-700"
            >
              <Plus size={15} />
              Assign Task
            </button>
          </div>
        </div>

        {/* EDIT PROJECT FORM */}
        {showEditForm && (
          <form
            onSubmit={handleEditProject}
            className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-500/20 dark:bg-blue-500/5"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-white">
                Edit Project
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowEditForm(false);
                  setError("");
                }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                <X size={17} />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Project Name
              </label>
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                placeholder="Project name"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Project Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                  className="h-10 w-16 cursor-pointer rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-900"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {editColor}
                </span>
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-100 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowEditForm(false);
                  setError("");
                }}
                className="rounded-lg px-4 py-2 text-xs text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editing}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={14} />
                {editing ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}

        {/* ASSIGN TASK FORM */}
        {showForm && (
          <form
            onSubmit={handleAssignTask}
            className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-500/20 dark:bg-violet-500/5"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-white">
                Assign New Task
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                <X size={17} />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Task Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Example: Create Login Page"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Task description..."
                rows={3}
                className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Assign To
              </label>
              <select
                value={userId}
                onChange={(e) => {
                  setUserId(e.target.value);
                  setSelectedCollaboratorIds([]);
                }}
                required
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Select a project member</option>
                {projectMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} {member.last_name || ""} — {member.email}
                  </option>
                ))}
              </select>
              {projectMembers.length === 0 && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                  Add members to this project before assigning tasks.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Share Task With (Optional)
              </label>

              {!userId ? (
                <p className="rounded-lg bg-gray-100 p-3 text-xs text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  Select a task owner first. Other project members will appear here.
                </p>
              ) : projectMembers.filter(
                  (member) => Number(member.id) !== Number(userId)
                ).length === 0 ? (
                <p className="rounded-lg bg-gray-100 p-3 text-xs text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                  There are no other project members to share this task with.
                </p>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  {projectMembers
                    .filter((member) => Number(member.id) !== Number(userId))
                    .map((member) => (
                      <label
                        key={member.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCollaboratorIds.includes(String(member.id))}
                          onChange={(e) => {
                            setSelectedCollaboratorIds((current) =>
                              e.target.checked
                                ? [...current, String(member.id)]
                                : current.filter((id) => id !== String(member.id))
                            );
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                            {member.name} {member.last_name || ""}
                          </span>
                          <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                            {member.email}
                          </span>
                        </span>
                      </label>
                    ))}
                </div>
              )}

              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                You can select multiple members. The task owner is not added as a collaborator.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-100 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                className="rounded-lg px-4 py-2 text-xs text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || projectMembers.length === 0}
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Assigning..." : "Assign Task"}
              </button>
            </div>
          </form>
        )}

        {/* MANAGE MEMBERS MODAL */}
        {showMembersModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-gray-800">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Manage Project Members
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {project.title} · Project #{project.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowMembersModal(false);
                    setSelectedMemberIds([]);
                    setMembersError("");
                    setMembersSuccess("");
                  }}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                  aria-label="Close members modal"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Current Members ({projectMembers.length})
                  </h4>

                  {projectMembers.length === 0 ? (
                    <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                      No members added to this project yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {projectMembers.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                              {member.name} {member.last_name || ""}
                            </p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              {member.email}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member)}
                            disabled={memberActionLoading === member.id}
                            className="shrink-0 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
                          >
                            {memberActionLoading === member.id ? "Removing..." : "Remove"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-200 pt-4 dark:border-gray-700">
                  <h4 className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                    Add Users
                  </h4>

                  {availableUsers.length === 0 ? (
                    <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                      There are no available users to add.
                    </p>
                  ) : (
                    <form onSubmit={handleAddMembers} className="space-y-3">
                      <div className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                        {availableUsers.map((user) => (
                          <label
                            key={user.id}
                            className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            <input
                              type="checkbox"
                              checked={selectedMemberIds.includes(String(user.id))}
                              onChange={(e) => {
                                setSelectedMemberIds((current) =>
                                  e.target.checked
                                    ? [...current, String(user.id)]
                                    : current.filter((id) => id !== String(user.id))
                                );
                              }}
                              className="h-4 w-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                                {user.name} {user.last_name || ""}
                              </span>
                              <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                                {user.email}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={membersSaving || selectedMemberIds.length === 0}
                          className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {membersSaving ? "Adding..." : `Add Selected (${selectedMemberIds.length})`}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {membersError && (
                  <p className="rounded-lg bg-red-100 p-3 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-400">
                    {membersError}
                  </p>
                )}
                {membersSuccess && (
                  <p className="rounded-lg bg-green-100 p-3 text-xs text-green-700 dark:bg-green-500/10 dark:text-green-400">
                    {membersSuccess}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* GENERAL ERROR */}
        {error && !showForm && !showEditForm && (
          <p className="rounded-lg bg-red-100 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}

        {/* TASK LIST */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowTasks(!showTasks)}
            className="flex w-full items-center justify-between rounded-lg py-2 text-left text-xs font-medium text-gray-500 hover:text-violet-600 dark:text-gray-400"
          >
            <span>{projectTasks.length} assigned tasks</span>
            {showTasks ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showTasks && (
            projectTasks.length === 0 ? (
              <p className="rounded-xl bg-gray-50 p-4 text-center text-sm text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                No tasks in this project yet.
              </p>
            ) : (
              projectTasks.map((todo) => {
                const collaborators = Array.isArray(todo.collaborators)
                  ? todo.collaborators
                  : [];

                return (
                  <div
                    key={todo.id}
                    className="rounded-xl border border-gray-100 p-3 dark:border-gray-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-800 dark:text-gray-100">
                          {todo.title}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <Users size={13} />
                          <span className="font-medium">Owner:</span>
                          {todo.user_name || "Unknown"} {todo.user_last_name || ""}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-full bg-gray-100 px-2 py-1 text-xs capitalize text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                        {(todo.status || "todo").replace("_", " ")}
                      </span>
                    </div>

                    <TaskProgress todo={todo} />

                    {collaborators.length > 0 && (
                      <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-500/20 dark:bg-violet-500/5">
                        <div className="mb-2 flex items-center gap-2">
                          <Users size={14} className="text-violet-600 dark:text-violet-400" />
                          <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                            Shared Task
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 dark:text-gray-300">
                          <span className="font-semibold">Collaborators:</span>{" "}
                          {collaborators.map(getCollaboratorName).filter(Boolean).join(", ")}
                        </p>
                      </div>
                    )}

                    {todo.due_date && (
                      <p className="mt-2 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <CalendarDays size={13} />
                        Due: {String(todo.due_date).slice(0, 10)}
                      </p>
                    )}
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );
}

function AdminProjects() {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [todos, setTodos] = useState([]);

  const [title, setTitle] = useState("");
  const [colorCode, setColorCode] = useState("#8B5CF6");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // LOAD DATA
  const loadData = async (isRefresh = false) => {
    try {
      setError("");

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [projectsRes, usersRes, todosRes] = await Promise.all([
        api.get("/admin/projects"),
        api.get("/admin/users"),
        api.get("/admin/todos"),
      ]);

      setProjects(projectsRes.data.projects || []);
      setUsers(usersRes.data.users || []);
      setTodos(todosRes.data.todos || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load projects."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // CREATE PROJECT
  const createProject = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Project name is required.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/admin/projects", {
        title: title.trim(),
        color_code: colorCode,
      });

      setTitle("");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create project."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-sm text-gray-500 dark:text-gray-400">
        <RefreshCw size={18} className="animate-spin" />
        Loading projects...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Projects Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create projects, assign tasks and manage your team.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* CREATE PROJECT */}
      <form
        onSubmit={createProject}
        className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1">
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            New Project Name
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Example: Website Development"
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-violet-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Project Color
          </label>
          <input
            type="color"
            value={colorCode}
            onChange={(e) => setColorCode(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-900 sm:w-16"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={17} />
          {saving ? "Creating..." : "Create Project"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {/* PROJECTS SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Projects</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            {projects.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            {todos.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">Assigned Members</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            {new Set(todos.map((todo) => todo.user_id)).size}
          </p>
        </div>
      </div>

      {/* PROJECTS LIST */}
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-gray-800">
          <FolderKanban size={40} className="mx-auto mb-3 text-gray-400" />
          <h3 className="font-semibold text-gray-800 dark:text-white">
            No Projects Yet
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create your first project to start assigning tasks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              users={users}
              todos={todos}
              onTaskCreated={loadData}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminProjects;
