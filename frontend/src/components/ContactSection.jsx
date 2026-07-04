import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CONTACT = {
  phone: "+91 9875319098",
  email: "raman42hm@gmail.com",
  address:
    "42, Janata Sarani, Nikita Nibas Block A 3rd Floor, Hindmotor, Hooghly - 712233",
};

export const ContactSection = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    interested_model: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [models, setModels] = useState([]);

  useEffect(() => {
    axios
      .get(`${API}/models`)
      .then((r) => setModels(r.data || []))
      .catch(() => setModels([]));
  }, []);

  const update = (k) => (e) =>
    setForm((s) => ({ ...s, [k]: e.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in name, email and message");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        phone: form.phone.trim() || null,
        interested_model: form.interested_model || null,
      };
      await axios.post(`${API}/contact`, payload);
      toast.success("Thanks! We'll get back to you shortly.");
      setForm({
        name: "",
        email: "",
        phone: "",
        interested_model: "",
        message: "",
      });
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        (Array.isArray(err?.response?.data)
          ? err.response.data[0]?.msg
          : null) ||
        "Something went wrong. Please try again.";
      toast.error(typeof detail === "string" ? detail : "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="contact"
      data-testid="contact-section"
      className="relative py-24 lg:py-32 bg-[#F8FAFC] overflow-hidden"
    >
      <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-emerald-200/30 blur-3xl pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 lg:px-10 relative">
        <div className="max-w-3xl mb-14">
          <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-4">
            Get in touch
          </p>
          <h2 className="font-display font-bold text-[#022C22] text-4xl sm:text-5xl lg:text-6xl leading-[1.02]">
            Let&apos;s take you
            <br />
            <span className="italic font-medium text-[#064E3B]">electric.</span>
          </h2>
          <p className="mt-5 text-[#475569] text-base sm:text-lg max-w-xl">
            Dealer inquiries, test-ride bookings, or a hello — we&apos;d love
            to hear from you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Info cards */}
          <div className="lg:col-span-2 space-y-4">
            <motion.a
              href={`tel:${CONTACT.phone.replace(/\s/g, "")}`}
              data-testid="contact-phone-card"
              whileHover={{ y: -3 }}
              className="flex items-start gap-4 bg-white rounded-2xl p-6 border border-emerald-900/5 shadow-sm hover:shadow-md transition"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#064E3B]">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-1">
                  Phone
                </p>
                <p className="font-display font-bold text-lg text-[#022C22]">
                  {CONTACT.phone}
                </p>
              </div>
            </motion.a>

            <motion.a
              href={`mailto:${CONTACT.email}`}
              data-testid="contact-email-card"
              whileHover={{ y: -3 }}
              className="flex items-start gap-4 bg-white rounded-2xl p-6 border border-emerald-900/5 shadow-sm hover:shadow-md transition"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#064E3B]">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-1">
                  Email
                </p>
                <p className="font-display font-bold text-lg text-[#022C22] break-all">
                  {CONTACT.email}
                </p>
              </div>
            </motion.a>

            <motion.div
              data-testid="contact-address-card"
              whileHover={{ y: -3 }}
              className="flex items-start gap-4 bg-[#064E3B] text-white rounded-2xl p-6 shadow-lg"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.25em] text-emerald-200 mb-1">
                  Address
                </p>
                <p className="font-display font-semibold text-base leading-relaxed">
                  {CONTACT.address}
                </p>
              </div>
            </motion.div>
          </div>

          {/* Form */}
          <form
            data-testid="contact-form"
            onSubmit={submit}
            className="lg:col-span-3 bg-white rounded-3xl p-8 lg:p-10 border border-emerald-900/5 shadow-lg space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <Label htmlFor="c-name" className="text-[#022C22] mb-2 block">
                  Name
                </Label>
                <Input
                  id="c-name"
                  data-testid="contact-name-input"
                  placeholder="Your name"
                  value={form.name}
                  onChange={update("name")}
                  required
                  className="h-12 rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus-visible:ring-[#064E3B]"
                />
              </div>
              <div>
                <Label htmlFor="c-email" className="text-[#022C22] mb-2 block">
                  Email
                </Label>
                <Input
                  id="c-email"
                  type="email"
                  data-testid="contact-email-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update("email")}
                  required
                  className="h-12 rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus-visible:ring-[#064E3B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <Label htmlFor="c-phone" className="text-[#022C22] mb-2 block">
                  Phone (optional)
                </Label>
                <Input
                  id="c-phone"
                  data-testid="contact-phone-input"
                  placeholder="+91"
                  value={form.phone}
                  onChange={update("phone")}
                  className="h-12 rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus-visible:ring-[#064E3B]"
                />
              </div>
              <div>
                <Label className="text-[#022C22] mb-2 block">
                  Interested model (optional)
                </Label>
                <Select
                  value={form.interested_model}
                  onValueChange={(v) =>
                    setForm((s) => ({ ...s, interested_model: v }))
                  }
                >
                  <SelectTrigger
                    data-testid="contact-model-select"
                    className="h-12 rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus:ring-[#064E3B]"
                  >
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((m) => (
                      <SelectItem key={m.id} value={m.name}>
                        {m.name} · {m.category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="c-msg" className="text-[#022C22] mb-2 block">
                Message
              </Label>
              <Textarea
                id="c-msg"
                data-testid="contact-message-input"
                placeholder="Tell us what you're looking for..."
                value={form.message}
                onChange={update("message")}
                required
                rows={5}
                className="rounded-xl border-emerald-900/10 bg-[#F8FAFC] focus-visible:ring-[#064E3B]"
              />
            </div>

            <button
              type="submit"
              data-testid="contact-submit-button"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#064E3B] text-white font-semibold px-8 py-4 hover:bg-[#043428] transition-all hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  Send inquiry
                  <Send className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
