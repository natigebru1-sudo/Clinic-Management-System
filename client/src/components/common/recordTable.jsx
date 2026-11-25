import { Pencil } from "lucide-react";
import EmptyState from "../ui/emptyStage.jsx";
import StatusBadge from "../ui/statusBadge.jsx";

function resolveRowKey(row, index) {
  return (
    row?.id ??
    row?.user_id ??
    row?.patient_id ??
    row?.doctor_id ??
    row?.nurse_id ??
    row?.receptionist_id ??
    index
  );
}

export default function RecordTable({
  columns = [],
  rows = [],
  loading = false,
  canEdit = false,
  editLabel = "Edit",
  onEdit,
  renderActions,
  onResetFilters,
  emptyTitle = "No records found",
  emptyDescription = "No records match your current search or filter criteria.",
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading records...
      </div>
    );
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={
          typeof onResetFilters === "function" ? "Clear filters" : undefined
        }
        onAction={onResetFilters}
      />
    );
  }

  const hasDefaultEdit = Boolean(canEdit && typeof onEdit === "function");
  const hasCustomActions = typeof renderActions === "function";
  const showActionsColumn = hasDefaultEdit || hasCustomActions;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className="px-4 py-3 whitespace-nowrap"
              >
                {col.label}
              </th>
            ))}
            {showActionsColumn && (
              <th
                scope="col"
                className="px-4 py-3 text-right whitespace-nowrap"
              >
                Actions
              </th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100 bg-white text-slate-800">
          {rows.map((row, rowIndex) => (
            <tr
              key={resolveRowKey(row, rowIndex)}
              className="transition hover:bg-slate-50/80"
            >
              {columns.map((col) => {
                const rawValue =
                  typeof col.accessor === "function"
                    ? col.accessor(row)
                    : row?.[col.key];

                return (
                  <td key={col.key} className="px-4 py-3 whitespace-nowrap">
                    {col.type === "badge" ? (
                      <StatusBadge status={rawValue} />
                    ) : typeof col.render === "function" ? (
                      col.render(row, rawValue)
                    ) : (
                      (rawValue ?? "—")
                    )}
                  </td>
                );
              })}

              {showActionsColumn && (
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-2">
                    {hasCustomActions && renderActions(row)}

                    {hasDefaultEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        {editLabel}
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
