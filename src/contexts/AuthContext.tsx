import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

type AppRole = "admin_global" | "admin_company" | "member";

interface UserProfile {
  companyId: string | null;
  companyName: string | null;
  role: AppRole | null;
  name: string | null;
  avatarUrl: string | null;
  participantId: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile>({
    companyId: null,
    companyName: null,
    role: null,
    name: null,
    avatarUrl: null,
    participantId: null,
  });

  const fetchProfile = async (userId: string) => {
    // Get role
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    const role = (roles?.[0]?.role as AppRole) || null;

    // Get company info (with avatar)
    const { data: companyUsers } = await supabase
      .from("company_users")
      .select("company_id, name, avatar_url, companies(name)")
      .eq("user_id", userId)
      .limit(1);

    const cu = companyUsers?.[0] as any;

    // Get participant info (avatar may live here too)
    const { data: participants } = await supabase
      .from("participants")
      .select("id, avatar_url")
      .eq("user_id", userId)
      .limit(1);

    const pa = participants?.[0] as any;

    setProfile({
      companyId: cu?.company_id || null,
      companyName: (cu?.companies as any)?.name || null,
      role,
      name: cu?.name || null,
      avatarUrl: pa?.avatar_url || cu?.avatar_url || null,
      participantId: pa?.id || null,
    });
  };

  useEffect(() => {
    // Set up auth listener BEFORE checking session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, sess) => {
        setSession(sess);
        setUser(sess?.user ?? null);

        if (sess?.user) {
          // Defer profile fetch to avoid Supabase deadlock
          setTimeout(() => fetchProfile(sess.user.id), 0);
        } else {
          setProfile({ companyId: null, companyName: null, role: null, name: null, avatarUrl: null, participantId: null });
        }
        setLoading(false);
      }
    );

    // Check existing session
    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) {
        fetchProfile(sess.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile({ companyId: null, companyName: null, role: null, name: null, avatarUrl: null, participantId: null });
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const refreshProfile = async () => {
    if (user?.id) await fetchProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signIn, signUp, signOut, resetPassword, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
