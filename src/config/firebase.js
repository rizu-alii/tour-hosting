// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCcgtxHIrAGgrJFhnpviRRwDE76LeA4qEA",
  authDomain: "tourease-13905.firebaseapp.com",
  projectId: "tourease-13905",
  storageBucket: "tourease-13905.firebasestorage.app",
  messagingSenderId: "277306428645",
  appId: "1:277306428645:web:21c8225d4e6484d2e0d80c",
  measurementId: "G-46EMDP8PC5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics only in browser environment
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;

export default app;

