// src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { uid, email, displayName, role }
  const [initializing, setInitializing] = useState(true);

  // Persistencia + suscripción a cambios de sesión
  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch((e) =>
      console.warn("[Auth] setPersistence failed:", e)
    );

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (!fbUser) {
          setUser(null);
          setInitializing(false);
          return;
        }

        // Asegura claims frescos (role)
        const tokenRes = await fbUser.getIdTokenResult(true);
        const role = tokenRes.claims?.role || "visitor";

        let firestoreData = null;
        // Refleja/crea doc en /users y marca último ingreso
        try {
          const userRef = doc(db, "users", fbUser.uid);
          const userSnap = await getDoc(userRef);

          if (!userSnap.exists()) {
            await setDoc(userRef, {
              email: fbUser.email || "",
              displayName: fbUser.displayName || "",
              lastLoginAt: serverTimestamp(),
            });
          } else {
            firestoreData = userSnap.data();
            await setDoc(
              userRef,
              { lastLoginAt: serverTimestamp() },
              { merge: true }
            );
          }
        } catch (e) {
          console.warn("[Auth] setDoc(users) failed:", e);
        }

        // Si el Firestore tiene un nombre distinto al de FB Auth, sincronízalos forzosamente
        if (firestoreData?.displayName && firestoreData.displayName !== fbUser.displayName) {
          try {
            await updateProfile(fbUser, { displayName: firestoreData.displayName });
          } catch (err) {
            console.warn("[Auth] No se pudo sincronizar Auth Profile:", err);
          }
        }

        setUser({
          uid: fbUser.uid,
          email: firestoreData?.email || fbUser.email || "",
          displayName: firestoreData?.displayName || fbUser.displayName || "",
          role,
        });
      } catch (err) {
        console.error("[Auth] onAuthStateChanged error:", err);
        setUser({
          uid: fbUser?.uid || "",
          email: fbUser?.email || "",
          displayName: fbUser?.displayName || "",
          role: "visitor",
        });
      } finally {
        setInitializing(false);
      }
    });

    return () => unsub();
  }, []);

  // Login
  async function login({ email, password }) {
    const res = await signInWithEmailAndPassword(auth, email, password);

    // Refresca claims tras login
    await res.user.getIdToken(true);

    let firestoreData = null;
    // Marca último ingreso y asegura datos básicos del usuario
    try {
      const userRef = doc(db, "users", res.user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          email: res.user.email || "",
          displayName: res.user.displayName || "",
          lastLoginAt: serverTimestamp(),
        });
      } else {
        firestoreData = userSnap.data();
        await setDoc(
          userRef,
          { lastLoginAt: serverTimestamp() },
          { merge: true }
        );
      }
    } catch (e) {
      console.warn("[Auth] setDoc(users) on login failed:", e);
    }

    return res.user;
  }

  // Logout
  async function logout() {
    await signOut(auth);
    setUser(null);
  }

  // Refrescar claims bajo demanda (p.ej., tras cambiar rol vía panel)
  async function refreshClaims() {
    if (!auth.currentUser) return null;
    const res = await auth.currentUser.getIdTokenResult(true);
    const role = res.claims?.role || "visitor";
    setUser((u) => (u ? { ...u, role } : u));
    return role;
  }

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: !!user,
      role: user?.role || "visitor",
      isAdmin: user?.role === "admin",
      isUser: user?.role === "user",
      isVisitor: (user?.role || "visitor") === "visitor",
      login,
      logout,
      refreshClaims,
    }),
    [user, initializing]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}