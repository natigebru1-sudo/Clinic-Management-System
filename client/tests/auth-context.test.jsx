import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "../src/context/authContext.jsx";

const { fetchCurrentUser } = vi.hoisted(() => ({ fetchCurrentUser: vi.fn() }));
vi.mock("../src/api/authApi.js", () => ({
  fetchCurrentUser,
  loginRequest: vi.fn(),
}));

function SessionProbe() {
  const { isAuthenticated, user } = useAuth();
  return <p>{isAuthenticated ? user?.email : "signed out"}</p>;
}

describe("AuthProvider initial session verification", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("clinic_auth_session", JSON.stringify({
      token: "inactive-account-token",
      user: { email: "inactive@example.invalid", role: "patient" },
    }));
    fetchCurrentUser.mockRejectedValue(Object.assign(new Error("Account is inactive"), { status: 403 }));
  });

  it("clears a stored session when the API rejects it with 403", async () => {
    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("signed out")).toBeInTheDocument());
    expect(localStorage.getItem("clinic_auth_session")).toBeNull();
  });
});
