import { createContext, useContext, useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/config/firebase";
import { userProfileToFirestore } from "@/context/firestore-converters";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is admin
  const checkAdminStatus = async (uid) => {
    try {
      const adminDoc = await getDoc(doc(db, "admins", uid));
      return adminDoc.exists();
    } catch (err) {
      console.error("Error checking admin status:", err);
      return false;
    }
  };

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const adminStatus = await checkAdminStatus(user.uid);
        setIsAdmin(adminStatus);
        if (!adminStatus) {
          // If user is not admin, sign them out
          await signOut(auth);
          setError("Access denied. Admin privileges required.");
          setCurrentUser(null);
          setIsAdmin(false);
        } else {
          setCurrentUser(user);
        }
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Sign up new user
  const signUp = async (fullName, email, password) => {
    try {
      setError(null);
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      const user = credential.user;

      if (!user) {
        throw new Error("User not created.");
      }

      // Create user profile in Firestore
      const profile = {
        id: user.uid,
        name: fullName,
        email: email,
        phone: "",
        joined: new Date().toISOString(),
        avatarUrl: "",
        preferredCurrency: "PKR",
        pushNotifications: true,
        emailNotifications: true,
        paymentMethodLast4: "",
        tourPreferences: [],
        tourNavigationSetting: "Default",
      };

      await setDoc(doc(db, "users", user.uid), userProfileToFirestore(profile));

      return profile;
    } catch (err) {
      let errorMessage = "Sign up failed. Please try again.";
      
      switch (err.code) {
        case "auth/email-already-in-use":
          errorMessage = "Email is already registered.";
          break;
        case "auth/invalid-email":
          errorMessage = "Invalid email format.";
          break;
        case "auth/weak-password":
          errorMessage = "Password too weak.";
          break;
        default:
          errorMessage = err.message || errorMessage;
      }
      
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  // Login
  const login = async (email, password) => {
    try {
      setError(null);
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const user = credential.user;
      
      // Check if user is admin
      const adminStatus = await checkAdminStatus(user.uid);
      if (!adminStatus) {
        // Sign out if not admin
        await signOut(auth);
        throw new Error("Access denied. This account does not have admin privileges.");
      }
      
      setIsAdmin(true);
      return null;
    } catch (err) {
      let errorMessage = "Login failed. Please try again.";
      
      switch (err.code) {
        case "auth/user-not-found":
          errorMessage = "No user found with this email.";
          break;
        case "auth/wrong-password":
          errorMessage = "Incorrect password.";
          break;
        case "auth/invalid-email":
          errorMessage = "Invalid email format.";
          break;
        case "auth/user-disabled":
          errorMessage = "This user account has been disabled.";
          break;
        case "auth/too-many-requests":
          errorMessage = "Too many attempts. Try again later.";
          break;
        default:
          errorMessage = err.message || errorMessage;
      }
      
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  // Logout
  const logout = async () => {
    try {
      setError(null);
      await signOut(auth);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Send password reset email
  const sendPasswordReset = async (email) => {
    try {
      setError(null);
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      let errorMessage = "Failed to send password reset email.";
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const value = {
    currentUser,
    isAdmin,
    loading,
    error,
    signUp,
    login,
    logout,
    sendPasswordReset,
    clearError: () => setError(null),
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

