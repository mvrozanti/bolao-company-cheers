import { Outlet } from "react-router-dom";
import AppSidebar from "./AppSidebar";
import MobileNav from "./MobileNav";
import { BrandingProvider, useBranding } from "@/contexts/BrandingContext";

const LayoutInner = () => {
  const branding = useBranding();

  // Convert hex to HSL for CSS variable override
  const primaryHsl = hexToHsl(branding.primaryColor);
  const secondaryHsl = hexToHsl(branding.secondaryColor);
  const darkPrimary = hexToHsl(adjustColor(branding.primaryColor, -40));

  const style = {
    "--sidebar-background": darkPrimary,
    "--sidebar-accent": hexToHsl(adjustColor(branding.primaryColor, -25)),
    "--sidebar-border": hexToHsl(adjustColor(branding.primaryColor, -15)),
    "--ring": primaryHsl,
    "--gradient-hero": `linear-gradient(135deg, hsl(${primaryHsl}), hsl(${darkPrimary}))`,
    "--gradient-gold": `linear-gradient(135deg, hsl(${secondaryHsl}), hsl(${secondaryHsl}))`,
  } as React.CSSProperties;

  return (
    <div className="flex min-h-screen" style={style}>
      <AppSidebar />
      <div className="flex-1 flex flex-col">
        <MobileNav />
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const AppLayout = () => (
  <BrandingProvider>
    <LayoutInner />
  </BrandingProvider>
);

function hexToHsl(hex: string): string {
  try {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
  } catch {
    return "153 60% 33%";
  }
}

function adjustColor(hex: string, amount: number): string {
  try {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  } catch {
    return hex;
  }
}

export default AppLayout;
