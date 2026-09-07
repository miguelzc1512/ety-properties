// src/App.jsx
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

// Layouts / Shell
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";

// Páginas públicas
import Home from "./pages/Home.jsx";
import Listings from "./pages/Listings.jsx";
import Property from "./pages/Property.jsx";
import Demo from "./pages/Demo.jsx"; // 🧩 nueva página demo

// Contextos
import { SearchProvider } from "./context/SearchContext.jsx";
import { LangProvider } from "./context/LangContext.jsx"; // 🌐 multilenguaje

// 🔐 Auth
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

// Páginas de auth/errores
import Login from "./pages/Login.jsx";
import Forbidden from "./pages/Forbidden.jsx";
import TestAuth from "./pages/TestAuth.jsx";

// Admin
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import Properties from "./pages/admin/Properties.jsx";
import UsersPage from "./pages/admin/UsersPage.jsx";
import TranslationReview from "./pages/admin/TranslationReview.jsx"; // 🌐 nueva página

function Shell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {!isAdmin && <Header />}

      <div className="flex-1">
        <Routes>
          {/* === PÚBLICAS === */}
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Listings />} />
          <Route path="/property/:slug" element={<Property />} />
          <Route path="/demo" element={<Demo />} /> {/* 🧩 nueva ruta demo */}

          {/* === AUTH === */}
          <Route path="/login" element={<Login />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="/test-auth" element={<TestAuth />} />

          {/* === ADMIN PROTEGIDO === */}
          <Route element={<ProtectedRoute requireRole="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="properties" element={<Properties />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="i18n" element={<TranslationReview />} /> {/* 🌐 nueva */}
            </Route>
          </Route>

          {/* === CATCH-ALL === */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {!isAdmin && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <LangProvider defaultLang="es">
      <SearchProvider>
        <Shell />
      </SearchProvider>
    </LangProvider>
  );
}
