import { motion } from "framer-motion";
import { Leaf, Zap, Wrench } from "lucide-react";
import { ABOUT_IMAGE, HERO_VIDEOS } from "@/lib/models";

const PILLARS = [
  {
    icon: Leaf,
    title: "Clean by design",
    text: "Every vehicle is built to leave a smaller footprint than the one before it.",
  },
  {
    icon: Zap,
    title: "Powered locally",
    text: "Engineered and assembled in India for Indian roads and riders.",
  },
  {
    icon: Wrench,
    title: "Built to last",
    text: "Serviceable, upgradable, and quiet in ways combustion never will be.",
  },
];

export const AboutSection = () => {
  return (
    <section
      id="about"
      data-testid="about-section"
      className="relative py-24 lg:py-32 bg-white"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center">
          {/* Copy */}
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[#059669] mb-4">
              About Us
            </p>
            <h2 className="font-display font-bold text-[#022C22] text-4xl sm:text-5xl lg:text-6xl leading-[1.02] mb-6">
              A greener way
              <br />
              to move,{" "}
              <span className="italic font-medium text-[#064E3B]">
                one ride at a time.
              </span>
            </h2>
            <p className="text-[#475569] text-base sm:text-lg leading-relaxed mb-10 max-w-xl">
              Raman Green EV Pvt Ltd is an Indian electric mobility company
              building a family of scooters and three-wheelers designed for
              cities that are ready to move on from petrol. We believe going
              electric shouldn&apos;t feel like a compromise — it should feel
              like an upgrade.
            </p>

            <div className="space-y-6">
              {PILLARS.map((p, i) => (
                <motion.div
                  key={p.title}
                  data-testid={`about-pillar-${i}`}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.12 }}
                  className="flex gap-5 items-start"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#064E3B]">
                    <p.icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#022C22] mb-1">
                      {p.title}
                    </h3>
                    <p className="text-[#475569] text-sm leading-relaxed">
                      {p.text}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Visual: video + image collage */}
          <div className="relative">
            <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden bg-emerald-950">
              <video
                data-testid="about-loop-video"
                src={HERO_VIDEOS[1]}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#022C22]/60 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="text-[10px] uppercase tracking-[0.35em] opacity-80 mb-1">
                  Made in India
                </p>
                <p className="font-display text-2xl font-bold leading-tight">
                  Engineered for
                  <br />
                  everyday India.
                </p>
              </div>
            </div>

            <img
              src={ABOUT_IMAGE}
              alt="Manufacturing"
              className="hidden lg:block absolute -bottom-10 -left-10 w-52 h-52 object-cover rounded-3xl border-8 border-white shadow-2xl"
            />

            <div className="hidden lg:flex absolute -top-6 -right-6 bg-white rounded-2xl shadow-xl px-5 py-4 items-center gap-3 border border-emerald-900/5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#064E3B] text-white">
                <Leaf className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#475569]">
                  Emissions
                </p>
                <p className="font-display font-bold text-lg text-[#022C22] leading-none">
                  Zero.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
