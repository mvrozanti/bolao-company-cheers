import { Award, Save } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const Scoring = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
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
      toast({ title: "Regras salvas com sucesso!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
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
        <Card className="shadow-card max-w-2xl">
          <CardHeader><CardTitle className="font-heading">Configuração de Pontos</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Placar exato (pontos)</Label>
                  <Input type="number" value={form.exact_score_points} onChange={(e) => setForm(f => ({ ...f, exact_score_points: +e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Acertou vencedor (pontos)</Label>
                  <Input type="number" value={form.winner_points} onChange={(e) => setForm(f => ({ ...f, winner_points: +e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Acertou total de gols (pontos)</Label>
                  <Input type="number" value={form.total_goals_points} onChange={(e) => setForm(f => ({ ...f, total_goals_points: +e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Acertou empate (pontos)</Label>
                  <Input type="number" value={form.draw_points} onChange={(e) => setForm(f => ({ ...f, draw_points: +e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Critério de desempate</Label>
                <Input value={form.tiebreaker_rule} onChange={(e) => setForm(f => ({ ...f, tiebreaker_rule: e.target.value }))} />
              </div>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={saveMutation.isPending}>
                <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Salvando..." : "Salvar regras"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Scoring;
