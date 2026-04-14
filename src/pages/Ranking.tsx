import { Trophy, Medal } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PodiumSlot = ({ position, empty }: { position: number; empty: boolean }) => {
  const heights = ["h-32", "h-24", "h-20"];
  const colors = ["gradient-gold", "bg-muted", "bg-sport-orange"];
  const labels = ["🥇", "🥈", "🥉"];
  return (
    <div className="flex flex-col items-center">
      {!empty && <div className="w-16 h-16 rounded-full bg-muted mb-2" />}
      <div className={`${colors[position]} ${heights[position]} w-24 rounded-t-xl flex items-end justify-center pb-3`}>
        <span className="text-2xl">{labels[position]}</span>
      </div>
      {empty && <p className="text-xs text-muted-foreground mt-2">—</p>}
    </div>
  );
};

const Ranking = () => {
  const rankings: any[] = []; // from DB

  return (
    <div className="animate-fade-in">
      <PageHeader title="Ranking" description="Acompanhe a classificação dos participantes" />

      {/* Podium */}
      <Card className="shadow-card mb-8">
        <CardContent className="py-8">
          <div className="flex items-end justify-center gap-4">
            <PodiumSlot position={1} empty={rankings.length < 2} />
            <PodiumSlot position={0} empty={rankings.length < 1} />
            <PodiumSlot position={2} empty={rankings.length < 3} />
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
            <CardContent>
              <EmptyState
                icon={Trophy}
                title="Ranking geral indisponível"
                description="O ranking será calculado automaticamente quando houver palpites e resultados registrados."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rodada">
          <Card className="shadow-card">
            <CardContent>
              <EmptyState
                icon={Medal}
                title="Ranking da rodada indisponível"
                description="Nenhuma rodada foi finalizada ainda. O ranking aparecerá quando os resultados forem registrados."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Ranking;
