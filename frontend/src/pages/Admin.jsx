import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Phone,
  Mail,
  Bike,
  RefreshCw,
  Loader2,
  Inbox,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  CheckSquare,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AdminNav from "@/components/admin/AdminNav";
import AdminLogin from "@/components/admin/AdminLogin";
import {
  adminApi,
  getAdminKey,
  authHeaders,
  clearAdminKey,
} from "@/lib/adminApi";

const DEFAULT_PAGE_SIZE = 20;

const STATUS_META = {
  new: { label: "New", color: "#0ea5e9", bg: "bg-sky-50", text: "text-sky-700" },
  contacted: {
    label: "Contacted",
    color: "#f59e0b",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
  converted: {
    label: "Converted",
    color: "#059669",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
};

export default function Admin() {
  const [authed, setAuthed] = useState(!!getAdminKey());
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({
    all: 0,
    new: 0,
    contacted: 0,
    converted: 0,
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState(0);

  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [confirmDelete, setConfirmDelete] = useState(null); // 'bulk' | inquiryId | null
  const debounceRef = useRef(null);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setQuery(rawQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [rawQuery]);

  const isoFrom = useMemo(
    () => (dateFrom ? new Date(`${dateFrom}T00:00:00Z`).toISOString() : ""),
    [dateFrom],
  );
  const isoTo = useMemo(
    () => (dateTo ? new Date(`${dateTo}T23:59:59Z`).toISOString() : ""),
    [dateTo],
  );

  const fetchInquiries = useCallback(async () => {
    if (!getAdminKey()) return;
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      if (query) params.q = query;
      if (statusFilter) params.status = statusFilter;
      if (isoFrom) params.date_from = isoFrom;
      if (isoTo) params.date_to = isoTo;
      const { data } = await adminApi.get("/admin/inquiries", { params });
      setItems(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 0);
      setPage(data.page || 1);
      setPageSize(data.page_size || DEFAULT_PAGE_SIZE);
      setCounts(
        data.counts || { all: 0, new: 0, contacted: 0, converted: 0 },
      );
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAdminKey();
        setAuthed(false);
      } else {
        toast.error("Could not load inquiries");
      }
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query, statusFilter, isoFrom, isoTo]);

  useEffect(() => {
    if (authed) fetchInquiries();
  }, [authed, fetchInquiries]);

  // Clear selection when items change
  useEffect(() => {
    setSelectedIds(new Set());
  }, [items]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (query) params.q = query;
      if (statusFilter) params.status = statusFilter;
      if (isoFrom) params.date_from = isoFrom;
      if (isoTo) params.date_to = isoTo;
      const res = await adminApi.get("/admin/inquiries/export.csv", {
        params,
        responseType: "blob",
      });
      const disposition = res.headers["content-disposition"] || "";
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] || "inquiries.csv";
      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const changeStatus = async (inquiryId, status) => {
    const prev = items;
    setItems((s) => s.map((i) => (i.id === inquiryId ? { ...i, status } : i)));
    try {
      await adminApi.patch(`/admin/inquiries/${inquiryId}`, { status });
      toast.success(`Marked as ${STATUS_META[status].label}`);
      fetchInquiries();
    } catch {
      setItems(prev);
      toast.error("Could not update status");
    }
  };

  const deleteOne = async (inquiryId) => {
    try {
      await adminApi.delete(`/admin/inquiries/${inquiryId}`);
      toast.success("Inquiry deleted");
      setSelected(null);
      setConfirmDelete(null);
      fetchInquiries();
    } catch {
      toast.error("Delete failed");
    }
  };

  const deleteSelected = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    try {
      const { data } = await adminApi.post("/admin/inquiries/bulk-delete", {
        ids,
      });
      toast.success(`Deleted ${data.deleted} inquir${data.deleted === 1 ? "y" : "ies"}`);
      setSelectedIds(new Set());
      setConfirmDelete(null);
      fetchInquiries();
    } catch {
      toast.error("Bulk delete failed");
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length && items.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((i) => i.id)));
    }
  };

  const clearFilters = () => {
    setRawQuery("");
    setQuery("");
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const pageRange = useMemo(() => {
    if (!total) return "0";
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);
    return `${from}–${to}`;
  }, [page, pageSize, total]);

  if (!authed) return <AdminLogin onAuth={() => setAuthed(true)} />;

  const hasActiveFilters = statusFilter || query || dateFrom || dateTo;
  const allSelected = items.length > 0 && selectedIds.size === items.length;

  return (
    <div
      data-testid="admin-dashboard"
      className="min-h-screen bg-[#F8FAFC] text-[#022C22]"
    >
      <AdminNav onSignOut={() => setAuthed(false)} />

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-10">
        {/* Status filter chips */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {[
            { key: "", label: "All", count: counts.all },
            { key: "new", label: "New", count: counts.new },
            { key: "contacted", label: "Contacted", count: counts.contacted },
            { key: "converted", label: "Converted", count: counts.converted },
          ].map((f) => {
            const active = statusFilter === f.key;
            return (
              <button
                key={f.key || "all"}
                data-testid={`admin-filter-${f.key || "all"}`}
                onClick={() => {
                  setStatusFilter(f.key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                  active
                    ? "bg-[#064E3B] text-white"
                    : "bg-white border border-emerald-900/10 hover:bg-emerald-50"
                }`}
              >
                {f.label}
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#F8FAFC] text-[#475569]"
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              data-testid="admin-export-csv-button"
              onClick={handleExport}
              disabled={exporting || total === 0}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm border border-emerald-900/10 hover:bg-emerald-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Export CSV
            </button>
            <button
              data-testid="admin-refresh-button"
              onClick={fetchInquiries}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm border border-emerald-900/10 hover:bg-emerald-50 transition"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white border border-emerald-900/5 rounded-2xl p-4 mb-6 flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
            <input
              data-testid="admin-search-input"
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              placeholder="Search name, email, phone, message or model..."
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-emerald-900/10 bg-[#F8FAFC] outline-none focus:ring-2 focus:ring-[#064E3B]/40 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-[#475569]">
              <span className="uppercase tracking-[0.2em]">From</span>
              <input
                data-testid="admin-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-3 rounded-full border border-emerald-900/10 bg-white text-sm"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#475569]">
              <span className="uppercase tracking-[0.2em]">To</span>
              <input
                data-testid="admin-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-3 rounded-full border border-emerald-900/10 bg-white text-sm"
              />
            </div>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger
                data-testid="admin-page-size-select"
                className="h-9 w-24 rounded-full border-emerald-900/10 bg-white text-sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 50, 100].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} / page
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <button
                data-testid="admin-clear-filters"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs text-[#475569] hover:text-[#064E3B]"
              >
                <X className="h-3 w-3" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Bulk actions bar */}
        {items.length > 0 && (
          <div className="mb-3 flex items-center gap-3">
            <button
              data-testid="admin-select-all-toggle"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#064E3B]"
            >
              {allSelected ? (
                <CheckSquare className="h-4 w-4 text-[#064E3B]" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              {allSelected
                ? `Deselect all (${selectedIds.size})`
                : `Select all on page (${items.length})`}
            </button>
            <AnimatePresence>
              {selectedIds.size > 0 && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="ml-auto flex items-center gap-3"
                >
                  <span className="text-sm text-[#475569]">
                    {selectedIds.size} selected
                  </span>
                  <button
                    data-testid="admin-bulk-delete-button"
                    onClick={() => setConfirmDelete("bulk")}
                    className="inline-flex items-center gap-2 rounded-full bg-red-600 text-white px-4 py-2 text-sm font-semibold hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete selected
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* List */}
        {loading && items.length === 0 ? (
          <div className="h-64 grid place-items-center text-[#475569]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div
            data-testid="admin-empty-state"
            className="h-64 grid place-items-center bg-white rounded-3xl border border-emerald-900/5 text-center px-6"
          >
            <div>
              <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 grid place-items-center mb-3">
                <Inbox className="h-5 w-5 text-[#064E3B]" />
              </div>
              <p className="font-display font-bold text-lg">
                {hasActiveFilters ? "No matching inquiries" : "No inquiries yet"}
              </p>
              <p className="text-sm text-[#475569] mt-1">
                {hasActiveFilters
                  ? "Try adjusting your filters."
                  : "Submissions will appear here."}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div
              data-testid="admin-inquiries-list"
              className="grid grid-cols-1 lg:grid-cols-2 gap-4"
            >
              {items.map((it) => {
                const meta = STATUS_META[it.status] || STATUS_META.new;
                const isSelected = selectedIds.has(it.id);
                return (
                  <motion.article
                    key={it.id}
                    data-testid="admin-inquiry-card"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`relative bg-white border rounded-2xl p-6 transition-all ${
                      isSelected
                        ? "border-[#064E3B]/40 ring-2 ring-[#064E3B]/20"
                        : "border-emerald-900/5 hover:shadow-lg"
                    }`}
                  >
                    <button
                      data-testid={`admin-select-${it.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(it.id);
                      }}
                      className="absolute top-4 left-4 h-6 w-6 grid place-items-center rounded-md hover:bg-emerald-50"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-[#064E3B]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#475569]" />
                      )}
                    </button>

                    <div
                      className="cursor-pointer pl-9"
                      onClick={() => setSelected(it)}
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
                    </div>

                    <div
                      className="mt-4 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider ${meta.bg} ${meta.text}`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: meta.color }}
                        />
                        {meta.label}
                      </span>
                      <Select
                        value={it.status}
                        onValueChange={(v) => changeStatus(it.id, v)}
                      >
                        <SelectTrigger
                          data-testid={`admin-status-select-${it.id}`}
                          className="h-8 w-36 rounded-full text-xs border-emerald-900/10 bg-[#F8FAFC]"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="converted">Converted</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* Pagination */}
            <div
              data-testid="admin-pagination"
              className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-emerald-900/5 rounded-2xl px-6 py-4"
            >
              <p className="text-sm text-[#475569]">
                Showing{" "}
                <span className="font-semibold text-[#022C22]">{pageRange}</span>{" "}
                of <span className="font-semibold text-[#022C22]">{total}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  data-testid="admin-page-prev-button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-emerald-900/10 hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <span
                  data-testid="admin-page-indicator"
                  className="text-sm px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-emerald-900/10"
                >
                  Page{" "}
                  <span className="font-semibold text-[#022C22]">{page}</span>{" "}
                  of{" "}
                  <span className="font-semibold text-[#022C22]">
                    {Math.max(1, totalPages)}
                  </span>
                </span>
                <button
                  data-testid="admin-page-next-button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-emerald-900/10 hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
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
              <div className="mt-8 flex items-center justify-between gap-3">
                <button
                  onClick={() => setConfirmDelete(selected.id)}
                  data-testid="admin-detail-delete-button"
                  className="rounded-full px-5 py-2.5 text-sm text-red-600 hover:bg-red-50 inline-flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
                <div className="flex gap-3">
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
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-[#022C22]/50 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setConfirmDelete(null)}
            data-testid="admin-confirm-delete-modal"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl"
            >
              <h3 className="font-display font-bold text-2xl text-[#022C22] mb-2">
                Delete{" "}
                {confirmDelete === "bulk"
                  ? `${selectedIds.size} inquiries`
                  : "this inquiry"}
                ?
              </h3>
              <p className="text-sm text-[#475569] mb-6">
                This action cannot be undone. Make sure you&apos;ve exported
                anything you need first.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  data-testid="admin-cancel-delete"
                  onClick={() => setConfirmDelete(null)}
                  className="rounded-full px-5 py-2.5 text-sm border border-emerald-900/10 hover:bg-emerald-50"
                >
                  Cancel
                </button>
                <button
                  data-testid="admin-confirm-delete"
                  onClick={() =>
                    confirmDelete === "bulk"
                      ? deleteSelected()
                      : deleteOne(confirmDelete)
                  }
                  className="rounded-full px-5 py-2.5 text-sm bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" /> Yes, delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
