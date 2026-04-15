import { useState } from "react";
import { Plus, Edit, Calendar, Clock, MapPin, Trophy as TrophyIcon, Trash2, Zap } from "lucide-react";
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
import { getFlagUrl } from "@/lib/countryFlags";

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
  in_progress: "Ao Vivo",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

// ── Team Flag Component ──
const TeamFlag = ({ team, size = 40 }: { team: string; size?: number }) => {
  const flagUrl = getFlagUrl(team, size * 2);
  return (
    <div className="flex flex-col items-center gap-1.5">
      {flagUrl ? (
        <img
          src={flagUrl}
          alt={team}
          width={size}
          height={size * 0.67}
          className="rounded-sm shadow-md object-cover transition-transform duration-200 hover:scale-110"
          loading="lazy"
        />
      ) : (
        <div
          className="rounded-sm flex items-center justify-center text-xs font-bold"
          style={{
            width: size,
            height: size * 0.67,
            background: "linear-gradient(135deg, #1e293b, #334155)",
            color: "#94a3b8",
          }}
        >
          {team.slice(0, 3).toUpperCase()}
        </div>
      )}
    </div>
  );
};

// ── Status indicator ──
const StatusDot = ({ status }: { status: string }) => {
  if (status === "in_progress") {
    return (
      <span className="relative flex h-3 w-3">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
      </span>
    );
  }
  if (status === "finished") {
    return <span className="inline-flex h-3 w-3 rounded-full bg-emerald-500" />;
  }
  if (status === "cancelled") {
    return <span className="inline-flex h-3 w-3 rounded-full bg-gray-500" />;
  }
  return <span className="inline-flex h-3 w-3 rounded-full bg-slate-400/50 border border-slate-400" />;
};

// ── Match Card (FIFA style) ──
const MatchCardItem = ({
  match,
  onEdit,
  onScore,
  onDelete,
}: {
  match: any;
  onEdit: () => void;
  onScore: () => void;
  onDelete: () => void;
}) => {
  const round = match.rounds as any;
  const isFinished = match.status === "finished";
  const isLive = match.status === "in_progress";

  return (
    <div
      className="group relative rounded-2xl border transition-all duration-300 hover:-translate-y-1"
      style={{
        background: "linear-gradient(145deg, #121A2B 0%, #0E1525 100%)",
        borderColor: isLive ? "#ef4444" : "#1e293b",
        boxShadow: isLive
          ? "0 0 20px rgba(239,68,68,0.15), 0 4px 20px rgba(0,0,0,0.3)"
          : "0 4px 20px rgba(0,0,0,0.2)",
      }}
      onMouseEnter={(e) => {
        if (!isLive) {
          e.currentTarget.style.borderColor = "#F5C542";
          e.currentTarget.style.boxShadow = "0 0 25px rgba(245,197,66,0.12), 0 8px 30px rgba(0,0,0,0.3)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isLive) {
          e.currentTarget.style.borderColor = "#1e293b";
          e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.2)";
        }
      }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <StatusDot status={match.status} />
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: isLive ? "#ef4444" : "#F5C542" }}
          >
            {isLive ? "🔴 AO VIVO" : statusLabels[match.status]}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs" style={{ color: "#94a3b8" }}>
          {round?.phase && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase" style={{ background: "#1e293b", color: "#F5C542" }}>
              {round.phase}
            </span>
          )}
          {round?.name && <span className="hidden sm:inline">• {round.name}</span>}
        </div>
      </div>

      {/* Teams & Score */}
      <div className="flex items-center justify-between px-5 py-4">
        {/* Home team */}
        <div className="flex-1 flex flex-col items-center gap-2">
          <TeamFlag team={match.home_team} size={48} />
          <span className="text-sm font-bold text-white text-center leading-tight">
            {match.home_team}
          </span>
        </div>

        {/* Score / Time */}
        <div className="flex-shrink-0 px-3">
          {isFinished || isLive ? (
            <div className="flex items-center gap-3">
              <span
                className="text-4xl font-extrabold tabular-nums"
                style={{ color: "#ffffff", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {match.home_score}
              </span>
              <span className="text-lg font-bold" style={{ color: "#475569" }}>
                ×
              </span>
              <span
                className="text-4xl font-extrabold tabular-nums"
                style={{ color: "#ffffff", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {match.away_score}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <span className="text-2xl font-extrabold" style={{ color: "#475569" }}>
                VS
              </span>
              <div className="flex items-center gap-1" style={{ color: "#94a3b8" }}>
                <Clock className="h-3.5 w-3.5" />
                <span className="text-sm font-semibold">
                  {new Date(match.match_datetime).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Away team */}
        <div className="flex-1 flex flex-col items-center gap-2">
          <TeamFlag team={match.away_team} size={48} />
          <span className="text-sm font-bold text-white text-center leading-tight">
            {match.away_team}
          </span>
        </div>
      </div>

      {/* Bottom info */}
      <div
        className="flex items-center justify-between px-4 py-2.5 rounded-b-2xl text-xs"
        style={{ background: "#0A0F1C", color: "#64748b" }}
      >
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3 w-3" />
          {new Date(match.match_datetime).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "short",
          })}
        </div>
        {match.stadium && (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[140px]">
              {match.stadium}
              {match.city ? `, ${match.city}` : ""}
            </span>
          </div>
        )}
      </div>

      {/* Action buttons overlay on hover */}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={onEdit}
          className="p-1.5 rounded-lg transition-colors"
          style={{ background: "#1e293b", color: "#94a3b8" }}
          title="Editar"
        >
          <Edit className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onScore}
          className="p-1.5 rounded-lg transition-colors"
          style={{ background: "#1e293b", color: "#F5C542" }}
          title="Resultado"
        >
          <TrophyIcon className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={onDelete}
          className="p-1.5 rounded-lg transition-colors"
          style={{ background: "#1e293b", color: "#ef4444" }}
          title="Excluir"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

// ── Match Preview (broadcast style) ──
const MatchPreview = ({ homeTeam, awayTeam, datetime }: { homeTeam: string; awayTeam: string; datetime: string }) => {
  if (!homeTeam && !awayTeam) return null;
  const time = datetime
    ? new Date(datetime).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : "--:--";

  return (
    <div
      className="rounded-xl p-5 mb-4"
      style={{
        background: "linear-gradient(145deg, #0A0F1C 0%, #121A2B 100%)",
        border: "1px solid #1e293b",
      }}
    >
      <p className="text-center text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "#F5C542" }}>
        Preview da partida
      </p>
      <div className="flex items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1.5">
          <TeamFlag team={homeTeam || "TBD"} size={40} />
          <span className="text-xs font-bold text-white">{homeTeam || "Mandante"}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-xl font-extrabold" style={{ color: "#475569" }}>VS</span>
          <span className="text-[10px]" style={{ color: "#64748b" }}>{time}</span>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <TeamFlag team={awayTeam || "TBD"} size={40} />
          <span className="text-xs font-bold text-white">{awayTeam || "Visitante"}</span>
        </div>
      </div>
    </div>
  );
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

  // ── Stats ──
  const liveCount = matches.filter((m) => m.status === "in_progress").length;
  const finishedCount = matches.filter((m) => m.status === "finished").length;
  const scheduledCount = matches.filter((m) => m.status === "scheduled").length;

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

      {/* ── Matches section (FIFA style) ── */}
      <div
        className="rounded-2xl p-5 md:p-6"
        style={{
          background: "linear-gradient(180deg, #0A0F1C 0%, #0D1320 100%)",
          border: "1px solid #1e293b",
        }}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-white font-heading flex items-center gap-2">
              <Zap className="h-5 w-5" style={{ color: "#F5C542" }} />
              Partidas
            </h2>
            <div className="flex items-center gap-3 mt-1.5">
              {liveCount > 0 && (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                  </span>
                  {liveCount} ao vivo
                </span>
              )}
              <span className="text-xs" style={{ color: "#64748b" }}>
                {matches.length} partida{matches.length !== 1 ? "s" : ""} • {finishedCount} finalizadas • {scheduledCount} agendadas
              </span>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => {
              resetMatchForm();
              setMatchOpen(true);
            }}
            className="gap-1.5 rounded-xl font-semibold text-sm border-0"
            style={{ background: "linear-gradient(135deg, #F5C542, #d4a832)", color: "#0A0F1C" }}
          >
            <Plus className="h-4 w-4" /> Nova partida
          </Button>
        </div>

        {/* Match grid */}
        {matches.length === 0 ? (
          <div className="rounded-xl py-16 flex flex-col items-center justify-center" style={{ background: "#121A2B" }}>
            <TrophyIcon className="h-12 w-12 mb-3" style={{ color: "#1e293b" }} />
            <p className="text-white font-semibold text-sm">Nenhuma partida cadastrada</p>
            <p className="text-xs mt-1" style={{ color: "#64748b" }}>
              Cadastre as partidas da Copa do Mundo
            </p>
            <Button
              size="sm"
              onClick={() => {
                resetMatchForm();
                setMatchOpen(true);
              }}
              className="gap-1.5 rounded-xl font-semibold text-sm border-0 mt-4"
              style={{ background: "linear-gradient(135deg, #F5C542, #d4a832)", color: "#0A0F1C" }}
            >
              <Plus className="h-4 w-4" /> Cadastrar primeira partida
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {matches.map((m, i) => (
              <div
                key={m.id}
                className="animate-fade-in"
                style={{ animationDelay: `${Math.min(i * 50, 300)}ms`, animationFillMode: "both" }}
              >
                <MatchCardItem
                  match={m}
                  onEdit={() => openEditMatch(m)}
                  onScore={() => openScore(m)}
                  onDelete={() =>
                    setDeleteTarget({
                      type: "match",
                      id: m.id,
                      label: `${m.home_team} vs ${m.away_team}`,
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Round Dialog ── */}
      <Dialog open={roundOpen} onOpenChange={setRoundOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Nova rodada</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addRound.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>Nome da rodada *</Label>
              <Input
                value={roundForm.name}
                onChange={(e) => setRoundForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Rodada 1, Jogo 1"
                required
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label>Fase *</Label>
              <Select value={roundForm.phase} onValueChange={(v) => setRoundForm((f) => ({ ...f, phase: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {phases.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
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
              <Button type="button" variant="outline" onClick={() => setRoundOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={addRound.isPending}>
                {addRound.isPending ? "Salvando..." : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Match Dialog (FIFA style) ── */}
      <Dialog
        open={matchOpen}
        onOpenChange={(v) => {
          setMatchOpen(v);
          if (!v) resetMatchForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">{editingMatchId ? "Editar partida" : "Nova partida"}</DialogTitle>
          </DialogHeader>

          {/* Live preview */}
          <MatchPreview
            homeTeam={matchForm.home_team}
            awayTeam={matchForm.away_team}
            datetime={matchForm.match_datetime}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMatch.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Seleção mandante *</Label>
                <Input
                  value={matchForm.home_team}
                  onChange={(e) => setMatchForm((f) => ({ ...f, home_team: e.target.value }))}
                  placeholder="Ex: Brasil"
                  required
                  maxLength={60}
                />
              </div>
              <div className="space-y-2">
                <Label>Seleção visitante *</Label>
                <Input
                  value={matchForm.away_team}
                  onChange={(e) => setMatchForm((f) => ({ ...f, away_team: e.target.value }))}
                  placeholder="Ex: Argentina"
                  required
                  maxLength={60}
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
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma rodada (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  {rounds.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.phase} — {r.name}
                    </SelectItem>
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
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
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
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMatchOpen(false);
                  resetMatchForm();
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" className="gradient-hero text-primary-foreground border-0" disabled={saveMatch.isPending}>
                {saveMatch.isPending ? "Salvando..." : editingMatchId ? "Salvar" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Score Dialog (ESPN style) ── */}
      <Dialog
        open={scoreOpen}
        onOpenChange={(v) => {
          setScoreOpen(v);
          if (!v) setScoreMatch(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Atualizar resultado</DialogTitle>
          </DialogHeader>
          {scoreMatch && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateScore.mutate();
              }}
              className="space-y-5"
            >
              {/* Score card visual */}
              <div
                className="rounded-xl p-5"
                style={{
                  background: "linear-gradient(145deg, #0A0F1C, #121A2B)",
                  border: "1px solid #1e293b",
                }}
              >
                <div className="flex items-center justify-center gap-6">
                  <div className="flex flex-col items-center gap-2">
                    <TeamFlag team={scoreMatch.home_team} size={48} />
                    <span className="text-xs font-bold text-white">{scoreMatch.home_team}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      min={0}
                      className="w-16 text-center text-3xl font-extrabold font-heading border-0"
                      style={{
                        background: "#1e293b",
                        color: "#ffffff",
                      }}
                      value={scoreForm.home_score}
                      onChange={(e) => setScoreForm((f) => ({ ...f, home_score: +e.target.value }))}
                    />
                    <span className="text-xl font-bold" style={{ color: "#475569" }}>
                      ×
                    </span>
                    <Input
                      type="number"
                      min={0}
                      className="w-16 text-center text-3xl font-extrabold font-heading border-0"
                      style={{
                        background: "#1e293b",
                        color: "#ffffff",
                      }}
                      value={scoreForm.away_score}
                      onChange={(e) => setScoreForm((f) => ({ ...f, away_score: +e.target.value }))}
                    />
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <TeamFlag team={scoreMatch.away_team} size={48} />
                    <span className="text-xs font-bold text-white">{scoreMatch.away_team}</span>
                  </div>
                </div>

                <p className="text-center text-[10px] mt-3" style={{ color: "#64748b" }}>
                  {new Date(scoreMatch.match_datetime).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Status da partida</Label>
                <Select value={scoreForm.status} onValueChange={(v) => setScoreForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_progress">Em andamento</SelectItem>
                    <SelectItem value="finished">Finalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setScoreOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="border-0 font-semibold"
                  style={{ background: "linear-gradient(135deg, #F5C542, #d4a832)", color: "#0A0F1C" }}
                  disabled={updateScore.isPending}
                >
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
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AdminMatchesManager;
