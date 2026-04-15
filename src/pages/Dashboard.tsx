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
import { Badge } from "@/components/ui/badge";
import { MatchTeams } from "@/components/MatchTeams";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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

  const { data: upcomingMatches = [] } = useQuery({
    queryKey: ["upcoming-matches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*, rounds(name, phase)")
        .in("status", ["scheduled", "upcoming"])
        .gte("match_datetime", new Date().toISOString())
        .order("match_datetime", { ascending: true })
        .limit(5);
      if (error) throw error;
      return data || [];
    },
  });

  const { data: rankingData = [] } = useQuery({
    queryKey: ["dashboard-ranking", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return [];
      const { data, error } = await supabase
        .from("rankings_cache")
        .select("*, participants(name)")
        .eq("company_id", profile.companyId)
        .is("round_id", null)
        .order("position", { ascending: true })
        .limit(5);
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile.companyId,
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
      {branding.bannerUrl && (
        <div className="rounded-xl overflow-hidden mb-6 h-32 md:h-40">
          <img src={branding.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
        </div>
      )}

      {branding.welcomeMessage && (
        <div className="rounded-lg p-4 mb-6 border" style={{ backgroundColor: `${branding.primaryColor}08` }}>
          <p className="text-sm">{branding.welcomeMessage}</p>
        </div>
      )}

      <PageHeader
        title="Dashboard"
        description={branding.companyName ? `Painel de ${branding.companyName}` : "Visão geral do sistema"}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users} label="Participantes" value={participantCount} />
        <StatCard icon={Target} label="Palpites enviados" value={predictionCount} colorClass="gradient-accent" />
        <StatCard icon={Calendar} label="Partidas cadastradas" value={matchCount} colorClass="gradient-gold" />
        <StatCard icon={Trophy} label="Rodada atual" value="—" colorClass="bg-sport-orange" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Ranking Geral</CardTitle>
          </CardHeader>
          <CardContent>
            {rankingData.length > 0 ? (
              <div className="space-y-3">
                {rankingData.map((entry: any) => (
                  <div key={entry.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      entry.position === 1 ? "bg-yellow-400 text-yellow-900" :
                      entry.position === 2 ? "bg-gray-300 text-gray-700" :
                      entry.position === 3 ? "bg-amber-600 text-white" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {entry.position}
                    </span>
                    <span className="flex-1 text-sm font-medium truncate">
                      {entry.participants?.name || "—"}
                      {entry.previous_position != null && (() => {
                        const diff = entry.previous_position - entry.position;
                        if (diff > 0) return <span className="text-sport-green text-xs font-medium ml-1">▲ {diff}</span>;
                        if (diff < 0) return <span className="text-destructive text-xs font-medium ml-1">▼ {Math.abs(diff)}</span>;
                        return null;
                      })()}
                    </span>
                    <span className="text-sm font-bold">{entry.total_points} pts</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Trophy}
                title="Ranking indisponível"
                description="Nenhum palpite foi enviado ou nenhuma partida foi finalizada ainda."
              />
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Próximos Jogos</CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingMatches.length > 0 ? (
              <div className="space-y-3">
                {upcomingMatches.map((match: any) => (
                  <div key={match.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <span className="truncate">{match.home_team}</span>
                        <span className="text-muted-foreground">×</span>
                        <span className="truncate">{match.away_team}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{format(new Date(match.match_datetime), "dd/MM · HH:mm", { locale: ptBR })}</span>
                        {match.stadium && (
                          <>
                            <MapPin className="h-3 w-3 ml-1" />
                            <span className="truncate">{match.stadium}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {match.rounds?.name && (
                      <Badge variant="outline" className="text-xs shrink-0">{match.rounds.name}</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Calendar}
                title="Nenhuma próxima partida disponível"
                description={matchCount > 0
                  ? "Todas as partidas cadastradas já foram realizadas ou estão em andamento."
                  : "As partidas serão exibidas aqui assim que forem cadastradas pelo administrador."}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
