import { Link } from "react-router-dom";

export default function Forbidden() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="font-heading text-4xl font-extrabold text-brand-primary">403</h1>
      <p className="mt-2 text-slate-700">No tienes permisos para ver esta sección.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-xl bg-brand-primary px-5 py-3 font-heading font-extrabold text-white"
      >
        Volver al inicio
      </Link>
    </main>
  );
}