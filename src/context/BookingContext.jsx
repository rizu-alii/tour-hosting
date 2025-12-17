import { createContext, useContext, useState } from "react";
import {
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  runTransaction,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import {
  bookingsRef,
  bookingFromFirestore,
  bookingToFirestore,
} from "@/context/firestore-converters";

const BookingContext = createContext(null);

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return context;
};

export const BookingProvider = ({ children }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Get bookings by status - real-time
  const getBookingsByStatus = (uid, status) => {
    try {
      setLoading(true);
      setError(null);
      const q = query(
        bookingsRef(uid),
        where("status", "==", status),
        orderBy("startDate", "asc")
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const bookingsList = snapshot.docs.map((doc) => bookingFromFirestore(doc));
        setBookings(bookingsList);
        setLoading(false);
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

  // Create a booking
  const createBooking = async (uid, booking) => {
    try {
      setError(null);
      const bookingData = bookingToFirestore(booking);
      await setDoc(doc(db, "users", uid, "bookings", booking.id), bookingData);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Mark a stop as complete
  const markStopComplete = async (uid, bookingId, stopId, totalStops) => {
    try {
      setError(null);
      const bookingRef = doc(db, "users", uid, "bookings", bookingId);

      await runTransaction(db, async (transaction) => {
        const bookingDoc = await transaction.get(bookingRef);
        if (!bookingDoc.exists()) {
          throw new Error("Booking does not exist!");
        }

        const bookingData = bookingDoc.data();
        const completed = [...(bookingData.completedStops || [])];
        
        if (!completed.includes(stopId)) {
          completed.push(stopId);
          const progress = Math.round((completed.length / totalStops) * 100);
          
          transaction.update(bookingRef, {
            completedStops: completed,
            currentStopIndex: completed.length,
            progress: progress,
          });
        }
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update booking status
  const updateBookingStatus = async (uid, bookingId, status) => {
    try {
      setError(null);
      const bookingRef = doc(db, "users", uid, "bookings", bookingId);
      await updateDoc(bookingRef, { status });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    bookings,
    loading,
    error,
    getBookingsByStatus,
    createBooking,
    markStopComplete,
    updateBookingStatus,
    clearError: () => setError(null),
  };

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
};

