import { useEffect, useState } from "react";
import { Menu, X, Leaf } from "lucide-react";

const LINKS = [
  { id: "models", label: "Models", testid: "nav-models-link" },
  { id: "about", label: "About", testid: "nav-about-link" },
  { id: "contact", label: "Contact", testid: "nav-contact-link" },
];

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setOpen(false);
  };

  return (
    <header
      data-testid="site-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/85 backdrop-blur-xl border-b border-emerald-900/10 shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 lg:px-10 h-16 lg:h-20">
        <button
          data-testid="brand-logo"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="flex items-center gap-2 group"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#064E3B] text-white transition-transform group-hover:rotate-12">
            <Leaf className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-[#022C22]">
            Raman Green EV
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <button
              key={l.id}
              data-testid={l.testid}
              onClick={() => scrollTo(l.id)}
              className="px-4 py-2 text-sm font-medium text-[#022C22]/80 hover:text-[#064E3B] rounded-full hover:bg-emerald-50 transition"
            >
              {l.label}
            </button>
          ))}
          <button
            data-testid="nav-cta-button"
            onClick={() => scrollTo("contact")}
            className="ml-3 rounded-full bg-[#064E3B] text-white text-sm font-semibold px-5 py-2.5 hover:bg-[#043428] transition-transform hover:scale-[1.03]"
          >
            Get in touch
          </button>
        </nav>

        <button
          data-testid="mobile-menu-toggle"
          className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full bg-white/70 border border-emerald-900/10"
          onClick={() => setOpen((s) => !s)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-emerald-900/10">
          <div className="px-6 py-4 flex flex-col gap-1">
            {LINKS.map((l) => (
              <button
                key={l.id}
                data-testid={`mobile-${l.testid}`}
                onClick={() => scrollTo(l.id)}
                className="text-left px-4 py-3 rounded-lg hover:bg-emerald-50 text-[#022C22] font-medium"
              >
                {l.label}
              </button>
            ))}
            <button
              data-testid="mobile-nav-cta-button"
              onClick={() => scrollTo("contact")}
              className="mt-2 rounded-full bg-[#064E3B] text-white font-semibold px-5 py-3"
            >
              Get in touch
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
