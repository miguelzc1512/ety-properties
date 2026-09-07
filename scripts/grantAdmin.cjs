const admin = require("firebase-admin");

// inicializa con tus credenciales
admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

async function main() {
  const uid = "W0Vz6Z6eutaxzfEQYIv3XjdoSsw2"; // <--- UID de admin@ety.com
  await admin.auth().setCustomUserClaims(uid, { role: "admin" });
  console.log("✅ Se asignó el rol admin al usuario", uid);
}

main().catch(console.error);