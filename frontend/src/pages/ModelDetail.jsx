import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight, Send, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ModelDetail() {
  const { id } = useParams();
  const [model, setModel] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    (async () => {
      try {
        const [detailRes, listRes] = await Promise.all([
          axios.get(`${API}/models/${id}`),
          axios.get(`${API}/models`),
        ]);
        if (cancelled) return;
        setModel(detailRes.data);
        setRelated((listRes.data || []).filter((m) => m.id !== id).slice(0, 3));
      } catch (err) {
        if (!cancelled) {
          if (err?.response?.status === 404) setNotFound(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] grid place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#064E3B]" />
      </div>
    );
  }

  if (notFound || !model) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="pt-32 pb-24 max-w-3xl mx-auto px-6 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-4">
            404
          </p>
          <h1 className="font-display font-bold text-4xl text-[#022C22] mb-3">
            Model not found
          </h1>
          <p className="text-[#475569] mb-8">
            This model may have been removed or is currently hidden.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#064E3B] text-white px-5 py-3 hover:bg-[#043428]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div
      data-testid="model-detail-page"
      className="min-h-screen bg-[#F8FAFC] text-[#022C22]"
    >
      <Navbar />

      <main className="pt-24 lg:pt-32 pb-24">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <nav className="text-xs text-[#475569] mb-6 flex items-center gap-1.5">
            <Link to="/" className="hover:text-[#064E3B]">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link to="/#models" className="hover:text-[#064E3B]">
              Models
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-[#022C22] font-medium">{model.name}</span>
          </nav>
        </div>

        {/* Hero */}
        <section className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-white/70 backdrop-blur border border-emerald-900/10 mb-4"
              style={{ color: model.tint }}
              data-testid="model-detail-category"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: model.tint }}
              />
              {model.category}
            </span>
            <h1
              data-testid="model-detail-name"
              className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl leading-[0.98] tracking-tight text-[#022C22] mb-4"
            >
              {model.name}
            </h1>
            <p className="text-lg text-[#475569] max-w-lg mb-8">
              Part of the Raman Green EV lineup — engineered in India for the
              journeys that matter every day.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/#contact"
                data-testid="model-detail-inquire-button"
                className="inline-flex items-center gap-2 rounded-full bg-[#064E3B] text-white font-semibold px-6 py-3.5 hover:bg-[#043428] transition"
              >
                Inquire about this model
                <Send className="h-4 w-4" />
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-full border border-emerald-900/10 px-5 py-3 text-sm hover:bg-emerald-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to lineup
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div
              className="relative aspect-square rounded-[2rem] overflow-hidden shadow-[0_30px_80px_-20px_rgba(6,78,59,0.35)]"
              style={{
                background: `linear-gradient(135deg, ${model.accent}55 0%, ${model.tint}22 100%)`,
              }}
            >
              <img
                src={model.image_url}
                alt={model.name}
                data-testid="model-detail-image"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 mix-blend-multiply opacity-25 pointer-events-none"
                style={{ background: model.tint }}
              />
            </div>
            <div className="hidden lg:flex absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl px-5 py-4 items-center gap-3 border border-emerald-900/5">
              <span
                className="h-4 w-4 rounded-full border border-white shadow"
                style={{ background: model.tint }}
              />
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#475569]">
                  Colorway
                </p>
                <p className="font-display font-bold text-sm text-[#022C22] leading-none">
                  {model.tint}
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Specs */}
        <section className="max-w-7xl mx-auto px-6 lg:px-10 mt-20 lg:mt-28 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-1">
            <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-3">
              Specifications
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#022C22]">
              What it&apos;s made of.
            </h2>
          </div>
          <div className="lg:col-span-2">
            {model.specs_html ? (
              <div
                data-testid="model-detail-specs"
                className="prose prose-lg max-w-none prose-headings:font-display prose-headings:text-[#022C22] prose-strong:text-[#022C22] prose-p:text-[#022C22] prose-a:text-[#064E3B] prose-li:marker:text-[#059669] bg-white rounded-3xl p-8 lg:p-10 border border-emerald-900/5 shadow-sm"
                dangerouslySetInnerHTML={{ __html: model.specs_html }}
              />
            ) : (
              <div
                data-testid="model-detail-specs-empty"
                className="bg-white rounded-3xl p-10 border border-dashed border-emerald-900/10 text-center"
              >
                <p className="font-display text-lg text-[#022C22] mb-1">
                  Detailed specs coming soon.
                </p>
                <p className="text-sm text-[#475569]">
                  For range, motor and battery details, drop us a quick
                  inquiry.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section className="max-w-7xl mx-auto px-6 lg:px-10 mt-24 lg:mt-32">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#022C22]">
                More from the lineup
              </h2>
              <Link
                to="/#models"
                className="text-sm text-[#064E3B] font-semibold hover:underline"
              >
                See all models →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((m) => (
                <Link
                  key={m.id}
                  to={`/models/${m.id}`}
                  data-testid="model-detail-related-card"
                  className="group bg-white rounded-3xl overflow-hidden border border-emerald-900/5 shadow-sm hover:shadow-xl transition-all hover:-translate-y-1"
                >
                  <div
                    className="relative aspect-[4/3] overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${m.accent}55 0%, ${m.tint}22 100%)`,
                    }}
                  >
                    <img
                      src={m.image_url}
                      alt={m.name}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0 mix-blend-multiply opacity-35 pointer-events-none"
                      style={{ background: m.tint }}
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-1">
                      {m.category}
                    </p>
                    <h3 className="font-display font-bold text-xl text-[#022C22]">
                      {m.name}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
