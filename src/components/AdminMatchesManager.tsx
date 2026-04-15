import { useState } from "react";
import { Plus, Edit, Calendar, Clock, MapPin, Trophy as TrophyIcon, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import EmptyState from "@/components/EmptyState";
import { toast } from "sonner";

interface RoundRow {
  id: string;
  tournament_id: string;
  name: string;
  phase: string;
  order_index: number;
}

const phases = [
  "Fase de Grupos",
  "Oitavas de Final",
  "Quartas de Final",
  "Semifinal",
  "Disputa 3º Lugar",
  "Final",
];

const statusLabels: Record<string, string> = {
  scheduled: "Agendado",
  in_progress: "Em andamento",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

const statusVariants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  scheduled: "secondary",
  in_progress: "default",
  finished: "outline",
  cancelled: "destructive",
};

const AdminMatchesManager = () => {
  const queryClient = useQueryClient();

  // Round dialog
  const [roundOpen, setRoundOpen] = useState(false);
  const [roundForm, setRoundForm] = useState({ name: "", phase: "Fase de Grupos", order_index: 0 });

  // Match dialog
  const [matchOpen, setMatchOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [matchForm, setMatchForm] = useState({
    home_team: "",
    away_team: "",
    match_datetime: "",
    stadium: "",
    city: "",
    round_id: "",
    status: "scheduled",
  });

  // Score dialog
  const [scoreOpen, setScoreOpen] = useState(false);
  const [scoreMatch, setScoreMatch] = useState<any>(null);
  const [scoreForm, setScoreForm] = useState({ home_score: 0, away_score: 0, status: "finished" });

  // ── Queries ──
  const { data: tournaments = [] } = useQuery({
    queryKey: ["tournaments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tournaments").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: rounds = [] } = useQuery({
    queryKey: ["rounds"],
    queryFn: async () => {
      const { data, error } = await supabase.from("rounds").select("*").order("order_index");
      if (error) throw error;
      return data as RoundRow[];
    },
  });

  const { data: matches = [] } = useQuery({
    queryKey: ["admin-matches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*, rounds(name, phase)")
        .order("match_datetime", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // ── Ensure tournament exists ──
  const ensureTournament = async () => {
    if (tournaments.length > 0) return tournaments[0].id;
    const { data, error } = await supabase
      .from("tournaments")
      .insert({ name: "Copa do Mundo 2026", year: 2026, status: "upcoming" })
      .select()
      .single();
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ["tournaments"] });
    return data.id;
  };

  // ── Round mutations ──
  const addRound = useMutation({
    mutationFn: async () => {
      const tid = await ensureTournament();
      const { error } = await supabase.from("rounds").insert({
        tournament_id: tid,
        name: roundForm.name.trim(),
        phase: roundForm.phase,
        order_index: roundForm.order_index,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rounds"] });
      setRoundOpen(false);
      setRoundForm({ name: "", phase: "Fase de Grupos", order_index: 0 });
      toast.success("Rodada cadastrada!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // ── Match mutations ──
  const saveMatch = useMutation({
    mutationFn: async () => {
      const tid = await ensureTournament();
      const payload = {
        tournament_id: tid,
        home_team: matchForm.home_team.trim(),
        away_team: matchForm.away_team.trim(),
        match_datetime: matchForm.match_datetime,
        stadium: matchForm.stadium.trim() || null,
        city: matchForm.city.trim() || null,
        round_id: matchForm.round_id || null,
        status: matchForm.status,
      };
      if (editingMatchId) {
        const { error } = await supabase.from("matches").update(payload).eq("id", editingMatchId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("matches").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-matches"] });
      queryClient.invalidateQueries({ queryKey: ["all-matches"] });
      setMatchOpen(false);
      resetMatchForm();
      toast.success(editingMatchId ? "Partida atualizada!" : "Partida cadastrada!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateScore = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("matches")
        .update({
          home_score: scoreForm.home_score,
          away_score: scoreForm.away_score,
          status: scoreForm.status,
          admin_updated_at: new Date().toISOString(),
        })
        .eq("id", scoreMatch.id);
      if (error) throw error;

      // Recalculate rankings for all companies that have predictions on this match
      if (scoreForm.status === "finished") {
        const { data: companyIds } = await supabase
          .from("predictions")
          .select("company_id")
          .eq("match_id", scoreMatch.id);
        const uniqueCompanies = [...new Set(companyIds?.map((c) => c.company_id) || [])];
        for (const cid of uniqueCompanies) {
          await supabase.rpc("recalculate_rankings", { _company_id: cid });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-matches"] });
      queryClient.invalidateQueries({ queryKey: ["all-matches"] });
      queryClient.invalidateQueries({ queryKey: ["matches-for-predictions"] });
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      setScoreOpen(false);
      setScoreMatch(null);
      toast.success("Resultado atualizado e rankings recalculados!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // ── Delete state ──
  const [deleteTarget, setDeleteTarget] = useState<{ type: "round" | "match"; id: string; label: string } | null>(null);

  const deleteRound = useMutation({
    mutationFn: async (id: string) => {
      // Check if there are matches in this round
      const { data: roundMatches } = await supabase.from("matches").select("id").eq("round_id", id).limit(1);
      if (roundMatches && roundMatches.length > 0) {
        throw new Error("Não é possível excluir rodada com partidas vinculadas. Exclua as partidas primeiro.");
      }
      const { error } = await supabase.from("rounds").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rounds"] });
      toast.success("Rodada excluída!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMatch = useMutation({
    mutationFn: async (id: string) => {
      // Delete related predictions first
      await supabase.from("predictions").delete().eq("match_id", id);
      const { error } = await supabase.from("matches").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-matches"] });
      queryClient.invalidateQueries({ queryKey: ["all-matches"] });
      toast.success("Partida excluída!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "round") deleteRound.mutate(deleteTarget.id);
    else deleteMatch.mutate(deleteTarget.id);
    setDeleteTarget(null);
  };

  const resetMatchForm = () => {
    setEditingMatchId(null);
    setMatchForm({ home_team: "", away_team: "", match_datetime: "", stadium: "", city: "", round_id: "", status: "scheduled" });
  };

  const openEditMatch = (m: any) => {
    setEditingMatchId(m.id);
    setMatchForm({
      home_team: m.home_team,
      away_team: m.away_team,
      match_datetime: m.match_datetime ? m.match_datetime.slice(0, 16) : "",
      stadium: m.stadium || "",
      city: m.city || "",
      round_id: m.round_id || "",
      status: m.status,
    });
    setMatchOpen(true);
  };

  const openScore = (m: any) => {
    setScoreMatch(m);
    setScoreForm({
      home_score: m.home_score ?? 0,
      away_score: m.away_score ?? 0,
      status: m.status === "finished" ? "finished" : "finished",
    });
    setScoreOpen(true);
  };

  return (
    <>
      {/* ── Rounds section ── */}
      <Card className="shadow-card mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading text-base">Rodadas / Fases</CardTitle>
          <Button size="sm" variant="outline" onClick={() => setRoundOpen(true)} className="gap-1">
            <Plus className="h-4 w-4" /> Nova rodada
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {rounds.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Nenhuma rodada cadastrada"
              description="Cadastre as rodadas/fases da Copa antes de adicionar partidas."
              action={
                <Button onClick={() => setRoundOpen(true)} variant="outline" className="gap-1">
                  <Plus className="h-4 w-4" /> Criar primeira rodada
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Ordem</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Fase</TableHead>
                    <TableHead className="text-right w-16">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rounds.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-sm">{r.order_index}</TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{r.phase}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget({ type: "round", id: r.id, label: r.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Matches section ── */}
      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading text-base">Partidas</CardTitle>
          <Button
            size="sm"
            className="gradient-hero text-primary-foreground border-0 gap-1"
            onClick={() => { resetMatchForm(); setMatchOpen(true); }}
          >
            <Plus className="h-4 w-4" /> Nova partida
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {matches.length === 0 ? (
            <EmptyState
              icon={TrophyIcon}
              title="Nenhuma partida cadastrada"
              description="Cadastre as partidas da Copa do Mundo para que as empresas possam criar seus palpites."
              action={
                <Button
                  onClick={() => { resetMatchForm(); setMatchOpen(true); }}
                  className="gradient-hero text-primary-foreground border-0 gap-1"
                >
                  <Plus className="h-4 w-4" /> Cadastrar primeira partida
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Partida</TableHead>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead className="hidden md:table-cell">Rodada</TableHead>
                    <TableHead className="hidden lg:table-cell">Local</TableHead>
                    <TableHead>Placar</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-heading font-semibold whitespace-nowrap">
                        {m.home_team} <span className="text-muted-foreground font-normal">vs</span> {m.away_team}
                      </TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {new Date(m.match_datetime).toLocaleDateString("pt-BR", {
                          day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">
                        {(m.rounds as any)?.name || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {m.stadium ? `${m.stadium}${m.city ? `, ${m.city}` : ""}` : "—"}
                      </TableCell>
                      <TableCell>
                        {m.home_score !== null && m.away_score !== null ? (
                          <span className="font-heading font-bold text-sport-green">
                            {m.home_score} x {m.away_score}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariants[m.status]}>{statusLabels[m.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditMatch(m)} title="Editar">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openScore(m)}
                            title="Atualizar resultado"
                            className="text-sport-green"
                          >
                            <TrophyIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget({ type: "match", id: m.id, label: `${m.home_team} vs ${m.away_team}` })}
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* ── Round Dialog ── */}
      <Dialog open={roundOpen} onOpenChange={setRoundOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="font-heading">Nova rodada</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); addRound.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome da rodada *</Label>
              <Input
                value={roundForm.name}
                onChange={(e) => setRoundForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Rodada 1, Jogo 1"
                required maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label>Fase *</Label>
              <Select value={roundForm.phase} onValueChange={(v) => setRoundForm((f) => ({ ...f, phase: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {phases.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Ordem de exibição</Label>
              <Input
                type="number"
                value={roundForm.order_index}
                onChange={(e) => setRoundForm((f) => ({ ...f, order_index: +e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRoundOpen(false)}>Cancelar</Button>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={addRound.isPending}>
                {addRound.isPending ? "Salvando..." : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Match Dialog ── */}
      <Dialog open={matchOpen} onOpenChange={(v) => { setMatchOpen(v); if (!v) resetMatchForm(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingMatchId ? "Editar partida" : "Nova partida"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); saveMatch.mutate(); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Seleção mandante *</Label>
                <Input
                  value={matchForm.home_team}
                  onChange={(e) => setMatchForm((f) => ({ ...f, home_team: e.target.value }))}
                  placeholder="Ex: Brasil"
                  required maxLength={60}
                />
              </div>
              <div className="space-y-2">
                <Label>Seleção visitante *</Label>
                <Input
                  value={matchForm.away_team}
                  onChange={(e) => setMatchForm((f) => ({ ...f, away_team: e.target.value }))}
                  placeholder="Ex: Argentina"
                  required maxLength={60}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Data e hora *</Label>
              <Input
                type="datetime-local"
                value={matchForm.match_datetime}
                onChange={(e) => setMatchForm((f) => ({ ...f, match_datetime: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Rodada</Label>
              <Select value={matchForm.round_id} onValueChange={(v) => setMatchForm((f) => ({ ...f, round_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione uma rodada (opcional)" /></SelectTrigger>
                <SelectContent>
                  {rounds.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.phase} — {r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Estádio</Label>
                <Input
                  value={matchForm.stadium}
                  onChange={(e) => setMatchForm((f) => ({ ...f, stadium: e.target.value }))}
                  placeholder="Nome do estádio"
                  maxLength={120}
                />
              </div>
              <div className="space-y-2">
                <Label>Cidade</Label>
                <Input
                  value={matchForm.city}
                  onChange={(e) => setMatchForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="Cidade"
                  maxLength={80}
                />
              </div>
            </div>
            {editingMatchId && (
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={matchForm.status} onValueChange={(v) => setMatchForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Agendado</SelectItem>
                    <SelectItem value="in_progress">Em andamento</SelectItem>
                    <SelectItem value="finished">Finalizado</SelectItem>
                    <SelectItem value="cancelled">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setMatchOpen(false); resetMatchForm(); }}>Cancelar</Button>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={saveMatch.isPending}>
                {saveMatch.isPending ? "Salvando..." : editingMatchId ? "Salvar" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Score Dialog ── */}
      <Dialog open={scoreOpen} onOpenChange={(v) => { setScoreOpen(v); if (!v) setScoreMatch(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Atualizar resultado</DialogTitle>
          </DialogHeader>
          {scoreMatch && (
            <form onSubmit={(e) => { e.preventDefault(); updateScore.mutate(); }} className="space-y-5">
              <div className="text-center">
                <p className="font-heading font-bold text-lg">
                  {scoreMatch.home_team} <span className="text-muted-foreground font-normal">vs</span> {scoreMatch.away_team}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date(scoreMatch.match_datetime).toLocaleDateString("pt-BR", {
                    day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4">
                <div className="text-center">
                  <Label className="text-xs text-muted-foreground">{scoreMatch.home_team}</Label>
                  <Input
                    type="number"
                    min={0}
                    className="w-20 text-center text-2xl font-heading font-bold mt-1"
                    value={scoreForm.home_score}
                    onChange={(e) => setScoreForm((f) => ({ ...f, home_score: +e.target.value }))}
                  />
                </div>
                <span className="text-2xl font-bold text-muted-foreground pt-5">×</span>
                <div className="text-center">
                  <Label className="text-xs text-muted-foreground">{scoreMatch.away_team}</Label>
                  <Input
                    type="number"
                    min={0}
                    className="w-20 text-center text-2xl font-heading font-bold mt-1"
                    value={scoreForm.away_score}
                    onChange={(e) => setScoreForm((f) => ({ ...f, away_score: +e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Status da partida</Label>
                <Select value={scoreForm.status} onValueChange={(v) => setScoreForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_progress">Em andamento</SelectItem>
                    <SelectItem value="finished">Finalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setScoreOpen(false)}>Cancelar</Button>
                <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={updateScore.isPending}>
                  {updateScore.isPending ? "Salvando..." : "Salvar resultado"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      {/* ── Delete Confirmation ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteTarget?.label}</strong>? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AdminMatchesManager;
