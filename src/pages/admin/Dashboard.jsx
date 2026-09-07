// src/pages/admin/Dashboard.jsx
import { useEffect, useMemo, useState } from "react";
import { getAuth, onAuthStateChanged, getIdTokenResult } from "firebase/auth";
import { db } from "../../lib/firebase";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  documentId,
  updateDoc,
} from "firebase/firestore";
import {
  ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line,
} from "recharts";

const BRAND = "#003C56";

function fmtNum(n) {
  if (n == null) return "0";
  const num = Number(n);
  return Number.isFinite(num) ? num.toLocaleString("es-MX") : String(n);
}
function fmtDate(ts) {
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleString("es-MX");
  } catch { return ""; }
}
const chunk10 = (arr) => {
  const out = [];
  for (let i = 0; i < arr.length; i += 10) out.push(arr.slice(i, i + 10));
  return out;
};
const trunc = (s, max = 18) => {
  const str = String(s ?? "");
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
};

function useMediaQuery(queryStr) {
  const get = () =>
    typeof window !== "undefined" ? window.matchMedia(queryStr).matches : false;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia(queryStr);
    const onChange = (e) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    setMatches(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, [queryStr]);
  return matches;
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [uid, setUid] = useState(null);
  const [propsStats, setPropsStats] = useState([]);
  const [leads, setLeads] = useState([]);
  const isMobile = useMediaQuery("(max-width: 767.98px)");

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setRole(null);
        setUid(null);
        setPropsStats([]);
        setLeads([]);
        setLoading(false);
        return;
      }
      const t = await getIdTokenResult(user, true);
      setRole(t.claims.role || "visitor");
      setUid(user.uid);
    });
    return () => unsub();
  }, []);

  // Carga para ADMIN
  useEffect(() => {
    if (role !== "admin") return;
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const qStats = query(
          collection(db, "analytics_properties"),
          orderBy("viewsTotal", "desc"),
          limit(10)
        );
        const snapStats = await getDocs(qStats);
        const allStats = snapStats.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));

        const qLeads = query(
          collection(db, "leads"),
          orderBy("createdAt", "desc"),
          limit(25)
        );
        const snapLeads = await getDocs(qLeads);
        const allLeads = snapLeads.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));

        if (alive) {
          setPropsStats(allStats);
          setLeads(allLeads);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [role]);

  // Carga para USER
  useEffect(() => {
    if (!uid || role !== "user") return;
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const qMine = query(collection(db, "properties"), where("ownerUid", "==", uid));
        const snapMine = await getDocs(qMine);
        const myPropIds = snapMine.docs.map((d) => d.id);

        let myStats = [];
        if (myPropIds.length) {
          const batches = chunk10(myPropIds);
          for (const ids of batches) {
            const qA = query(
              collection(db, "analytics_properties"),
              where(documentId(), "in", ids)
            );
            const s = await getDocs(qA);
            myStats.push(...s.docs.map((d) => ({ id: d.id, ...(d.data() || {}) })));
          }
          myStats.sort((a, b) => (b.viewsTotal || 0) - (a.viewsTotal || 0));
          myStats = myStats.slice(0, 10);
        }

        const qLeadsMine = query(
          collection(db, "leads"),
          where("ownerUid", "==", uid),
          orderBy("createdAt", "desc"),
          limit(25)
        );
        const snapLeadsMine = await getDocs(qLeadsMine);
        const myLeads = snapLeadsMine.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));

        if (alive) {
          setPropsStats(myStats);
          setLeads(myLeads);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [uid, role]);

  async function handleResetAnalytics() {
    if (!window.confirm("⚠️ ¿Seguro que deseas restablecer todas las estadísticas?")) return;
    try {
      setLoading(true);
      const qAll = query(collection(db, "analytics_properties"));
      const snapAll = await getDocs(qAll);
      const updates = snapAll.docs.map((d) =>
        updateDoc(d.ref, { viewsTotal: 0, leadsTotal: 0, viewsByDay: {} })
      );
      await Promise.all(updates);
      alert("✅ Estadísticas restablecidas correctamente.");
      window.location.reload();
    } catch (err) {
      console.error("Error al restablecer estadísticas:", err);
      alert("❌ Error al restablecer las estadísticas.");
    } finally {
      setLoading(false);
    }
  }

  const barData = useMemo(
    () => propsStats.map((p) => ({ name: p.title || p.id, vistas: p.viewsTotal || 0 })),
    [propsStats]
  );
  const barDataDisplay = useMemo(
    () => (isMobile ? barData.slice(0, 4) : barData),
    [barData, isMobile]
  );
  const dailySeries = useMemo(() => {
    if (!propsStats.length) return [];
    const top = propsStats[0];
    const map = top?.viewsByDay || {};
    const days = Object.keys(map).sort();
    const last14 = days.slice(-14);
    return last14.map((d) => ({ day: d.slice(5), vistas: map[d] || 0 }));
  }, [propsStats]);

  if (role === "visitor") {
    return (
      <div className="rounded-xl border border-brand-fog bg-white p-6 text-[#475569]">
        Tu cuenta es <b>Visitante</b>. Solicita acceso al administrador para ver estadísticas.
      </div>
    );
  }

  return (
    <div className="space-y-6 overflow-x-hidden">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-brand-primary">Dashboard</h1>
          <p className="mt-1 text-sm text-[#475569]">
            {role === "admin"
              ? "Analíticas globales y leads del sistema."
              : "Analíticas y leads de tus propiedades."}
          </p>
        </div>
        {role === "admin" && (
          <button
            onClick={handleResetAnalytics}
            className="rounded-lg bg-[#003C56] px-4 py-2 text-white text-sm font-medium hover:bg-[#004c6d] transition-colors"
          >
            Restablecer estadísticas
          </button>
        )}
      </div>

      {loading ? (
        <div className="rounded-xl border border-brand-fog bg-white p-6">Cargando…</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-brand-fog bg-white p-4">
              <div className="text-sm text-[#64748b]">Propiedades con vistas</div>
              <div className="mt-1 text-2xl font-bold text-[#0f172a]">{propsStats.length}</div>
            </div>
            <div className="rounded-xl border border-brand-fog bg-white p-4">
              <div className="text-sm text-[#64748b]">Vistas totales</div>
              <div className="mt-1 text-2xl font-bold text-[#0f172a]">
                {fmtNum(propsStats.reduce((a, b) => a + (b.viewsTotal || 0), 0))}
              </div>
            </div>
            <div className="rounded-xl border border-brand-fog bg-white p-4">
              <div className="text-sm text-[#64748b]">Leads recientes listados</div>
              <div className="mt-1 text-2xl font-bold text-[#0f172a]">{leads.length}</div>
            </div>
          </div>

          {/* === Gráfica: Top propiedades === */}
          <div className="rounded-xl border border-brand-fog bg-white p-4">
            <h2 className="font-heading text-lg font-bold text-[#0f172a] mb-2">
              {role === "admin" ? "Top propiedades por vistas" : "Tus propiedades por vistas"}
            </h2>
            <div className="h-72 w-full overflow-x-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barDataDisplay}>
                  <CartesianGrid vertical={false} stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: isMobile ? 11 : 12, fill: "#0f172a" }}
                    tickFormatter={(v) => trunc(v, isMobile ? 12 : 18)}
                    tickLine={false}
                    interval={0}
                    height={40}
                    angle={isMobile ? -25 : 0}
                    textAnchor={isMobile ? "end" : "middle"}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#0f172a" }} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="vistas" fill={BRAND} barSize={isMobile ? 22 : 28} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* === Serie diaria === */}
          <div className="rounded-xl border border-brand-fog bg-white p-4">
            <h2 className="font-heading text-lg font-bold text-[#0f172a] mb-2">
              Vistas por día (últimos 14) – {propsStats[0]?.title || "—"}
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailySeries}>
                  <CartesianGrid vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#0f172a" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#0f172a" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="vistas" stroke={BRAND} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* === Tabla de leads === */}
          <div className="rounded-xl border border-brand-fog bg-white p-4 overflow-x-auto">
            <h2 className="font-heading text-lg font-bold text-[#0f172a] mb-3">
              {role === "admin" ? "Leads recientes" : "Tus leads recientes"}
            </h2>
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="text-[#475569]">
                  <th className="px-2 py-2 font-semibold">Fecha</th>
                  <th className="px-2 py-2 font-semibold">Nombre</th>
                  <th className="px-2 py-2 font-semibold">Teléfono</th>
                  <th className="px-2 py-2 font-semibold">Email</th>
                  <th className="px-2 py-2 font-semibold">Propiedad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-fog">
                {leads.length ? leads.map((l) => (
                  <tr key={l.id}>
                    <td className="px-2 py-2 whitespace-nowrap">{fmtDate(l.createdAt)}</td>
                    <td className="px-2 py-2">{l.name || "—"}</td>
                    <td className="px-2 py-2">{l.phone || "—"}</td>
                    <td className="px-2 py-2">{l.email || "—"}</td>
                    <td className="px-2 py-2">{l.propertyTitle || "—"}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="px-2 py-4 text-center text-[#64748b]">Sin leads aún.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}