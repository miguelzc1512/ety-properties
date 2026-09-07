// src/lib/firebase.js
import { initializeApp, getApp, getApps } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { initializeFirestore, setLogLevel } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";

/* =============== ENV =============== */
const MUST = (k, v) => {
  if (!v) throw new Error(`Falta variable de entorno: ${k}`);
  return v;
};

const ENV = {
  VITE_FB_API_KEY:             import.meta.env.VITE_FB_API_KEY,
  VITE_FB_AUTH_DOMAIN:         import.meta.env.VITE_FB_AUTH_DOMAIN,
  VITE_FB_PROJECT_ID:          import.meta.env.VITE_FB_PROJECT_ID,
  VITE_FB_STORAGE_BUCKET:      import.meta.env.VITE_FB_STORAGE_BUCKET,
  VITE_FB_MESSAGING_SENDER_ID: import.meta.env.VITE_FB_MESSAGING_SENDER_ID,
  VITE_FB_APP_ID:              import.meta.env.VITE_FB_APP_ID,
  VITE_FB_FUNCTIONS_REGION:    import.meta.env.VITE_FB_FUNCTIONS_REGION || "us-central1",
};
// compat opcional
ENV.API_KEY    = ENV.VITE_FB_API_KEY;
ENV.PROJECT_ID = ENV.VITE_FB_PROJECT_ID;
export { ENV }; // ⬅️ ESTO ES LO QUE FALTABA

/* =============== App =============== */
const app = getApps().length
  ? getApp()
  : initializeApp({
      apiKey:            MUST("VITE_FB_API_KEY", ENV.VITE_FB_API_KEY),
      authDomain:        MUST("VITE_FB_AUTH_DOMAIN", ENV.VITE_FB_AUTH_DOMAIN),
      projectId:         MUST("VITE_FB_PROJECT_ID", ENV.VITE_FB_PROJECT_ID),
      storageBucket:     MUST("VITE_FB_STORAGE_BUCKET", ENV.VITE_FB_STORAGE_BUCKET),
      messagingSenderId: MUST("VITE_FB_MESSAGING_SENDER_ID", ENV.VITE_FB_MESSAGING_SENDER_ID),
      appId:             MUST("VITE_FB_APP_ID", ENV.VITE_FB_APP_ID),
    });

/* =============== Firestore =============== */
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false,
  longPollingOptions: { timeoutSeconds: 10 },
});

/* =============== Auth =============== */
export const auth = getAuth(app);
// persistencia local
setPersistence(auth, browserLocalPersistence).catch(() => {});
if (typeof setLogLevel === "function") {
  setLogLevel(import.meta.env.DEV ? "error" : "silent");
}
// helpers (por si los usas)
export const signInEmail = ({ email, password }) =>
  signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);
export const onUserChanged = (cb) => onAuthStateChanged(auth, cb);

/* =============== Storage / Functions =============== */
export const storage   = getStorage(app);
export const functions = getFunctions(app, ENV.VITE_FB_FUNCTIONS_REGION);
