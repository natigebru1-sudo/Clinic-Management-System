import { NavLink } from "react-router";
import {
  Calendar,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Pill,
  Receipt,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/authContext.jsx";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: [] },
  { to: "/admin", label: "Admin", icon: ShieldCheck, roles: ["admin"] },
  {
    to: "/patients",
    label: "Patients",
    icon: Users,
    roles: ["admin", "doctor", "nurse", "receptionist"],
  },
  {
    to: "/doctors",
    label: "Doctors",
    icon: Stethoscope,
    roles: ["admin"],
  },
  {
    to: "/nurses",
    label: "Nurses",
    icon: UserCheck,
    roles: ["admin"],
  },
  {
    to: "/receptionists",
    label: "Receptionists",
    icon: ClipboardList,
    roles: ["admin"],
  },
  {
    to: "/lab-technicians",
    label: "Lab Technicians",
    icon: FlaskConical,
    roles: ["admin", "lab_technician"],
  },
  {
    to: "/pharmacists",
    label: "Pharmacists",
    icon: Pill,
    roles: ["admin", "pharmacist"],
  },
  {
    to: "/appointments",
    label: "Appointments",
    icon: Calendar,
    roles: ["admin", "doctor", "nurse", "receptionist", "patient"],
  },
  {
    to: "/nurse-assignments",
    label: "Nurse Assignments",
    icon: ClipboardCheck,
    roles: ["admin", "doctor", "nurse"],
  },
  {
    to: "/records",
    label: "Medical Records",
    icon: FileText,
    roles: ["admin", "doctor"],
  },
  {
    to: "/lab-orders",
    label: "Lab Orders",
    icon: FlaskConical,
    roles: ["admin", "doctor", "nurse", "lab_technician", "patient"],
  },
  {
    to: "/lab-work",
    label: "Lab Workspace",
    icon: FlaskConical,
    roles: ["lab_technician"],
  },
  {
    to: "/prescriptions",
    label: "Prescriptions",
    icon: FileText,
    roles: ["admin", "doctor", "nurse", "pharmacist", "patient"],
  },
  {
    to: "/pharmacy-work",
    label: "Pharmacy Workspace",
    icon: Pill,
    roles: ["pharmacist"],
  },
  {
    to: "/billing",
    label: "Billing",
    icon: Receipt,
    roles: ["admin", "receptionist", "patient"],
  },
];

export default function Navbar({ onNavigate }) {
  const { hasRole } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => hasRole(item.roles));

  return (
    <nav aria-label="Sidebar navigation" className="space-y-1 p-3">
      {visibleItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
