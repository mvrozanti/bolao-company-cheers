import { Shield, Building2, Users, Calendar, Plus } from "lucide-react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import AdminMatchesManager from "@/components/AdminMatchesManager";
import { toast } from "sonner";

const Admin = () => {
  const queryClient = useQueryClient();

  // Company form
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companySlug, setCompanySlug] = useState("");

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
      const { data, error } = await supabase.from("matches").select("*");
      if (error) throw error;
      return data;
    },
  });

  const addCompany = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("companies").insert({
        name: companyName.trim(),
        slug: companySlug.trim().toLowerCase(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-companies"] });
      setCompanyOpen(false);
      setCompanyName("");
      setCompanySlug("");
      toast.success("Empresa cadastrada!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Administração Global"
        description="Gerencie empresas, partidas e resultados do sistema"
        action={<Badge className="gradient-hero text-primary-foreground border-0">Admin</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard icon={Building2} label="Empresas" value={companies.length} />
        <StatCard icon={Calendar} label="Partidas" value={matches.length} colorClass="gradient-gold" />
        <StatCard icon={Shield} label="Status" value="Ativo" colorClass="bg-sport-green" />
      </div>

      <Tabs defaultValue="partidas">
        <TabsList className="mb-6">
          <TabsTrigger value="partidas">Partidas & Rodadas</TabsTrigger>
          <TabsTrigger value="empresas">Empresas</TabsTrigger>
        </TabsList>

        <TabsContent value="partidas">
          <AdminMatchesManager />
        </TabsContent>

        <TabsContent value="empresas">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading">Empresas cadastradas</CardTitle>
              <Button size="sm" className="gradient-hero text-primary-foreground border-0 gap-1" onClick={() => setCompanyOpen(true)}>
                <Plus className="h-4 w-4" /> Nova empresa
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {companies.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="Nenhuma empresa cadastrada"
                  description="Cadastre a primeira empresa para começar."
                  action={
                    <Button onClick={() => setCompanyOpen(true)} className="gradient-hero text-primary-foreground border-0 gap-1">
                      <Plus className="h-4 w-4" /> Cadastrar empresa
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Slug</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Criada em</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {companies.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium">{c.name}</TableCell>
                          <TableCell className="text-sm font-mono">{c.slug}</TableCell>
                          <TableCell><Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                          <TableCell className="text-sm">{new Date(c.created_at).toLocaleDateString("pt-BR")}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Company Dialog */}
          <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle className="font-heading">Nova empresa</DialogTitle></DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); addCompany.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome *</Label>
                  <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required maxLength={120} />
                </div>
                <div className="space-y-2">
                  <Label>Slug (URL) *</Label>
                  <Input value={companySlug} onChange={(e) => setCompanySlug(e.target.value)} required placeholder="minha-empresa" maxLength={60} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setCompanyOpen(false)}>Cancelar</Button>
                  <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={addCompany.isPending}>
                    {addCompany.isPending ? "Salvando..." : "Cadastrar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Admin;
