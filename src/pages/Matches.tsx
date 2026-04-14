import { Calendar, Search, Trophy, MapPin, Clock } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  in_progress: "Em andamento",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

const statusColors: Record<string, string> = {
  scheduled: "bg-muted text-muted-foreground",
  in_progress: "bg-sport-green text-primary-foreground",
  finished: "bg-sport-blue text-primary-foreground",
  cancelled: "bg-destructive text-destructive-foreground",
};

const MatchCard = ({ match }: { match: any }) => {
  const round = match.rounds as any;
  const isFinished = match.status === "finished";
  const isLive = match.status === "in_progress";

  return (
    <Card className={`shadow-card hover:shadow-elevated transition-shadow ${isLive ? "ring-2 ring-sport-green" : ""}`}>
      <CardContent className="p-5">
        {/* Phase / Round badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {round?.phase && <Badge variant="secondary" className="text-xs">{round.phase}</Badge>}
            {round?.name && <span className="text-xs text-muted-foreground">{round.name}</span>}
          </div>
          <Badge className={`${statusColors[match.status]} border-0 text-xs`}>
            {isLive && <span className="inline-block w-2 h-2 rounded-full bg-primary-foreground animate-pulse mr-1.5" />}
            {statusLabels[match.status]}
          </Badge>
        </div>

        {/* Teams & Score */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 text-right">
            <p className="font-heading font-bold text-base md:text-lg">{match.home_team}</p>
          </div>

          <div className="flex-shrink-0 text-center px-4">
            {isFinished || isLive ? (
              <div className="flex items-center gap-2">
                <span className="text-2xl md:text-3xl font-heading font-extrabold">{match.home_score}</span>
                <span className="text-lg text-muted-foreground">×</span>
                <span className="text-2xl md:text-3xl font-heading font-extrabold">{match.away_score}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {new Date(match.match_datetime).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 text-left">
            <p className="font-heading font-bold text-base md:text-lg">{match.away_team}</p>
          </div>
        </div>

        {/* Meta info */}
        <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {new Date(match.match_datetime).toLocaleDateString("pt-BR", {
              day: "2-digit", month: "short", year: "numeric",
            })}
          </div>
          {match.stadium && (
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {match.stadium}{match.city ? `, ${match.city}` : ""}
            </div>
          )}
        </div>

        {/* Last updated */}
        {match.admin_updated_at && (
          <p className="text-[10px] text-muted-foreground mt-2 text-right">
            Resultado atualizado em {new Date(match.admin_updated_at).toLocaleDateString("pt-BR", {
              day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
            })}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

const Matches = () => {
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["all-matches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*, rounds(name, phase)")
        .order("match_datetime", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Extract unique phases for filter
  const allPhases = [...new Set(matches.map((m) => (m.rounds as any)?.phase).filter(Boolean))];

  const filtered = matches.filter((m) => {
    const matchPhase = (m.rounds as any)?.phase || "";
    const matchesSearch =
      !search ||
      m.home_team.toLowerCase().includes(search.toLowerCase()) ||
      m.away_team.toLowerCase().includes(search.toLowerCase());
    const matchesPhase = phaseFilter === "all" || matchPhase === phaseFilter;
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    return matchesSearch && matchesPhase && matchesStatus;
  });

  // Group by phase
  const grouped = filtered.reduce<Record<string, any[]>>((acc, m) => {
    const phase = (m.rounds as any)?.phase || "Sem fase definida";
    if (!acc[phase]) acc[phase] = [];
    acc[phase].push(m);
    return acc;
  }, {});

  const phaseOrder = [
    "Fase de Grupos",
    "Oitavas de Final",
    "Quartas de Final",
    "Semifinal",
    "Disputa 3º Lugar",
    "Final",
    "Sem fase definida",
  ];

  const sortedPhases = Object.keys(grouped).sort(
    (a, b) => (phaseOrder.indexOf(a) === -1 ? 99 : phaseOrder.indexOf(a)) - (phaseOrder.indexOf(b) === -1 ? 99 : phaseOrder.indexOf(b))
  );

  // Stats
  const scheduledCount = matches.filter((m) => m.status === "scheduled").length;
  const liveCount = matches.filter((m) => m.status === "in_progress").length;
  const finishedCount = matches.filter((m) => m.status === "finished").length;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Tabela da Copa" description="Acompanhe todas as partidas e resultados" />

      {/* Quick stats */}
      {matches.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-6">
          <Badge variant="secondary" className="text-sm py-1 px-3">
            {matches.length} partida{matches.length !== 1 ? "s" : ""}
          </Badge>
          {liveCount > 0 && (
            <Badge className="bg-sport-green text-primary-foreground border-0 text-sm py-1 px-3">
              <span className="inline-block w-2 h-2 rounded-full bg-primary-foreground animate-pulse mr-1.5" />
              {liveCount} ao vivo
            </Badge>
          )}
          <Badge variant="outline" className="text-sm py-1 px-3">{finishedCount} finalizadas</Badge>
          <Badge variant="secondary" className="text-sm py-1 px-3">{scheduledCount} agendadas</Badge>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar seleção..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={phaseFilter} onValueChange={setPhaseFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Fase" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as fases</SelectItem>
            {allPhases.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="scheduled">Agendado</SelectItem>
            <SelectItem value="in_progress">Em andamento</SelectItem>
            <SelectItem value="finished">Finalizado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : matches.length === 0 ? (
        <Card className="shadow-card">
          <CardContent>
            <EmptyState
              icon={Trophy}
              title="Nenhuma partida cadastrada ainda"
              description="As partidas da Copa do Mundo serão cadastradas pelo administrador global. Quando disponíveis, aparecerão organizadas por fase e rodada."
            />
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="shadow-card">
          <CardContent>
            <EmptyState
              icon={Search}
              title="Nenhuma partida encontrada"
              description="Tente ajustar os filtros ou o termo de busca."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {sortedPhases.map((phase) => (
            <div key={phase}>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="font-heading font-bold text-lg">{phase}</h2>
                <Badge variant="outline" className="text-xs">{grouped[phase].length} jogo{grouped[phase].length !== 1 ? "s" : ""}</Badge>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {grouped[phase].map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Matches;
