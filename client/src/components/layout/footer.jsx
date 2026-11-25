export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 lg:px-6">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <span>Clinic Management System — Role-Based Operations Portal</span>
        <span>© {currentYear} All rights reserved</span>
      </div>
    </footer>
  );
}
