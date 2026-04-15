import { Target, Clock, Lock, Check, Filter, AlertTriangle, Star } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type PredictionDraft = { home: string; away: string; comment: string };

const Predictions = () => {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, PredictionDraft>>({});
  const [roundFilter, setRoundFilter] = useState<string>("current");
  const [statusFilter, setStatusFilter] = useState("open");

  // Load rounds to populate filter and detect current round
  const { data: rounds = [] } = useQuery({
    queryKey: ["rounds-for-predictions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("rounds").select("*").order("order_index");
      if (error) throw error;
      return data;
    },
  });

  // Determine the "current" round: the one with matches closest to now that aren't all finished
  const { data: currentRoundId } = useQuery({
    queryKey: ["current-round-id"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("round_id")
        .neq("status", "finished")
        .neq("status", "cancelled")
        .order("match_datetime", { ascending: true })
        .limit(1);
      if (error) throw error;
      return data?.[0]?.round_id || null;
    },
  });

  // Resolve which round_id to actually query
  const activeRoundId = roundFilter === "current" ? currentRoundId : roundFilter === "all" ? null : roundFilter;

  const { data: participant } = useQuery({
    queryKey: ["my-participant", profile.companyId, user?.id],
    queryFn: async () => {
      if (!profile.companyId || !user?.id) return null;
      const { data, error } = await supabase
        .from("participants")
        .select("*")
        .eq("company_id", profile.companyId)
        .eq("user_id", user.id)
        .eq("active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId && !!user?.id,
  });

  const { data: matches = [], isLoading: loadingMatches } = useQuery({
    queryKey: ["matches-for-predictions", activeRoundId, roundFilter],
    queryFn: async () => {
      let query = supabase
        .from("matches")
        .select("*, rounds(name, phase)")
        .order("match_datetime", { ascending: true });

      if (activeRoundId) {
        query = query.eq("round_id", activeRoundId);
      }
      // If "current" but no active round found, show all upcoming
      if (roundFilter === "current" && !currentRoundId) {
        query = query.neq("status", "cancelled");
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: existingPredictions = [] } = useQuery({
    queryKey: ["my-predictions", participant?.id],
    queryFn: async () => {
      if (!participant?.id) return [];
      const { data, error } = await supabase
        .from("predictions")
        .select("*")
        .eq("participant_id", participant.id);
      if (error) throw error;
      return data;
    },
    enabled: !!participant?.id,
  });

  const predictionsMap = existingPredictions.reduce<Record<string, any>>((acc, p) => {
    acc[p.match_id] = p;
    return acc;
  }, {});

  const savePrediction = useMutation({
    mutationFn: async ({ matchId, home, away, comment }: { matchId: string; home: number; away: number; comment: string }) => {
      if (!participant?.id || !profile.companyId) throw new Error("Sem participante vinculado");
      const existing = predictionsMap[matchId];
      const totalGoals = home + away;
      const winner = home > away ? "home" : away > home ? "away" : "draw";

      if (existing) {
        const { error } = await supabase
          .from("predictions")
          .update({
            predicted_home_score: home,
            predicted_away_score: away,
            predicted_total_goals: totalGoals,
            predicted_winner: winner,
            comment: comment || null,
            submitted_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("predictions")
          .insert({
            match_id: matchId,
            participant_id: participant.id,
            company_id: profile.companyId,
            predicted_home_score: home,
            predicted_away_score: away,
            predicted_total_goals: totalGoals,
            predicted_winner: winner,
            comment: comment || null,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-predictions"] });
      toast.success("Palpite salvo com sucesso!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Erro ao salvar palpite");
    },
  });

  const handleSave = (matchId: string) => {
    const draft = drafts[matchId];
    if (!draft) return;
    const home = parseInt(draft.home);
    const away = parseInt(draft.away);
    if (isNaN(home) || isNaN(away) || home < 0 || away < 0) {
      toast.error("Informe placares válidos (números >= 0)");
      return;
    }
    savePrediction.mutate({ matchId, home, away, comment: draft.comment || "" });
  };

  const getDraft = (matchId: string): PredictionDraft => {
    if (drafts[matchId]) return drafts[matchId];
    const existing = predictionsMap[matchId];
    if (existing) {
      return { home: String(existing.predicted_home_score), away: String(existing.predicted_away_score), comment: existing.comment || "" };
    }
    return { home: "", away: "", comment: "" };
  };

  const setDraft = (matchId: string, field: "home" | "away" | "comment", value: string) => {
    const current = getDraft(matchId);
    setDrafts((prev) => ({ ...prev, [matchId]: { ...current, [field]: value } }));
  };

  const now = new Date();

  const getMatchLockStatus = (match: any) => {
    if (match.status === "finished") return "finished";
    if (match.status === "cancelled") return "cancelled";
    const dt = new Date(match.match_datetime);
    const diffMs = dt.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    if (diffMs <= 0) return "locked";
    if (diffHours <= 1) return "closing";
    return "open";
  };

  const filtered = matches.filter((m) => {
    const lockStatus = getMatchLockStatus(m);
    const isLocked = lockStatus === "locked" || lockStatus === "finished" || lockStatus === "cancelled";
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "open" && !isLocked) ||
      (statusFilter === "locked" && isLocked) ||
      (statusFilter === "predicted" && !!predictionsMap[m.id]);
    return matchesStatus;
  });

  if (!profile.companyId) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Palpites" description="Envie seus palpites para as partidas disponíveis" />
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={AlertTriangle} title="Sem empresa vinculada" description="Você precisa estar vinculado a uma empresa para enviar palpites." />
        </CardContent></Card>
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Palpites" description="Envie seus palpites para as partidas disponíveis" />
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={AlertTriangle} title="Participante não encontrado" description="Você precisa ser cadastrado como participante ativo pelo administrador." />
        </CardContent></Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Palpites" description="Envie seus palpites para as partidas disponíveis" />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <Select value={roundFilter} onValueChange={setRoundFilter}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="Rodada" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="current">Rodada atual</SelectItem>
            <SelectItem value="all">Todas as partidas</SelectItem>
            {rounds.map((r) => (
              <SelectItem key={r.id} value={r.id}>{r.phase} — {r.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="open">Abertos</SelectItem>
            <SelectItem value="locked">Encerrados</SelectItem>
            <SelectItem value="predicted">Com palpite</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      {matches.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-6">
          <Badge variant="secondary" className="text-sm py-1 px-3">
            {matches.length} partida{matches.length !== 1 ? "s" : ""}
          </Badge>
          <Badge className="bg-sport-green text-primary-foreground border-0 text-sm py-1 px-3">
            {existingPredictions.length} palpite{existingPredictions.length !== 1 ? "s" : ""} enviado{existingPredictions.length !== 1 ? "s" : ""}
          </Badge>
          <Badge variant="outline" className="text-sm py-1 px-3">
            {matches.filter((m) => getMatchLockStatus(m) === "open" || getMatchLockStatus(m) === "closing").length} aberta{matches.filter((m) => getMatchLockStatus(m) === "open" || getMatchLockStatus(m) === "closing").length !== 1 ? "s" : ""}
          </Badge>
        </div>
      )}

      {/* Content */}
      {loadingMatches ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : matches.length === 0 ? (
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={Target} title="Nenhuma partida disponível" description="Quando as partidas forem cadastradas, elas aparecerão aqui." />
        </CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={Filter} title="Nenhuma partida encontrada" description="Tente ajustar os filtros." />
        </CardContent></Card>
      ) : (
        <div className="grid gap-4">
          {filtered.map((m) => {
            const lockStatus = getMatchLockStatus(m);
            const isLocked = lockStatus !== "open" && lockStatus !== "closing";
            const closing = lockStatus === "closing";
            const isFinished = lockStatus === "finished";
            const draft = getDraft(m.id);
            const existing = predictionsMap[m.id];
            const round = m.rounds as any;
            const pointsEarned = existing?.points_earned;

            return (
              <Card
                key={m.id}
                className={`shadow-card transition-shadow hover:shadow-elevated ${
                  isLocked ? "opacity-75" : closing ? "ring-2 ring-amber-400" : ""
                }`}
              >
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {round?.phase && <Badge variant="secondary" className="text-xs">{round.phase}</Badge>}
                      {round?.name && <span className="text-xs text-muted-foreground">{round.name}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      {isFinished ? (
                        <Badge variant="destructive" className="text-xs">
                          <Lock className="h-3 w-3 mr-1" />Finalizado
                        </Badge>
                      ) : isLocked ? (
                        <Badge variant="destructive" className="text-xs">
                          <Lock className="h-3 w-3 mr-1" />Encerrado
                        </Badge>
                      ) : closing ? (
                        <Badge className="bg-amber-500 text-white border-0 text-xs">
                          <Clock className="h-3 w-3 mr-1" />Encerrando em breve
                        </Badge>
                      ) : (
                        <Badge className="bg-sport-green text-primary-foreground border-0 text-xs">
                          <Target className="h-3 w-3 mr-1" />Aberto
                        </Badge>
                      )}
                      {existing && (
                        <Badge variant="outline" className="text-xs">
                          <Check className="h-3 w-3 mr-1" />Palpite enviado
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Teams and score inputs */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 text-right">
                      <p className="font-heading font-bold text-base md:text-lg">{m.home_team}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Input
                        type="number" min="0" max="99"
                        className="w-14 h-12 text-center text-xl font-bold"
                        value={draft.home}
                        onChange={(e) => setDraft(m.id, "home", e.target.value)}
                        disabled={isLocked}
                        placeholder="-"
                      />
                      <span className="text-lg text-muted-foreground font-bold">×</span>
                      <Input
                        type="number" min="0" max="99"
                        className="w-14 h-12 text-center text-xl font-bold"
                        value={draft.away}
                        onChange={(e) => setDraft(m.id, "away", e.target.value)}
                        disabled={isLocked}
                        placeholder="-"
                      />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-heading font-bold text-base md:text-lg">{m.away_team}</p>
                    </div>
                  </div>

                  {/* Official result for finished matches */}
                  {isFinished && m.home_score !== null && m.away_score !== null && (
                    <div className="mt-2 text-center">
                      <span className="text-xs text-muted-foreground">Resultado oficial: </span>
                      <span className="font-heading font-bold text-sport-green">
                        {m.home_score} × {m.away_score}
                      </span>
                    </div>
                  )}

                  {/* Comment */}
                  {!isLocked && (
                    <div className="mt-3">
                      <Input
                        placeholder="Comentário opcional..."
                        value={draft.comment}
                        onChange={(e) => setDraft(m.id, "comment" as any, e.target.value)}
                        className="text-sm"
                        maxLength={200}
                      />
                    </div>
                  )}

                  {/* Meta + Save */}
                  <div className="flex items-center justify-between mt-3">
                    <div className="text-xs text-muted-foreground">
                      <Clock className="inline h-3 w-3 mr-1" />
                      {new Date(m.match_datetime).toLocaleDateString("pt-BR", {
                        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
                      })}
                      {m.stadium && ` • ${m.stadium}`}
                    </div>
                    {!isLocked && (
                      <Button size="sm" onClick={() => handleSave(m.id)} disabled={savePrediction.isPending}>
                        {existing ? "Atualizar" : "Salvar"} palpite
                      </Button>
                    )}
                  </div>

                  {/* Points earned for finished matches */}
                  {isFinished && existing && pointsEarned !== null && pointsEarned !== undefined && (
                    <div className="mt-2 flex items-center gap-2 text-sm bg-muted/50 rounded p-2">
                      <Star className="h-4 w-4 text-sport-gold" />
                      <span>
                        Seu palpite: {existing.predicted_home_score} × {existing.predicted_away_score}
                        {" — "}
                        <strong className={pointsEarned > 0 ? "text-sport-green" : "text-muted-foreground"}>
                          {pointsEarned} ponto{pointsEarned !== 1 ? "s" : ""}
                        </strong>
                      </span>
                    </div>
                  )}

                  {/* Locked but not finished - show prediction */}
                  {isLocked && !isFinished && existing && (
                    <div className="mt-2 text-xs text-muted-foreground bg-muted/50 rounded p-2">
                      Seu palpite: {existing.predicted_home_score} × {existing.predicted_away_score}
                      {" • "}Enviado em {new Date(existing.submitted_at).toLocaleDateString("pt-BR", {
                        day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
                      })}
                    </div>
                  )}

                  {/* Lock reason messages */}
                  {isFinished && !existing && (
                    <div className="mt-2 text-xs text-muted-foreground bg-destructive/10 rounded p-2">
                      Você não enviou palpite para esta partida.
                    </div>
                  )}
                  {isLocked && !isFinished && !existing && (
                    <div className="mt-2 text-xs text-muted-foreground bg-destructive/10 rounded p-2">
                      Palpite encerrado por proximidade do jogo.
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Predictions;
