import { useCallback, useEffect, useState } from "react";
import AppShell from "../components/layout/appShell.jsx";
import SearchFilterBar from "../components/common/searchFilterBar.jsx";
import RecordTable from "../components/common/recordTable.jsx";
import { billsApi } from "../api/clinicalApi.js";
import { extractCollection } from "../api/response.js";
import { useAuth } from "../context/authContext.jsx";

const COLUMNS = [
  {
    key: "patient_name",
    label: "Patient",
    accessor: (r) => r?.patient_name || r?.patient_id,
  },
  {
    key: "total_amount",
    label: "Amount",
    render: (row) => {
      const amt = row?.total_amount ?? row?.amount ?? 0;
      return `$${Number(amt).toFixed(2)}`;
    },
  },
  {
    key: "payment_method",
    label: "Payment Method",
    accessor: (r) => r?.payment_method || "—",
  },
  {
    key: "status",
    label: "Status",
    type: "badge",
    accessor: (r) => r?.status || "unpaid",
  },
];

const FILTER_FIELDS = [
  {
    name: "status",
    label: "Status",
    options: ["pending", "paid", "cancelled"],
  },
];

export default function BillinPage() {
  const { token, hasRole } = useAuth();
  const canMarkPaid = hasRole(["admin", "receptionist"]);

  const [bills, setBills] = useState([]);
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadBills = useCallback(
    async (activeFilters = filters) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const status = activeFilters.status || "";
        const list = extractCollection(await billsApi.list(status ? { status } : {}, token));
        const query = String(activeFilters.q || "").trim().toLowerCase();
        setBills(list.filter((row) => !query ||
          `${row.bill_id} ${row.patient_id} ${row.patient_first_name || ""} ${row.patient_last_name || ""}`.toLowerCase().includes(query)));
      } catch (err) {
        setError(err?.message || "Failed to load billing records");
      } finally {
        setLoading(false);
      }
    },
    [token, filters],
  );

  useEffect(() => {
    loadBills(filters);
  }, [loadBills, filters]);

  async function handleMarkPaid(bill) {
    const id = bill?.id ?? bill?.bill_id;
    setSubmitting(true);
    setError(null);
    try {
      await billsApi.markPaid(id, bill?.payment_method || "cash", token);
      await loadBills(filters);
    } catch (err) {
      setError(err?.message || "Failed to mark bill as paid");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Billing & Invoices">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Billing</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track patient invoices, payment status, and settlement actions.
          </p>
        </div>

        <SearchFilterBar
          values={filters}
          fields={FILTER_FIELDS}
          searchPlaceholder="Search invoice or patient..."
          loading={loading}
          onChange={(name, value) =>
            setFilters((prev) => ({ ...prev, [name]: value }))
          }
          onSubmit={loadBills}
          onReset={() => setFilters({ q: "", status: "" })}
        />

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <RecordTable
          columns={COLUMNS}
          rows={bills}
          loading={loading}
          onResetFilters={() => setFilters({ q: "", status: "" })}
          emptyTitle="No billing records found"
          renderActions={(row) =>
            canMarkPaid && row?.status !== "paid" ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleMarkPaid(row)}
                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                Mark Paid
              </button>
            ) : null
          }
        />
      </div>
    </AppShell>
  );
}
