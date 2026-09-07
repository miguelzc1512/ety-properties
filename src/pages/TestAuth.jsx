import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";

export default function TestAuth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [out, setOut] = useState("");

  const go = async (e) => {
    e.preventDefault();
    setOut("intentando…");
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      setOut("OK: " + res.user.uid);
      console.log("OK", res.user);
    } catch (err) {
      console.error("ERR", err);
      setOut(`${err.code} — ${err.message}`);
    }
  };

  return (
    <form onSubmit={go} style={{ padding: 24 }}>
      <h3>Test Auth</h3>
      <input placeholder="email" value={email} onChange={(e)=>setEmail(e.target.value)} />
      <input placeholder="password" type="password" value={password} onChange={(e)=>setPassword(e.target.value)} />
      <button type="submit">Sign in</button>
      <pre>{out}</pre>
    </form>
  );
}