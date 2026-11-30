const VARIANT_STYLES = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

const KEYWORD_MAP = {
  active: "success",
  completed: "success",
  confirmed: "success",
  paid: "success",
  approved: "success",
  pending: "warning",
  scheduled: "info",
  in_progress: "info",
  "in-progress": "info",
  partial: "warning",
  cancelled: "danger",
  canceled: "danger",
  inactive: "danger",
  unpaid: "danger",
  overdue: "danger",
  rejected: "danger",
  admin: "info",
  doctor: "success",
  nurse: "info",
  receptionist: "warning",
  patient: "neutral",
};

function formatLabel(value) {
  if (!value) return "Unknown";
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function StatusBadge({
  status,
  label,
  variant,
  className = "",
}) {
  const normalizedKey = String(status || "")
    .trim()
    .toLowerCase();

  const resolvedVariant =
    variant && VARIANT_STYLES[variant]
      ? variant
      : KEYWORD_MAP[normalizedKey] || "neutral";

  const displayText = label ?? formatLabel(status);

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_STYLES[resolvedVariant]} ${className}`}
    >
      {displayText}
    </span>
  );
}
