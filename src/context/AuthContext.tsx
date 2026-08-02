"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";

import { logger } from "@/lib/logger";
import type { Profile } from "@/types/domain";

/**
 * Authentication Context Module
 *
 * AUTH-001: Session in HttpOnly cookie via /api/auth/session + in-memory cache (not localStorage).
 * AUTH-003: signOut() calls supabase.auth.signOut() which invalidates the server session.
 * AUTH-004: autoRefreshToken + PKCE enabled on the Supabase client.
 */

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!isMounted) return;

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (!currentSession) {
        setProfile(null);
        setLoading(false);
      } else {
        setLoading(true);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchProfileData = async (userId: string) => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (cancelled) return;

        if (error) {
          logger.error("Profile synchronization error", error);
          setProfile(null);
        } else {
          setProfile(data as Profile);
        }
      } catch (err) {
        if (!cancelled) {
          logger.error("Unexpected error during profile fetch", err);
          setProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (user) {
      fetchProfileData(user.id);
    } else {
      setProfile(null);
    }

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const refreshProfile = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (error) {
      logger.error("Profile refresh error", error);
      return;
    }
    setProfile(data as Profile);
  };

  const signOut = async () => {
    try {
      setLoading(true);
      // AUTH-003 — invalidate session server-side
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSession(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      logger.error("Sign out error", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
