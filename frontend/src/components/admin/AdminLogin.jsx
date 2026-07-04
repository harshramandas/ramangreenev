import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminApi, setAdminKey } from "@/lib/adminApi";

export default function AdminLogin({ onAuth }) {
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) {
      toast.error("Enter your admin passcode");
      return;
    }
    setLoading(true);
    try {
      // Use a lightweight authenticated call to validate.
      await adminApi.get("/admin/models", {
        headers: { Authorization: `Bearer ${passcode.trim()}` },
      });
      setAdminKey(passcode.trim());
      onAuth?.(passcode.trim());
    } catch (err) {
      if (err?.response?.status === 401) toast.error("Wrong passcode");
      else toast.error("Could not sign in");
    } finally {
      setLoading(false);
    }
  };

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
              Sign in
            </h1>
          </div>
        </div>
        <p className="text-sm text-[#475569] mb-8">
          Enter your admin passcode to manage inquiries and models.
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
