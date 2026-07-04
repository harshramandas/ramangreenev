import { useEffect, useRef, useState } from "react";
import { UploadCloud, Loader2, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/adminApi";

/**
 * Combined image input: renders "Upload from computer" (if S3 configured
 * on the backend) + always-available "Paste URL" input.
 */
export default function ImageInput({ value, onChange }) {
  const [s3Enabled, setS3Enabled] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mode, setMode] = useState("url"); // 'url' | 'upload'
  const fileInputRef = useRef(null);

  useEffect(() => {
    adminApi
      .get("/admin/upload/config")
      .then((r) => setS3Enabled(!!r.data?.s3_enabled))
      .catch(() => setS3Enabled(false));
  }, []);

  const handleFile = async (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP allowed");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be under 5MB");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    setProgress(0);
    try {
      const { data } = await adminApi.post("/admin/models/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      onChange(data.url);
      toast.success("Image uploaded");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Upload failed");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div>
      <div className="flex items-center gap-1 mb-2 text-xs">
        <button
          type="button"
          data-testid="image-input-mode-url"
          onClick={() => setMode("url")}
          className={`px-3 py-1 rounded-full ${
            mode === "url"
              ? "bg-[#064E3B] text-white"
              : "bg-[#F8FAFC] text-[#475569] hover:bg-emerald-50"
          }`}
        >
          <LinkIcon className="h-3 w-3 inline mr-1" />
          Paste URL
        </button>
        <button
          type="button"
          data-testid="image-input-mode-upload"
          onClick={() => setMode("upload")}
          disabled={!s3Enabled}
          title={
            s3Enabled
              ? "Upload from your computer"
              : "Upload not configured — add AWS S3 credentials to backend/.env to enable"
          }
          className={`px-3 py-1 rounded-full inline-flex items-center gap-1 ${
            mode === "upload"
              ? "bg-[#064E3B] text-white"
              : "bg-[#F8FAFC] text-[#475569] hover:bg-emerald-50"
          } disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          <UploadCloud className="h-3 w-3" />
          Upload{" "}
          {!s3Enabled && (
            <span className="ml-1 text-[10px] uppercase tracking-wider">
              (soon)
            </span>
          )}
        </button>
      </div>

      {mode === "upload" && s3Enabled ? (
        <div
          data-testid="image-upload-dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-emerald-900/20 rounded-xl p-6 text-center bg-[#F8FAFC] hover:bg-emerald-50 cursor-pointer transition"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-[#064E3B]" />
              <div className="w-full max-w-xs h-1.5 bg-emerald-900/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#064E3B] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">{progress}%</p>
            </div>
          ) : (
            <>
              <UploadCloud className="h-8 w-8 mx-auto text-[#475569] mb-2" />
              <p className="text-sm text-[#022C22]">
                Drop an image here, or click to browse
              </p>
              <p className="text-[11px] text-[#475569] mt-1">
                JPG, PNG or WebP · max 5MB
              </p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            data-testid="image-upload-file-input"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
      ) : (
        <input
          type="url"
          data-testid="admin-model-image-input"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... (paste an image URL)"
          className="w-full h-11 px-3 rounded-xl border border-emerald-900/10 bg-[#F8FAFC] text-sm outline-none focus:ring-2 focus:ring-[#064E3B]/40"
        />
      )}

      {value && (
        <p className="mt-2 text-[11px] text-[#475569] break-all">{value}</p>
      )}
      {!s3Enabled && (
        <p className="text-[11px] text-amber-700/90 mt-2">
          💡 Real file upload is scaffolded but disabled. Add{" "}
          <code className="bg-amber-50 px-1 rounded">AWS_ACCESS_KEY_ID</code>,{" "}
          <code className="bg-amber-50 px-1 rounded">
            AWS_SECRET_ACCESS_KEY
          </code>{" "}
          &{" "}
          <code className="bg-amber-50 px-1 rounded">AWS_S3_BUCKET</code> to{" "}
          <code className="bg-amber-50 px-1 rounded">backend/.env</code> and
          restart backend to enable it.
        </p>
      )}
    </div>
  );
}
