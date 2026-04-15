import { createContext, useContext, ReactNode } from "react";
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
  companyName: "Bolão Copa",
  logoUrl: null,
  bannerUrl: null,
  primaryColor: "#1B7A4A",
  secondaryColor: "#E5A100",
  welcomeMessage: null,
};

const BrandingContext = createContext<CompanyBranding>(defaults);

export const useBranding = () => useContext(BrandingContext);

export const BrandingProvider = ({ children }: { children: ReactNode }) => {
  const { profile } = useAuth();

  const { data: company } = useQuery({
    queryKey: ["company-branding-ctx", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data } = await supabase
        .from("companies")
        .select("name, logo_url, primary_color, secondary_color")
        .eq("id", profile.companyId)
        .maybeSingle();
      return data;
    },
    enabled: !!profile.companyId,
    staleTime: 60_000,
  });

  const { data: branding } = useQuery({
    queryKey: ["company-branding-extra", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data } = await supabase
        .from("company_branding")
        .select("banner_url, welcome_message")
        .eq("company_id", profile.companyId)
        .maybeSingle();
      return data;
    },
    enabled: !!profile.companyId,
    staleTime: 60_000,
  });

  const value: CompanyBranding = {
    companyName: company?.name || profile.companyName || defaults.companyName,
    logoUrl: company?.logo_url || null,
    bannerUrl: branding?.banner_url || null,
    primaryColor: company?.primary_color || defaults.primaryColor,
    secondaryColor: company?.secondary_color || defaults.secondaryColor,
    welcomeMessage: branding?.welcome_message || null,
  };

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
};
