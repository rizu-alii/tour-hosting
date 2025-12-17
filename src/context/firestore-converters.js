// Firebase Firestore collection references and converters
// This file mirrors the firestore_converters.dart from Flutter app

import { collection, doc, Timestamp } from "firebase/firestore";
import { db } from "@/config/firebase";

/**
 * Collection References
 */

// 🌍 Tours Collection
export const toursRef = collection(db, "tours");

// 👤 Users Collection
export const usersRef = collection(db, "users");

/**
 * Helper functions to get collection references
 */

// 📍 Stops (Subcollection of Tours)
export const stopsRef = (tourId) => 
  collection(doc(db, "tours", tourId), "stops");

// 🧳 Bookings (Subcollection of Users)
export const bookingsRef = (uid) => 
  collection(doc(db, "users", uid), "bookings");

// 📡 Live Tracking (Subcollection of Users)
export const trackingRef = (uid) => 
  collection(doc(db, "users", uid), "tracking");

// 💬 Chat Messages (Subcollection of Users)
// Path: users/{uid}/conversations/default/messages
export const chatMessagesRef = (uid) => {
  const conversationRef = doc(db, "users", uid, "conversations", "default");
  return collection(conversationRef, "messages");
};

// 💳 Reviews (Subcollection of Tours)
export const reviewsRef = (tourId) => 
  collection(doc(db, "tours", tourId), "reviews");

/**
 * Data converters/transformers
 */

// Convert Firestore Timestamp to JavaScript Date
export const timestampToDate = (timestamp) => {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (timestamp?.toDate) {
    return timestamp.toDate();
  }
  return new Date(timestamp);
};

// Convert JavaScript Date to Firestore Timestamp
export const dateToTimestamp = (date) => {
  if (!date) return null;
  if (date instanceof Date) {
    return Timestamp.fromDate(date);
  }
  return Timestamp.fromDate(new Date(date));
};

// Convert Firestore document to Tour object
export const tourFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    agencyId: data.agencyId || "",
    agencyName: data.agencyName || "",
    agencyPhone: data.agencyPhone || "",
    agencyAddress: data.agencyAddress || "",
    title: data.title || "",
    category: data.category || "",
    startingPoint: data.startingPoint || "",
    endingPoint: data.endingPoint || "",
    citiesToVisit: data.citiesToVisit || [],
    country: data.country || "",
    pricePKR: data.pricePKR || 0,
    durationDays: data.durationDays || 0,
    coverUrl: data.coverUrl || "",
    description: data.description || "",
    ratingAvg: data.ratingAvg || 0,
    ratingCount: data.ratingCount || 0,
    likesCount: data.likesCount || 0,
    startDate: timestampToDate(data.startDate),
    endDate: timestampToDate(data.endDate),
    createdAt: timestampToDate(data.createdAt),
  };
};

// Convert Tour object to Firestore data
export const tourToFirestore = (tour) => {
  return {
    agencyId: tour.agencyId,
    agencyName: tour.agencyName || "",
    agencyPhone: tour.agencyPhone || "",
    agencyAddress: tour.agencyAddress || "",
    title: tour.title,
    category: tour.category,
    startingPoint: tour.startingPoint,
    endingPoint: tour.endingPoint,
    citiesToVisit: tour.citiesToVisit,
    country: tour.country,
    pricePKR: tour.pricePKR,
    durationDays: tour.durationDays,
    coverUrl: tour.coverUrl,
    description: tour.description,
    ratingAvg: tour.ratingAvg,
    ratingCount: tour.ratingCount,
    likesCount: tour.likesCount,
    startDate: dateToTimestamp(tour.startDate),
    endDate: dateToTimestamp(tour.endDate),
    createdAt: dateToTimestamp(tour.createdAt) || Timestamp.now(),
  };
};

// Convert Firestore document to UserProfile object
export const userProfileFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name || "",
    email: data.email || "",
    phone: data.phone || "",
    joined: data.joined || "",
    avatarUrl: data.avatarUrl || "",
    preferredCurrency: data.preferredCurrency || "PKR",
    pushNotifications: data.pushNotifications ?? true,
    emailNotifications: data.emailNotifications ?? false,
    paymentMethodLast4: data.paymentMethodLast4 || "",
    tourPreferences: data.tourPreferences || [],
    tourNavigationSetting: data.tourNavigationSetting || "Default",
  };
};

// Convert UserProfile object to Firestore data
export const userProfileToFirestore = (profile) => {
  return {
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    joined: profile.joined,
    avatarUrl: profile.avatarUrl,
    preferredCurrency: profile.preferredCurrency,
    pushNotifications: profile.pushNotifications,
    emailNotifications: profile.emailNotifications,
    paymentMethodLast4: profile.paymentMethodLast4,
    tourPreferences: profile.tourPreferences,
    tourNavigationSetting: profile.tourNavigationSetting,
  };
};

// Convert Firestore document to Stop object
export const stopFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name || "",
    description: data.description || "",
    order: data.order || 0,
    lat: data.lat || 0,
    lng: data.lng || 0,
    isCheckpoint: data.isCheckpoint ?? true,
    imageUrl: data.imageUrl || null,
    radiusMeters: data.radiusMeters || 50,
  };
};

// Convert Stop object to Firestore data
export const stopToFirestore = (stop) => {
  return {
    name: stop.name,
    description: stop.description,
    order: stop.order,
    lat: stop.lat,
    lng: stop.lng,
    isCheckpoint: stop.isCheckpoint,
    imageUrl: stop.imageUrl || null,
    radiusMeters: stop.radiusMeters || 50,
  };
};

// Convert Firestore document to Booking object
export const bookingFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    tourId: data.tourId || "",
    status: data.status || "upcoming",
    startDate: timestampToDate(data.startDate),
    endDate: timestampToDate(data.endDate),
    currentStopIndex: data.currentStopIndex || 0,
    completedStops: data.completedStops || [],
    progress: data.progress || 0,
    paymentMethodLast4: data.paymentMethodLast4 || "",
  };
};

// Convert Booking object to Firestore data
export const bookingToFirestore = (booking) => {
  return {
    tourId: booking.tourId,
    status: booking.status,
    startDate: dateToTimestamp(booking.startDate),
    endDate: dateToTimestamp(booking.endDate),
    currentStopIndex: booking.currentStopIndex,
    completedStops: booking.completedStops,
    progress: booking.progress,
    paymentMethodLast4: booking.paymentMethodLast4,
  };
};

// Convert Firestore document to Review object
export const reviewFromFirestore = (doc) => {
  const data = doc.data();
  const rawComments = Array.isArray(data.comments) ? data.comments : [];
  return {
    id: doc.id,
    userId: data.userId || "",
    userName: data.userName || "",
    rating: data.rating || 0,
    text: data.text || "",
    createdAt: timestampToDate(data.createdAt),
    likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
    comments: rawComments.map((comment, index) => ({
      id: comment.id || `${doc.id}_comment_${index}`,
      userId: comment.userId || "",
      userName: comment.userName || "",
      text: comment.text || "",
      createdAt: timestampToDate(comment.createdAt),
    })),
  };
};

// Convert Review object to Firestore data
export const reviewToFirestore = (review) => {
  const commentArray = Array.isArray(review.comments) ? review.comments : [];
  return {
    userId: review.userId,
    userName: review.userName,
    rating: review.rating,
    text: review.text,
    createdAt: dateToTimestamp(review.createdAt) || Timestamp.now(),
    likedBy: Array.isArray(review.likedBy) ? review.likedBy : [],
    comments: commentArray.map((comment) => ({
      userId: comment.userId,
      userName: comment.userName,
      text: comment.text,
      createdAt: dateToTimestamp(comment.createdAt) || Timestamp.now(),
    })),
  };
};

// Convert Firestore document to ChatMessage object
export const chatMessageFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    userId: data.userId || "",
    userName: data.userName || "",
    text: data.text || "",
    isRead: data.isRead || false,
    createdAt: timestampToDate(data.createdAt),
  };
};

// Convert ChatMessage object to Firestore data
export const chatMessageToFirestore = (message) => {
  return {
    userId: message.userId,
    userName: message.userName,
    text: message.text,
    isRead: message.isRead || false,
    createdAt: dateToTimestamp(message.createdAt) || Timestamp.now(),
  };
};

// Convert Firestore document to Tracking object
export const trackingFromFirestore = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    tourId: data.tourId || "",
    lat: data.lat || 0,
    lng: data.lng || 0,
    timestamp: timestampToDate(data.timestamp),
  };
};

// Convert Tracking object to Firestore data
export const trackingToFirestore = (tracking) => {
  return {
    tourId: tracking.tourId,
    lat: tracking.lat,
    lng: tracking.lng,
    timestamp: dateToTimestamp(tracking.timestamp) || Timestamp.now(),
  };
};

