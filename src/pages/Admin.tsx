import { Shield, Building2, Users, Calendar, Plus, Settings } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const Admin = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Company form
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companySlug, setCompanySlug] = useState("");

  // Match form
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchForm, setMatchForm] = useState({ home_team: "", away_team: "", match_datetime: "", stadium: "", city: "" });

  const { data: companies = [] } = useQuery({
    queryKey: ["admin-companies"],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: matches = [] } = useQuery({
    queryKey: ["admin-matches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("matches").select("*").order("match_datetime", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: tournaments = [] } = useQuery({
    queryKey: ["tournaments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tournaments").select("*");
      if (error) throw error;
      return data;
    },
  });

  const addCompany = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("companies").insert({ name: companyName, slug: companySlug });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-companies"] });
      setCompanyOpen(false);
      setCompanyName("");
      setCompanySlug("");
      toast({ title: "Empresa cadastrada!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const addMatch = useMutation({
    mutationFn: async () => {
      let tournamentId = tournaments[0]?.id;
      if (!tournamentId) {
        const { data, error } = await supabase.from("tournaments").insert({ name: "Copa do Mundo 2026", year: 2026, status: "upcoming" }).select().single();
        if (error) throw error;
        tournamentId = data.id;
      }
      const { error } = await supabase.from("matches").insert({
        tournament_id: tournamentId,
        home_team: matchForm.home_team,
        away_team: matchForm.away_team,
        match_datetime: matchForm.match_datetime,
        stadium: matchForm.stadium || null,
        city: matchForm.city || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-matches"] });
      queryClient.invalidateQueries({ queryKey: ["tournaments"] });
      setMatchOpen(false);
      setMatchForm({ home_team: "", away_team: "", match_datetime: "", stadium: "", city: "" });
      toast({ title: "Partida cadastrada!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Administração Global"
        description="Gerencie empresas, partidas e resultados"
        action={<Badge className="gradient-hero text-primary-foreground border-0">Admin</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Building2} label="Empresas" value={companies.length} />
        <StatCard icon={Users} label="Total de participantes" value={0} colorClass="gradient-accent" />
        <StatCard icon={Calendar} label="Partidas" value={matches.length} colorClass="gradient-gold" />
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
              <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gradient-hero text-primary-foreground border-0"><Plus className="h-4 w-4 mr-2" /> Nova empresa</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle className="font-heading">Nova empresa</DialogTitle></DialogHeader>
                  <form onSubmit={(e) => { e.preventDefault(); addCompany.mutate(); }} className="space-y-4">
                    <div className="space-y-2"><Label>Nome</Label><Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required /></div>
                    <div className="space-y-2"><Label>Slug (URL)</Label><Input value={companySlug} onChange={(e) => setCompanySlug(e.target.value)} required placeholder="minha-empresa" /></div>
                    <Button type="submit" className="w-full gradient-hero text-primary-foreground border-0" disabled={addCompany.isPending}>{addCompany.isPending ? "Salvando..." : "Cadastrar"}</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="p-0">
              {companies.length === 0 ? (
                <EmptyState icon={Building2} title="Nenhuma empresa cadastrada" description="Cadastre a primeira empresa para começar." />
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Slug</TableHead><TableHead>Status</TableHead><TableHead>Criada em</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {companies.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>{c.slug}</TableCell>
                        <TableCell><Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                        <TableCell className="text-sm">{new Date(c.created_at).toLocaleDateString("pt-BR")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="partidas">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading">Gestão de partidas</CardTitle>
              <Dialog open={matchOpen} onOpenChange={setMatchOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gradient-hero text-primary-foreground border-0"><Plus className="h-4 w-4 mr-2" /> Nova partida</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle className="font-heading">Nova partida</DialogTitle></DialogHeader>
                  <form onSubmit={(e) => { e.preventDefault(); addMatch.mutate(); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><Label>Seleção casa</Label><Input value={matchForm.home_team} onChange={(e) => setMatchForm(f => ({ ...f, home_team: e.target.value }))} required /></div>
                      <div className="space-y-2"><Label>Seleção fora</Label><Input value={matchForm.away_team} onChange={(e) => setMatchForm(f => ({ ...f, away_team: e.target.value }))} required /></div>
                    </div>
                    <div className="space-y-2"><Label>Data e hora</Label><Input type="datetime-local" value={matchForm.match_datetime} onChange={(e) => setMatchForm(f => ({ ...f, match_datetime: e.target.value }))} required /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><Label>Estádio</Label><Input value={matchForm.stadium} onChange={(e) => setMatchForm(f => ({ ...f, stadium: e.target.value }))} /></div>
                      <div className="space-y-2"><Label>Cidade</Label><Input value={matchForm.city} onChange={(e) => setMatchForm(f => ({ ...f, city: e.target.value }))} /></div>
                    </div>
                    <Button type="submit" className="w-full gradient-hero text-primary-foreground border-0" disabled={addMatch.isPending}>{addMatch.isPending ? "Salvando..." : "Cadastrar partida"}</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="p-0">
              {matches.length === 0 ? (
                <EmptyState icon={Calendar} title="Nenhuma partida cadastrada" description="Cadastre as partidas da Copa do Mundo." />
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Partida</TableHead><TableHead>Data/Hora</TableHead><TableHead>Local</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {matches.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.home_team} vs {m.away_team}</TableCell>
                        <TableCell className="text-sm">{new Date(m.match_datetime).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</TableCell>
                        <TableCell className="text-sm">{m.stadium ? `${m.stadium}, ${m.city}` : "—"}</TableCell>
                        <TableCell><Badge variant={m.status === "finished" ? "outline" : "secondary"}>{m.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resultados">
          <Card className="shadow-card">
            <CardHeader><CardTitle className="font-heading">Atualizar resultados</CardTitle></CardHeader>
            <CardContent>
              <EmptyState icon={Settings} title="Nenhum resultado para atualizar" description="Quando houver partidas finalizadas, você poderá registrar os resultados aqui." />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Admin;
