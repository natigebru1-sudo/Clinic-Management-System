import { useState } from "react";
import Footer from "./footer.jsx";
import Header from "./header.jsx";
import Navbar from "./navbar.jsx";

export default function AppShell({ title = "Clinic Management", children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        title={title}
        onToggleSidebar={() => setMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
          <Navbar />
        </aside>

        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 flex lg:hidden"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
              onClick={closeMobileMenu}
            />
            <aside className="relative z-10 w-64 max-w-[80vw] bg-white shadow-xl">
              <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Navigation
              </div>
              <Navbar onNavigate={closeMobileMenu} />
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>

      <Footer />
    </div>
  );
}
