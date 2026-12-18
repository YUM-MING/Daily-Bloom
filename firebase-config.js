import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, updateDoc, arrayUnion, arrayRemove, addDoc, onSnapshot, deleteDoc } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getMessaging, getToken, isSupported as isMessagingSupported } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging.js";

// NOTE: keep this object in sync with the copy in service-worker.js (the worker cannot import modules)
const firebaseConfig = {
  projectId: "dailybloomyourday",
  appId: "1:88048485399:web:b05b9d076e32cf0ffc8852",
  storageBucket: "dailybloomyourday.firebasestorage.app",
  apiKey: "AIzaSyBUWYtvTKiqpKWY9VtuvgdHILew9qydLfU",
  authDomain: "dailybloomyourday.firebaseapp.com",
  messagingSenderId: "88048485399"
};

// Web Push certificate (public VAPID key).
// Firebase Console > Project settings > Cloud Messaging > Web Push certificates > "Generate key pair".
// While this is empty, push registration is skipped and only in-app notifications work.
const VAPID_KEY = "BOGBAze3c28zOb37QAXXSEgxQbSQGDeJQDq8JTQWQJfTFOPw6uFBkRKPkEExoGtLPfz3saOCYmo9QWzeE58Dbl8";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export { app, auth, provider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, db, doc, setDoc, getDoc, collection, query, where, getDocs, updateDoc, arrayUnion, arrayRemove, addDoc, onSnapshot, deleteDoc, getMessaging, getToken, isMessagingSupported, VAPID_KEY };
