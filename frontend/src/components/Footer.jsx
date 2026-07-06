import { Leaf } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";
export const Footer = () => {
  return (
    <footer
      data-testid="site-footer"
      className="relative bg-[#022C22] text-white overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 pt-20 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 border-b border-white/10 pb-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-[#022C22]">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-300 group-hover:rotate-12">
                  <img
                    src="./favicon/favicon-96x96.png"
                    alt="Raman Green EV Logo"
                    className="h-8 w-8 object-contain"
                  />
                </span>
              </span>
              <span className="font-display font-bold text-lg">
                Raman Green EV Pvt Ltd
              </span>
            </div>
            <p className="text-white/60 max-w-md leading-relaxed">
              Building a cleaner ride for India&apos;s streets — one electric
              vehicle at a time.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-emerald-300 text-[11px] uppercase tracking-[0.3em] mb-3">
                Explore
              </p>
              <ul className="space-y-2 text-white/80">
                <li>
                  <a href="#models" className="hover:text-white transition">
                    Models
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-white transition">
                    About
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-white transition">
                    Contact
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-emerald-300 text-[11px] uppercase tracking-[0.3em] mb-3">
                Reach us
              </p>
              <ul className="space-y-2 text-white/80">
                <li>+91 9875319098</li>
                <li className="break-all">raman42hm@gmail.com</li>
                <li>
                  <div className="flex items-center gap-4 mt-6">
                    <a
                      href="https://facebook.com/ramangreenev"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#A4D65E] hover:text-[#FFFFFF] transition"
                      aria-label="Facebook"
                    >
                      <FaFacebookF size={22} />
                    </a>

                    <a
                      href="https://instagram.com/ramangreenev"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#A4D65E] hover:text-[#FFFFFF] transition"
                      aria-label="Instagram"
                    >
                      <FaInstagram size={22} />
                    </a>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* <div className="pt-10">
          <h3 className="font-display font-bold text-[16vw] leading-none tracking-tighter text-white/5 select-none whitespace-nowrap overflow-hidden">
            RAMAN GREEN EV
          </h3>
        </div> */}

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <p>
            © {new Date().getFullYear()} Raman Green EV Pvt Ltd. All rights
            reserved.
          </p>
          <p>Made with clean electrons in India.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
