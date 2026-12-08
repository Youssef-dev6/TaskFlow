
import { useEffect, useRef, useState } from "react";
import { Paperclip, Upload, Download, Trash2, FileText, RefreshCw } from "lucide-react";
import api from "../../services/api";

function formatFileSize(bytes) {
  if (!bytes) return "0 KB";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TodoAttachments({ todo }) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);

  const loadAttachments = async () => {
    if (!todo?.id) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/todos/${todo.id}/attachments`);

      setAttachments(response.data.attachments || []);
    } catch (err) {
      console.error("Load attachments error:", err);
      setError(
        err.response?.data?.message || "Failed to load attachments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttachments();
  }, [todo?.id]);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    const allowedExtensions = [
      "pdf", "doc", "docx", "xls", "xlsx", "csv",
      "txt", "png", "jpg", "jpeg", "webp",
    ];

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("This file type is not allowed.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setError("");

      const formData = new FormData();
formData.append("file", file);

const response = await api.post(
  `/todos/${todo.id}/attachments`,
  formData,
  {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  }
);

      if (response.data.attachment) {
        setAttachments((previous) => [
          response.data.attachment,
          ...previous,
        ]);
      } else {
        await loadAttachments();
      }
    } catch (err) {
      console.error("Upload attachment error:", err);
      setError(
        err.response?.data?.message || "Failed to upload the file."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleDownload = async (attachment) => {
    try {
      setDownloadingId(attachment.id);
      setError("");

      const response = await api.get(
        `/todos/${todo.id}/attachments/${attachment.id}/download`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = attachment.original_name || "attachment";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("Download attachment error:", err);
      setError("Failed to download this file.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (attachment) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${attachment.original_name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(attachment.id);
      setError("");

      await api.delete(
        `/todos/${todo.id}/attachments/${attachment.id}`
      );

      setAttachments((previous) =>
        previous.filter((item) => item.id !== attachment.id)
      );
    } catch (err) {
      console.error("Delete attachment error:", err);
      setError(
        err.response?.data?.message || "Failed to delete this file."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Paperclip size={17} className="text-gray-500 dark:text-gray-400" />

          <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            Attachments
          </h4>

          <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            {attachments.length}
          </span>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
            onChange={handleUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            {uploading ? "Uploading..." : "Upload file"}
          </button>
        </div>
      </div>

      <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
        PDF, Office documents, CSV, TXT or images. Maximum size: 10 MB.
      </p>

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-xs text-gray-500 dark:text-gray-400">
          <RefreshCw size={14} className="animate-spin" />
          Loading attachments...
        </div>
      ) : attachments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-5 text-center dark:border-gray-700">
          <FileText
            size={22}
            className="mx-auto mb-2 text-gray-400"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No attachments yet.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">
                  <FileText size={18} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                    {attachment.original_name}
                  </p>

                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(attachment.file_size)}
                    {attachment.user && (
                      <>
                        {" "}· Uploaded by{" "}
                        {attachment.user.name}{" "}
                        {attachment.user.last_name || ""}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDownload(attachment)}
                  disabled={downloadingId === attachment.id}
                  title="Download file"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-violet-900/20 dark:hover:text-violet-400"
                >
                  {downloadingId === attachment.id ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(attachment)}
                  disabled={deletingId === attachment.id}
                  title="Delete file"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                >
                  {deletingId === attachment.id ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
