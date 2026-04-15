import { createContext, useContext, useEffect, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface CompanyBranding {
  companyName: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  welcomeMessage: string | null;
}

const defaults: CompanyBranding = {
  companyName: "Palpitador",
  logoUrl: null,
  bannerUrl: null,
  primaryColor: "#1B7A4A",
  secondaryColor: "#E5A100",
  welcomeMessage: null,
};

const THEME_KEY_PREFIX = "theme_company_";

function getCachedBranding(companyId: string): Partial<CompanyBranding> | null {
  try {
    const raw = localStorage.getItem(`${THEME_KEY_PREFIX}${companyId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setCachedBranding(companyId: string, branding: CompanyBranding) {
  try {
    localStorage.setItem(
      `${THEME_KEY_PREFIX}${companyId}`,
      JSON.stringify({
        companyName: branding.companyName,
        primaryColor: branding.primaryColor,
        secondaryColor: branding.secondaryColor,
        logoUrl: branding.logoUrl,
        bannerUrl: branding.bannerUrl,
        welcomeMessage: branding.welcomeMessage,
      })
    );
  } catch {
    // quota exceeded — ignore
  }
}

function clearOtherCompanyThemes(currentCompanyId: string) {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(THEME_KEY_PREFIX) && key !== `${THEME_KEY_PREFIX}${currentCompanyId}`) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}

const BrandingContext = createContext<CompanyBranding>(defaults);

export const useBranding = () => useContext(BrandingContext);

export const BrandingProvider = ({ children }: { children: ReactNode }) => {
  const { profile } = useAuth();
  const companyId = profile.companyId;

  // Get cached values for instant render (scoped to current company only)
  const cached = companyId ? getCachedBranding(companyId) : null;

  const { data: company } = useQuery({
    queryKey: ["company-branding-ctx", companyId],
    queryFn: async () => {
      if (!companyId) return null;
      const { data } = await supabase
        .from("companies")
        .select("name, logo_url, primary_color, secondary_color")
        .eq("id", companyId)
        .maybeSingle();
      return data;
    },
    enabled: !!companyId,
    staleTime: 60_000,
  });

  const { data: branding } = useQuery({
    queryKey: ["company-branding-extra", companyId],
    queryFn: async () => {
      if (!companyId) return null;
      const { data } = await supabase
        .from("company_branding")
        .select("banner_url, welcome_message")
        .eq("company_id", companyId)
        .maybeSingle();
      return data;
    },
    enabled: !!companyId,
    staleTime: 60_000,
  });

  const value: CompanyBranding = {
    companyName: company?.name || cached?.companyName || profile.companyName || defaults.companyName,
    logoUrl: company?.logo_url ?? cached?.logoUrl ?? null,
    bannerUrl: branding?.banner_url ?? cached?.bannerUrl ?? null,
    primaryColor: company?.primary_color || cached?.primaryColor || defaults.primaryColor,
    secondaryColor: company?.secondary_color || cached?.secondaryColor || defaults.secondaryColor,
    welcomeMessage: branding?.welcome_message ?? cached?.welcomeMessage ?? null,
  };

  // Persist to localStorage when fresh data arrives & clear other company themes
  useEffect(() => {
    if (companyId && company) {
      setCachedBranding(companyId, value);
      clearOtherCompanyThemes(companyId);
    }
  }, [companyId, company, branding]);

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
};
