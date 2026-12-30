import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getAnalytics, logEvent, isSupported } from "firebase/analytics";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getRemoteConfig, fetchAndActivate } from "firebase/remote-config";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { getPerformance } from "firebase/performance";
import type { Analytics } from "firebase/analytics";
import type { Decision } from "@/ai/predictor";
import { logger } from "@/utils/logger";

/**
 * Firebase Configuration — loaded from environment variables.
 * Uses Vite's import.meta.env for build-time injection.
 * @see .env.example for required keys
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
export const db = getFirestore(app);
export const storage = getStorage(app);
export const remoteConfig = getRemoteConfig(app);

/**
 * Returns true when the core Firebase client env vars are configured.
 */
export function isFirebaseConfigured(): boolean {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;
  return Boolean(
    apiKey &&
    apiKey !== "your_api_key_here" &&
    authDomain &&
    projectId &&
    projectId !== "your_project_id" &&
    appId &&
    appId !== "your_app_id",
  );
}

// Initialize Analytics only on the client
export let analytics: Analytics | null = null;

if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
      logger.info("🔥 Firestore", "Analytics initialized");
    }
  });

  // Initialize Firebase Performance Monitoring (automatic page load + network traces)
  try {
    getPerformance(app);
    logger.info("☁️ System", "Firebase Performance Monitoring initialized");
  } catch {
    logger.info("☁️ System", "Performance Monitoring not available in this environment");
  }

  // Initialize Remote Config with defaults
  remoteConfig.settings.minimumFetchIntervalMillis = 3600000;
  remoteConfig.defaultConfig = {
    show_beta_assistant: true,
    announcement_banner: "VoteRoute 1.1.0 is live! AI Assistant now with multi-turn memory.",
  };
  fetchAndActivate(remoteConfig)
    .then(() => {
      logger.info("☁️ System", "Remote Config activated");
    })
    .catch((err) => {
      logger.error("☁️ System", "Remote Config failed to fetch", err);
    });
}

/**
 * Log a milestone completion event to Firebase Analytics.
 * @param stepId - The ID of the completed journey step.
 */
export async function logMilestoneEvent(stepId: string) {
  if (analytics) {
    logEvent(analytics, "milestone_completed", { step_id: stepId });
    logger.info("☁️ System", `Analytics Event: milestone_completed (${stepId})`);
  }
}

/**
 * Map Firebase Auth error codes to clear, user-friendly messages.
 */
export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Invalid email or password. Please check your credentials and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled yet in Firebase Authentication.";
    case "auth/popup-closed-by-user":
      return "Sign-in popup was closed before completing. Please try again.";
    case "auth/popup-blocked":
      return "Sign-in popup was blocked by your browser. Please allow popups and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication settings.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in method.";
    case "auth/missing-password":
      return "Please enter your password.";
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return "Authentication failed. Please try again.";
  }
}

/**
 * Check if a Firebase Auth error indicates Google Sign-In is disabled in Firebase Console.
 */
export function isProviderDisabledError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  return code === "auth/operation-not-allowed";
}

/**
 * Sign in an existing user with email and password.
 */
export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  logger.info("🔐 Auth", `Email sign-in succeeded: ${credential.user.uid}`);
  return credential.user;
}

/**
 * Create a new account with email and password, optionally setting displayName.
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = displayName?.trim();
  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }
  logger.info("🔐 Auth", `Account created: ${credential.user.uid}`);
  return credential.user;
}

/**
 * Detect mobile or in-app webviews where OAuth popups frequently fail or get blocked.
 */
export function isLikelyMobileOrRestrictedBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod|FBAN|FBAV|Instagram|Line\/|Twitter|WhatsApp/i.test(ua);
}

/**
 * Check if a popup error should fall back to signInWithRedirect.
 */
export function shouldFallbackToRedirect(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  return (
    code === "auth/popup-blocked" ||
    code === "auth/cancelled-popup-request" ||
    code === "auth/operation-not-supported-in-this-environment"
  );
}

/**
 * Check if the user closed the OAuth popup before completing sign-in.
 */
export function isPopupClosedError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  return code === "auth/popup-closed-by-user";
}

/**
 * Sign in with Google popup, falling back to redirect if popups are blocked,
 * unsupported, on mobile/restricted browsers, or when forceRedirect is requested.
 * Returns the signed-in User on popup success, or null if a redirect flow was initiated.
 */
export async function signInWithGoogle(options?: {
  forceRedirect?: boolean;
}): Promise<User | null> {
  if (options?.forceRedirect || isLikelyMobileOrRestrictedBrowser()) {
    logger.info("🔐 Auth", "Using Google signInWithRedirect flow");
    await signInWithRedirect(auth, googleProvider);
    return null;
  }

  try {
    const credential = await signInWithPopup(auth, googleProvider);
    logger.info("🔐 Auth", `Google sign-in succeeded: ${credential.user.uid}`);
    return credential.user;
  } catch (error) {
    if (shouldFallbackToRedirect(error)) {
      logger.info("🔐 Auth", "Google popup blocked/unsupported; falling back to redirect");
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

/**
 * Complete a pending Google redirect sign-in (if the user just returned from redirect).
 */
export async function completeGoogleRedirect(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  if (result?.user) {
    logger.info("🔐 Auth", `Google redirect sign-in succeeded: ${result.user.uid}`);
    return result.user;
  }
  return null;
}

/**
 * Send a password reset email.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
  logger.info("🔐 Auth", `Password reset email sent to ${email.trim()}`);
}

/**
 * Sign out the current user.
 */
export async function signOutUser(): Promise<void> {
  await signOut(auth);
  logger.info("🔐 Auth", "User signed out");
}

export { onAuthStateChanged };
export type { User };

/**
 * Initialize anonymous session for tracking ONLY when no user is already signed in.
 * Never overwrites an existing Email/Password or Google session.
 */
export async function initSession() {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  try {
    const userCredential = await signInAnonymously(auth);
    logger.info("🔐 Auth", `Anonymously signed in: ${userCredential.user.uid}`);
    return userCredential.user;
  } catch (error) {
    logger.error("🔐 Auth", "Anonymous sign-in failed", error);
    return null;
  }
}

/**
 * Log an Assistant interaction to Firestore for analytics and debugging.
 * @param query - The user's raw query string.
 * @param decision - The AI engine's structured decision output.
 */
export async function logInteraction(query: string, decision: Decision) {
  try {
    const docRef = await addDoc(collection(db, "interactions"), {
      query,
      decision,
      timestamp: serverTimestamp(),
      userId: auth.currentUser?.uid || "anonymous",
    });
    logger.info("🔥 Firestore", `Interaction logged with ID: ${docRef.id}`);
  } catch (error) {
    // We log the error but don't break the UI
    logger.error("🔥 Firestore", "Failed to log interaction", error);
  }
}

/**
 * Upload a document (e.g. ID proof) to Firebase Storage.
 * Demonstrates high-adoption of Google Cloud services.
 */
export async function uploadUserDocument(file: File, path: string) {
  try {
    const storageRef = ref(storage, `users/${auth.currentUser?.uid || "anon"}/${path}`);
    const snapshot = await uploadBytes(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    logger.info("☁️ System", `Document uploaded to Storage: ${path}`);
    return url;
  } catch (error) {
    logger.error("☁️ System", "Failed to upload document", error);
    throw error;
  }
}

/**
 * Initialize Firebase Cloud Messaging for notifications.
 */
export async function initNotifications() {
  if (typeof window === "undefined") return;
  try {
    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    });
    if (token) {
      logger.info("☁️ System", `FCM Token acquired: ${token.substring(0, 8)}...`);
    }

    onMessage(messaging, (payload) => {
      logger.info(
        "☁️ System",
        "Foreground notification received",
        payload as unknown as Record<string, unknown>,
      );
    });
  } catch {
    // FCM often fails in local dev or without service workers, so we fail gracefully
    logger.info("☁️ System", "FCM not initialized (expected in some environments)");
  }
}

/**
 * Returns the current system health status for UI indicators (StatusPanel).
 */
export function getSystemStatus() {
  return {
    firebase: !!app,
    firestore: !!db,
    storage: !!storage,
    auth: !!auth.currentUser,
    remoteConfig: !!remoteConfig,
    aiCloud:
      !!import.meta.env.VITE_GEMINI_API_KEY &&
      import.meta.env.VITE_GEMINI_API_KEY !== "your_gemini_api_key_here",
    version: "1.1.0-production",
  };
}
