import { Fragment, useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "../../lib/firebase";

const ROLE_OPTIONS = [
  { value: "admin", label: "Administrador" },
  { value: "user", label: "Usuario" },
];

// Utilidad para convertir cualquier tipo de timestamp a milisegundos
function tsToMs(ts) {
  if (!ts && ts !== 0) return undefined;
  if (typeof ts === "number") return ts;
  if (typeof ts === "string") {
    const n = Number(ts);
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof ts === "object") {
    if (typeof ts.toDate === "function") return ts.toDate().getTime();
    if (ts.seconds != null) return ts.seconds * 1000;
  }
  return undefined;
}

export default function UsersActivityPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingMap, setSavingMap] = useState({});
  const [errorMap, setErrorMap] = useState({});

  // Alta de usuario
  const [adding, setAdding] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPass, setAddPass] = useState("");
  const [addRole, setAddRole] = useState("user");
  const [addErr, setAddErr] = useState("");

  // Edit inline
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");

  // Callables
  const createAuthUserFn = httpsCallable(functions, "createAuthUser");
  const setUserRoleFn = httpsCallable(functions, "setUserRole");
  const deleteAuthUserFn = httpsCallable(functions, "deleteAuthUser");

  // Escucha usuarios
  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(collection(db, "users"), (snap) => {
      setUsers(snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Timer para recalcular “Activo”
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const fiveMinutesMs = 5 * 60 * 1000;

  const usersDecorated = useMemo(() => {
    return users
      .map((u) => {
        const ms = tsToMs(u.lastLoginAt);
        return {
          ...u,
          _lastLoginMs: ms,
          _lastLoginString: ms ? new Date(ms).toLocaleString() : "—",
          _active: !!(ms && now - ms < fiveMinutesMs),
        };
      })
      .sort((a, b) => {
        if (a._active && !b._active) return -1;
        if (!a._active && b._active) return 1;
        const aName = (a.displayName || a.nombre || a.email || "").toLowerCase();
        const bName = (b.displayName || b.nombre || b.email || "").toLowerCase();
        return aName.localeCompare(bName, undefined, { numeric: true, sensitivity: "base" });
      });
  }, [users, now]);

  // ===== Cambiar rol =====
  async function handleChangeRole(userId, newRole) {
    setErrorMap((m) => ({ ...m, [userId]: "" }));
    setSavingMap((m) => ({ ...m, [userId]: true }));
    try {
      await setUserRoleFn({ uid: userId, role: newRole });
    } catch (e) {
      setErrorMap((m) => ({ ...m, [userId]: e?.message || "Error al guardar el rol" }));
    } finally {
      setSavingMap((m) => ({ ...m, [userId]: false }));
    }
  }

  // ===== Guardar Nombre =====
  async function saveName(u) {
    if (!editName.trim()) {
      setEditId(null);
      return;
    }
    setSavingMap((m) => ({ ...m, [u.id]: true }));
    try {
      await updateDoc(doc(db, "users", u.id), { displayName: editName.trim() });
      setEditId(null);
    } catch (e) {
      console.error(e);
      setErrorMap((m) => ({ ...m, [u.id]: "Error al actualizar el nombre." }));
    } finally {
      setSavingMap((m) => ({ ...m, [u.id]: false }));
    }
  }

  // ===== Alta =====
  async function addUser(e) {
    e?.preventDefault?.();
    setAddErr("");
    setAdding(true);
    try {
      await createAuthUserFn({
        email: addEmail,
        password: addPass,
        displayName: addName,
        role: addRole,
      });
      setAddName(""); setAddEmail(""); setAddPass(""); setAddRole("user");
    } catch (err) {
      console.error(err);
      setAddErr(err?.message || "No se pudo crear el usuario.");
    } finally {
      setAdding(false);
    }
  }

  // ===== Baja =====
  async function removeUser(u) {
    if (!window.confirm(`¿Eliminar a ${u.displayName || u.email || u.id}?`)) return;
    setSavingMap((m) => ({ ...m, [u.id]: true }));
    try {
      await deleteAuthUserFn({ uid: u.id });
    } catch (err) {
      console.error(err);
      setErrorMap((m) => ({ ...m, [u.id]: err?.message || "No se pudo eliminar." }));
    } finally {
      setSavingMap((m) => ({ ...m, [u.id]: false }));
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Usuarios (actividad y gestión)</h2>

      {/* Alta de usuario */}
      <form onSubmit={addUser} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="font-semibold text-gray-800">Dar de alta usuario</div>
        {!!addErr && (
          <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {addErr}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-sm font-medium">Nombre</label>
            <input
              className="mt-1 w-full rounded border px-2 py-1"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              placeholder="Nombre visible"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Email *</label>
            <input
              className="mt-1 w-full rounded border px-2 py-1"
              type="email"
              required
              value={addEmail}
              onChange={(e) => setAddEmail(e.target.value)}
              placeholder="correo@dominio.com"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Contraseña *</label>
            <input
              className="mt-1 w-full rounded border px-2 py-1"
              type="password"
              required
              value={addPass}
              onChange={(e) => setAddPass(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Rol</label>
            <select
              className="mt-1 w-full rounded border px-2 py-1"
              value={addRole}
              onChange={(e) => setAddRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={adding}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {adding ? "Creando…" : "Crear usuario"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="text-gray-500">Cargando usuarios…</div>
      ) : (
        <>
          <div className="mb-2 text-sm text-gray-700">
            <b>{usersDecorated.filter((u) => u._active).length}</b> usuarios activos en los últimos 5 minutos.
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border text-left text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="py-2 px-3 font-semibold">Usuario</th>
                  <th className="py-2 px-3 font-semibold">Email</th>
                  <th className="py-2 px-3 font-semibold">Rol</th>
                  <th className="py-2 px-3 font-semibold">Último ingreso</th>
                  <th className="py-2 px-3 font-semibold">Activo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {usersDecorated.map((user) => {
                  const saving = !!savingMap[user.id];
                  const err = errorMap[user.id];

                  return (
                    <Fragment key={user.id}>
                      <tr className={user._active ? "bg-green-50" : ""}>
                        <td className="py-2 px-3">
                          {editId === user.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                className="w-full rounded border px-2 py-1 text-sm"
                                autoFocus
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveName(user);
                                  else if (e.key === "Escape") setEditId(null);
                                }}
                              />
                              <button onClick={() => saveName(user)} className="text-blue-600 hover:text-blue-800 font-medium">✓</button>
                              <button onClick={() => setEditId(null)} className="text-gray-500 hover:text-gray-700 font-medium">✕</button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 group">
                              <span>{user.displayName || user.nombre || "—"}</span>
                              <button
                                onClick={() => { setEditId(user.id); setEditName(user.displayName || user.nombre || ""); }}
                                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-opacity text-xs"
                                title="Editar nombre"
                              >
                                ✏️
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3">{user.email || "—"}</td>
                        <td className="py-2 px-3">
                          <select
                            className="rounded border px-2 py-1"
                            value={user.role || ""}
                            onChange={(e) => handleChangeRole(user.id, e.target.value)}
                          >
                            <option value="">—</option>
                            {ROLE_OPTIONS.map((r) => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                          {err && <div className="mt-1 text-xs text-red-600">{err}</div>}
                        </td>
                        <td className="py-2 px-3">{user._lastLoginString}</td>
                        <td className="py-2 px-3">
                          {user._active ? (
                            <span className="inline-block rounded bg-green-100 px-2 text-xs font-semibold text-green-800">
                              Activo (5 min)
                            </span>
                          ) : (
                            <span className="inline-block rounded bg-gray-100 px-2 text-xs text-gray-500">
                              Inactivo
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex gap-2">
                            {saving && <span className="self-center text-xs text-blue-600">Guardando…</span>}
                            <button
                              type="button"
                              onClick={() => removeUser(user)}
                              disabled={saving}
                              className="rounded border border-red-300 bg-red-50 px-2 py-1 text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="text-xs text-gray-500">
            El <b>Administrador</b> tiene todos los permisos. El <b>Usuario</b> solo puede ver/editar/eliminar sus propias propiedades.
          </div>
        </>
      )}
    </div>
  );
}