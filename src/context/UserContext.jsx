import { createContext, useContext, useState } from "react";
import {
  doc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import {
  userProfileFromFirestore,
} from "@/context/firestore-converters";

const UserContext = createContext(null);

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Get user profile - real-time
  const getProfile = (uid) => {
    try {
      setLoading(true);
      setError(null);
      const userRef = doc(db, "users", uid);

      const unsubscribe = onSnapshot(userRef, (doc) => {
        if (doc.exists()) {
          const profileData = userProfileFromFirestore(doc);
          setProfile(profileData);
          setLoading(false);
        } else {
          setError("User profile not found");
          setLoading(false);
        }
      }, (err) => {
        setError(err.message);
        setLoading(false);
      });

      return unsubscribe;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      throw err;
    }
  };

  // Update user profile fields
  const updateProfile = async (uid, data) => {
    try {
      setError(null);
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, data);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update notification settings
  const updateNotificationSettings = async (uid, settings) => {
    try {
      setError(null);
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, {
        pushNotifications: settings.pushNotifications,
        emailNotifications: settings.emailNotifications,
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update preferred currency
  const updateCurrency = async (uid, currency) => {
    try {
      setError(null);
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, { preferredCurrency: currency });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update payment method
  const updatePaymentMethod = async (uid, last4) => {
    try {
      setError(null);
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, { paymentMethodLast4: last4 });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update tour preferences
  const updateTourPreferences = async (uid, preferences) => {
    try {
      setError(null);
      const userRef = doc(db, "users", uid);
      await updateDoc(userRef, { tourPreferences: preferences });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    profile,
    loading,
    error,
    getProfile,
    updateProfile,
    updateNotificationSettings,
    updateCurrency,
    updatePaymentMethod,
    updateTourPreferences,
    clearError: () => setError(null),
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

