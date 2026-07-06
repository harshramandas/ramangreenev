// import { useEffect, useState } from "react";
// import axios from "axios";
// import { motion } from "framer-motion";
// import { ArrowUpRight } from "lucide-react";

// const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// export const ModelsSection = () => {
//   const [models, setModels] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     let cancelled = false;
//     axios
//       .get(`${API}/models`)
//       .then((r) => {
//         if (!cancelled) setModels(r.data || []);
//       })
//       .catch(() => {
//         // Fail silently: section still renders header.
//       })
//       .finally(() => !cancelled && setLoading(false));
//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   return (
//     <section
//       id="models"
//       data-testid="models-section"
//       className="relative py-24 lg:py-32 bg-[#F8FAFC]"
//     >
//       <div className="max-w-7xl mx-auto px-6 lg:px-10">
//         <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
//           <div className="max-w-2xl">
//             <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-4">
//               The Lineup
//             </p>
//             <h2 className="font-display font-bold text-[#022C22] text-4xl sm:text-5xl lg:text-6xl leading-[1.02]">
//               Our models,
//               <br />
//               <span className="italic font-medium text-[#064E3B]">
//                 built to move.
//               </span>
//             </h2>
//           </div>
//           <p className="text-[#475569] max-w-sm text-base">
//             A range of electric scooters and three-wheelers — designed for the
//             everyday, engineered for tomorrow.
//           </p>
//         </div>

//         {loading ? (
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
//             {Array.from({ length: 6 }).map((_, i) => (
//               <div
//                 key={i}
//                 className="aspect-[4/3] bg-white rounded-3xl border border-emerald-900/5 animate-pulse"
//               />
//             ))}
//           </div>
//         ) : (
//           <div
//             data-testid="models-grid"
//             className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
//           >
//             {models.map((m, i) => (
//               <motion.article
//                 key={m.id}
//                 data-testid="model-card"
//                 initial={{ opacity: 0, y: 24 }}
//                 whileInView={{ opacity: 1, y: 0 }}
//                 viewport={{ once: true, margin: "-80px" }}
//                 transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
//                 className="group relative bg-white rounded-3xl overflow-hidden border border-emerald-900/5 shadow-[0_4px_24px_-12px_rgba(6,78,59,0.15)] hover:shadow-[0_20px_60px_-20px_rgba(6,78,59,0.35)] transition-all duration-500 hover:-translate-y-2"
//               >
//                 <div
//                   className="relative aspect-[4/3] overflow-hidden"
//                   style={{
//                     background: `linear-gradient(135deg, ${m.accent}55 0%, ${m.tint}22 100%)`,
//                   }}
//                 >
//                   <img
//                     src={m.image_url}
//                     alt={m.name}
//                     loading="lazy"
//                     onLoad={() => console.log("Loaded:", m.image_url)}
//                     onError={(e) => {
//                       console.log("Failed:", m.image_url);
//                       console.log(e);
//                     }}
//                     className=" inset-0 h-full w-full object-contain p-4 transition-transform duration-700 group-hover:scale-105"
//                   />
//                   {/* <div
//                     className="absolute inset-0 mix-blend-multiply opacity-40 pointer-events-none"
//                     style={{ background: m.tint }}
//                   /> */}
//                   <div className="absolute top-4 left-4">
//                     <span
//                       className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur text-[11px] font-semibold uppercase tracking-wider"
//                       style={{ color: m.tint }}
//                     >
//                       <span
//                         className="h-1.5 w-1.5 rounded-full"
//                         style={{ background: m.tint }}
//                       />
//                       {m.category}
//                     </span>
//                   </div>
//                   <div className="absolute top-4 right-4 h-9 w-9 rounded-full bg-[#064E3B] text-white grid place-items-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
//                     <ArrowUpRight className="h-4 w-4" />
//                   </div>
//                 </div>
//                 <div className="p-6 flex items-end justify-between">
//                   <div>
//                     <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-2">
//                       Model
//                     </p>
//                     <h3 className="font-display font-bold text-2xl text-[#022C22] tracking-tight">
//                       {m.name}
//                     </h3>
//                   </div>
//                   <span
//                     className="h-3 w-3 rounded-full"
//                     style={{ background: m.tint }}
//                     aria-hidden
//                   />
//                 </div>
//               </motion.article>
//             ))}
//           </div>
//         )}
//       </div>
//     </section>
//   );
// };

// export default ModelsSection;

import { useEffect, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const ModelsSection = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState(null);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  );
  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API}/models`)
      .then((r) => {
        if (!cancelled) setModels(r.data || []);
      })
      .catch(() => {
        // Fail silently: section still renders header.
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    const resize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };

    window.addEventListener("resize", resize);

    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    if (!selectedModel) return;

    document.body.style.overflow = "hidden";

    const close = (e) => {
      if (e.key === "Escape") {
        setSelectedModel(null);
      }
    };

    window.addEventListener("keydown", close);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", close);
    };
  }, [selectedModel]);
  return (
    <section
      id="models"
      data-testid="models-section"
      className="relative py-24 lg:py-32 bg-[#F8FAFC]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-4">
              The Lineup
            </p>
            <h2 className="font-display font-bold text-[#022C22] text-4xl sm:text-5xl lg:text-6xl leading-[1.02]">
              Our models,
              <br />
              <span className="italic font-medium text-[#064E3B]">
                built to move.
              </span>
            </h2>
          </div>
          <p className="text-[#475569] max-w-sm text-base">
            A range of electric scooters and three-wheelers — designed for the
            everyday, engineered for tomorrow.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/3] bg-white rounded-3xl border border-emerald-900/5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            data-testid="models-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
          >
            {models.map((m, i) => (
              <motion.article
                key={m.id}
                data-testid="model-card"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
                className="group relative bg-white rounded-3xl overflow-hidden border border-emerald-900/5 shadow-[0_4px_24px_-12px_rgba(6,78,59,0.15)] hover:shadow-[0_20px_60px_-20px_rgba(6,78,59,0.35)] transition-all duration-500 hover:-translate-y-2"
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
                    loading="lazy"
                    onLoad={() => console.log("Loaded:", m.image_url)}
                    onError={(e) => {
                      console.log("Failed:", m.image_url);
                      console.log(e);
                    }}
                    className=" inset-0 h-full w-full object-contain p-4 transition-transform duration-700 group-hover:scale-105"
                  />
                  {/* <div
                    className="absolute inset-0 mix-blend-multiply opacity-40 pointer-events-none"
                    style={{ background: m.tint }}
                  /> */}
                  <div className="absolute top-4 left-4">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: m.tint }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: m.tint }}
                      />
                      {m.category}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (isDesktop) {
                        setSelectedModel(m);
                      }
                    }}
                    className="absolute top-4 right-4 h-10 w-10 rounded-full bg-[#4A6B2A] text-white grid place-items-center opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0 hover:scale-110"
                  >
                    <ArrowUpRight className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-6 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.25em] text-[#475569] mb-2">
                      Model
                    </p>
                    <h3 className="font-display font-bold text-2xl text-[#022C22] tracking-tight">
                      {m.name}
                    </h3>
                  </div>
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: m.tint }}
                    aria-hidden
                  />
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
      <AnimatePresence>
        {selectedModel && isDesktop && (
          <motion.div
            className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedModel(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 40 }}
              transition={{
                duration: 0.35,
                ease: "easeOut",
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-[36px] overflow-hidden max-w-6xl w-full shadow-2xl"
            >
              <button
                onClick={() => setSelectedModel(null)}
                className="absolute top-6 right-6 z-30 h-11 w-11 rounded-full bg-white shadow-lg hover:scale-110 transition"
              >
                <X className="h-5 w-5 mx-auto text-[#2F441A]" />
              </button>

              <div className="grid lg:grid-cols-2">
                {/* IMAGE */}
                <div
                  className="relative min-h-[650px] flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${selectedModel.accent}55, ${selectedModel.tint}22)`,
                  }}
                >
                  <img
                    src={selectedModel.image_url}
                    alt={selectedModel.name}
                    className="max-h-[85%] max-w-[85%] object-contain transition duration-700 hover:scale-105"
                  />
                </div>

                {/* CONTENT */}
                <div className="p-12 flex flex-col">
                  <div>
                    <span
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold"
                      style={{
                        background: `${selectedModel.tint}22`,
                        color: selectedModel.tint,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: selectedModel.tint }}
                      />
                      {selectedModel.category}
                    </span>

                    <h2 className="mt-6 font-display text-5xl font-bold text-[#2F441A]">
                      {selectedModel.name}
                    </h2>

                    <div
                      className="mt-8 prose prose-lg max-w-none text-gray-700
                        prose-headings:text-[#2F441A]
                        prose-strong:text-[#2F441A]
                        prose-a:text-[#6B8E23]
                        prose-ul:list-disc
                        prose-li:marker:text-[#6B8E23]"
                      dangerouslySetInnerHTML={{
                        __html:
                          selectedModel.description ||
                          "<p>No description available.</p>",
                      }}
                    />
                  </div>

                  <div className="mt-auto pt-10 flex justify-end">
                    <button
                      onClick={() => setSelectedModel(null)}
                      className="px-8 py-3 rounded-full bg-[#2F441A] text-white font-semibold hover:bg-[#4A6B2A] transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default ModelsSection;

