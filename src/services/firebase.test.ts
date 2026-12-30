import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Firebase modules
vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(() => ({})),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(() => ({ currentUser: { uid: "test-user-123" } })),
  GoogleAuthProvider: class MockGoogleAuthProvider {
    setCustomParameters = vi.fn();
  },
  signInAnonymously: vi.fn().mockResolvedValue({ user: { uid: "anon-123" } }),
  signInWithEmailAndPassword: vi.fn().mockResolvedValue({ user: { uid: "email-123" } }),
  createUserWithEmailAndPassword: vi.fn().mockResolvedValue({ user: { uid: "new-123" } }),
  signInWithPopup: vi.fn().mockResolvedValue({ user: { uid: "google-123" } }),
  signInWithRedirect: vi.fn().mockResolvedValue(undefined),
  getRedirectResult: vi.fn().mockResolvedValue(null),
  signOut: vi.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
  updateProfile: vi.fn().mockResolvedValue(undefined),
  onAuthStateChanged: vi.fn(() => vi.fn()),
}));

vi.mock("firebase/firestore", () => ({
  getFirestore: vi.fn(() => ({})),
  collection: vi.fn(),
  addDoc: vi.fn().mockResolvedValue({ id: "test-doc-id" }),
  serverTimestamp: vi.fn(() => "mock-ts"),
}));

vi.mock("firebase/analytics", () => ({
  getAnalytics: vi.fn(() => ({})),
  logEvent: vi.fn(),
  isSupported: vi.fn().mockResolvedValue(false),
}));

vi.mock("firebase/storage", () => ({
  getStorage: vi.fn(() => ({})),
  ref: vi.fn(),
  uploadBytes: vi.fn().mockResolvedValue({ ref: {} }),
  getDownloadURL: vi.fn().mockResolvedValue("https://example.com/file.jpg"),
}));

vi.mock("firebase/remote-config", () => ({
  getRemoteConfig: vi.fn(() => ({
    settings: {},
    defaultConfig: {},
  })),
  fetchAndActivate: vi.fn().mockResolvedValue(true),
}));

vi.mock("firebase/messaging", () => ({
  getMessaging: vi.fn(() => ({})),
  getToken: vi.fn().mockResolvedValue("mock-token"),
  onMessage: vi.fn(),
}));

vi.mock("firebase/performance", () => ({
  getPerformance: vi.fn(() => ({})),
}));

import {
  logInteraction,
  logMilestoneEvent,
  getSystemStatus,
  getAuthErrorMessage,
  isProviderDisabledError,
  isPopupClosedError,
  shouldFallbackToRedirect,
  signInWithGoogle,
  initSession,
} from "./firebase";

describe("Firebase Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should log an interaction without throwing", async () => {
    const decision = {
      action: "Test action",
      explanation: "Test explanation",
      confidence: 0.9,
      category: "general" as const,
      engine: "local" as const,
    };
    await expect(logInteraction("test query", decision)).resolves.not.toThrow();
  });

  it("should log a milestone event without throwing", async () => {
    await expect(logMilestoneEvent("s1")).resolves.not.toThrow();
  });

  it("should return system status with all required fields", () => {
    const status = getSystemStatus();
    expect(status).toHaveProperty("firebase");
    expect(status).toHaveProperty("firestore");
    expect(status).toHaveProperty("storage");
    expect(status).toHaveProperty("auth");
    expect(status).toHaveProperty("remoteConfig");
    expect(status).toHaveProperty("aiCloud");
    expect(status).toHaveProperty("version");
  });

  it("should return version string in system status", () => {
    const status = getSystemStatus();
    expect(typeof status.version).toBe("string");
    expect(status.version).toContain("production");
  });

  it("should handle interaction logging failure gracefully", async () => {
    const { addDoc } = await import("firebase/firestore");
    vi.mocked(addDoc).mockRejectedValueOnce(new Error("Network error"));

    const decision = {
      action: "Test",
      explanation: "Test",
      confidence: 0.5,
      category: "general" as const,
      engine: "local" as const,
    };
    // Should not throw
    await expect(logInteraction("failing query", decision)).resolves.not.toThrow();
  });

  it("maps Firebase Auth error codes to friendly messages", () => {
    expect(getAuthErrorMessage({ code: "auth/invalid-credential" })).toMatch(
      /invalid email or password/i,
    );
    expect(getAuthErrorMessage({ code: "auth/email-already-in-use" })).toMatch(/already exists/i);
    expect(getAuthErrorMessage({ code: "auth/weak-password" })).toMatch(/at least 6/i);
    expect(getAuthErrorMessage({ code: "auth/operation-not-allowed" })).toMatch(/not enabled/i);
    expect(isProviderDisabledError({ code: "auth/operation-not-allowed" })).toBe(true);
    expect(isProviderDisabledError({ code: "auth/invalid-credential" })).toBe(false);
    expect(getAuthErrorMessage({ code: "auth/popup-closed-by-user" })).toMatch(/popup was closed/i);
    expect(getAuthErrorMessage({ code: "auth/account-exists-with-different-credential" })).toMatch(
      /different sign-in method/i,
    );
  });

  it("falls back to signInWithRedirect when popup is blocked", async () => {
    const { signInWithPopup, signInWithRedirect } = await import("firebase/auth");
    expect(shouldFallbackToRedirect({ code: "auth/popup-blocked" })).toBe(true);
    expect(shouldFallbackToRedirect({ code: "auth/popup-closed-by-user" })).toBe(false);
    expect(isPopupClosedError({ code: "auth/popup-closed-by-user" })).toBe(true);
    expect(isPopupClosedError({ code: "auth/popup-blocked" })).toBe(false);

    vi.mocked(signInWithPopup).mockRejectedValueOnce({ code: "auth/popup-blocked" });
    const result = await signInWithGoogle();
    expect(result).toBeNull();
    expect(signInWithRedirect).toHaveBeenCalledTimes(1);
  });

  it("supports forceRedirect option without opening a popup", async () => {
    const { signInWithPopup, signInWithRedirect } = await import("firebase/auth");
    const result = await signInWithGoogle({ forceRedirect: true });
    expect(result).toBeNull();
    expect(signInWithPopup).not.toHaveBeenCalled();
    expect(signInWithRedirect).toHaveBeenCalledTimes(1);
  });

  it("preserves an existing signed-in session instead of calling signInAnonymously", async () => {
    const { signInAnonymously } = await import("firebase/auth");
    const user = await initSession();
    expect(user?.uid).toBe("test-user-123");
    expect(signInAnonymously).not.toHaveBeenCalled();
  });
});
