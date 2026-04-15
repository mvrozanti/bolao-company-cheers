import { Users, Target, Trophy, Calendar, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const Dashboard = () => {
  const { profile } = useAuth();
  const branding = useBranding();

  const { data: participantCount = 0 } = useQuery({
    queryKey: ["participants-count", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return 0;
      const { count } = await supabase
        .from("participants")
        .select("*", { count: "exact", head: true })
        .eq("company_id", profile.companyId);
      return count || 0;
    },
    enabled: !!profile.companyId,
  });

  const { data: predictionCount = 0 } = useQuery({
    queryKey: ["predictions-count", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return 0;
      const { count } = await supabase
        .from("predictions")
        .select("*", { count: "exact", head: true })
        .eq("company_id", profile.companyId);
      return count || 0;
    },
    enabled: !!profile.companyId,
  });

  const { data: matchCount = 0 } = useQuery({
    queryKey: ["matches-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("matches")
        .select("*", { count: "exact", head: true });
      return count || 0;
    },
  });

  if (!profile.companyId && profile.role !== "admin_global") {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Dashboard" />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Sua conta não está vinculada a nenhuma empresa. Entre em contato com o administrador para ser associado a uma empresa.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Banner */}
      {branding.bannerUrl && (
        <div className="rounded-xl overflow-hidden mb-6 h-32 md:h-40">
          <img src={branding.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Welcome message */}
      {branding.welcomeMessage && (
        <div className="rounded-lg p-4 mb-6 border" style={{ backgroundColor: `${branding.primaryColor}08` }}>
          <p className="text-sm">{branding.welcomeMessage}</p>
        </div>
      )}

      <PageHeader
        title="Dashboard"
        description={branding.companyName ? `Bolão de ${branding.companyName}` : "Visão geral do sistema"}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users} label="Participantes" value={participantCount} />
        <StatCard icon={Target} label="Palpites enviados" value={predictionCount} colorClass="gradient-accent" />
        <StatCard icon={Calendar} label="Partidas" value={matchCount} colorClass="gradient-gold" />
        <StatCard icon={Trophy} label="Rodada atual" value="—" colorClass="bg-sport-orange" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Ranking da Rodada</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Trophy}
              title="Ranking indisponível"
              description="Nenhum palpite foi enviado ou nenhuma partida foi finalizada ainda."
            />
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Próximos Jogos</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Calendar}
              title="Nenhuma partida cadastrada"
              description="As partidas serão exibidas aqui assim que forem cadastradas pelo administrador."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
