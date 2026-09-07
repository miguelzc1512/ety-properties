// src/components/Footer.jsx
import { FaInstagram } from "react-icons/fa";
import { useLocation } from "react-router-dom";
import logo from "../assets/Isotipo-Beige.svg";

export default function Footer() {
  const location = useLocation();

  // Si la ruta empieza con /admin, no renderizar el footer
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <footer
      className="bg-brand-primary text-white font-heading"
      style={{ "--footer-h": "96px" }}
    >
      {/* === ESCRITORIO === */}
      <div className="relative mx-auto hidden h-[var(--footer-h)] w-full items-center justify-between px-12 md:flex">
        {/* Marca con tu logo */}
        <div className="flex items-center gap-3 text-xl font-extrabold">
          <img
            src={logo}
            alt="Logo ETY Properties"
            className="min-h-[75px] w-auto"
          />
        </div>

        {/* Dirección centrada */}
        <a
          href="https://maps.app.goo.gl/AhbUrP4REd8npjfv6"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute left-1/2 top-1/2 w-[min(92vw,720px)] -translate-x-1/2 -translate-y-1/2 text-center text-sm hover:underline hover:text-brand-sand"
        >
          <p>Blvd. De las Misiones #1 Mezzanin 102 Fracc. Boulevares</p>
          <p>Naucalpan, Estado de México C.P. 53140</p>
        </a>

        {/* Instagram */}
        <div>
          <a
            className="text-brand-sand transition hover:text-white"
            href="https://www.instagram.com/ety_properties?igsh=MWc3OTRzbWN4ZWNtdA=="
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram de ETY Properties"
            title="Instagram"
          >
            <FaInstagram className="h-10 w-10" />
          </a>
        </div>
      </div>

      {/* === MÓVIL === */}
      <div className="block px-6 pb-5 pt-4 text-center text-xs md:hidden">
        <a
          href="https://www.google.com/maps?q=Blvd.+De+las+Misiones+%231+Mezzanin+102,+Fracc.+Boulevares,+Naucalpan,+Estado+de+México,+C.P.+53140"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline hover:text-brand-sand"
        >
          <p>Blvd. De las Misiones #1 Mezzanin 102</p>
          <p>Fracc. Boulevares</p>
          <p>Naucalpan, Estado de México</p>
          <p>C.P. 53140</p>
        </a>
      </div>
    </footer>
  );
}