import { createContext, useContext, useState } from "react";
import {
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  getDocs,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import {
  chatMessagesRef,
  chatMessageFromFirestore,
  chatMessageToFirestore,
} from "@/context/firestore-converters";

const ChatContext = createContext(null);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Send a message
  const sendMessage = async (uid, message) => {
    try {
      setError(null);
      const messageData = chatMessageToFirestore(message);
      await addDoc(chatMessagesRef(uid), messageData);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Get messages - real-time
  const getMessages = (uid) => {
    try {
      setLoading(true);
      setError(null);
      const q = query(chatMessagesRef(uid), orderBy("createdAt", "asc"));

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const messagesList = snapshot.docs.map((doc) => chatMessageFromFirestore(doc));
        setMessages(messagesList);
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

  // Mark message as read
  const markAsRead = async (uid, messageId) => {
    try {
      setError(null);
      const messageRef = doc(db, "users", uid, "conversations", "default", "messages", messageId);
      await updateDoc(messageRef, { isRead: true });
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Clear conversation
  const clearChat = async (uid) => {
    try {
      setError(null);
      const snapshot = await getDocs(chatMessagesRef(uid));
      const deletePromises = snapshot.docs.map((doc) => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const value = {
    messages,
    loading,
    error,
    sendMessage,
    getMessages,
    markAsRead,
    clearChat,
    clearError: () => setError(null),
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

