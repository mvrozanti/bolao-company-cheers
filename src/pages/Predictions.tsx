import { Target } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";

const Predictions = () => {
  const matches: any[] = []; // from DB

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Palpites"
        description="Envie seus palpites para as partidas disponíveis"
      />

      <Card className="shadow-card">
        <CardContent>
          {matches.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Nenhuma partida disponível para palpites"
              description="Quando as partidas forem cadastradas pelo administrador, elas aparecerão aqui para você enviar seus palpites."
            />
          ) : (
            <div>{/* Match list with prediction forms */}</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Predictions;
