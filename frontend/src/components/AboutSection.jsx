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
    text: "Engineered for comfort in Indian roads and for riders.",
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
      className="relative py-24 lg:py-32 bg-[#FBFEF6]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center">
          {/* Copy */}
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[#6C9E3E] mb-4">
              About Us
            </p>

            <h2 className="font-display font-bold text-[#2F441A] text-4xl sm:text-5xl lg:text-6xl leading-[1.02] mb-6">
              A greener way
              <br />
              to move,{" "}
              <span className="italic font-medium text-[#4A6B2A]">
                one ride at a time.
              </span>
            </h2>

            <p className="text-[#4A6B2A] text-base sm:text-lg leading-relaxed mb-10 max-w-xl">
              Raman Green EV Pvt Ltd is an Indian electric mobility dealership, focused on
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
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DFF2C2] text-[#4A6B2A]">
                    <p.icon className="h-5 w-5" strokeWidth={2} />
                  </span>

                  <div>
                    <h3 className="font-display font-bold text-lg text-[#2F441A] mb-1">
                      {p.title}
                    </h3>

                    <p className="text-[#4A6B2A] text-sm leading-relaxed">
                      {p.text}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Visual */}
          <div className="relative">
            <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden bg-[#2F441A]">
              <video
                data-testid="about-loop-video"
                src={HERO_VIDEOS[1]}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#2F441A]/70 via-transparent to-transparent" />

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
              className="hidden lg:block absolute -bottom-10 -left-10 w-52 h-52 object-cover rounded-3xl border-8 border-[#FBFEF6] shadow-2xl"
            />

            <div className="hidden lg:flex absolute -top-6 -right-6 bg-[#FBFEF6] rounded-2xl shadow-xl px-5 py-4 items-center gap-3 border border-[#DFF2C2]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4A6B2A] text-white">
                <Leaf className="h-4 w-4" />
              </span>

              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-[#6C9E3E]">
                  Emissions
                </p>

                <p className="font-display font-bold text-lg text-[#2F441A] leading-none">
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