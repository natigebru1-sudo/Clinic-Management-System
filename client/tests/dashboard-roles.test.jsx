import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import DashboardPage from "../src/pages/dashboardPage.jsx";
import { useAuth } from "../src/context/authContext.jsx";
import { appointmentsApi, billsApi, labOrdersApi, medicalRecordsApi, prescriptionsApi } from "../src/api/clinicalApi.js";
import { labTechniciansApi, patientsApi, pharmacistsApi } from "../src/api/directoryApi.js";

vi.mock("../src/context/authContext.jsx", () => ({ useAuth: vi.fn() }));
vi.mock("../src/api/clinicalApi.js", () => ({
  appointmentsApi: { list: vi.fn() },
  billsApi: { list: vi.fn() },
  labOrdersApi: { list: vi.fn() },
  medicalRecordsApi: { list: vi.fn() },
  prescriptionsApi: { list: vi.fn() },
}));
vi.mock("../src/api/directoryApi.js", () => ({
  doctorsApi: { list: vi.fn() },
  labTechniciansApi: { list: vi.fn() },
  nursesApi: { list: vi.fn() },
  patientsApi: { list: vi.fn() },
  pharmacistsApi: { list: vi.fn() },
}));
vi.mock("../src/components/layout/appShell.jsx", () => ({
  default: ({ children }) => <main>{children}</main>,
}));

function renderDashboard(role) {
  vi.mocked(useAuth).mockReturnValue({
    user: { user_id: 50, full_name: "Taylor Example" },
    role,
    token: "test-token",
    hasRole: (roles) => roles.includes(role),
  });
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

describe("role-specific dashboards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appointmentsApi.list.mockResolvedValue({ appointments: [] });
    billsApi.list.mockResolvedValue({ bills: [] });
    medicalRecordsApi.list.mockResolvedValue({ medical_records: [] });
    patientsApi.list.mockResolvedValue({ patients: [] });
    labOrdersApi.list.mockResolvedValue({ lab_orders: [] });
    prescriptionsApi.list.mockResolvedValue({ prescriptions: [] });
    labTechniciansApi.list.mockResolvedValue({ lab_technicians: [] });
    pharmacistsApi.list.mockResolvedValue({ pharmacists: [] });
  });

  it("shows only lab tests assigned to the technician", async () => {
    labOrdersApi.list.mockResolvedValue({ lab_orders: [
      { lab_order_id: 1, test_name: "CBC", patient_id: 7, status: "pending", lab_technician_id: null },
      { lab_order_id: 2, test_name: "Chemistry panel", patient_id: 8, status: "in_progress", lab_technician_id: 9 },
      { lab_order_id: 3, test_name: "Other technician test", patient_id: 9, status: "pending", lab_technician_id: 10 },
    ] });
    labTechniciansApi.list.mockResolvedValue({ lab_technicians: [{ user_id: 50, lab_technician_id: 9 }] });

    renderDashboard("lab_technician");

    expect(await screen.findByRole("heading", { name: /Lab Technician Dashboard/ })).toBeInTheDocument();
    expect(await screen.findByText("Chemistry panel")).toBeInTheDocument();
    expect(screen.queryByText("CBC")).not.toBeInTheDocument();
    expect(screen.queryByText("Other technician test")).not.toBeInTheDocument();
    expect(screen.getByText("Open Lab Workspace")).toBeInTheDocument();
  });

  it("shows only prescriptions assigned to the pharmacist", async () => {
    prescriptionsApi.list.mockResolvedValue({ prescriptions: [
      { prescription_id: 1, medication_name: "Medication A", patient_id: 7, status: "pending", pharmacist_id: 12 },
      { prescription_id: 2, medication_name: "Medication B", patient_id: 8, status: "pending", pharmacist_id: null },
      { prescription_id: 3, medication_name: "Medication C", patient_id: 9, status: "pending", pharmacist_id: 13 },
    ] });
    pharmacistsApi.list.mockResolvedValue({ pharmacists: [{ user_id: 50, pharmacist_id: 12 }] });

    renderDashboard("pharmacist");

    expect(await screen.findByRole("heading", { name: /Pharmacist Dashboard/ })).toBeInTheDocument();
    expect(await screen.findByText("Medication A")).toBeInTheDocument();
    expect(screen.queryByText("Medication B")).not.toBeInTheDocument();
    expect(screen.queryByText("Medication C")).not.toBeInTheDocument();
    expect(screen.getByText("Open Pharmacy Workspace")).toBeInTheDocument();
  });

  it.each(["nurse", "patient"])("does not request or link to clinical records for %s", async (role) => {
    renderDashboard(role);

    expect(await screen.findByRole("heading", { name: role === "nurse" ? /Nurse Dashboard/ : /My Health Dashboard/ })).toBeInTheDocument();
    expect(medicalRecordsApi.list).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: /records/i })).not.toBeInTheDocument();
  });
});
