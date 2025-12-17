import { createContext, useContext, useState, useEffect } from "react";
import {
  getDocs,
  query,
  where,
  orderBy,
  limit,
  doc,
  collection,
  getDoc,
  setDoc,
  addDoc,
  runTransaction,
  onSnapshot,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { useAuth } from "./AuthContext";
import {
  toursRef,
  stopsRef,
  reviewsRef,
  tourFromFirestore,
  tourToFirestore,
  stopFromFirestore,
  stopToFirestore,
  reviewFromFirestore,
  reviewToFirestore,
  dateToTimestamp,
} from "@/context/firestore-converters";

const TourContext = createContext(null);

export const useTour = () => {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error("useTour must be used within a TourProvider");
  }
  return context;
};

export const TourProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [tours, setTours] = useState([]);
  const [popularTours, setPopularTours] = useState([]);
  const [recommendedTours, setRecommendedTours] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Listen to agency's tours in real-time (filtered by agencyId)
  useEffect(() => {
    if (!currentUser) {
      setTours([]);
      return;
    }

    const unsubscribe = onSnapshot(
      query(toursRef, where("agencyId", "==", currentUser.uid)),
      (snapshot) => {
        const allTours = snapshot.docs.map((doc) => tourFromFirestore(doc));
        // Sort by createdAt descending (client-side sorting to avoid index requirement)
        allTours.sort((a, b) => {
          const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bDate - aDate;
        });
        setTours(allTours);
      },
      (err) => {
        setError(err.message);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  // Get all tours (filtered by current user's agencyId)
  const getAllTours = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!currentUser) {
        setTours([]);
        return [];
      }
      const q = query(toursRef, where("agencyId", "==", currentUser.uid));
      const snapshot = await getDocs(q);
      const toursList = snapshot.docs.map((doc) => tourFromFirestore(doc));
      // Sort by createdAt descending (client-side sorting to avoid index requirement)
      toursList.sort((a, b) => {
        const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bDate - aDate;
      });
      setTours(toursList);
      return toursList;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Get tour by ID
  const getTourById = async (tourId) => {
    try {
      setLoading(true);
      setError(null);
      const tourDoc = await getDoc(doc(db, "tours", tourId));
      if (!tourDoc.exists()) {
        throw new Error("Tour not found");
      }
      return tourFromFirestore(tourDoc);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Get popular tours (sorted by likes) - real-time (filtered by agencyId)
  useEffect(() => {
    if (!currentUser) {
      setPopularTours([]);
      return;
    }

    const q = query(toursRef, where("agencyId", "==", currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const popular = snapshot.docs
        .map((doc) => tourFromFirestore(doc))
        .sort((a, b) => b.likesCount - a.likesCount)
        .slice(0, 10); // Client-side sorting and limit to avoid index requirement
      setPopularTours(popular);
    }, (err) => {
      setError(err.message);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Get recommended tours (sorted by ratings) - real-time (filtered by agencyId)
  useEffect(() => {
    if (!currentUser) {
      setRecommendedTours([]);
      return;
    }

    const q = query(toursRef, where("agencyId", "==", currentUser.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const recommended = snapshot.docs
        .map((doc) => tourFromFirestore(doc))
        .sort((a, b) => {
          // Sort by ratingAvg first, then by ratingCount (client-side sorting to avoid index requirement)
          if (b.ratingAvg !== a.ratingAvg) {
            return b.ratingAvg - a.ratingAvg;
          }
          return b.ratingCount - a.ratingCount;
        })
        .slice(0, 10); // Limit to 10
      setRecommendedTours(recommended);
    }, (err) => {
      setError(err.message);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Get all stops for a tour
  const getStops = async (tourId) => {
    try {
      setLoading(true);
      setError(null);
      const q = query(stopsRef(tourId), orderBy("order"));
      const snapshot = await getDocs(q);
      const stopsList = snapshot.docs.map((doc) => stopFromFirestore(doc));
      return stopsList;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Get reviews for a tour - real-time
  const getReviews = (tourId, callback) => {
    try {
      const q = query(reviewsRef(tourId), orderBy("createdAt", "desc"));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const reviewsList = snapshot.docs.map((doc) => reviewFromFirestore(doc));
        callback(reviewsList);
      }, (err) => {
        setError(err.message);
      });

      return unsubscribe;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Like a tour
  const likeTour = async (tourId, uid) => {
    try {
      setError(null);
      const tourRef = doc(db, "tours", tourId);
      
      await runTransaction(db, async (transaction) => {
        const tourDoc = await transaction.get(tourRef);
        if (!tourDoc.exists()) {
          throw new Error("Tour does not exist!");
        }

        const currentLikes = tourDoc.data().likesCount || 0;
        transaction.update(tourRef, { likesCount: currentLikes + 1 });
      });

      // Record user like
      await setDoc(doc(db, "users", uid, "likes", tourId), {
        likedAt: new Date(),
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Create a new tour
  const createTour = async (tourData, stops = []) => {
    try {
      setLoading(true);
      setError(null);
      
      if (!currentUser) {
        throw new Error("User not authenticated");
      }
      
      // Fetch agency info
      const agencyRef = doc(db, "agencies", currentUser.uid);
      const agencyDoc = await getDoc(agencyRef);
      const agencyData = agencyDoc.exists() ? agencyDoc.data() : {};
      
      // Create tour document with auto-generated ID
      // Generate a new document reference
      const tourRef = doc(collection(db, "tours"));
      const tour = {
        id: tourRef.id,
        agencyId: currentUser.uid,
        agencyName: agencyData.name || "",
        agencyPhone: agencyData.phone || "",
        agencyAddress: agencyData.address || "",
        title: tourData.title,
        category: tourData.category,
        startingPoint: tourData.startingPoint || "",
        endingPoint: tourData.endingPoint || "",
        citiesToVisit: tourData.citiesToVisit || [],
        country: tourData.country,
        pricePKR: tourData.pricePKR || 0,
        durationDays: tourData.durationDays || 0,
        coverUrl: tourData.coverUrl || "",
        description: tourData.description || "",
        ratingAvg: 0,
        ratingCount: 0,
        likesCount: 0,
        startDate: tourData.startDate || new Date(),
        endDate: tourData.endDate || new Date(),
        createdAt: new Date(),
      };
      
      await setDoc(tourRef, tourToFirestore(tour));

      // Create stops if provided
      if (stops.length > 0) {
        const stopPromises = stops.map((stop, index) => {
          const stopData = {
            name: stop.name || `Stop ${index + 1}`,
            description: stop.description || "",
            order: stop.order || index + 1,
            lat: stop.lat || 0,
            lng: stop.lng || 0,
            isCheckpoint: stop.isCheckpoint ?? true,
            imageUrl: stop.imageUrl || null,
            radiusMeters: stop.radiusMeters || 50,
          };
          return addDoc(stopsRef(tourRef.id), stopToFirestore(stopData));
        });
        await Promise.all(stopPromises);
      }

      return tourRef.id;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Add a review
  const addReview = async (tourId, review) => {
    try {
      setError(null);
      const reviewData = reviewToFirestore(review);
      await addDoc(reviewsRef(tourId), reviewData);

      // Update tour rating (calculate new average)
      const tourRef = doc(db, "tours", tourId);
      const tourDoc = await getDoc(tourRef);
      
      if (tourDoc.exists()) {
        const tourData = tourDoc.data();
        const currentRatingAvg = tourData.ratingAvg || 0;
        const currentRatingCount = tourData.ratingCount || 0;
        const newRatingCount = currentRatingCount + 1;
        const newRatingAvg = 
          (currentRatingAvg * currentRatingCount + review.rating) / newRatingCount;

        await runTransaction(db, async (transaction) => {
          transaction.update(tourRef, {
            ratingAvg: newRatingAvg,
            ratingCount: newRatingCount,
          });
        });
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const addReviewComment = async (tourId, reviewId, comment) => {
    try {
      setError(null);
      const reviewRef = doc(db, "tours", tourId, "reviews", reviewId);
      const commentPayload = {
        userId: comment.userId,
        userName: comment.userName,
        text: comment.text,
        createdAt: dateToTimestamp(comment.createdAt || new Date()) || dateToTimestamp(new Date()),
      };
      await updateDoc(reviewRef, {
        comments: arrayUnion(commentPayload),
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const toggleReviewLike = async (tourId, reviewId, uid, hasLiked) => {
    try {
      setError(null);
      const reviewRef = doc(db, "tours", tourId, "reviews", reviewId);
      await updateDoc(reviewRef, {
        likedBy: hasLiked ? arrayRemove(uid) : arrayUnion(uid),
      });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Update an existing tour
  const updateTour = async (tourId, tourData, stops = []) => {
    try {
      setLoading(true);
      setError(null);
      
      if (!currentUser) {
        throw new Error("User not authenticated");
      }
      
      const tourRef = doc(db, "tours", tourId);
      
      // Check if tour exists and get existing data
      const tourDoc = await getDoc(tourRef);
      if (!tourDoc.exists()) {
        throw new Error("Tour not found");
      }
      
      const existingTour = tourFromFirestore(tourDoc);
      
      // Verify tour belongs to current agency
      if (existingTour.agencyId !== currentUser.uid) {
        throw new Error("You don't have permission to update this tour");
      }
      
      // Fetch latest agency info
      const agencyRef = doc(db, "agencies", currentUser.uid);
      const agencyDoc = await getDoc(agencyRef);
      const agencyData = agencyDoc.exists() ? agencyDoc.data() : {};
      
      // Update tour document - preserve existing fields like createdAt, ratingAvg, etc.
      const updatedTour = {
        ...existingTour,
        agencyName: agencyData.name || "",
        agencyPhone: agencyData.phone || "",
        agencyAddress: agencyData.address || "",
        title: tourData.title,
        category: tourData.category,
        country: tourData.country,
        citiesToVisit: tourData.citiesToVisit || [],
        pricePKR: tourData.pricePKR || 0,
        durationDays: tourData.durationDays || 0,
        coverUrl: tourData.coverUrl || "",
        description: tourData.description || "",
        startingPoint: tourData.startingPoint || "",
        endingPoint: tourData.endingPoint || "",
        startDate: tourData.startDate || existingTour.startDate,
        endDate: tourData.endDate || existingTour.endDate,
      };
      
      await updateDoc(tourRef, tourToFirestore(updatedTour));

      // Update stops if provided
      if (stops.length > 0) {
        // Delete existing stops
        const existingStopsQuery = query(stopsRef(tourId));
        const existingStopsSnapshot = await getDocs(existingStopsQuery);
        const batch = writeBatch(db);
        
        existingStopsSnapshot.docs.forEach((stopDoc) => {
          batch.delete(stopDoc.ref);
        });
        
        await batch.commit();

        // Add new stops
        const stopPromises = stops.map((stop, index) => {
          const stopData = {
            name: stop.name || `Stop ${index + 1}`,
            description: stop.description || "",
            order: stop.order || index + 1,
            lat: stop.lat || 0,
            lng: stop.lng || 0,
            isCheckpoint: stop.isCheckpoint ?? true,
            imageUrl: stop.imageUrl || null,
            radiusMeters: stop.radiusMeters || 50,
          };
          return addDoc(stopsRef(tourId), stopToFirestore(stopData));
        });
        
        await Promise.all(stopPromises);
      }

      return tourId;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Delete a tour
  const deleteTour = async (tourId) => {
    try {
      setLoading(true);
      setError(null);
      
      const tourRef = doc(db, "tours", tourId);
      
      // Check if tour exists
      const tourDoc = await getDoc(tourRef);
      if (!tourDoc.exists()) {
        throw new Error("Tour not found");
      }

      // Delete all stops first
      const stopsQuery = query(stopsRef(tourId));
      const stopsSnapshot = await getDocs(stopsQuery);
      const batch = writeBatch(db);
      
      stopsSnapshot.docs.forEach((stopDoc) => {
        batch.delete(stopDoc.ref);
      });
      
      await batch.commit();

      // Delete the tour document
      await deleteDoc(tourRef);

      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    tours,
    popularTours,
    recommendedTours,
    loading,
    error,
    getAllTours,
    getTourById,
    createTour,
    updateTour,
    deleteTour,
    getStops,
    getReviews,
    likeTour,
    addReview,
    addReviewComment,
    toggleReviewLike,
    clearError: () => setError(null),
  };

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
};

