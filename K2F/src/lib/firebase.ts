import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD0kMm9gcLBHdmFeNT4qR5b0R78Llc_U8U",
  authDomain: "k2f-app.firebaseapp.com",
  projectId: "k2f-app",
  storageBucket: "k2f-app.firebasestorage.app",
  messagingSenderId: "77356733275",
  appId: "1:77356733275:web:1e7fafd0aa188a3f9fc07e"
};


const localQA = __DEV__ && process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === "1";
function openAccounts() {
  const app = initializeApp(localQA ? { projectId: "demo-k2f-ui", apiKey: "demo-key", appId: "demo-app" } : firebaseConfig);
  const auth = getAuth(app), db = getFirestore(app);
  if (localQA) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 18080);
  }
  return { auth, db };
}

// A demo role is navigation only. Never restore an earlier Firebase session in a demo build.
export const accounts = localQA || process.env.EXPO_PUBLIC_ACCOUNT_LOGIN === "1" ? openAccounts() : null;
export type AccountServices = ReturnType<typeof openAccounts>;
