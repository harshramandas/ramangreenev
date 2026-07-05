import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Loader2,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Bike,
  ImageIcon,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminNav from "@/components/admin/AdminNav";
import AdminLogin from "@/components/admin/AdminLogin";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { adminApi, getAdminKey, clearAdminKey } from "@/lib/adminApi";

const EMPTY_MODEL = {
  name: "",
  category: "Electric Scooter",
  tint: "#064E3B",
  accent: "#6ee7b7",
  description: "",
  image_url: "",
  active: true,
};

const CATEGORY_OPTIONS = ["Electric Scooter", "3-Wheeler", "Electric Bike", "Other"];

function ModelForm({ initial, onCancel, onSave, saving }) {
  const [form, setForm] = useState({ ...EMPTY_MODEL, ...initial });
  const isEdit = Boolean(initial?.id);
  const [imageFile, setImageFile] = useState(null);

  const handleImageChange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setImageFile(file);

      setForm((prev) => ({
          ...prev,
          image_url: URL.createObjectURL(file),
      }));
  };
  const set = (k) => (e) =>
    setForm((s) => ({ ...s, [k]: e.target ? e.target.value : e }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category.trim()) {
      toast.error("Name and category are required");
      return;
    }

    if (!isEdit  && !imageFile) {
      toast.error("Please choose an image");
      return;
    }
    onSave(form, imageFile);
  };

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      data-testid="admin-model-form"
      className="bg-white rounded-3xl p-6 lg:p-8 border border-emerald-900/5 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-display font-bold text-xl text-[#022C22]">
          {isEdit ? "Edit model" : "Add a new model"}
        </h3>
        <button
          type="button"
          data-testid="admin-model-cancel"
          onClick={onCancel}
          className="h-8 w-8 grid place-items-center rounded-full hover:bg-emerald-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="m-name" className="text-[#022C22] mb-2 block">
            Model name
          </Label>
          <Input
            id="m-name"
            data-testid="admin-model-name-input"
            value={form.name}
            onChange={set("name")}
            placeholder="RGE-05"
            required
            className="h-11 rounded-xl border-emerald-900/10 bg-[#F8FAFC]"
          />
        </div>
        <div>
          <Label className="text-[#022C22] mb-2 block">Category</Label>
          <select
            data-testid="admin-model-category-select"
            value={form.category}
            onChange={set("category")}
            className="h-11 w-full rounded-xl border border-emerald-900/10 bg-[#F8FAFC] px-3 text-sm outline-none focus:ring-2 focus:ring-[#064E3B]/40"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label htmlFor="m-img" className="text-[#022C22] mb-2 block">
          Model Image
        </Label>

        <label
          htmlFor="m-img"
          className="relative flex items-center justify-center w-full h-44 rounded-2xl border-2 border-dashed border-emerald-200 bg-[#F8FAFC] hover:bg-emerald-50 transition cursor-pointer overflow-hidden"
        >
          <input
            id="m-img"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />

          {form.image_url ? (
            <img
              src={form.image_url}
              alt="Model preview"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center text-[#64748B]">
              <ImageIcon className="h-8 w-8 mb-2" />
              <span className="font-medium">
                Click to upload an image
              </span>
              <span className="text-xs mt-1">
                PNG, JPG or WEBP
              </span>
            </div>
          )}
        </label>

        

        <p className="text-[11px] text-[#475569] mt-2">
          Tip: Upload a high-resolution image with a transparent background for the best appearance.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="m-tint" className="text-[#022C22] mb-2 block">
            Tint color
          </Label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.tint}
              onChange={set("tint")}
              className="h-11 w-14 rounded-xl border border-emerald-900/10 bg-white cursor-pointer"
            />
            <Input
              id="m-tint"
              data-testid="admin-model-tint-input"
              value={form.tint}
              onChange={set("tint")}
              placeholder="#064E3B"
              className="h-11 rounded-xl border-emerald-900/10 bg-[#F8FAFC]"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="m-accent" className="text-[#022C22] mb-2 block">
            Accent color
          </Label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.accent}
              onChange={set("accent")}
              className="h-11 w-14 rounded-xl border border-emerald-900/10 bg-white cursor-pointer"
            />
            <Input
              id="m-accent"
              data-testid="admin-model-accent-input"
              value={form.accent}
              onChange={set("accent")}
              placeholder="#6ee7b7"
              className="h-11 rounded-xl border-emerald-900/10 bg-[#F8FAFC]"
            />
          </div>
        </div>
      </div>

      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input
          type="checkbox"
          data-testid="admin-model-active-checkbox"
          checked={form.active}
          onChange={(e) => setForm((s) => ({ ...s, active: e.target.checked }))}
          className="h-4 w-4 accent-[#064E3B]"
        />
        <span className="text-sm text-[#022C22]">
          Show on public landing page
        </span>
      </label>
      <div>
        <Label className="text-[#022C22] mb-2 block">
          Description
        </Label>

        <RichTextEditor
          value={form.description}
          onChange={(html) =>
            setForm((prev) => ({
              ...prev,
              description: html,
            }))
          }
        />
      </div>
      {form.image_url && (
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-emerald-900/5"
             style={{ background: `linear-gradient(135deg, ${form.accent}55 0%, ${form.tint}22 100%)` }}>
          <img
            src={form.image_url}
            alt="preview"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 mix-blend-multiply opacity-40 pointer-events-none"
            style={{ background: form.tint }}
          />
          <p className="absolute bottom-3 left-4 text-white font-display font-bold drop-shadow-md">
            {form.name || "Preview"}
          </p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full px-5 py-2.5 text-sm border border-emerald-900/10 hover:bg-emerald-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          data-testid="admin-model-save-button"
          disabled={saving}
          className="rounded-full px-6 py-2.5 text-sm bg-[#064E3B] text-white hover:bg-[#043428] inline-flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {isEdit ? "Save changes" : "Create model"}
        </button>
      </div>
    </motion.form>
  );
}

export default function AdminModels() {
  const [authed, setAuthed] = useState(!!getAdminKey());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [models, setModels] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchModels = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get("/admin/models");
      setModels(data);
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAdminKey();
        setAuthed(false);
      } else toast.error("Could not load models");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) fetchModels();
  }, [authed, fetchModels]);

  const save = async (form, imageFile) => {
    setSaving(true);

    try {
        const body = new FormData();

        body.append("name", form.name);
        body.append("category", form.category);
        body.append("tint", form.tint);
        body.append("accent", form.accent);
        body.append("active", form.active);
        body.append("description", form.description ?? "");
        if (imageFile) {
            body.append("image", imageFile);
        }

        if (editing?.id) {
            await adminApi.patch(
                `/admin/models/${editing.id}`,
                body,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            toast.success("Model updated");
        } else {
            await adminApi.post(
                "/admin/models",
                body,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            toast.success("Model created");
        }

        setShowForm(false);
        setEditing(null);

        fetchModels();
    } catch (err) {
        const detail = err?.response?.data?.detail;
        toast.error(typeof detail === "string" ? detail : "Save failed");
    } finally {
        setSaving(false);
    }
  };

  const doDelete = async (id) => {
    try {
      await adminApi.delete(`/admin/models/${id}`);
      toast.success("Model deleted");
      setConfirmDelete(null);
      fetchModels();
    } catch {
      toast.error("Delete failed");
    }
  };

  const moveByIndex = async (from, to) => {
    if (to < 0 || to >= models.length || from === to) return;
    const next = [...models];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setModels(next);
    try {
      await adminApi.post("/admin/models/reorder", {
        ids: next.map((m) => m.id),
      });
    } catch {
      toast.error("Reorder failed");
      fetchModels();
    }
  };

  const toggleActive = async (m) => {
    try {
      const body = new FormData();
      body.append("active", (!m.active).toString());

      const { data } = await adminApi.patch(
        `/admin/models/${m.id}`,
        body,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setModels((s) => s.map((x) => (x.id === m.id ? data : x)));

      toast.success(data.active ? "Model published" : "Model hidden");
    } catch {
      toast.error("Update failed");
    }
  };

  if (!authed) return <AdminLogin onAuth={() => setAuthed(true)} />;

  return (
    <div
      data-testid="admin-models-page"
      className="min-h-screen bg-[#F8FAFC] text-[#022C22]"
    >
      <AdminNav onSignOut={() => setAuthed(false)} />

      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#059669] mb-1">
              Manage
            </p>
            <h1 className="font-display font-bold text-3xl text-[#022C22]">
              Model placards
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Add, edit, hide or reorder the vehicles shown on your landing
              page.
            </p>
          </div>
          <button
            data-testid="admin-add-model-button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#064E3B] text-white font-semibold px-5 py-3 hover:bg-[#043428] transition"
          >
            <Plus className="h-4 w-4" />
            Add model
          </button>
        </div>

        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <div className="mb-8">
              <ModelForm
                initial={editing}
                onCancel={() => {
                  setShowForm(false);
                  setEditing(null);
                }}
                onSave={save}
                saving={saving}
              />
            </div>
          )}
        </AnimatePresence>

        {/* List */}
        {loading && models.length === 0 ? (
          <div className="h-64 grid place-items-center text-[#475569]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : models.length === 0 ? (
          <div
            data-testid="admin-models-empty"
            className="h-64 grid place-items-center bg-white rounded-3xl border border-emerald-900/5 text-center px-6"
          >
            <div>
              <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 grid place-items-center mb-3">
                <Bike className="h-5 w-5 text-[#064E3B]" />
              </div>
              <p className="font-display font-bold text-lg">No models yet</p>
              <p className="text-sm text-[#475569] mt-1">
                Add your first placard to see it appear on the landing page.
              </p>
            </div>
          </div>
        ) : (
          <div
            data-testid="admin-models-list"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {models.map((m, idx) => (
              <motion.article
                key={m.id}
                data-testid="admin-model-card"
                layout
                className={`bg-white border rounded-2xl overflow-hidden shadow-sm transition ${
                  m.active
                    ? "border-emerald-900/5"
                    : "border-dashed border-[#475569]/20 opacity-80"
                }`}
              >
                <div className="flex">
                  {/* Preview */}
                  <div
                    className="w-40 sm:w-48 relative shrink-0 aspect-square"
                    style={{
                      background: `linear-gradient(135deg, ${m.accent}55 0%, ${m.tint}22 100%)`,
                    }}
                  >
                    {m.image_url ? (
                      <img
                        src={m.image_url}
                        alt={m.name}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 grid place-items-center text-[#475569]">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                    <div
                      className="absolute inset-0 mix-blend-multiply opacity-35 pointer-events-none"
                      style={{ background: m.tint }}
                    />
                    <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/90 text-[#064E3B]">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Info + actions */}
                  <div className="flex-1 p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display font-bold text-lg text-[#022C22]">
                            {m.name}
                          </h3>
                          <p className="text-xs text-[#475569]">{m.category}</p>
                        </div>
                        {!m.active && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#475569] bg-[#F8FAFC] rounded-full px-2 py-0.5">
                            Hidden
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <span
                          className="h-4 w-4 rounded-full border border-white shadow"
                          style={{ background: m.tint }}
                          title={m.tint}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-white shadow"
                          style={{ background: m.accent }}
                          title={m.accent}
                        />
                        <span className="text-[10px] text-[#475569] ml-1">
                          {m.tint} · {m.accent}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-1">
                      <button
                        data-testid={`admin-model-up-${m.id}`}
                        onClick={() => moveByIndex(idx, idx - 1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="h-8 w-8 grid place-items-center rounded-full hover:bg-emerald-50 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`admin-model-down-${m.id}`}
                        onClick={() => moveByIndex(idx, idx + 1)}
                        disabled={idx === models.length - 1}
                        title="Move down"
                        className="h-8 w-8 grid place-items-center rounded-full hover:bg-emerald-50 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`admin-model-toggle-${m.id}`}
                        onClick={() => toggleActive(m)}
                        title={m.active ? "Hide from site" : "Show on site"}
                        className="h-8 w-8 grid place-items-center rounded-full hover:bg-emerald-50"
                      >
                        {m.active ? (
                          <Eye className="h-4 w-4 text-[#064E3B]" />
                        ) : (
                          <EyeOff className="h-4 w-4 text-[#475569]" />
                        )}
                      </button>
                      <button
                        data-testid={`admin-model-edit-${m.id}`}
                        onClick={() => {
                          setEditing(m);
                          setShowForm(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        title="Edit"
                        className="h-8 w-8 grid place-items-center rounded-full hover:bg-emerald-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`admin-model-delete-${m.id}`}
                        onClick={() => setConfirmDelete(m)}
                        title="Delete"
                        className="h-8 w-8 grid place-items-center rounded-full hover:bg-red-50 text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </main>

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            data-testid="admin-model-confirm-delete"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-[#022C22]/50 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl"
            >
              <h3 className="font-display font-bold text-2xl text-[#022C22] mb-2">
                Delete &ldquo;{confirmDelete.name}&rdquo;?
              </h3>
              <p className="text-sm text-[#475569] mb-6">
                This will remove the placard from your landing page. This
                action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="rounded-full px-5 py-2.5 text-sm border border-emerald-900/10 hover:bg-emerald-50"
                >
                  Cancel
                </button>
                <button
                  data-testid="admin-model-confirm-delete-yes"
                  onClick={() => doDelete(confirmDelete.id)}
                  className="rounded-full px-5 py-2.5 text-sm bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
