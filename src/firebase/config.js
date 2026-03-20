import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB8KIh0GBfGgw39XAhgMLoBtkrW5kETGNw",
  authDomain: "asayesh-paydar.firebaseapp.com",
  projectId: "asayesh-paydar",
  storageBucket: "asayesh-paydar.firebasestorage.app",
  messagingSenderId: "347444429074",
  appId: "1:347444429074:web:a7e042f649c5e19db3f3cb",
  measurementId: "G-XKNC1CP141"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app); 
