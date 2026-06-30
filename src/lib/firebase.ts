import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCBR9vpaVUHdBzLIoA37AyDN_IPnTYs-Vg",
  authDomain: "tough-planet-0l9np.firebaseapp.com",
  projectId: "tough-planet-0l9np",
  storageBucket: "tough-planet-0l9np.firebasestorage.app",
  messagingSenderId: "896543641173",
  appId: "1:896543641173:web:ada222e80ab9a2ccbf0edc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

// Initialize Firestore with the named database ID from our config and long polling enabled
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, "ai-studio-f2d413a7-6979-49c2-a20b-890be4ea79fb");

export { signInWithPopup, signOut, onAuthStateChanged };
export type { User };
