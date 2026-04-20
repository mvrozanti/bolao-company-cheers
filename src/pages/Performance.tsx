import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Trophy, Target, CheckCircle2, XCircle, Award, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ScoringRules = {
  exact_score_points: number;
  winner_points: number;
  draw_points: number;
  total_goals_points: number;
};

type MatchRow = {
  id: string;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  status: string;
  match_datetime: string;
  round_id: string | null;
};

type RoundRow = {
  id: string;
  name: string;
  phase: string;
  order_index: number;
};

type PredictionRow = {
  id: string;
  match_id: string;
  participant_id: string;
  predicted_home_score: number;
  predicted_away_score: number;
  points_earned: number | null;
  matches: MatchRow;
};

type ParticipantOption = {
  id: string;
  name: string;
  user_id: string | null;
};

type CriterionResult = {
  label: string;
  points: number;
  achieved: boolean;
  configuredValue: number;
};

const buildCriteria = (
  prediction: PredictionRow,
  rules: ScoringRules
): CriterionResult[] => {
  const m = prediction.matches;
  const ph = prediction.predicted_home_score;
  const pa = prediction.predicted_away_score;
  const mh = m.home_score ?? 0;
  const ma = m.away_score ?? 0;

  const exact = ph === mh && pa === ma;
  const predictedDraw = ph === pa;
  const actualDraw = mh === ma;
  // Visual hierarchy: exact score implies winner/draw was correct too.
  // Pontuação real (points) continua respeitando a regra original (sem somar vencedor quando há placar exato),
  // mas o "achieved" reflete a lógica do jogo para o usuário.
  const winnerScored =
    !exact &&
    !actualDraw &&
    ((ph > pa && mh > ma) || (pa > ph && ma > mh));
  const drawScored = !exact && predictedDraw && actualDraw;
  const totalGoalsHit = ph + pa === mh + ma;

  // Achieved (visual) — herda do placar exato
  const winnerAchieved = exact
    ? !actualDraw // se foi empate, o critério aplicável é "empate", não "vencedor"
    : winnerScored;
  const drawAchieved = exact ? actualDraw : drawScored;

  return [
    {
      label: "Acertou o placar exato",
      points: exact ? rules.exact_score_points : 0,
      achieved: exact,
      configuredValue: rules.exact_score_points,
    },
    {
      label: "Acertou o vencedor",
      points: winnerScored ? rules.winner_points : 0,
      achieved: winnerAchieved,
      configuredValue: rules.winner_points,
    },
    {
      label: "Acertou o empate",
      points: drawScored ? rules.draw_points : 0,
      achieved: drawAchieved,
      configuredValue: rules.draw_points,
    },
    {
      label: "Acertou o total de gols",
      points: totalGoalsHit ? rules.total_goals_points : 0,
      achieved: totalGoalsHit,
      configuredValue: rules.total_goals_points,
    },
  ];
};

const PredictionDetail = ({
  prediction,
  rules,
}: {
  prediction: PredictionRow;
  rules: ScoringRules;
}) => {
  const m = prediction.matches;
  const criteria = buildCriteria(prediction, rules);
  const total = prediction.points_earned ?? criteria.reduce((s, c) => s + c.points, 0);
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className="w-full text-left p-4 rounded-lg border border-border bg-card hover:bg-muted/40 transition-colors flex items-center justify-between gap-3"
          aria-expanded={open}
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-heading font-semibold truncate">
              {m.home_team} <span className="text-muted-foreground">vs</span> {m.away_team}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Palpite:{" "}
              <span className="font-mono">
                {prediction.predicted_home_score} × {prediction.predicted_away_score}
              </span>
              {" · "}
              Resultado:{" "}
              <span className="font-mono">
                {m.home_score} × {m.away_score}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant={total > 0 ? "default" : "secondary"}
              className="font-mono"
            >
              {total} pts
            </Badge>
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform ${
                open ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-4 pt-3 pb-4 ml-1 border-l-2 border-primary/20 mt-2 space-y-2">
          <p className="text-sm font-medium">
            {total > 0 ? `Você ganhou ${total} ${total === 1 ? "ponto" : "pontos"}` : "Nenhum ponto nesta partida"}
          </p>
          <ul className="space-y-1.5">
            {criteria.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-sm">
                {c.achieved ? (
                  <CheckCircle2 className="h-4 w-4 text-sport-green shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                )}
                <span
                  className={
                    c.achieved
                      ? "text-foreground"
                      : "text-muted-foreground line-through decoration-muted-foreground/30"
                  }
                >
                  {c.label}
                </span>
                <span
                  className={`ml-auto font-mono text-xs ${
                    c.points > 0
                      ? "text-sport-green font-semibold"
                      : "text-muted-foreground"
                  }`}
                >
                  {c.points > 0
                    ? `+${c.points}`
                    : c.achieved
                      ? "—"
                      : `+0 / ${c.configuredValue}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

const Performance = () => {
  const { profile, user } = useAuth();
  const isAdminCompany =
    profile.role === "admin_company" || profile.role === "admin_global";

  // Participants the viewer is allowed to inspect
  const { data: viewableParticipants = [] } = useQuery<ParticipantOption[]>({
    queryKey: ["perf-participants", profile.companyId, profile.role, user?.id],
    queryFn: async () => {
      if (!profile.companyId) return [];
      if (isAdminCompany) {
        const { data, error } = await supabase
          .from("participants")
          .select("id, name, user_id")
          .eq("company_id", profile.companyId)
          .eq("active", true)
          .order("name");
        if (error) throw error;
        return data || [];
      }
      const { data, error } = await supabase
        .from("participants")
        .select("id, name, user_id")
        .eq("company_id", profile.companyId)
        .eq("user_id", user?.id || "")
        .eq("active", true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!profile.companyId && !!user?.id,
  });

  // Default selection: own participant if exists, else first
  const ownParticipant = useMemo(
    () => viewableParticipants.find((p) => p.user_id === user?.id),
    [viewableParticipants, user?.id]
  );
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const effectiveSelectedId =
    selectedId || ownParticipant?.id || viewableParticipants[0]?.id;

  // Scoring rules
  const { data: rules } = useQuery<ScoringRules | null>({
    queryKey: ["perf-rules", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data, error } = await supabase
        .from("scoring_rules")
        .select("exact_score_points, winner_points, draw_points, total_goals_points")
        .eq("company_id", profile.companyId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId,
  });

  // Rounds for grouping
  const { data: rounds = [] } = useQuery<RoundRow[]>({
    queryKey: ["perf-rounds"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rounds")
        .select("id, name, phase, order_index")
        .order("order_index");
      if (error) throw error;
      return data || [];
    },
  });

  // Predictions for selected participant on finished matches
  const { data: predictions = [], isLoading } = useQuery<PredictionRow[]>({
    queryKey: ["perf-predictions", effectiveSelectedId, profile.companyId],
    queryFn: async () => {
      if (!effectiveSelectedId || !profile.companyId) return [];
      const { data, error } = await supabase
        .from("predictions")
        .select(
          `id, match_id, participant_id, predicted_home_score, predicted_away_score, points_earned,
           matches!inner(id, home_team, away_team, home_score, away_score, status, match_datetime, round_id)`
        )
        .eq("participant_id", effectiveSelectedId)
        .eq("company_id", profile.companyId)
        .eq("matches.status", "finished")
        .order("match_datetime", { foreignTable: "matches", ascending: false });
      if (error) throw error;
      return (data as any) || [];
    },
    enabled: !!effectiveSelectedId && !!profile.companyId,
  });

  // Group by round
  const grouped = useMemo(() => {
    const map = new Map<string | "no-round", PredictionRow[]>();
    for (const p of predictions) {
      const key = p.matches.round_id || "no-round";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    const roundOrder = new Map(rounds.map((r) => [r.id, r.order_index]));
    return Array.from(map.entries()).sort((a, b) => {
      const ai = a[0] === "no-round" ? Infinity : roundOrder.get(a[0]) ?? Infinity;
      const bi = b[0] === "no-round" ? Infinity : roundOrder.get(b[0]) ?? Infinity;
      return ai - bi;
    });
  }, [predictions, rounds]);

  const totalPoints = predictions.reduce(
    (s, p) => s + (p.points_earned ?? 0),
    0
  );
  const totalExact = predictions.filter(
    (p) =>
      p.predicted_home_score === p.matches.home_score &&
      p.predicted_away_score === p.matches.away_score
  ).length;

  if (!profile.companyId) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Meu Desempenho" description="Detalhamento da pontuação por partida" />
        <Card className="shadow-card">
          <CardContent className="p-8">
            <EmptyState
              icon={Trophy}
              title="Sem empresa vinculada"
              description="Você precisa estar vinculado a uma empresa."
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Meu Desempenho"
        description="Veja exatamente como cada palpite contribuiu para sua pontuação"
      />

      {/* Controls */}
      {isAdminCompany && viewableParticipants.length > 1 && (
        <div className="mb-6 flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <Select
            value={effectiveSelectedId}
            onValueChange={(v) => setSelectedId(v)}
          >
            <SelectTrigger className="w-full sm:w-72">
              <SelectValue placeholder="Selecionar participante" />
            </SelectTrigger>
            <SelectContent>
              {viewableParticipants.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                  {p.user_id === user?.id ? " (você)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <Card className="shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2.5">
              <Award className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pontos totais</p>
              <p className="font-heading font-bold text-xl">{totalPoints}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-sport-gold/15 p-2.5">
              <Target className="h-5 w-5 text-sport-orange" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Placares exatos</p>
              <p className="font-heading font-bold text-xl">{totalExact}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-accent/15 p-2.5">
              <Trophy className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Partidas pontuadas</p>
              <p className="font-heading font-bold text-xl">{predictions.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : !rules ? (
        <Card className="shadow-card">
          <CardContent className="p-8">
            <EmptyState
              icon={Award}
              title="Regras de pontuação não configuradas"
              description="Peça ao administrador para configurar as regras de pontuação da empresa."
            />
          </CardContent>
        </Card>
      ) : predictions.length === 0 ? (
        <Card className="shadow-card">
          <CardContent className="p-8">
            <EmptyState
              icon={Target}
              title="Sem partidas pontuadas ainda"
              description="O detalhamento aparecerá quando houver palpites em partidas finalizadas."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(([roundId, items]) => {
            const round = rounds.find((r) => r.id === roundId);
            const roundPoints = items.reduce(
              (s, p) => s + (p.points_earned ?? 0),
              0
            );
            return (
              <section key={roundId}>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="font-heading font-bold text-base">
                    {round ? `${round.phase} — ${round.name}` : "Outras partidas"}
                  </h2>
                  <Badge variant="outline" className="font-mono">
                    {roundPoints} pts
                  </Badge>
                </div>
                <div className="space-y-2">
                  {items.map((p) => (
                    <PredictionDetail key={p.id} prediction={p} rules={rules} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Performance;
