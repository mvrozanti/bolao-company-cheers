import { Trophy, Medal } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";

const PodiumSlot = ({ position, name }: { position: number; name?: string }) => {
  const heights = ["h-32", "h-24", "h-20"];
  const colors = ["gradient-gold", "bg-muted", "bg-sport-orange"];
  const labels = ["🥇", "🥈", "🥉"];
  return (
    <div className="flex flex-col items-center">
      {name && <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-2 font-heading font-bold text-lg">{name.charAt(0)}</div>}
      <div className={`${colors[position]} ${heights[position]} w-24 rounded-t-xl flex items-end justify-center pb-3`}>
        <span className="text-2xl">{labels[position]}</span>
      </div>
      <p className="text-xs text-muted-foreground mt-2 max-w-[96px] truncate text-center">{name || "—"}</p>
    </div>
  );
};

const Ranking = () => {
  const { profile } = useAuth();

  const { data: rankings = [] } = useQuery({
    queryKey: ["rankings", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return [];
      const { data, error } = await supabase
        .from("rankings_cache")
        .select("*, participants(name)")
        .eq("company_id", profile.companyId)
        .is("round_id", null)
        .order("position", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId,
  });

  const top3 = rankings.slice(0, 3);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Ranking" description="Acompanhe a classificação dos participantes" />

      <Card className="shadow-card mb-8">
        <CardContent className="py-8">
          <div className="flex items-end justify-center gap-4">
            <PodiumSlot position={1} name={(top3[1]?.participants as any)?.name} />
            <PodiumSlot position={0} name={(top3[0]?.participants as any)?.name} />
            <PodiumSlot position={2} name={(top3[2]?.participants as any)?.name} />
          </div>
          {rankings.length === 0 && (
            <p className="text-center text-muted-foreground text-sm mt-6">
              O pódio será preenchido quando os primeiros resultados forem apurados.
            </p>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="geral">
        <TabsList className="mb-6">
          <TabsTrigger value="geral">Ranking Geral</TabsTrigger>
          <TabsTrigger value="rodada">Ranking da Rodada</TabsTrigger>
        </TabsList>
        <TabsContent value="geral">
          <Card className="shadow-card">
            <CardContent className="p-0">
              {rankings.length === 0 ? (
                <EmptyState icon={Trophy} title="Ranking geral indisponível" description="O ranking será calculado automaticamente quando houver palpites e resultados registrados." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">#</TableHead>
                      <TableHead>Participante</TableHead>
                      <TableHead>Pontos</TableHead>
                      <TableHead>Placares exatos</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rankings.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-bold">{r.position}º</TableCell>
                        <TableCell className="font-medium">{(r.participants as any)?.name}</TableCell>
                        <TableCell>{r.total_points}</TableCell>
                        <TableCell>{r.exact_scores}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="rodada">
          <Card className="shadow-card">
            <CardContent>
              <EmptyState icon={Medal} title="Ranking da rodada indisponível" description="Nenhuma rodada foi finalizada ainda." />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Ranking;
