import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import { Menu, X, Trophy, LayoutDashboard, Users, Target, Calendar, Award, Palette, Shield, LogOut, Settings, BookOpen, UserCog, MessageSquare, History, BarChart3 } from "lucide-react";

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const branding = useBranding();

  const isAdminGlobal = profile.role === "admin_global";
  const isAdminCompany = profile.role === "admin_company" || isAdminGlobal;

  const links = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard", show: true },
    { label: "Participantes", icon: Users, path: "/participants", show: isAdminCompany },
    { label: "Palpites", icon: Target, path: "/predictions", show: true },
    { label: "Feed", icon: MessageSquare, path: "/feed", show: true },
    { label: "Ranking", icon: Trophy, path: "/ranking", show: true },
    { label: "Meu Desempenho", icon: BarChart3, path: "/desempenho", show: true },
    { label: "Tabela da Copa", icon: Calendar, path: "/matches", show: true },
    { label: "Regras", icon: BookOpen, path: "/rules", show: true },
    { label: "Pontuação", icon: Award, path: "/scoring", show: isAdminCompany },
    { label: "Personalização", icon: Palette, path: "/branding", show: isAdminCompany },
    { label: "Histórico", icon: History, path: "/ranking-history", show: isAdminCompany },
    { label: "Configurações", icon: Settings, path: "/settings", show: isAdminCompany },
    { label: "Minha Conta", icon: UserCog, path: "/my-account", show: true },
    { label: "Admin Global", icon: Shield, path: "/admin", show: isAdminGlobal },
  ];

  return (
    <div className="lg:hidden">
      <div className="gradient-hero flex items-center justify-between px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt="Logo" className="h-8 w-8 object-contain rounded-lg bg-white/10 p-0.5" />
          ) : (
            <div className="gradient-gold rounded-lg p-1.5">
              <Trophy className="h-5 w-5 text-secondary-foreground" />
            </div>
          )}
          <span className="font-heading font-bold text-primary-foreground">
            {branding.companyName}
          </span>
        </Link>
        <button onClick={() => setOpen(!open)} className="text-primary-foreground p-1">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav className="gradient-hero border-t border-sidebar-border px-4 py-2 space-y-1">
          {links.filter(l => l.show).map((l) => (
            <Link
              key={l.path}
              to={l.path}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium ${
                location.pathname === l.path
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-foreground/80"
              }`}
            >
              <l.icon className="h-4 w-4" />
              {l.label}
            </Link>
          ))}
          <button
            onClick={() => { setOpen(false); signOut(); }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 w-full"
          >
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </nav>
      )}
    </div>
  );
};

export default MobileNav;
