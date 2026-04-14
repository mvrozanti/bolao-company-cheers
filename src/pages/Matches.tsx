import { Calendar } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

const Matches = () => {
  const matches: any[] = []; // from DB

  return (
    <div className="animate-fade-in">
      <PageHeader title="Tabela da Copa" description="Acompanhe todas as partidas e resultados" />

      <Tabs defaultValue="todas">
        <TabsList className="mb-6">
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="fase-grupos">Fase de Grupos</TabsTrigger>
          <TabsTrigger value="eliminatorias">Eliminatórias</TabsTrigger>
        </TabsList>

        <TabsContent value="todas">
          <Card className="shadow-card">
            <CardContent>
              {matches.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="Nenhuma partida cadastrada ainda"
                  description="As partidas serão cadastradas pelo administrador global. Quando disponíveis, aparecerão organizadas por fase e rodada."
                />
              ) : (
                <div>{/* Matches table */}</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fase-grupos">
          <Card className="shadow-card">
            <CardContent>
              <EmptyState
                icon={Calendar}
                title="Nenhuma partida da fase de grupos"
                description="As partidas da fase de grupos ainda não foram cadastradas."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="eliminatorias">
          <Card className="shadow-card">
            <CardContent>
              <EmptyState
                icon={Calendar}
                title="Nenhuma partida eliminatória"
                description="As partidas das eliminatórias ainda não foram cadastradas."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Matches;
