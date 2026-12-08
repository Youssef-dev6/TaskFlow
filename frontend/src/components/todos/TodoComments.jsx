
import { useEffect, useState } from "react";
import {
  MessageCircle,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function TodoComments({ todo }) {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  async function loadComments() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/todos/${todo.id}/comments`
      );

      setComments(response.data.comments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load comments"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComments();
  }, [todo.id]);

  function toggleComments() {
    setIsOpen((prev) => !prev);
  }

  async function addComment(e) {
    e.preventDefault();

    const text = commentText.trim();

    if (!text || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await api.post(
        `/todos/${todo.id}/comments`,
        { comment: text }
      );

      if (response.data.comment) {
        setComments((prev) => [
          ...prev,
          response.data.comment,
        ]);
      }

      setCommentText("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to add comment"
      );
    } finally {
      setSending(false);
    }
  }

  async function deleteComment(comment) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?"
    );

    if (!confirmed || deletingId) return;

    setDeletingId(comment.id);
    setError("");

    try {
      await api.delete(`/comments/${comment.id}`);

      setComments((prev) =>
        prev.filter((item) => item.id !== comment.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to delete comment"
      );
    } finally {
      setDeletingId(null);
    }
  }

  function getUserName(comment) {
    const commentUser = comment.user;

    if (!commentUser) return "Unknown User";

    return [
      commentUser.name,
      commentUser.last_name,
    ]
      .filter(Boolean)
      .join(" ");
  }

  function canDelete(comment) {
    return (
      Number(comment.user_id) === Number(user?.id) ||
      user?.role === "admin"
    );
  }

  return (
    <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-700">

      {/* COMMENTS HEADER */}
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

      {/* COMMENTS CONTENT */}
      {isOpen && (
        <div className="mt-3">

          {/* ADD COMMENT */}
          <form
            onSubmit={addComment}
            className="flex gap-2"
          >
            <textarea
              value={commentText}
              onChange={(e) =>
                setCommentText(e.target.value)
              }
              placeholder="Write a comment..."
              rows={2}
              maxLength={5000}
              className="min-w-0 flex-1 resize-y rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-[#252830] dark:text-white"
            />

            <button
              type="submit"
              disabled={!commentText.trim() || sending}
              title="Send comment"
              className="flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-xl bg-violet-600 text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </form>

          {/* ERROR */}
          {error && (
            <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-500 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          {/* COMMENTS LIST */}
          <div className="mt-3 space-y-3">

            {loading ? (
              <p className="py-3 text-center text-xs text-gray-400">
                Loading comments...
              </p>
            ) : comments.length === 0 ? (
              <p className="py-3 text-center text-xs text-gray-400">
                No comments yet.
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl bg-gray-50 p-3 dark:bg-[#252830]"
                >
                  <div className="flex items-start justify-between gap-2">

                    <div className="min-w-0">
                      <p className="break-words text-xs font-semibold text-gray-800 dark:text-gray-200">
                        {getUserName(comment)}
                      </p>

                      <p className="mt-0.5 text-[11px] text-gray-400">
                        {comment.created_at
                          ? new Date(
                              comment.created_at
                            ).toLocaleString()
                          : ""}
                      </p>
                    </div>

                    {canDelete(comment) && (
                      <button
                        type="button"
                        onClick={() =>
                          deleteComment(comment)
                        }
                        disabled={
                          deletingId === comment.id
                        }
                        title="Delete comment"
                        className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-red-100 hover:text-red-500 disabled:opacity-40 dark:hover:bg-red-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
                    {comment.comment}
                  </p>
                </div>
              ))
            )}

          </div>
        </div>
      )}
    </div>
  );
}
