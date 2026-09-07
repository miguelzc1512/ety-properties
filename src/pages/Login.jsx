// src/pages/Login.jsx
import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const FRIENDLY = {
  "auth/invalid-email": "El correo no es válido.",
  "auth/user-disabled": "Este usuario está deshabilitado.",
  "auth/user-not-found": "No existe una cuenta con ese correo.",
  "auth/wrong-password": "Contraseña incorrecta.",
  "auth/too-many-requests": "Demasiados intentos. Intenta más tarde.",
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from?.pathname || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errText, setErrText] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErrText("");
    try {
      await login({ email, password }); // Firebase real
      navigate(from, { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      const code = err?.code || "";
      setErrText(FRIENDLY[code] || "No se pudo iniciar sesión. (" + code + ")");
    }
  }

  return (
    <div
      className="relative w-full bg-[#f7f9fb] flex items-center justify-center overflow-hidden"
      style={{ height: "calc(100vh - 112px - 96px)" }}
    >
      {/* Flecha volver */}
      <Link
        to="/"
        className="absolute left-4 top-4 flex items-center text-sm font-medium text-brand-primary hover:underline"
      >
        <span className="material-symbols-outlined mr-1 text-base">arrow_back</span>
        Volver a la página principal
      </Link>

      {/* Caja login */}
      <form
        onSubmit={onSubmit}
        className="w-full max-w-lg rounded-2xl border border-brand-fog bg-white p-8 shadow-card"
      >
        <h1 className="mb-6 font-heading text-2xl font-bold text-brand-primary">
          Iniciar sesión
        </h1>

        {!!errText && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errText}
          </div>
        )}

        <label className="mb-2 block text-sm font-semibold text-[#0f172a]">
          Email
        </label>
        <input
          type="email"
          className="mb-5 w-full rounded-lg border border-brand-fog px-3 py-2 outline-none focus:ring-2 focus:ring-brand-primary/50"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />

        <label className="mb-2 block text-sm font-semibold text-[#0f172a]">
          Contraseña
        </label>
        <div className="relative mb-8">
          <input
            type={showPwd ? "text" : "password"}
            className="w-full rounded-lg border border-brand-fog px-3 py-2 pr-11 outline-none focus:ring-2 focus:ring-brand-primary/50"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setShowPwd((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <span className="material-symbols-outlined">
              {showPwd ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-brand-primary py-3 font-heading font-bold text-white hover:opacity-90"
        >
          Entrar
        </button>
      </form>
    </div>
  );
}