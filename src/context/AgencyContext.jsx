import { createContext, useContext, useState, useEffect } from "react";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { useAuth } from "./AuthContext";

const AgencyContext = createContext(null);

export const useAgency = () => {
  const context = useContext(AgencyContext);
  if (!context) {
    throw new Error("useAgency must be used within an AgencyProvider");
  }
  return context;
};

export const AgencyProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [agency, setAgency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load agency data
  useEffect(() => {
    if (!currentUser) {
      setAgency(null);
      setLoading(false);
      return;
    }

    const agencyRef = doc(db, "agencies", currentUser.uid);
    
    const unsubscribe = onSnapshot(
      agencyRef,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          setAgency({
            id: docSnapshot.id,
            name: data.name || "",
            phone: data.phone || "",
            address: data.address || "",
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          });
        } else {
          // Create default agency if doesn't exist
          const defaultAgency = {
            name: "",
            phone: "",
            address: "",
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          setDoc(agencyRef, defaultAgency).then(() => {
            setAgency({
              id: currentUser.uid,
              ...defaultAgency,
            });
          }).catch((err) => {
            setError(err.message);
          });
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  // Update agency information
  const updateAgency = async (updates) => {
    if (!currentUser) {
      throw new Error("User not authenticated");
    }

    try {
      setError(null);
      const agencyRef = doc(db, "agencies", currentUser.uid);
      
      // Validate phone number (11 digits)
      if (updates.phone && !/^\d{11}$/.test(updates.phone)) {
        throw new Error("Phone number must be exactly 11 digits");
      }

      const updateData = {
        ...updates,
        updatedAt: new Date(),
      };

      await updateDoc(agencyRef, updateData);
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    agency,
    loading,
    error,
    updateAgency,
    clearError: () => setError(null),
  };

  return <AgencyContext.Provider value={value}>{children}</AgencyContext.Provider>;
};

