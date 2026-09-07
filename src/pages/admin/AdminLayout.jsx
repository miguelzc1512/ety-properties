// src/pages/admin/AdminLayout.jsx
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const role = user?.role;
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeBtnRef = useRef(null);
  const location = useLocation();

  // Cerrar el drawer cuando cambia la ruta (por si navegan por deep links)
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Bloquear scroll del body y enfocar botón de cerrar cuando esté abierto
  useEffect(() => {
    const body = document.body;
    if (mobileOpen) {
      body.classList.add("overflow-hidden");
      // enfoca el botón de cerrar para accesibilidad
      setTimeout(() => {
        closeBtnRef.current?.focus?.();
      }, 0);
    } else {
      body.classList.remove("overflow-hidden");
    }
    return () => body.classList.remove("overflow-hidden");
  }, [mobileOpen]);

  // Cerrar con tecla Esc
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#0f172a]">
      {/* Header admin */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6">
        {/* Botón hamburguesa SOLO en móvil */}
        <button
          className="lg:hidden -ml-2 inline-flex items-center justify-center rounded-md p-2 text-[#0f172a] hover:bg-gray-100"
          aria-label="Abrir menú"
          aria-haspopup="dialog"
          aria-expanded={mobileOpen ? "true" : "false"}
          onClick={() => setMobileOpen(true)}
        >
          <span className="material-symbols-outlined">menu</span>
        </button>

        <Link to="/" className="font-heading text-lg font-extrabold">
          ETY Admin
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline text-gray-600">{user?.email}</span>
          <button
            onClick={logout}
            className="rounded-md bg-brand-primary px-3 py-1.5 text-white hover:opacity-90"
          >
            Salir
          </button>
        </div>
      </header>

      {/* Drawer móvil (solo visible en móvil) */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          {/* Overlay */}
          <button
            aria-label="Cerrar menú"
            className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          {/* Panel */}
          <aside
            className="absolute left-0 top-0 h-full w-[82%] max-w-[320px] bg-white shadow-xl border-r border-brand-fog flex flex-col outline-none"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            onKeyDown={(e) => {
              // pequeña trampa de foco: si Tab sale del panel, mantenemos foco en él
              if (e.key === "Tab") {
                const focusables = e.currentTarget.querySelectorAll(
                  'a,button,[tabindex]:not([tabindex="-1"])'
                );
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                  e.preventDefault();
                  last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                  e.preventDefault();
                  first.focus();
                }
              }
            }}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-brand-fog">
              <span className="font-heading text-base font-bold">Navegación</span>
              <button
                ref={closeBtnRef}
                className="inline-flex items-center justify-center rounded-md p-2 hover:bg-gray-100"
                aria-label="Cerrar menú"
                onClick={() => setMobileOpen(false)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4" style={{ scrollbarWidth: "thin" }}>
              {/* Navegación móvil */}
              <nav className="space-y-1 text-sm font-medium">
                <NavLink
                  to="/admin"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-md px-3 py-3 ${
                      isActive
                        ? "bg-brand-sand/60 text-brand-primary"
                        : "hover:bg-gray-50"
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/admin/properties"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-md px-3 py-3 ${
                      isActive
                        ? "bg-brand-sand/60 text-brand-primary"
                        : "hover:bg-gray-50"
                    }`
                  }
                >
                  Propiedades
                </NavLink>
              </nav>

              {role === "admin" && (
                <nav className="mt-4 border-t border-brand-fog pt-3 text-sm font-medium">
                  <NavLink
                    to="/admin/users"
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-3 ${
                        isActive
                          ? "bg-brand-sand/60 text-brand-primary"
                          : "hover:bg-gray-50"
                      }`
                    }
                  >
                    Usuarios
                  </NavLink>
                </nav>
              )}
            </div>

            <div className="border-t border-brand-fog p-4">
              <div className="text-xs text-gray-500 mb-2">{user?.email}</div>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full rounded-lg bg-brand-primary px-3 py-2 text-white text-sm font-medium hover:opacity-90"
              >
                Salir
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Cuerpo a pantalla completa */}
      <div className="grid w-full grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-[260px,1fr]">
        {/* Sidebar ——— ESCRITORIO SIN CAMBIOS ——— */}
        <aside className="hidden lg:block">
          <div className="sticky" style={{ top: "80px" }}>
            <div
              className="rounded-xl border border-brand-fog bg-white shadow-card"
              style={{ height: "calc(100vh - 104px)" }}
            >
              <div
                className="flex h-full flex-col overflow-auto p-4"
                style={{ scrollbarWidth: "thin" }}
              >
                <nav className="space-y-1 text-sm font-medium">
                  <NavLink
                    to="/admin"
                    end
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-2 ${
                        isActive
                          ? "bg-brand-sand/60 text-brand-primary"
                          : "hover:bg-gray-50"
                      }`
                    }
                  >
                    Dashboard
                  </NavLink>
                  <NavLink
                    to="/admin/properties"
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-2 ${
                        isActive
                          ? "bg-brand-sand/60 text-brand-primary"
                          : "hover:bg-gray-50"
                      }`
                    }
                  >
                    Propiedades
                  </NavLink>
                </nav>

                {/* Usuarios solo visible si es admin — pegado abajo (mt-auto) */}
                {role === "admin" && (
                  <nav className="mt-auto border-t border-brand-fog pt-3 text-sm font-medium">
                    <NavLink
                      to="/admin/users"
                      className={({ isActive }) =>
                        `block rounded-md px-3 py-2 ${
                          isActive
                            ? "bg-brand-sand/60 text-brand-primary"
                            : "hover:bg-gray-50"
                        }`
                      }
                    >
                      Usuarios
                    </NavLink>
                  </nav>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Main ocupa todo el resto — SIN CAMBIOS */}
        <main
          className="rounded-xl border border-brand-fog bg-white shadow-card"
          style={{ height: "calc(100vh - 104px)" }}
        >
          <div
            className="h-full w-full overflow-auto p-5"
            style={{ scrollbarWidth: "thin" }}
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}