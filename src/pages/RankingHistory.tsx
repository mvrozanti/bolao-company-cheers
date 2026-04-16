import { History, ChevronDown, ChevronUp, Download, Building2 } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";

const snapshotTypeLabels: Record<string, string> = {
  manual: "Manual",
  before_recalculate: "Antes do recálculo",
  before_match_result: "Antes de resultado de partida",
};

const reasonLabels: Record<string, string> = {
  recalculate: "Recálculo de ranking",
};

const formatDate = (dateStr: string) =>
  formatInTimeZone(new Date(dateStr), "America/Sao_Paulo", "dd/MM/yyyy HH:mm", { locale: ptBR });

const exportToCsv = (filename: string, headers: string[], rows: string[][]) => {
  const csvContent = [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const RankingHistory = () => {
  const { profile } = useAuth();
  const isAdmin = profile.role === "admin_global" || profile.role === "admin_company";
  const isGlobal = profile.role === "admin_global";

  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    isGlobal ? null : profile.companyId
  );
  const [expandedSnapshot, setExpandedSnapshot] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("snapshots");

  const effectiveCompanyId = isGlobal ? selectedCompanyId : profile.companyId;

  // Companies list for admin_global
  const { data: companies = [] } = useQuery({
    queryKey: ["companies-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .select("id, name")
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: isGlobal,
  });

  // Snapshots — only load when company is selected
  const { data: snapshots = [], isLoading: loadingSnapshots } = useQuery({
    queryKey: ["ranking-snapshots", effectiveCompanyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ranking_snapshots")
        .select("*, companies(name)")
        .eq("company_id", effectiveCompanyId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: isAdmin && !!effectiveCompanyId,
  });

  // Snapshot items for expanded snapshot
  const { data: snapshotItems = [] } = useQuery({
    queryKey: ["snapshot-items", expandedSnapshot],
    queryFn: async () => {
      if (!expandedSnapshot) return [];
      const { data, error } = await supabase
        .from("ranking_snapshot_items")
        .select("*, participants(name, department)")
        .eq("snapshot_id", expandedSnapshot)
        .order("position", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!expandedSnapshot,
  });

  // Points history — only load when company is selected
  const { data: pointsHistory = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["points-history", effectiveCompanyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prediction_points_history")
        .select("*, participants(name), matches(home_team, away_team)")
        .eq("company_id", effectiveCompanyId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
    enabled: isAdmin && !!effectiveCompanyId,
  });

  const handleExport = () => {
    if (activeTab === "snapshots") {
      const headers = ["Data/Hora", "Tipo", "Participantes"];
      const rows = snapshots.map((s: any) => [
        formatDate(s.created_at),
        snapshotTypeLabels[s.snapshot_type] || s.snapshot_type,
        String(s.participant_count),
      ]);
      exportToCsv("backup-ranking.csv", headers, rows);
    } else {
      const headers = ["Data/Hora", "Participante", "Partida", "Antes", "Depois", "Motivo"];
      const rows = pointsHistory.map((h: any) => [
        formatDate(h.created_at),
        (h.participants as any)?.name || "—",
        `${(h.matches as any)?.home_team} x ${(h.matches as any)?.away_team}`,
        String(h.old_points ?? "—"),
        String(h.new_points ?? "—"),
        reasonLabels[h.reason] || h.reason,
      ]);
      exportToCsv("historico-pontuacao.csv", headers, rows);
    }
  };

  if (!isAdmin) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Histórico" description="Acesso restrito" />
        <EmptyState icon={History} title="Sem permissão" description="Apenas administradores podem acessar esta área." />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Histórico de Ranking"
        description="Snapshots e alterações de pontuação"
        action={
          effectiveCompanyId ? (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Exportar histórico
            </Button>
          ) : undefined
        }
      />

      {isGlobal && (
        <div className="mb-6">
          <label className="text-sm font-medium text-muted-foreground mb-2 block">Empresa</label>
          <Select
            value={selectedCompanyId || ""}
            onValueChange={(val) => {
              setSelectedCompanyId(val);
              setExpandedSnapshot(null);
            }}
          >
            <SelectTrigger className="w-full max-w-sm">
              <SelectValue placeholder="Selecione uma empresa" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c: any) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {!effectiveCompanyId ? (
        <EmptyState
          icon={Building2}
          title="Selecione uma empresa"
          description="Escolha uma empresa acima para visualizar o histórico de ranking e pontuação."
        />
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="snapshots">Backup do Ranking</TabsTrigger>
            <TabsTrigger value="points">Histórico de Pontuação</TabsTrigger>
          </TabsList>

          <TabsContent value="snapshots">
            <Card className="shadow-card">
              <CardContent className="p-0">
                {loadingSnapshots ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  </div>
                ) : snapshots.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="Nenhum snapshot registrado"
                    description="Snapshots serão gerados automaticamente antes de recálculos ou alterações de resultado."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-10"></TableHead>
                          <TableHead>Data/Hora</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead className="text-center">Participantes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {snapshots.map((s: any) => (
                          <>
                            <TableRow
                              key={s.id}
                              className="cursor-pointer hover:bg-muted/50"
                              onClick={() => setExpandedSnapshot(expandedSnapshot === s.id ? null : s.id)}
                            >
                              <TableCell>
                                {expandedSnapshot === s.id ? (
                                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                )}
                              </TableCell>
                              <TableCell className="font-mono text-sm">{formatDate(s.created_at)}</TableCell>
                              <TableCell>
                                <Badge variant="secondary">
                                  {snapshotTypeLabels[s.snapshot_type] || s.snapshot_type}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center font-mono">{s.participant_count}</TableCell>
                            </TableRow>
                            {expandedSnapshot === s.id && snapshotItems.length > 0 && (
                              <TableRow key={`${s.id}-details`}>
                                <TableCell colSpan={4} className="bg-muted/20 p-4">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead className="w-16">#</TableHead>
                                        <TableHead>Participante</TableHead>
                                        <TableHead className="text-center">Pontos</TableHead>
                                        <TableHead className="text-center">Placares exatos</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {snapshotItems.map((item: any) => (
                                        <TableRow key={item.id}>
                                          <TableCell className="font-bold text-muted-foreground">{item.position}º</TableCell>
                                          <TableCell>{(item.participants as any)?.name || "—"}</TableCell>
                                          <TableCell className="text-center">{item.total_points}</TableCell>
                                          <TableCell className="text-center font-mono">{item.exact_scores}</TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableCell>
                              </TableRow>
                            )}
                          </>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="points">
            <Card className="shadow-card">
              <CardContent className="p-0">
                {loadingHistory ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  </div>
                ) : pointsHistory.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="Nenhuma alteração registrada"
                    description="O histórico será preenchido automaticamente quando houver recálculos que alterem a pontuação."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data/Hora</TableHead>
                          <TableHead>Participante</TableHead>
                          <TableHead>Partida</TableHead>
                          <TableHead className="text-center">Antes</TableHead>
                          <TableHead className="text-center">Depois</TableHead>
                          <TableHead>Motivo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pointsHistory.map((h: any) => (
                          <TableRow key={h.id}>
                            <TableCell className="font-mono text-sm">{formatDate(h.created_at)}</TableCell>
                            <TableCell className="font-semibold">{(h.participants as any)?.name || "—"}</TableCell>
                            <TableCell className="text-sm">
                              {(h.matches as any)?.home_team} × {(h.matches as any)?.away_team}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline">{h.old_points ?? "—"}</Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="default">{h.new_points ?? "—"}</Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {reasonLabels[h.reason] || h.reason}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default RankingHistory;
