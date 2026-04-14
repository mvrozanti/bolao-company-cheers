import { useState } from "react";
import {
  Users, Plus, Search, UserCheck, UserX, Edit, ToggleLeft, ToggleRight,
  FileSpreadsheet, AlertCircle,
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
import { toast } from "sonner";

interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  department: string | null;
  active: boolean;
  created_at: string;
}

const Participants = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  // UI state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // Form state
  const [form, setForm] = useState({ name: "", email: "", department: "" });
  const resetForm = () => {
    setForm({ name: "", email: "", department: "" });
    setEditingId(null);
  };

  // ── Queries ──────────────────────────────────────────────

  const { data: participants = [], isLoading } = useQuery({
    queryKey: ["participants", profile.companyId],
    queryFn: async () => {
      if (!profile.companyId) return [];
      const { data, error } = await supabase
        .from("participants")
        .select("*")
        .eq("company_id", profile.companyId)
        .order("name", { ascending: true });
      if (error) throw error;
      return data as ParticipantRow[];
    },
    enabled: !!profile.companyId,
  });

  // ── Derived data ─────────────────────────────────────────

  const activeCount = participants.filter((p) => p.active).length;
  const inactiveCount = participants.filter((p) => !p.active).length;

  const filtered = participants.filter((p) => {
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && p.active) ||
      (statusFilter === "inactive" && !p.active);
    return matchesSearch && matchesStatus;
  });

  // ── Mutations ────────────────────────────────────────────

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmed = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        department: form.department.trim() || null,
      };

      if (!trimmed.name || !trimmed.email) throw new Error("Nome e e-mail são obrigatórios.");

      if (editingId) {
        const { error } = await supabase
          .from("participants")
          .update(trimmed)
          .eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("participants").insert({
          company_id: profile.companyId!,
          ...trimmed,
        });
        if (error) {
          if (error.code === "23505") throw new Error("Já existe um participante com este e-mail nesta empresa.");
          throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      setDialogOpen(false);
      resetForm();
      toast.success(editingId ? "Participante atualizado!" : "Participante cadastrado!");
    },
    onError: (err: any) => toast.error(err.message || "Erro ao salvar participante."),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase
        .from("participants")
        .update({ active: !active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["participants"] });
      toast.success(vars.active ? "Participante inativado." : "Participante reativado.");
    },
    onError: () => toast.error("Erro ao alterar status."),
  });

  // ── Handlers ─────────────────────────────────────────────

  const openNew = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (p: ParticipantRow) => {
    setEditingId(p.id);
    setForm({ name: p.name, email: p.email, department: p.department || "" });
    setDialogOpen(true);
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
          <div className="flex gap-2">
            <Button variant="outline" disabled className="gap-2 text-muted-foreground">
              <FileSpreadsheet className="h-4 w-4" />
              <span className="hidden sm:inline">Importar planilha</span>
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
        <StatCard icon={Users} label="Total" value={participants.length} />
        <StatCard icon={UserCheck} label="Ativos" value={activeCount} colorClass="bg-sport-green" />
        <StatCard icon={UserX} label="Inativos" value={inactiveCount} colorClass="bg-muted" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou e-mail..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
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
          ) : filtered.length === 0 && participants.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum participante cadastrado"
              description="Adicione os colaboradores que participarão do bolão da sua empresa."
              action={
                <Button onClick={openNew} className="gradient-hero text-primary-foreground border-0 gap-2">
                  <Plus className="h-4 w-4" /> Cadastrar primeiro participante
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nenhum resultado encontrado"
              description="Tente ajustar o filtro ou o termo de busca."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead className="hidden md:table-cell">Setor/Cargo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id} className={!p.active ? "opacity-60" : ""}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-sm">{p.email}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {p.department || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={p.active ? "default" : "secondary"}
                          className={p.active ? "bg-sport-green text-primary-foreground" : ""}
                        >
                          {p.active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(p)}
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleMutation.mutate({ id: p.id, active: p.active })}
                            title={p.active ? "Inativar" : "Ativar"}
                          >
                            {p.active ? (
                              <ToggleRight className="h-4 w-4 text-sport-green" />
                            ) : (
                              <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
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

      {/* Dialog – Create / Edit */}
      <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingId ? "Editar participante" : "Novo participante"}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="p-name">Nome *</Label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nome completo"
                required
                maxLength={120}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="p-email">E-mail *</Label>
              <Input
                id="p-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="participante@empresa.com"
                required
                maxLength={255}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="p-dept">Setor / Cargo <span className="text-muted-foreground">(opcional)</span></Label>
              <Input
                id="p-dept"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                placeholder="Ex: Marketing, Analista"
                maxLength={100}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => { setDialogOpen(false); resetForm(); }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="gradient-hero text-primary-foreground border-0"
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending
                  ? "Salvando..."
                  : editingId
                  ? "Salvar alterações"
                  : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Participants;
