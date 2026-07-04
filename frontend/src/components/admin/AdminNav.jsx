import { Link, useLocation } from "react-router-dom";
import { Inbox, Bike, LogOut } from "lucide-react";
import { clearAdminKey } from "@/lib/adminApi";

export default function AdminNav({ onSignOut }) {
  const { pathname } = useLocation();
  const isInquiries = pathname === "/admin";
  const isModels = pathname.startsWith("/admin/models");

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-emerald-900/10">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#064E3B] text-white">
            <Inbox className="h-4 w-4" />
          </span>
          <p className="hidden sm:block text-[10px] uppercase tracking-[0.3em] text-[#059669]">
            Raman Green EV · Admin
          </p>
          <nav className="flex items-center gap-1 ml-2">
            <Link
              to="/admin"
              data-testid="admin-nav-inquiries"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition ${
                isInquiries
                  ? "bg-[#064E3B] text-white"
                  : "text-[#022C22]/70 hover:bg-emerald-50"
              }`}
            >
              <Inbox className="h-3.5 w-3.5" /> Inquiries
            </Link>
            <Link
              to="/admin/models"
              data-testid="admin-nav-models"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition ${
                isModels
                  ? "bg-[#064E3B] text-white"
                  : "text-[#022C22]/70 hover:bg-emerald-50"
              }`}
            >
              <Bike className="h-3.5 w-3.5" /> Models
            </Link>
          </nav>
        </div>
        <button
          data-testid="admin-logout-button"
          onClick={() => {
            clearAdminKey();
            onSignOut?.();
          }}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm bg-[#022C22] text-white hover:bg-[#043428] transition"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </header>
  );
}
