import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Trophy, LayoutDashboard, Users, Target, Calendar, Award, Palette, Shield } from "lucide-react";

const links = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Participantes", icon: Users, path: "/participants" },
  { label: "Palpites", icon: Target, path: "/predictions" },
  { label: "Ranking", icon: Trophy, path: "/ranking" },
  { label: "Tabela da Copa", icon: Calendar, path: "/matches" },
  { label: "Pontuação", icon: Award, path: "/scoring" },
  { label: "Personalização", icon: Palette, path: "/branding" },
  { label: "Admin Global", icon: Shield, path: "/admin" },
];

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="lg:hidden">
      <div className="gradient-hero flex items-center justify-between px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="gradient-gold rounded-lg p-1.5">
            <Trophy className="h-5 w-5 text-secondary-foreground" />
          </div>
          <span className="font-heading font-bold text-primary-foreground">Bolão Copa</span>
        </Link>
        <button onClick={() => setOpen(!open)} className="text-primary-foreground p-1">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav className="gradient-hero border-t border-sidebar-border px-4 py-2 space-y-1">
          {links.map((l) => (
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
        </nav>
      )}
    </div>
  );
};

export default MobileNav;
