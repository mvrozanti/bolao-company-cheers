import { Users, Target, Trophy, Calendar } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Dashboard = () => {
  // These would come from DB queries
  const participantCount = 0;
  const predictionCount = 0;
  const matchCount = 0;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Dashboard" description="Visão geral do bolão da sua empresa" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users} label="Participantes" value={participantCount} />
        <StatCard icon={Target} label="Palpites enviados" value={predictionCount} colorClass="gradient-accent" />
        <StatCard icon={Calendar} label="Partidas" value={matchCount} colorClass="gradient-gold" />
        <StatCard icon={Trophy} label="Rodada atual" value="—" colorClass="bg-sport-orange" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Ranking da Rodada</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Trophy}
              title="Ranking indisponível"
              description="Nenhum palpite foi enviado ou nenhuma partida foi finalizada ainda."
            />
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Próximos Jogos</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Calendar}
              title="Nenhuma partida cadastrada"
              description="As partidas serão exibidas aqui assim que forem cadastradas pelo administrador."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
