import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { HERO_VIDEOS } from "@/lib/models";

/**
 * Scroll-scrubbed hero video.
 * Tall wrapper (h-[300vh]) + sticky full-screen video.
 * As user scrolls through the wrapper, video currentTime is mapped
 * to scroll progress (0 → duration).
 */
export const ScrollVideoHero = () => {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);
  const rafRef = useRef(null);
  const pendingTargetRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  });

  // Text fade phases
  const t1Opacity = useTransform(scrollYProgress, [0.02, 0.15, 0.3], [1, 1, 0]);
  const t1Y = useTransform(scrollYProgress, [0, 0.3], [0, -40]);
  const t2Opacity = useTransform(
    scrollYProgress,
    [0.35, 0.5, 0.7],
    [0, 1, 0],
  );
  const t3Opacity = useTransform(scrollYProgress, [0.75, 0.9], [0, 1]);
  const t3Y = useTransform(scrollYProgress, [0.75, 1], [30, 0]);
  const scrollHintOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

  // Scrub video by scroll progress — only after metadata loaded.
  // Use rAF-throttled seeks to avoid cancelling in-flight byte-range fetches.
  useEffect(() => {
    if (!videoReady) return;
    const flushSeek = () => {
      rafRef.current = null;
      const video = videoRef.current;
      const target = pendingTargetRef.current;
      if (!video || target == null || !video.duration) return;
      if (Math.abs((video.currentTime || 0) - target) < 0.04) return;
      try {
        video.currentTime = target;
      } catch {
        /* ignore seek race */
      }
    };
    const unsub = scrollYProgress.on("change", (v) => {
      const video = videoRef.current;
      if (!video || !video.duration || isNaN(video.duration)) return;
      const target = Math.max(
        0,
        Math.min(video.duration - 0.05, v * video.duration),
      );
      pendingTargetRef.current = target;
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(flushSeek);
      }
    });
    return () => {
      unsub();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [scrollYProgress, videoReady]);

  return (
    <section
      ref={wrapperRef}
      data-testid="hero-scroll-section"
      className="relative h-[300vh] bg-[#F5F5DC]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Video */}
        <video
          ref={videoRef}
          data-testid="hero-scroll-video"
          src={HERO_VIDEOS[0]}
          muted
          playsInline
          autoPlay
          loop
          preload="auto"
          onLoadedMetadata={() => setVideoReady(true)}
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          className="absolute inset-0 h-full w-full object-cover bg-[#F5F5DC]"
        />

        {/* Subtle vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-white/60 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-transparent to-white/20 pointer-events-none" />

        {/* Top chip */}
        <div className="absolute top-24 lg:top-28 left-0 right-0 flex justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-emerald-900/10 text-xs font-medium tracking-wider uppercase text-[#2F441A]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Raman Green EV Pvt Ltd
          </motion.div>
        </div>

        {/* Phase 1 headline */}
        <motion.div
          style={{ opacity: t1Opacity, y: t1Y }}
          className="absolute inset-0 flex items-center justify-center px-6"
        >
          <div className="text-center max-w-5xl">
            <h1 className="font-display font-bold text-[#2F441A] text-5xl sm:text-7xl lg:text-8xl leading-[0.95] tracking-tight">
              The future
              <br />
              rides
              <span className="italic font-medium text-[#008A29]"> silent.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#4E6038] max-w-xl mx-auto">
              A new fleet of electric mobility, made for next generation of travel.
            </p>
          </div>
        </motion.div>

        {/* Phase 2 mid message */}
        <motion.div
          style={{ opacity: t2Opacity }}
          className="absolute inset-0 flex items-center justify-center px-6"
        >
          <div className="text-center">
            <p className="text-xs sm:text-sm uppercase tracking-[0.35em] text-[#008A29] mb-4">
              Zero emissions. Full presence.
            </p>
            <h2 className="font-display font-bold text-[#2F441A] text-4xl sm:text-6xl lg:text-7xl leading-tight">
              Built for
              <br />
              every street.
            </h2>
          </div>
        </motion.div>

        {/* Phase 3 outro */}
        <motion.div
          style={{ opacity: t3Opacity, y: t3Y }}
          className="absolute inset-0 flex items-end justify-center pb-24 px-6"
        >
          <div className="text-center">
            <p className="text-xs uppercase tracking-[0.35em] text-[#4E6038] mb-3">
              Meet the lineup
            </p>
            <h2 className="font-display font-bold text-[#2F441A] text-3xl sm:text-5xl">
              Models for a smoother tomorrow.
            </h2>
          </div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          style={{ opacity: scrollHintOpacity }}
          className="absolute bottom-8 left-0 right-0 flex justify-center"
        >
          <div className="flex flex-col items-center gap-1 text-[#2F441A]/60">
            <span className="text-[10px] tracking-[0.3em] uppercase">
              Scroll
            </span>
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </div>
        </motion.div>

        {!videoReady && (
          <div className="absolute inset-0 grid place-items-center bg-[#F5F5DC] pointer-events-none">
            <div className="h-8 w-8 rounded-full border-2 border-emerald-900/20 border-t-[#2F441A] animate-spin" />
          </div>
        )}
      </div>
    </section>
  );
};

export default ScrollVideoHero;
