import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  projectId: "silver-dominion-p6rpq",
  appId: "1:561710097606:web:f52a2ba8c005c5d3dda3c7",
  apiKey: "AIzaSyAuYSin1ABZZvw2YaX6nsm3g6peYeSmpkM",
  authDomain: "silver-dominion-p6rpq.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-androidpdfreader-4fa53454-7cf7-4e01-83b3-0b051e3ef73c",
  storageBucket: "silver-dominion-p6rpq.firebasestorage.app",
  messagingSenderId: "561710097606"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export default app;
