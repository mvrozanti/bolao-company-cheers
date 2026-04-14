import { Users, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";

const Participants = () => {
  const participants: any[] = []; // from DB

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Participantes"
        description="Gerencie os participantes do bolão da sua empresa"
        action={
          <Button className="gradient-hero text-primary-foreground border-0">
            <Plus className="h-4 w-4 mr-2" /> Adicionar participante
          </Button>
        }
      />

      <Card className="shadow-card">
        <CardContent className="p-0">
          {participants.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum participante cadastrado"
              description="Adicione participantes para que possam enviar seus palpites no bolão."
              action={
                <Button className="gradient-hero text-primary-foreground border-0">
                  <Plus className="h-4 w-4 mr-2" /> Cadastrar primeiro participante
                </Button>
              }
            />
          ) : (
            <div>{/* Table goes here */}</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Participants;
