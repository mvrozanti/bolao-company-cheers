import { Award, Save } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const Scoring = () => {
  // from DB - null means not configured yet
  const scoringRules: any = null;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Regras de Pontuação"
        description="Configure como os pontos são calculados no bolão da sua empresa"
      />

      {scoringRules === null ? (
        <Card className="shadow-card">
          <CardContent>
            <EmptyState
              icon={Award}
              title="Nenhuma regra de pontuação definida"
              description="Configure as regras de pontuação para que os rankings possam ser calculados automaticamente."
              action={
                <Button className="gradient-hero text-primary-foreground border-0">
                  Configurar pontuação
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-heading">Configuração de Pontos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Placar exato (pontos)</Label>
                <Input type="number" placeholder="Ex: 10" />
              </div>
              <div className="space-y-2">
                <Label>Acertou vencedor (pontos)</Label>
                <Input type="number" placeholder="Ex: 5" />
              </div>
              <div className="space-y-2">
                <Label>Acertou total de gols (pontos)</Label>
                <Input type="number" placeholder="Ex: 3" />
              </div>
              <div className="space-y-2">
                <Label>Acertou empate (pontos)</Label>
                <Input type="number" placeholder="Ex: 5" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Critério de desempate</Label>
              <Input placeholder="Ex: maior número de placares exatos" />
            </div>
            <Button className="gradient-hero text-primary-foreground border-0">
              <Save className="h-4 w-4 mr-2" /> Salvar regras
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Scoring;
