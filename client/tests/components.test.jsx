import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import LoginPage from "../src/pages/loginPage.jsx";
import ProtectedRoute from "../src/components/protectedRoute.jsx";
import AppointmentPage from "../src/pages/appointmentPage.jsx";
import CreateAccountPage from "../src/pages/CreateAccountPage.jsx";
import Navbar from "../src/components/layout/navbar.jsx";
import { useAuth } from "../src/context/authContext.jsx";
import { appointmentsApi } from "../src/api/clinicalApi.js";
import { createStaffWithProfile } from "../src/api/authApi.js";

vi.mock("../src/context/authContext.jsx", () => ({ useAuth: vi.fn() }));
vi.mock("../src/api/clinicalApi.js", () => ({
  appointmentsApi: { list: vi.fn(), create: vi.fn() },
}));
vi.mock("../src/api/authApi.js", () => ({
  createStaffWithProfile: vi.fn(),
  createPatientWithProfile: vi.fn(),
}));
vi.mock("../src/components/layout/appShell.jsx", () => ({
  default: ({ children }) => <main>{children}</main>,
}));
vi.mock("../src/components/common/searchFilterBar.jsx", () => ({
  default: () => <div />,
}));
vi.mock("../src/components/common/recordTable.jsx", () => ({
  default: () => <div />,
}));
vi.mock("../src/components/common/editProfileModal.jsx", () => ({
  default: () => null,
}));

describe("LoginPage", () => {
  it("submits credentials and displays an authentication error", async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockRejectedValue(new Error("Invalid email or password"));
    vi.mocked(useAuth).mockReturnValue({
      login,
      isAuthenticated: false,
      loading: false,
      error: null,
    });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("Email Address"), "  user@example.com  ");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(login).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "wrong-password",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
  });
});

describe("ProtectedRoute", () => {
  it("redirects an authenticated user with the wrong role", () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      role: "patient",
      loading: false,
      hasRole: (roles) => roles.includes("patient"),
    });

    render(
      <MemoryRouter initialEntries={["/private"]}>
        <Routes>
          <Route
            path="/private"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <p>Private content</p>
              </ProtectedRoute>
            }
          />
          <Route path="/dashboard" element={<p>Dashboard</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
  });
});

describe("AppointmentPage form validation", () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({
      user: { role: "receptionist" },
      token: "test-token",
      hasRole: (roles) => roles.includes("receptionist"),
    });
    vi.mocked(appointmentsApi.list).mockResolvedValue({ appointments: [] });
    vi.mocked(appointmentsApi.create).mockResolvedValue({ appointment: {} });
  });

  it("shows required patient, doctor, and date/time messages", async () => {
    render(<AppointmentPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Book" }));

    expect(screen.getByText("Patient ID is required.")).toBeInTheDocument();
    expect(screen.getByText("Doctor ID is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Appointment date and time are required."),
    ).toBeInTheDocument();
    expect(appointmentsApi.create).not.toHaveBeenCalled();
  });

  it("rejects a date/time in the past", async () => {
    const user = userEvent.setup();
    render(<AppointmentPage />);

    await user.type(screen.getByLabelText("Patient ID"), "12");
    await user.type(screen.getByLabelText("Doctor ID"), "4");
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const localDateTime = [
      yesterday.getFullYear(),
      String(yesterday.getMonth() + 1).padStart(2, "0"),
      String(yesterday.getDate()).padStart(2, "0"),
    ].join("-") + "T10:00";
    fireEvent.change(screen.getByLabelText("Date & Time"), {
      target: { value: localDateTime },
    });
    await user.click(screen.getByRole("button", { name: "Book" }));

    expect(
      screen.getByText("Appointment date and time must be in the future."),
    ).toBeInTheDocument();
    expect(appointmentsApi.create).not.toHaveBeenCalled();
  });

  it("sends the entered reason when creating an appointment", async () => {
    const user = userEvent.setup();
    render(<AppointmentPage />);

    await user.type(screen.getByLabelText("Patient ID"), "12");
    await user.type(screen.getByLabelText("Doctor ID"), "4");
    await user.type(screen.getByPlaceholderText("Checkup"), "Consultation");
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const localDateTime = [
      tomorrow.getFullYear(),
      String(tomorrow.getMonth() + 1).padStart(2, "0"),
      String(tomorrow.getDate()).padStart(2, "0"),
    ].join("-") + "T10:00";
    fireEvent.change(screen.getByLabelText("Date & Time"), {
      target: { value: localDateTime },
    });
    await user.click(screen.getByRole("button", { name: "Book" }));

    expect(appointmentsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "Consultation", patient_id: 12, doctor_id: 4 }),
      "test-token",
    );
  });

  it("keeps appointment creation and editing unavailable to nurses", async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { role: "nurse" },
      token: "nurse-token",
      hasRole: (roles) => roles.includes("nurse"),
    });

    render(<AppointmentPage />);

    expect(await screen.findByText("View scheduled appointments and visit status.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Patient ID")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Book" })).not.toBeInTheDocument();
    expect(appointmentsApi.create).not.toHaveBeenCalled();
  });
});

describe("CreateAccountPage staff roles", () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({ token: "admin-token" });
    vi.mocked(createStaffWithProfile).mockResolvedValue({});
  });

  it.each([
    ["lab_technician", "Lab Technician", "Clinical laboratory", "specialization"],
    ["pharmacist", "Pharmacist", "LIC-12345", "licence_number"],
  ])("creates a %s account with its required profile field", async (role, optionLabel, requiredValue, payloadField) => {
    const user = userEvent.setup();
    render(<CreateAccountPage />);

    await user.type(screen.getByLabelText("Full Name"), "Taylor Example");
    await user.type(screen.getByLabelText("Email"), `${role}@example.invalid`);
    await user.type(screen.getByLabelText("Password"), "Test-password-123!");
    await user.type(screen.getByLabelText("Phone"), "5550123");
    await user.selectOptions(screen.getByRole("combobox"), role);
    expect(screen.getByRole("option", { name: optionLabel })).toBeInTheDocument();
    if (role === "lab_technician") {
      await user.type(screen.getByPlaceholderText("Clinical laboratory"), requiredValue);
    } else {
      await user.type(screen.getByLabelText("Licence Number"), requiredValue);
    }
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    expect(createStaffWithProfile).toHaveBeenCalledWith(
      expect.objectContaining({ role, [payloadField]: requiredValue }),
      "admin-token",
    );
  });
});

describe("role-specific sidebar navigation", () => {
  it.each([
    ["lab_technician", ["Lab Orders", "Lab Workspace", "Lab Technicians"], ["Pharmacy Workspace"]],
    ["pharmacist", ["Prescriptions", "Pharmacy Workspace", "Pharmacists"], ["Lab Workspace"]],
  ])("shows the right work links for %s", (role, visibleLabels, hiddenLabels) => {
    vi.mocked(useAuth).mockReturnValue({
      hasRole: (roles) => roles.includes(role),
    });
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>,
    );

    for (const label of visibleLabels) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    for (const label of hiddenLabels) {
      expect(screen.queryByRole("link", { name: label })).not.toBeInTheDocument();
    }
  });
});
