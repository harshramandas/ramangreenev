import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Search,
  Phone,
  Mail,
  Bike,
  RefreshCw,
  LogOut,
  Loader2,
  Inbox,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const STORAGE_KEY = "rge_admin_key";

export default function Admin() {
  const [passcode, setPasscode] = useState(
    () => sessionStorage.getItem(STORAGE_KEY) || "",
  );
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inquiries, setInquiries] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const fetchInquiries = async (key) => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/admin/inquiries`, {
        headers: { Authorization: `Bearer ${key}` },
      });
      setInquiries(data);
      setAuthed(true);
      sessionStorage.setItem(STORAGE_KEY, key);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) {
        toast.error("Wrong passcode");
        sessionStorage.removeItem(STORAGE_KEY);
        setAuthed(false);
      } else {
        toast.error("Could not load inquiries");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (passcode) fetchInquiries(passcode);
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!passcode.trim()) {
      toast.error("Enter your admin passcode");
      return;
    }
    fetchInquiries(passcode.trim());
  };

  const handleLogout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setAuthed(false);
    setInquiries([]);
    setPasscode("");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return inquiries;
    return inquiries.filter((i) =>
      [i.name, i.email, i.phone, i.message, i.interested_model]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q)),
    );
  }, [inquiries, query]);

  const stats = useMemo(() => {
    const total = inquiries.length;
    const withPhone = inquiries.filter((i) => i.phone).length;
    const withModel = inquiries.filter((i) => i.interested_model).length;
    return { total, withPhone, withModel };
  }, [inquiries]);

  if (!authed) {
    return (
      <div
        data-testid="admin-login-screen"
        className="min-h-screen grid place-items-center bg-[#F8FAFC] px-6"
      >
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,#d1fae5,transparent_50%),radial-gradient(circle_at_bottom_right,#a7f3d0,transparent_50%)]" />
        <motion.form
          onSubmit={handleLogin}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md bg-white rounded-3xl p-10 border border-emerald-900/5 shadow-xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#064E3B] text-white">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#059669]">
                Admin
              </p>
              <h1 className="font-display font-bold text-2xl text-[#022C22]">
                Inquiries dashboard
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#475569] mb-8">
            Enter your admin passcode to view submitted contact inquiries.
          </p>
          <Label htmlFor="pc" className="text-[#022C22] mb-2 block">
            Passcode
          </Label>
          <Input
            id="pc"
            data-testid="admin-passcode-input"
            type="password"
            placeholder="••••••••"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            autoFocus
            className="h-12 rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus-visible:ring-[#064E3B]"
          />
          <button
            type="submit"
            data-testid="admin-login-button"
            disabled={loading}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#064E3B] text-white font-semibold px-6 py-3.5 hover:bg-[#043428] transition-all disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
              </>
            ) : (
              "Enter dashboard"
            )}
          </button>
          <a
            href="/"
            className="mt-6 inline-flex items-center gap-1 text-xs text-[#475569] hover:text-[#064E3B]"
          >
            <ExternalLink className="h-3 w-3" /> Back to site
          </a>
        </motion.form>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-dashboard"
      className="min-h-screen bg-[#F8FAFC] text-[#022C22]"
    >
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#064E3B] text-white">
              <Inbox className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#059669]">
                Admin
              </p>
              <h1 className="font-display font-bold text-lg leading-none">
                Inquiries
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              data-testid="admin-refresh-button"
              onClick={() => fetchInquiries(passcode)}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm border border-emerald-900/10 hover:bg-emerald-50 transition"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              data-testid="admin-logout-button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm bg-[#022C22] text-white hover:bg-[#043428] transition"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-10">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: "Total inquiries", value: stats.total },
            { label: "With phone", value: stats.withPhone },
            { label: "Interested in a model", value: stats.withModel },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-white border border-emerald-900/5 rounded-2xl p-6 shadow-sm"
            >
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-2">
                {s.label}
              </p>
              <p className="font-display font-bold text-4xl text-[#064E3B]">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
          <input
            data-testid="admin-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, phone, message or model..."
            className="w-full h-12 pl-11 pr-4 rounded-2xl border border-emerald-900/10 bg-white outline-none focus:ring-2 focus:ring-[#064E3B]/40 text-sm"
          />
        </div>

        {/* List */}
        {loading && inquiries.length === 0 ? (
          <div className="h-64 grid place-items-center text-[#475569]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div
            data-testid="admin-empty-state"
            className="h-64 grid place-items-center bg-white rounded-3xl border border-emerald-900/5 text-center px-6"
          >
            <div>
              <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 grid place-items-center mb-3">
                <Inbox className="h-5 w-5 text-[#064E3B]" />
              </div>
              <p className="font-display font-bold text-lg">
                No inquiries yet
              </p>
              <p className="text-sm text-[#475569] mt-1">
                Submissions from the landing page contact form will appear
                here.
              </p>
            </div>
          </div>
        ) : (
          <div
            data-testid="admin-inquiries-list"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {filtered.map((it) => (
              <motion.article
                key={it.id}
                data-testid="admin-inquiry-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setSelected(it)}
                className="cursor-pointer bg-white border border-emerald-900/5 rounded-2xl p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#022C22]">
                      {it.name}
                    </h3>
                    <p className="text-xs text-[#475569] mt-0.5">
                      {new Date(it.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  {it.interested_model && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#064E3B] text-[11px] font-semibold uppercase tracking-wider">
                      <Bike className="h-3 w-3" />
                      {it.interested_model}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-[#475569] mb-3">
                  <a
                    href={`mailto:${it.email}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 hover:text-[#064E3B]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {it.email}
                  </a>
                  {it.phone && (
                    <a
                      href={`tel:${it.phone.replace(/\s/g, "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 hover:text-[#064E3B]"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {it.phone}
                    </a>
                  )}
                </div>
                <p className="text-sm text-[#022C22] line-clamp-2">
                  {it.message}
                </p>
              </motion.article>
            ))}
          </div>
        )}
      </main>

      {/* Detail drawer */}
      <AnimatePresence>
        {selected && (
          <motion.div
            data-testid="admin-detail-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#022C22]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-2xl p-8 lg:p-10 shadow-2xl"
            >
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#059669] mb-2">
                Inquiry
              </p>
              <h2 className="font-display font-bold text-3xl text-[#022C22] mb-1">
                {selected.name}
              </h2>
              <p className="text-sm text-[#475569] mb-6">
                {new Date(selected.created_at).toLocaleString("en-IN", {
                  dateStyle: "full",
                  timeStyle: "short",
                })}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <a
                  href={`mailto:${selected.email}`}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8FAFC] hover:bg-emerald-50 transition"
                >
                  <Mail className="h-4 w-4 text-[#064E3B]" />
                  <span className="text-sm font-medium break-all">
                    {selected.email}
                  </span>
                </a>
                {selected.phone && (
                  <a
                    href={`tel:${selected.phone.replace(/\s/g, "")}`}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8FAFC] hover:bg-emerald-50 transition"
                  >
                    <Phone className="h-4 w-4 text-[#064E3B]" />
                    <span className="text-sm font-medium">
                      {selected.phone}
                    </span>
                  </a>
                )}
              </div>
              {selected.interested_model && (
                <div className="mb-6">
                  <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-2">
                    Interested model
                  </p>
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#064E3B] text-white text-sm font-semibold">
                    <Bike className="h-3.5 w-3.5" />
                    {selected.interested_model}
                  </span>
                </div>
              )}
              <div>
                <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-2">
                  Message
                </p>
                <p className="text-[#022C22] leading-relaxed whitespace-pre-wrap">
                  {selected.message}
                </p>
              </div>
              <div className="mt-8 flex justify-end gap-3">
                <button
                  onClick={() => setSelected(null)}
                  data-testid="admin-close-detail-button"
                  className="rounded-full px-5 py-2.5 text-sm border border-emerald-900/10 hover:bg-emerald-50"
                >
                  Close
                </button>
                <a
                  href={`mailto:${selected.email}?subject=Re: your inquiry to Raman Green EV`}
                  className="rounded-full px-5 py-2.5 text-sm bg-[#064E3B] text-white hover:bg-[#043428]"
                >
                  Reply via email
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
