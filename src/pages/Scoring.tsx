import { Award, Save, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const tiebreakerOptions = [
  { value: "most_exact_scores", label: "Mais placares exatos" },
  { value: "earliest_submission", label: "Palpite enviado primeiro" },
  { value: "most_winner_hits", label: "Mais acertos de vencedor" },
];

const Scoring = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    exact_score_points: 10,
    winner_points: 5,
    total_goals_points: 3,
    draw_points: 5,
    tiebreaker_rule: "most_exact_scores",
  });

  const { data: rules } = useQuery({
    queryKey: ["scoring-rules", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return null;
      const { data } = await supabase
        .from("scoring_rules")
        .select("*")
        .eq("company_id", profile.companyId)
        .maybeSingle();
      return data;
    },
    enabled: !!profile.companyId,
  });

  useEffect(() => {
    if (rules) {
      setForm({
        exact_score_points: rules.exact_score_points,
        winner_points: rules.winner_points,
        total_goals_points: rules.total_goals_points,
        draw_points: rules.draw_points,
        tiebreaker_rule: rules.tiebreaker_rule || "most_exact_scores",
      });
      setShowForm(true);
    }
  }, [rules]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (rules) {
        const { error } = await supabase.from("scoring_rules").update(form).eq("id", rules.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("scoring_rules").insert({
          company_id: profile.companyId!,
          ...form,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scoring-rules"] });
      toast.success("Regras salvas com sucesso!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const recalculate = useMutation({
    mutationFn: async () => {
      if (!profile.companyId) throw new Error("Sem empresa");
      const { error } = await supabase.rpc("recalculate_rankings", { _company_id: profile.companyId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      toast.success("Ranking recalculado com as regras atuais!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="animate-fade-in">
      <PageHeader title="Regras de Pontuação" description="Configure como os pontos são calculados" />

      {!showForm && !rules ? (
        <Card className="shadow-card">
          <CardContent>
            <EmptyState
              icon={Award}
              title="Nenhuma regra de pontuação definida"
              description="Configure as regras de pontuação para que os rankings possam ser calculados."
              action={<Button onClick={() => setShowForm(true)} className="gradient-hero text-primary-foreground border-0">Configurar pontuação</Button>}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 max-w-2xl">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading">Configuração de Pontos</CardTitle>
              <CardDescription>Defina quantos pontos cada tipo de acerto vale</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Placar exato</Label>
                    <Input type="number" min="0" value={form.exact_score_points} onChange={(e) => setForm(f => ({ ...f, exact_score_points: +e.target.value }))} />
                    <p className="text-xs text-muted-foreground">Acertou o placar exato da partida</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Acertou vencedor</Label>
                    <Input type="number" min="0" value={form.winner_points} onChange={(e) => setForm(f => ({ ...f, winner_points: +e.target.value }))} />
                    <p className="text-xs text-muted-foreground">Acertou quem venceu, mas não o placar</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Acertou total de gols</Label>
                    <Input type="number" min="0" value={form.total_goals_points} onChange={(e) => setForm(f => ({ ...f, total_goals_points: +e.target.value }))} />
                    <p className="text-xs text-muted-foreground">Acertou a soma de gols da partida</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Acertou empate</Label>
                    <Input type="number" min="0" value={form.draw_points} onChange={(e) => setForm(f => ({ ...f, draw_points: +e.target.value }))} />
                    <p className="text-xs text-muted-foreground">Acertou que seria empate, mas não o placar</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Critério de desempate</Label>
                  <Select value={form.tiebreaker_rule} onValueChange={(v) => setForm(f => ({ ...f, tiebreaker_rule: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {tiebreakerOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-3">
                  <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={saveMutation.isPending}>
                    <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Salvando..." : "Salvar regras"}
                  </Button>
                  {rules && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => recalculate.mutate()}
                      disabled={recalculate.isPending}
                      className="gap-2"
                    >
                      <RefreshCw className={`h-4 w-4 ${recalculate.isPending ? "animate-spin" : ""}`} />
                      Recalcular ranking
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Preview of rules */}
          {rules && (
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="font-heading text-base">Resumo da pontuação</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-heading font-bold text-sport-green">{rules.exact_score_points}</p>
                    <p className="text-xs text-muted-foreground mt-1">Placar exato</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-heading font-bold text-sport-blue">{rules.winner_points}</p>
                    <p className="text-xs text-muted-foreground mt-1">Vencedor</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-heading font-bold text-sport-orange">{rules.total_goals_points}</p>
                    <p className="text-xs text-muted-foreground mt-1">Total de gols</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <p className="text-2xl font-heading font-bold">{rules.draw_points}</p>
                    <p className="text-xs text-muted-foreground mt-1">Empate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default Scoring;
