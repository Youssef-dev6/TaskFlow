
import { useState } from "react";
import { Plus, X } from "lucide-react";
import api from "../../services/api";

const colors = [
  "#8B5CF6",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
];

function CreateList({ onListCreated, onCancel }) {
  const [title, setTitle] = useState("");
  const [colorCode, setColorCode] = useState(colors[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await api.post("/lists", {
        title,
        color_code: colorCode,
      });

      onListCreated(response.data.data);

      setTitle("");
      setColorCode(colors[0]);
    } catch (err) {
      console.log("Create list error:", err.response?.data || err.message);
      setError(
        err.response?.data?.message || "Failed to create list."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          Create New List
        </h2>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-[#292c34] dark:hover:text-white"
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-gray-600 dark:text-gray-300">
          List Name
        </label>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Example: Website Project"
          required
          maxLength={255}
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-violet-500 focus:bg-white dark:border-[#353841] dark:bg-[#24262d] dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:bg-[#292c34]"
        />
      </div>

      <div>
        <label className="mb-3 block text-sm font-semibold text-gray-600 dark:text-gray-300">
          Choose Color
        </label>

        <div className="flex flex-wrap gap-3">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setColorCode(color)}
              className={`h-9 w-9 rounded-full transition ${
                colorCode === color
                  ? "ring-2 ring-offset-2 ring-gray-500 dark:ring-offset-[#1c1e22]"
                  : ""
              }`}
              style={{ backgroundColor: color }}
              aria-label={`Choose ${color}`}
              aria-pressed={colorCode === color}
            />
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-[#353841]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-[#353841] dark:text-gray-300 dark:hover:bg-[#292c34]"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={loading || !title.trim()}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} />
          {loading ? "Creating..." : "Create List"}
        </button>
      </div>
    </form>
  );
}

export default CreateList;
