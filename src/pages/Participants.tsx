import { useState } from "react";
import {
  Users, Plus, Search, UserCheck, UserX, Edit, ToggleLeft, ToggleRight,
  FileSpreadsheet, AlertCircle, Eye, EyeOff, Copy, RefreshCw, Download, Upload,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import StatCard from "@/components/StatCard";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableHeader, TableRow, TableHead, TableBody, TableCell,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  department: string | null;
  active: boolean;
  created_at: string;
  initial_password: string | null;
  user_id: string | null;
}

const PAGE_SIZE = 50;

const Participants = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [form, setForm] = useState({ name: "", email: "", department: "", password: "", autoPassword: true });
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [page, setPage] = useState(0);

  // Debounce search
  const searchTimerRef = useState<ReturnType<typeof setTimeout> | null>(null);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (searchTimerRef[0]) clearTimeout(searchTimerRef[0]);
    searchTimerRef[0] = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(0);
    }, 300);
  };

  const resetForm = () => {
    setForm({ name: "", email: "", department: "", password: "", autoPassword: true });
    setEditingId(null);
  };

  // ── Counts query (lightweight) ──────────────────────────
  const { data: counts = { total: 0, active: 0, inactive: 0 } } = useQuery({
    queryKey: ["participants-counts", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return { total: 0, active: 0, inactive: 0 };
      const [totalRes, activeRes] = await Promise.all([
        supabase.from("participants").select("*", { count: "exact", head: true }).eq("company_id", profile.companyId),
        supabase.from("participants").select("*", { count: "exact", head: true }).eq("company_id", profile.companyId).eq("active", true),
      ]);
      const total = totalRes.count || 0;
      const active = activeRes.count || 0;
      return { total, active, inactive: total - active };
    },
    enabled: !!profile.companyId,
  });

  // ── Paginated query ─────────────────────────────────────
  const { data: participantsPage, isLoading } = useQuery({
    queryKey: ["participants", profile.companyId, debouncedSearch, statusFilter, page],
    queryFn: async () => {
      if (!profile.companyId) return { data: [] as ParticipantRow[], count: 0 };
      let query = supabase
        .from("participants")
        .select("*", { count: "exact" })
        .eq("company_id", profile.companyId)
        .order("name", { ascending: true })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (statusFilter === "active") query = query.eq("active", true);
      if (statusFilter === "inactive") query = query.eq("active", false);
      if (debouncedSearch) {
        query = query.or(`name.ilike.%${debouncedSearch}%,email.ilike.%${debouncedSearch}%`);
      }

      const { data, error, count } = await query;
      if (error) throw error;
      return { data: (data || []) as ParticipantRow[], count: count || 0 };
    },
    enabled: !!profile.companyId,
  });

  const participants = participantsPage?.data || [];
  const totalFiltered = participantsPage?.count || 0;
  const totalPages = Math.ceil(totalFiltered / PAGE_SIZE);
  const activeCount = counts.active;
  const inactiveCount = counts.inactive;

  // ── Mutations ────────────────────────────────────────────

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingId) {
        // Edit mode – just update name/email/department directly
        const trimmed = {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          department: form.department.trim() || null,
        };
        if (!trimmed.name || !trimmed.email) throw new Error("Nome e e-mail são obrigatórios.");
        const { error } = await supabase.from("participants").update(trimmed).eq("id", editingId);
        if (error) throw error;
        return;
      }

      // Create mode – use edge function
      const { data, error } = await supabase.functions.invoke("manage-participants", {
        body: {
          action: "create",
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department.trim() || null,
          password: form.autoPassword ? null : form.password.trim(),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      setDialogOpen(false);
      resetForm();
      toast.success(editingId ? "Participante atualizado!" : "Participante cadastrado com credenciais!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao salvar participante."),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { data, error } = await supabase.functions.invoke("manage-participants", {
        body: { action: "toggle-active", participantId: id, active: !active },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      queryClient.invalidateQueries({ queryKey: ["participants-counts"] });
      toast.success(vars.active ? "Participante inativado." : "Participante reativado.");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao alterar status."),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async (participantId: string) => {
      const { data, error } = await supabase.functions.invoke("manage-participants", {
        body: { action: "reset-password", participantId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      toast.success("Senha redefinida com sucesso!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao redefinir senha."),
  });

  const deleteMutation = useMutation({
    mutationFn: async (participantId: string) => {
      const { data, error } = await supabase.functions.invoke("manage-participants", {
        body: { action: "delete", participantId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      toast.success("Participante excluído com sucesso!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao excluir participante."),
  });

  // ── Handlers ─────────────────────────────────────────────

  const openNew = () => { resetForm(); setDialogOpen(true); };
  const openEdit = (p: ParticipantRow) => {
    setEditingId(p.id);
    setForm({ name: p.name, email: p.email, department: p.department || "", password: "", autoPassword: true });
    setDialogOpen(true);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado!");
  };

  // ── Template download ────────────────────────────────────

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["nome", "email", "setor_cargo", "senha"],
      ["João Silva", "joao@empresa.com", "Marketing", ""],
      ["Maria Santos", "maria@empresa.com", "RH", "minhasenha123"],
    ]);
    ws["!cols"] = [{ wch: 25 }, { wch: 30 }, { wch: 20 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Participantes");

    // Instructions sheet
    const wsInstr = XLSX.utils.aoa_to_sheet([
      ["Instruções para importação"],
      [""],
      ["Coluna", "Obrigatório", "Descrição"],
      ["nome", "Sim", "Nome completo do participante"],
      ["email", "Sim", "E-mail do participante (será usado para login)"],
      ["setor_cargo", "Não", "Setor ou cargo do participante"],
      ["senha", "Não", "Senha inicial. Se vazio, será gerada automaticamente"],
    ]);
    wsInstr["!cols"] = [{ wch: 15 }, { wch: 12 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, wsInstr, "Instruções");

    XLSX.writeFile(wb, "modelo_participantes.xlsx");
    toast.success("Modelo baixado!");
  };

  // ── Import ───────────────────────────────────────────────

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    setImportResults(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const wb = XLSX.read(arrayBuffer);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(ws);

      if (rows.length === 0) {
        toast.error("A planilha está vazia.");
        setImportLoading(false);
        return;
      }

      const mapped = rows.map((r) => ({
        name: r.nome || r.name || r.Nome || "",
        email: r.email || r.Email || r["e-mail"] || "",
        department: r.setor_cargo || r.setor || r.cargo || r.department || "",
        password: r.senha || r.password || "",
      }));

      const { data, error } = await supabase.functions.invoke("manage-participants", {
        body: { action: "import", participants: mapped },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setImportResults(data);
      setImportDialogOpen(true);
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      toast.success(`Importação concluída: ${data.imported} de ${data.total}`);
    } catch (err: any) {
      toast.error(err.message || "Erro ao importar planilha.");
    } finally {
      setImportLoading(false);
      e.target.value = "";
    }
  };

  // ── Export ───────────────────────────────────────────────

  const exportParticipants = async () => {
    if (!profile.companyId) {
      toast.error("Empresa não identificada.");
      return;
    }

    // Fetch ALL participants directly from DB (ignores pagination/filters)
    const { data: allParticipants, error } = await supabase
      .from("participants")
      .select("id, name, email, department, initial_password, active, created_at")
      .eq("company_id", profile.companyId)
      .order("name", { ascending: true });

    if (error) {
      console.error("[export] erro ao buscar participantes:", error);
      toast.error("Erro ao buscar participantes para exportar.");
      return;
    }

    console.log(`[export] ${allParticipants?.length || 0} participantes encontrados para empresa ${profile.companyId}`);

    if (!allParticipants || allParticipants.length === 0) {
      toast.error("Nenhum participante para exportar.");
      return;
    }

    // Identify participants without stored password and reset them so RH can deliver credentials
    const missingPwd = allParticipants.filter((p) => !p.initial_password);
    if (missingPwd.length > 0) {
      toast.info(`Gerando senha para ${missingPwd.length} participante(s) sem senha registrada...`);
      const resetResults = await Promise.all(
        missingPwd.map((p) =>
          supabase.functions.invoke("manage-participants", {
            body: { action: "reset-password", participantId: p.id },
          })
        )
      );
      // Apply new passwords back to local list
      resetResults.forEach((res, idx) => {
        const newPwd = (res.data as any)?.password;
        if (newPwd) missingPwd[idx].initial_password = newPwd;
      });
      queryClient.invalidateQueries({ queryKey: ["participants"] });
    }

    const exportData = allParticipants.map((p) => ({
      nome: p.name,
      email: p.email,
      setor_cargo: p.department || "",
      senha: p.initial_password || "",
      status: p.active ? "Ativo" : "Inativo",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData, {
      header: ["nome", "email", "setor_cargo", "senha", "status"],
    });
    ws["!cols"] = [{ wch: 28 }, { wch: 32 }, { wch: 22 }, { wch: 20 }, { wch: 10 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Participantes");

    const safeCompany = (profile.companyName || "empresa")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const filename = `participantes-empresa-${safeCompany}.xlsx`;

    XLSX.writeFile(wb, filename);
    toast.success(`Exportação concluída: ${allParticipants.length} participante(s).`);
  };

  // ── Guards ───────────────────────────────────────────────

  if (!profile.companyId && profile.role !== "admin_global") {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Participantes" />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Sua conta não está vinculada a nenhuma empresa. Entre em contato com o administrador.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // ── Render ───────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Participantes"
        description="Gerencie os participantes do bolão da sua empresa"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={downloadTemplate} className="gap-2">
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Baixar modelo</span>
            </Button>
            <Button variant="outline" onClick={exportParticipants} className="gap-2" disabled={counts.total === 0}>
              <FileSpreadsheet className="h-4 w-4" />
              <span className="hidden sm:inline">Exportar</span>
            </Button>
            <Button variant="outline" className="gap-2 relative" disabled={importLoading}>
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">{importLoading ? "Importando..." : "Importar"}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleImportFile}
                disabled={importLoading}
              />
            </Button>
            <Button onClick={openNew} className="gradient-hero text-primary-foreground border-0 gap-2">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Adicionar</span>
            </Button>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} label="Total" value={counts.total} />
        <StatCard icon={UserCheck} label="Ativos" value={activeCount} colorClass="bg-sport-green" />
        <StatCard icon={UserX} label="Inativos" value={inactiveCount} colorClass="bg-muted" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome ou e-mail..." className="pl-9" value={search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as any); setPage(0); }}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Ativos</SelectItem>
            <SelectItem value="inactive">Inativos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="shadow-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : participants.length === 0 && counts.total === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum participante cadastrado"
              description="Adicione os colaboradores que participarão do bolão da sua empresa."
              action={
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button onClick={openNew} className="gradient-hero text-primary-foreground border-0 gap-2">
                    <Plus className="h-4 w-4" /> Cadastrar participante
                  </Button>
                  <Button variant="outline" className="gap-2 relative">
                    <Upload className="h-4 w-4" /> Importar planilha
                    <input type="file" accept=".xlsx,.xls,.csv" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImportFile} />
                  </Button>
                </div>
              }
            />
          ) : participants.length === 0 ? (
            <EmptyState icon={Search} title="Nenhum resultado encontrado" description="Tente ajustar o filtro ou o termo de busca." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead className="hidden md:table-cell">Setor/Cargo</TableHead>
                    <TableHead>Senha Inicial</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participants.map((p) => (
                    <TableRow key={p.id} className={!p.active ? "opacity-60" : ""}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-sm">{p.email}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {p.department || "—"}
                      </TableCell>
                      <TableCell>
                        {p.initial_password ? (
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-mono">
                              {visiblePasswords.has(p.id) ? p.initial_password : "••••••••"}
                            </span>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => togglePasswordVisibility(p.id)}>
                              {visiblePasswords.has(p.id) ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(p.initial_password!)} title="Copiar">
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.active ? "default" : "secondary"} className={p.active ? "bg-sport-green text-primary-foreground" : ""}>
                          {p.active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(p)} title="Editar">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            onClick={() => resetPasswordMutation.mutate(p.id)}
                            title="Redefinir senha"
                            disabled={resetPasswordMutation.isPending}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            onClick={() => toggleMutation.mutate({ id: p.id, active: p.active })}
                            title={p.active ? "Inativar" : "Ativar"}
                          >
                            {p.active ? <ToggleRight className="h-4 w-4 text-sport-green" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" title="Excluir" className="text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir participante</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir <strong>{p.name}</strong>? Todos os palpites e dados associados serão removidos. Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteMutation.mutate(p.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            Mostrando {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalFiltered)} de {totalFiltered}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Anterior</Button>
            <span className="text-sm text-muted-foreground">Página {page + 1} de {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Próxima</Button>
          </div>
        </div>
      )}

      {/* Dialog – Create / Edit */}
      <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingId ? "Editar participante" : "Novo participante"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="p-name">Nome *</Label>
              <Input id="p-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome completo" required maxLength={120} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="p-email">E-mail *</Label>
              <Input id="p-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="participante@empresa.com" required maxLength={255} disabled={!!editingId} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="p-dept">Setor / Cargo <span className="text-muted-foreground">(opcional)</span></Label>
              <Input id="p-dept" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} placeholder="Ex: Marketing, Analista" maxLength={100} />
            </div>

            {!editingId && (
              <>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="auto-pwd"
                    checked={form.autoPassword}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, autoPassword: !!v, password: "" }))}
                  />
                  <Label htmlFor="auto-pwd" className="cursor-pointer">Gerar senha automaticamente</Label>
                </div>

                {!form.autoPassword && (
                  <div className="space-y-2">
                    <Label htmlFor="p-pwd">Senha inicial *</Label>
                    <Input id="p-pwd" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Mínimo 6 caracteres" required minLength={6} maxLength={72} />
                  </div>
                )}
              </>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancelar</Button>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Salvando..." : editingId ? "Salvar alterações" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Import Results Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">Resultado da Importação</DialogTitle>
          </DialogHeader>

          {importResults && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-lg bg-muted">
                  <div className="text-2xl font-bold">{importResults.total}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-sport-green/10">
                  <div className="text-2xl font-bold text-sport-green">{importResults.imported}</div>
                  <div className="text-xs text-muted-foreground">Importados</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-destructive/10">
                  <div className="text-2xl font-bold text-destructive">{importResults.errors}</div>
                  <div className="text-xs text-muted-foreground">Erros</div>
                </div>
              </div>

              {importResults.results?.filter((r: any) => !r.success).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Erros encontrados:</h4>
                  {importResults.results.filter((r: any) => !r.success).map((r: any, i: number) => (
                    <Alert key={i} variant="destructive" className="py-2">
                      <AlertDescription className="text-xs">
                        <strong>{r.name || r.email || `Linha ${i + 1}`}</strong>: {r.error}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}

              <DialogFooter>
                <Button onClick={() => setImportDialogOpen(false)}>Fechar</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Participants;
