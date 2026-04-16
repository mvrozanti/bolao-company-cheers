import { BookOpen, Trophy, Clock, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const Rules = () => {
  const { profile } = useAuth();

  const { data: scoringRules, isLoading } = useQuery({
    queryKey: ["scoring-rules", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data, error } = await supabase
        .from("scoring_rules")
        .select("*")
        .eq("company_id", profile.companyId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId,
  });

  if (isLoading) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Regras e Pontuação" description="Entenda como funciona o bolão" />
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!scoringRules) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Regras e Pontuação" description="Entenda como funciona o bolão" />
        <Card className="shadow-card">
          <CardContent className="p-8">
            <EmptyState
              icon={AlertTriangle}
              title="Regras ainda não configuradas"
              description="O administrador da empresa ainda não configurou as regras de pontuação. Quando configuradas, elas aparecerão aqui."
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const rules = [
    {
      label: "Placar exato",
      description: "Acertou o placar completo da partida (ex: 2×1 e o jogo terminou 2×1)",
      points: scoringRules.exact_score_points,
      icon: "🎯",
    },
    {
      label: "Acertou o vencedor",
      description: "Acertou qual time venceu, mas não o placar exato",
      points: scoringRules.winner_points,
      icon: "✅",
    },
    {
      label: "Acertou empate",
      description: "Previu empate e a partida terminou empatada (sem acertar o placar)",
      points: scoringRules.draw_points,
      icon: "🤝",
    },
    {
      label: "Total de gols",
      description: "Acertou a soma total de gols da partida (ex: previu 3×1=4 gols, jogo teve 2×2=4 gols)",
      points: scoringRules.total_goals_points,
      icon: "⚽",
    },
  ];

  const tiebreakerLabels: Record<string, string> = {
    most_exact_scores: "Quem tiver mais placares exatos",
    exact_scores: "Maior número de placares exatos",
    head_to_head: "Confronto direto entre os participantes",
    earliest_submission: "Quem enviou o palpite primeiro",
    total_goals_hits: "Maior número de acertos em total de gols",
    wins_hits: "Maior número de acertos de vencedor",
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Regras e Pontuação" description="Entenda como funciona o bolão" />

      {/* Scoring rules */}
      <Card className="shadow-card mb-6">
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5 text-sport-green" />
            Sistema de Pontuação
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            {rules.map((rule) => (
              <div
                key={rule.label}
                className="flex items-start gap-3 p-4 rounded-lg border bg-muted/30"
              >
                <span className="text-2xl">{rule.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-heading font-semibold text-sm">{rule.label}</p>
                    <Badge className="bg-sport-green text-primary-foreground border-0">
                      {rule.points} pts
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{rule.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-muted/50 border text-sm">
            <p className="font-medium mb-1">📌 Observação sobre acúmulo:</p>
            <p className="text-muted-foreground text-xs">
              Quem acerta o <strong>placar exato</strong> recebe os pontos de placar exato + total de gols (se aplicável).
              Os pontos de "acertou vencedor" e "acertou empate" <strong>não acumulam</strong> com placar exato.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Tiebreaker */}
      <Card className="shadow-card mb-6">
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sport-blue" />
            Critério de Desempate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Em caso de empate na pontuação, o critério utilizado é:{" "}
            <strong>{tiebreakerLabels[scoringRules.tiebreaker_rule || "most_exact_scores"] || "Critério definido pela administração"}</strong>
          </p>
        </CardContent>
      </Card>

      {/* Deadlines */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-sport-orange" />
            Prazos e Bloqueio de Palpites
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 text-sm">
            <Badge variant="secondary" className="shrink-0">⏰</Badge>
            <p className="text-muted-foreground">
              Você pode enviar ou alterar seus palpites até <strong>1 hora antes</strong> do início da partida.
            </p>
          </div>
          <div className="flex items-start gap-3 text-sm">
            <Badge variant="destructive" className="shrink-0">🔒</Badge>
            <p className="text-muted-foreground">
              Após esse prazo, o palpite é <strong>bloqueado automaticamente</strong> e não pode mais ser alterado.
            </p>
          </div>
          <div className="flex items-start gap-3 text-sm">
            <Badge variant="outline" className="shrink-0">📊</Badge>
            <p className="text-muted-foreground">
              O ranking é atualizado automaticamente quando o admin registra o resultado oficial de uma partida.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Rules;
