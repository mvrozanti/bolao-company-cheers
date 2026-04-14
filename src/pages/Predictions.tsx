import { Target } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  in_progress: "Em andamento",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

const statusColors: Record<string, string> = {
  scheduled: "secondary",
  in_progress: "default",
  finished: "outline",
  cancelled: "destructive",
};

const Predictions = () => {
  const { profile } = useAuth();

  const { data: matches = [] } = useQuery({
    queryKey: ["matches-for-predictions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*, rounds(name, phase)")
        .order("match_datetime", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="animate-fade-in">
      <PageHeader title="Palpites" description="Envie seus palpites para as partidas disponíveis" />

      {matches.length === 0 ? (
        <Card className="shadow-card">
          <CardContent>
            <EmptyState
              icon={Target}
              title="Nenhuma partida disponível para palpites"
              description="Quando as partidas forem cadastradas pelo administrador, elas aparecerão aqui para você enviar seus palpites."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {matches.map((m) => {
            const locked = new Date(m.match_datetime) <= new Date();
            return (
              <Card key={m.id} className="shadow-card">
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-heading font-bold">{m.home_team}</span>
                        <span className="text-muted-foreground">vs</span>
                        <span className="font-heading font-bold">{m.away_team}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(m.match_datetime).toLocaleDateString("pt-BR", {
                          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
                        })}
                        {m.stadium && ` • ${m.stadium}`}
                      </p>
                      {(m.rounds as any)?.name && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {(m.rounds as any).phase} — {(m.rounds as any).name}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusColors[m.status] as any}>
                        {statusLabels[m.status] || m.status}
                      </Badge>
                      {locked && (
                        <Badge variant="destructive">Palpite encerrado</Badge>
                      )}
                    </div>
                  </div>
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
