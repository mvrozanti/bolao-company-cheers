import { Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  in_progress: "Em andamento",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

const MatchesTable = ({ matches }: { matches: any[] }) => {
  if (matches.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="Nenhuma partida encontrada"
        description="As partidas serão cadastradas pelo administrador global."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Partida</TableHead>
          <TableHead>Data/Hora</TableHead>
          <TableHead>Fase</TableHead>
          <TableHead>Placar</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {matches.map((m) => (
          <TableRow key={m.id}>
            <TableCell className="font-medium">
              {m.home_team} vs {m.away_team}
            </TableCell>
            <TableCell className="text-sm">
              {new Date(m.match_datetime).toLocaleDateString("pt-BR", {
                day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
              })}
            </TableCell>
            <TableCell className="text-sm">{(m.rounds as any)?.phase || "—"}</TableCell>
            <TableCell>
              {m.status === "finished"
                ? `${m.home_score} x ${m.away_score}`
                : "—"}
            </TableCell>
            <TableCell>
              <Badge variant={m.status === "finished" ? "outline" : m.status === "in_progress" ? "default" : "secondary"}>
                {statusLabels[m.status]}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

const Matches = () => {
  const { data: matches = [] } = useQuery({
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

  const groupPhase = matches.filter((m) => (m.rounds as any)?.phase?.toLowerCase().includes("grupo"));
  const knockouts = matches.filter((m) => !(m.rounds as any)?.phase?.toLowerCase().includes("grupo"));

  return (
    <div className="animate-fade-in">
      <PageHeader title="Tabela da Copa" description="Acompanhe todas as partidas e resultados" />

      <Tabs defaultValue="todas">
        <TabsList className="mb-6">
          <TabsTrigger value="todas">Todas ({matches.length})</TabsTrigger>
          <TabsTrigger value="grupos">Fase de Grupos ({groupPhase.length})</TabsTrigger>
          <TabsTrigger value="mata">Eliminatórias ({knockouts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="todas">
          <Card className="shadow-card"><CardContent className="p-0"><MatchesTable matches={matches} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="grupos">
          <Card className="shadow-card"><CardContent className="p-0"><MatchesTable matches={groupPhase} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="mata">
          <Card className="shadow-card"><CardContent className="p-0"><MatchesTable matches={knockouts} /></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Matches;
