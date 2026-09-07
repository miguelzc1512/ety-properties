import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* 👇 ID para el cálculo del alto disponible */}
      <header id="site-header" className="border-b">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="text-xl font-semibold">ETY Properties</div>
          <div className="flex gap-5 text-sm">
            <NavLink to="/" className="hover:underline">Inicio</NavLink>
            <NavLink to="/listings" className="hover:underline">Propiedades</NavLink>
          </div>
        </nav>

        {/* 👇 Contenedor donde inyectamos la SearchBar compacta / chips con createPortal */}
        <div
          id="search-dock"
          className="mx-auto max-w-6xl px-6 pb-3 relative z-50"
        />
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <Outlet />
      </main>

      {/* 👇 ID para el cálculo del alto disponible */}
      <footer id="site-footer" className="mt-16 border-t">
        <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-slate-500">
          © {new Date().getFullYear()} ETY Properties
        </div>
      </footer>
    </div>
  );
}