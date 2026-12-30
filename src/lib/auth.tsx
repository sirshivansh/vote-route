import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  auth,
  completeGoogleRedirect,
  getAuthErrorMessage,
  isFirebaseConfigured,
  onAuthStateChanged,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  type User,
} from "@/services/firebase";

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  firebaseConfigured: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string, displayName?: string) => Promise<User>;
  signInGoogle: (options?: { forceRedirect?: boolean }) => Promise<User | null>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const firebaseConfigured = useMemo(() => isFirebaseConfigured(), []);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setUser(null);
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    if (firebaseConfigured) {
      completeGoogleRedirect()
        .then((redirectUser) => {
          if (redirectUser) {
            toast.success("Signed in with Google");
          }
        })
        .catch((err) => {
          toast.error(getAuthErrorMessage(err));
        });
    }
    return () => unsubscribe();
  }, [firebaseConfigured]);

  const signIn = useCallback(async (email: string, password: string) => {
    return signInWithEmail(email, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName?: string) => {
    return signUpWithEmail(email, password, displayName);
  }, []);

  const signInGoogle = useCallback(async (options?: { forceRedirect?: boolean }) => {
    return signInWithGoogle(options);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordReset(email);
  }, []);

  const isAuthenticated = !!user && !user.isAnonymous;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      loading,
      firebaseConfigured,
      signIn,
      signUp,
      signInGoogle,
      signOut,
      resetPassword,
    }),
    [
      user,
      isAuthenticated,
      loading,
      firebaseConfigured,
      signIn,
      signUp,
      signInGoogle,
      signOut,
      resetPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an <AuthProvider>");
  }
  return ctx;
}
