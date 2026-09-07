import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLang } from "../context/LangContext.jsx";

import logoLeft from "../assets/Logotipo-Horizontal-Azul.svg";
import logoCenter from "../assets/Isotipo-Azul.svg";

const MOVE_MS = 600;
const FADE_MS = MOVE_MS / 2;
const DOCK_DELAY_MS = 300;

/* Hook para detectar móvil (md < 768px) */
function useMediaQuery(query) {
  const get = () =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : false;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    setMatches(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export default function Header() {
  const [isDocked, setIsDocked] = useState(false);
  const [showDock, setShowDock] = useState(false);
  const { user } = useAuth();
  const { lang, setLang } = useLang();

  const isMobile = useMediaQuery("(max-width: 767.98px)");

  // Observar el portal SOLO en escritorio
  useEffect(() => {
    if (isMobile) {
      setIsDocked(false);
      setShowDock(false);
      return;
    }
    const el = document.getElementById("search-dock");
    if (!el) {
      setIsDocked(false);
      setShowDock(false);
      return;
    }
    const update = () => setIsDocked(el.childElementCount > 0);
    update();
    const mo = new MutationObserver(update);
    mo.observe(el, { childList: true });
    return () => mo.disconnect();
  }, [isMobile]);

  // Fade del portal SOLO en escritorio
  useEffect(() => {
    if (isMobile) return;
    let t;
    if (isDocked) {
      t = setTimeout(() => setShowDock(true), DOCK_DELAY_MS);
    } else {
      setShowDock(false);
    }
    return () => clearTimeout(t);
  }, [isDocked, isMobile]);

  return (
    <header className="md:sticky md:top-0 z-50 border-b border-brand-fog bg-[#f2e6da]/90 backdrop-blur">
      <div className="relative flex h-20 md:h-28 items-center px-4 md:px-8">
        {/* === CONTROLES MÓVIL (solo mobile) === */}
        {/* Backoffice a la izquierda si es admin */}
        {user?.role === "admin" && (
          <Link
            to="/admin"
            className="md:hidden absolute left-3 top-1/2 -translate-y-1/2 rounded-lg bg-brand-primary px-3 py-1.5 font-heading text-xs font-bold text-white shadow hover:opacity-90 transition z-30"
            aria-label="Ir a Backoffice"
          >
            Backoffice
          </Link>
        )}

        {/* Idiomas a la derecha */}
        <div className="md:hidden absolute right-3 top-1/2 -translate-y-1/2 z-30">
          <div className="flex gap-1 border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            <button
              onClick={() => setLang("es")}
              className={`px-2.5 py-1 text-xs font-medium transition ${
                lang === "es"
                  ? "bg-[#003C56] text-white"
                  : "bg-white hover:bg-gray-100"
              }`}
              aria-label="Cambiar a español"
            >
              ES
            </button>
            <button
              onClick={() => setLang("en")}
              className={`px-2.5 py-1 text-xs font-medium transition ${
                lang === "en"
                  ? "bg-[#003C56] text-white"
                  : "bg-white hover:bg-gray-100"
              }`}
              aria-label="Switch to English"
            >
              EN
            </button>
          </div>
        </div>

        {/* === LOGO en MÓVIL: isotipo centrado (clicable) === */}
        <Link
          to="/"
          aria-label="Ir al inicio"
          className="md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
        >
          <img
            src={logoCenter}
            alt="Isotipo ETY Properties"
            className="h-[64px] w-auto select-none"
            draggable={false}
          />
        </Link>

        {/* === LOGO en ESCRITORIO (sin cambios) === */}
        <Link
          to="/"
          aria-label="Ir al inicio"
          className="absolute z-20 top-1/2 -translate-y-1/2 transform-gpu transition-all ease-[cubic-bezier(0.2,0.8,0.2,1)] hidden md:block"
          style={
            isDocked
              ? { left: 48, transitionDuration: `${MOVE_MS}ms` }
              : {
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  transitionDuration: `${MOVE_MS}ms`,
                }
          }
        >
          <div className="relative flex items-center justify-center">
            {/* Isotipo (cuando no hay dock) */}
            <img
              src={logoCenter}
              alt="Logo ETY Properties centrado"
              className="min-h-[75px] max-h-[75px] w-auto select-none pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{
                opacity: isDocked ? 0 : 1,
                transition: `opacity ${FADE_MS}ms ease`,
              }}
              draggable={false}
            />
            {/* Logotipo horizontal (dock activo) */}
            <img
              src={logoLeft}
              alt="Logo ETY Properties lateral"
              className="min-h-[75px] max-h-[75px] w-auto select-none pointer-events-none"
              style={{
                opacity: isDocked ? 1 : 0,
                transition: `opacity ${FADE_MS}ms ease`,
              }}
              draggable={false}
            />
          </div>
        </Link>

        {/* === PORTAL (solo escritorio) === */}
        <div
          className={`absolute left-1/2 top-1/2 z-10 w/full max-w-2xl -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 hidden md:block ${
            showDock
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          <div id="search-dock" />
        </div>

        {/* === DERECHA ESCRITORIO (sin cambios) === */}
        <div className="ml-auto hidden md:flex items-center gap-3">
          {/* Selector idioma */}
          <div className="flex gap-1 border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            <button
              onClick={() => setLang("es")}
              className={`px-3 py-1 text-sm font-medium transition ${
                lang === "es"
                  ? "bg-[#003C56] text-white"
                  : "bg-white hover:bg-gray-100"
              }`}
            >
              ES
            </button>
            <button
              onClick={() => setLang("en")}
              className={`px-3 py-1 text-sm font-medium transition ${
                lang === "en"
                  ? "bg-[#003C56] text-white"
                  : "bg-white hover:bg-gray-100"
              }`}
            >
              EN
            </button>
          </div>

          {/* Backoffice */}
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="rounded-xl bg-brand-primary px-4 py-2 font-heading text-sm font-bold text-white shadow hover:opacity-90 transition"
            >
              Backoffice
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}