import { RotateCcw, Search } from "lucide-react";

export default function SearchFilterBar({
  values = {},
  fields = [],
  searchPlaceholder = "Search by name, ID, email, or phone...",
  loading = false,
  onChange,
  onSubmit,
  onReset,
}) {
  function handleFormSubmit(event) {
    event.preventDefault();
    onSubmit?.(values);
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="min-w-[220px] flex-1">
        <label
          htmlFor="record-search-q"
          className="mb-1 block text-xs font-medium text-slate-600"
        >
          Search
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="record-search-q"
            type="text"
            value={values.q ?? ""}
            onChange={(e) => onChange?.("q", e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
        </div>
      </div>

      {fields.map((field) => {
        const fieldId = `filter-${field.name}`;
        const value = values[field.name] ?? "";

        return (
          <div key={field.name} className="min-w-[160px]">
            <label
              htmlFor={fieldId}
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              {field.label}
            </label>

            {field.type === "date" || field.type === "text" ? (
              <input
                id={fieldId}
                type={field.type}
                value={value}
                placeholder={field.placeholder || ""}
                onChange={(e) => onChange?.(field.name, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            ) : (
              <select
                id={fieldId}
                value={value}
                onChange={(e) => onChange?.(field.name, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="">
                  {field.placeholder || `All ${field.label}`}
                </option>
                {(field.options || []).map((opt) => {
                  const optionValue = typeof opt === "string" ? opt : opt.value;
                  const optionLabel = typeof opt === "string" ? opt : opt.label;
                  return (
                    <option key={optionValue} value={optionValue}>
                      {optionLabel}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        );
      })}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Filtering..." : "Filter"}
        </button>

        {typeof onReset === "function" && (
          <button
            type="button"
            disabled={loading}
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </form>
  );
}
