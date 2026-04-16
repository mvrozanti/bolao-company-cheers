import { Shield, Building2, Users, Calendar, Plus, Copy, Eye, EyeOff, Trash2, RefreshCw, UserCog } from "lucide-react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import AdminMatchesManager from "@/components/AdminMatchesManager";
import { toast } from "sonner";

const Admin = () => {
  const queryClient = useQueryClient();

  // Company form
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [companyStatus, setCompanyStatus] = useState("active");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");

  // Result dialog
  const [resultOpen, setResultOpen] = useState(false);
  const [resultData, setResultData] = useState<{ message: string; tempPassword: string | null; userCreated: boolean } | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Admin details dialog
  const [adminDetailCompanyId, setAdminDetailCompanyId] = useState<string | null>(null);
  const [showAdminPasswords, setShowAdminPasswords] = useState<Record<string, boolean>>({});

  const { data: companies = [] } = useQuery({
    queryKey: ["admin-companies"],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: companyAdmins = [] } = useQuery({
    queryKey: ["admin-company-admins"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("company_users")
        .select("id, company_id, name, email, role, initial_password")
        .eq("role", "admin_company");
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

  const resetForm = () => {
    setCompanyName("");
    setCompanySlug("");
    setCompanyStatus("active");
    setAdminName("");
    setAdminEmail("");
  };

  // Delete company
  const [deleteCompany, setDeleteCompany] = useState<{ id: string; name: string } | null>(null);

  const removeCompany = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("company_branding").delete().eq("company_id", id);
      await supabase.from("scoring_rules").delete().eq("company_id", id);
      await supabase.from("rankings_cache").delete().eq("company_id", id);
      await supabase.from("predictions").delete().eq("company_id", id);
      await supabase.from("participants").delete().eq("company_id", id);
      await supabase.from("company_users").delete().eq("company_id", id);
      await supabase.from("audit_logs").delete().eq("company_id", id);
      const { error } = await supabase.from("companies").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-companies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-company-admins"] });
      toast.success("Empresa excluída!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addCompany = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("create-company-with-admin", {
        body: {
          companyName: companyName.trim(),
          companySlug: companySlug.trim().toLowerCase(),
          companyStatus,
          adminName: adminName.trim(),
          adminEmail: adminEmail.trim().toLowerCase(),
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin-companies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-company-admins"] });
      setCompanyOpen(false);
      resetForm();
      setResultData({
        message: data.message,
        tempPassword: data.tempPassword,
        userCreated: data.userCreated,
      });
      setResultOpen(true);
      toast.success("Empresa criada com sucesso. Admin vinculado.");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const resetAdminPassword = useMutation({
    mutationFn: async (companyUserId: string) => {
      const { data, error } = await supabase.functions.invoke("reset-company-admin-password", {
        body: { companyUserId },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-company-admins"] });
      toast.success("Senha resetada com sucesso!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const [resetConfirm, setResetConfirm] = useState<{ id: string; name: string } | null>(null);

  const handleSlugGenerate = (name: string) => {
    setCompanyName(name);
    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setCompanySlug(slug);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado!");
  };

  const getAdminForCompany = (companyId: string) => {
    return companyAdmins.find((a) => a.company_id === companyId);
  };

  const toggleAdminPassword = (cuId: string) => {
    setShowAdminPasswords((prev) => ({ ...prev, [cuId]: !prev[cuId] }));
  };

  const selectedCompanyAdmin = adminDetailCompanyId ? getAdminForCompany(adminDetailCompanyId) : null;
  const selectedCompany = adminDetailCompanyId ? companies.find((c) => c.id === adminDetailCompanyId) : null;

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
                        <TableHead>Admin</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Criada em</TableHead>
                        <TableHead className="text-right w-24">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {companies.map((c) => {
                        const admin = getAdminForCompany(c.id);
                        return (
                          <TableRow key={c.id}>
                            <TableCell className="font-medium">{c.name}</TableCell>
                            <TableCell className="text-sm font-mono">{c.slug}</TableCell>
                            <TableCell className="text-sm">
                              {admin ? (
                                <span className="text-muted-foreground">{admin.name}</span>
                              ) : (
                                <span className="text-muted-foreground/50 italic">—</span>
                              )}
                            </TableCell>
                            <TableCell><Badge variant={c.status === "active" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                            <TableCell className="text-sm">{new Date(c.created_at).toLocaleDateString("pt-BR")}</TableCell>
                            <TableCell className="text-right flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Ver credenciais do admin"
                                onClick={() => setAdminDetailCompanyId(c.id)}
                              >
                                <UserCog className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteCompany({ id: c.id, name: c.name })}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Admin Credentials Detail Dialog */}
          <Dialog open={!!adminDetailCompanyId} onOpenChange={(open) => !open && setAdminDetailCompanyId(null)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-heading flex items-center gap-2">
                  <UserCog className="h-5 w-5" />
                  Credenciais do Admin — {selectedCompany?.name}
                </DialogTitle>
                <DialogDescription>Dados de acesso do administrador da empresa.</DialogDescription>
              </DialogHeader>
              {selectedCompanyAdmin ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Nome</Label>
                    <p className="text-sm font-medium">{selectedCompanyAdmin.name}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-mono">{selectedCompanyAdmin.email}</p>
                      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyToClipboard(selectedCompanyAdmin.email)}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Senha</Label>
                    {selectedCompanyAdmin.initial_password ? (
                      <div className="flex items-center gap-2">
                        <code className="flex-1 rounded bg-muted px-3 py-2 text-sm font-mono border">
                          {showAdminPasswords[selectedCompanyAdmin.id] ? selectedCompanyAdmin.initial_password : "••••••••••••"}
                        </code>
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => toggleAdminPassword(selectedCompanyAdmin.id)}>
                          {showAdminPasswords[selectedCompanyAdmin.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => copyToClipboard(selectedCompanyAdmin.initial_password!)}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">Senha não armazenada (usuário já existia)</p>
                    )}
                  </div>
                  <div className="pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      disabled={resetAdminPassword.isPending}
                      onClick={() => setResetConfirm({ id: selectedCompanyAdmin.id, name: selectedCompanyAdmin.name })}
                    >
                      <RefreshCw className={`h-4 w-4 ${resetAdminPassword.isPending ? "animate-spin" : ""}`} />
                      {resetAdminPassword.isPending ? "Resetando..." : "Resetar senha"}
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">Gera uma nova senha automática e atualiza no sistema de autenticação.</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic py-4">Nenhum administrador vinculado a esta empresa.</p>
              )}
              <DialogFooter>
                <Button onClick={() => setAdminDetailCompanyId(null)}>Fechar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Company + Admin Dialog */}
          <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-heading">Nova empresa + Admin</DialogTitle>
                <DialogDescription>Preencha os dados da empresa e do administrador responsável.</DialogDescription>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); addCompany.mutate(); }} className="space-y-5">
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Dados da empresa</p>
                  <div className="space-y-2">
                    <Label>Nome da empresa *</Label>
                    <Input value={companyName} onChange={(e) => handleSlugGenerate(e.target.value)} required maxLength={120} placeholder="Ex: Empresa ABC" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Slug (URL) *</Label>
                      <Input value={companySlug} onChange={(e) => setCompanySlug(e.target.value)} required placeholder="empresa-abc" maxLength={60} className="font-mono text-sm" />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={companyStatus} onValueChange={setCompanyStatus}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Ativo</SelectItem>
                          <SelectItem value="inactive">Inativo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t pt-4">
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Administrador da empresa</p>
                  <div className="space-y-2">
                    <Label>Nome do administrador *</Label>
                    <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} required maxLength={120} placeholder="Ex: João Silva" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email do administrador *</Label>
                    <Input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required maxLength={120} placeholder="admin@empresa.com" />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => { setCompanyOpen(false); resetForm(); }}>Cancelar</Button>
                  <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={addCompany.isPending}>
                    {addCompany.isPending ? "Criando..." : "Criar empresa + admin"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Result Dialog */}
          <Dialog open={resultOpen} onOpenChange={setResultOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-heading text-sport-green">✅ Empresa criada!</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{resultData?.message}</p>
                {resultData?.userCreated && resultData?.tempPassword && (
                  <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
                    <p className="text-sm font-medium">Senha temporária do admin:</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 rounded bg-background px-3 py-2 text-sm font-mono border">
                        {showPassword ? resultData.tempPassword : "••••••••••••"}
                      </code>
                      <Button type="button" size="icon" variant="ghost" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button type="button" size="icon" variant="ghost" onClick={() => copyToClipboard(resultData.tempPassword!)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-destructive">⚠️ Anote esta senha. Ela não será exibida novamente.</p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button onClick={() => { setResultOpen(false); setResultData(null); setShowPassword(false); }}>Fechar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>

      {/* Delete Company Confirmation */}
      <AlertDialog open={!!deleteCompany} onOpenChange={(open) => !open && setDeleteCompany(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteCompany?.name}</strong>? Todos os dados relacionados (participantes, palpites, rankings) serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (deleteCompany) { removeCompany.mutate(deleteCompany.id); setDeleteCompany(null); } }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Password Confirmation */}
      <AlertDialog open={!!resetConfirm} onOpenChange={(open) => !open && setResetConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Resetar senha do admin</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja gerar uma nova senha para <strong>{resetConfirm?.name}</strong>? A senha anterior será substituída.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (resetConfirm) {
                  resetAdminPassword.mutate(resetConfirm.id);
                  setResetConfirm(null);
                }
              }}
            >
              Resetar senha
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Admin;
