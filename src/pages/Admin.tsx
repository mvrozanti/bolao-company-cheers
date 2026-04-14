import { Shield, Building2, Users, Calendar, Plus, Settings } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

const Admin = () => {
  const companies: any[] = []; // from DB
  const matches: any[] = []; // from DB

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Administração Global"
        description="Gerencie empresas, partidas e resultados do sistema"
        action={<Badge className="gradient-hero text-primary-foreground border-0">Admin</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Building2} label="Empresas" value={companies.length} />
        <StatCard icon={Users} label="Total de participantes" value={0} colorClass="gradient-accent" />
        <StatCard icon={Calendar} label="Partidas cadastradas" value={matches.length} colorClass="gradient-gold" />
        <StatCard icon={Shield} label="Status" value="Ativo" colorClass="bg-sport-green" />
      </div>

      <Tabs defaultValue="empresas">
        <TabsList className="mb-6">
          <TabsTrigger value="empresas">Empresas</TabsTrigger>
          <TabsTrigger value="partidas">Partidas</TabsTrigger>
          <TabsTrigger value="resultados">Resultados</TabsTrigger>
        </TabsList>

        <TabsContent value="empresas">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading">Empresas cadastradas</CardTitle>
              <Button size="sm" className="gradient-hero text-primary-foreground border-0">
                <Plus className="h-4 w-4 mr-2" /> Nova empresa
              </Button>
            </CardHeader>
            <CardContent>
              {companies.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="Nenhuma empresa cadastrada"
                  description="Cadastre a primeira empresa para começar a configurar os bolões."
                  action={
                    <Button className="gradient-hero text-primary-foreground border-0">
                      <Plus className="h-4 w-4 mr-2" /> Cadastrar empresa
                    </Button>
                  }
                />
              ) : (
                <div>{/* Companies table */}</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="partidas">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading">Gestão de partidas</CardTitle>
              <Button size="sm" className="gradient-hero text-primary-foreground border-0">
                <Plus className="h-4 w-4 mr-2" /> Nova partida
              </Button>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="Nenhuma partida cadastrada"
                  description="Cadastre as partidas da Copa do Mundo para que as empresas possam criar seus palpites."
                  action={
                    <Button className="gradient-hero text-primary-foreground border-0">
                      <Plus className="h-4 w-4 mr-2" /> Cadastrar partida
                    </Button>
                  }
                />
              ) : (
                <div>{/* Matches table */}</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resultados">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading">Atualizar resultados</CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={Settings}
                title="Nenhum resultado para atualizar"
                description="Quando houver partidas finalizadas, você poderá registrar os resultados aqui."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Admin;
