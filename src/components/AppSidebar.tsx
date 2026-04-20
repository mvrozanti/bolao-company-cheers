import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import {
  LayoutDashboard, Users, Trophy, Calendar, Target, Settings, Palette, Shield, LogOut, Award, BookOpen, UserCog, MessageSquare, History, BarChart3
} from "lucide-react";

const AppSidebar = () => {
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const branding = useBranding();

  const isAdminGlobal = profile.role === "admin_global";
  const isAdminCompany = profile.role === "admin_company" || isAdminGlobal;

  const menuItems = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard", show: true },
    { label: "Participantes", icon: Users, path: "/participants", show: isAdminCompany },
    { label: "Palpites", icon: Target, path: "/predictions", show: true },
    { label: "Feed", icon: MessageSquare, path: "/feed", show: true },
    { label: "Ranking", icon: Trophy, path: "/ranking", show: true },
    { label: "Meu Desempenho", icon: BarChart3, path: "/desempenho", show: true },
    { label: "Tabela da Copa", icon: Calendar, path: "/matches", show: true },
    { label: "Regras e Pontuação", icon: BookOpen, path: "/rules", show: true },
    { label: "Pontuação", icon: Award, path: "/scoring", show: isAdminCompany },
    { label: "Personalização", icon: Palette, path: "/branding", show: isAdminCompany },
    { label: "Histórico", icon: History, path: "/ranking-history", show: isAdminCompany },
    { label: "Configurações", icon: Settings, path: "/settings", show: isAdminCompany },
    { label: "Minha Conta", icon: UserCog, path: "/my-account", show: true },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 min-h-screen gradient-hero text-sidebar-foreground">
      <div className="p-6 border-b border-sidebar-border">
        <Link to="/dashboard" className="flex items-center gap-3">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt="Logo" className="h-10 w-10 object-contain rounded-xl bg-white/10 p-1" />
          ) : (
            <div className="gradient-gold rounded-xl p-2">
              <Trophy className="h-6 w-6 text-sidebar-primary-foreground" />
            </div>
          )}
          <div>
            <h2 className="font-heading font-bold text-lg leading-tight">
              {branding.companyName}
            </h2>
            <p className="text-xs opacity-70">
              {profile.role === "admin_global" ? "Admin Global" : "Corporativo"}
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {menuItems.filter(i => i.show).map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        {isAdminGlobal && (
          <Link
            to="/admin"
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              location.pathname === "/admin"
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50"
            }`}
          >
            <Shield className="h-4 w-4" />
            Admin Global
          </Link>
        )}
        <button
          onClick={signOut}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent/50 transition-colors w-full"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
        {profile.name && (
          <p className="px-4 py-2 text-xs opacity-60 truncate">{profile.name}</p>
        )}
      </div>
    </aside>
  );
};

export default AppSidebar;
