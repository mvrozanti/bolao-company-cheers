import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Users, Trophy, Calendar, Target, Settings, Palette, Shield, LogOut, Award
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Participantes", icon: Users, path: "/participants" },
  { label: "Palpites", icon: Target, path: "/predictions" },
  { label: "Ranking", icon: Trophy, path: "/ranking" },
  { label: "Tabela da Copa", icon: Calendar, path: "/matches" },
  { label: "Pontuação", icon: Award, path: "/scoring" },
  { label: "Personalização", icon: Palette, path: "/branding" },
  { label: "Configurações", icon: Settings, path: "/settings" },
];

const AppSidebar = () => {
  const location = useLocation();

  return (
    <aside className="hidden lg:flex flex-col w-64 min-h-screen gradient-hero text-sidebar-foreground">
      <div className="p-6 border-b border-sidebar-border">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="gradient-gold rounded-xl p-2">
            <Trophy className="h-6 w-6 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-lg leading-tight">Bolão Copa</h2>
            <p className="text-xs opacity-70">Corporativo</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => {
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
        <Link
          to="/admin"
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent/50 transition-colors"
        >
          <Shield className="h-4 w-4" />
          Admin Global
        </Link>
        <Link
          to="/"
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent/50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </Link>
      </div>
    </aside>
  );
};

export default AppSidebar;
