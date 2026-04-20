import { Trophy, Medal, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import UserAvatar from "@/components/UserAvatar";
import { toast } from "sonner";

const MEDAL_CLASSES = ["avatar-medal-gold", "avatar-medal-silver", "avatar-medal-bronze"];

const PodiumSlot = ({ position, name, points, avatarUrl }: { position: number; name?: string; points?: number; avatarUrl?: string | null }) => {
  const heights = ["h-32", "h-24", "h-20"];
  const colors = ["gradient-gold", "bg-muted", "bg-sport-orange"];
  const labels = ["🥇", "🥈", "🥉"];
  return (
    <div className="flex flex-col items-center">
      {name && (
        <UserAvatar
          name={name}
          url={avatarUrl}
          loading="eager"
          ring={false}
          className={`h-16 w-16 mb-3 ${MEDAL_CLASSES[position]}`}
        />
      )}
      <div className={`${colors[position]} ${heights[position]} w-24 rounded-t-xl flex flex-col items-center justify-end pb-3`}>
        <span className="text-2xl">{labels[position]}</span>
        {points !== undefined && <span className="text-xs font-bold mt-1">{points} pts</span>}
      </div>
      <p className="text-xs text-muted-foreground mt-2 max-w-[96px] truncate text-center">{name || "—"}</p>
    </div>
  );
};

const PositionChange = ({ current, previous }: { current: number; previous: number | null }) => {
  if (previous === null || previous === undefined) return null;
  const diff = previous - current;
  if (diff > 0) return <span className="text-sport-green text-xs font-medium ml-1">▲ {diff}</span>;
  if (diff < 0) return <span className="text-destructive text-xs font-medium ml-1">▼ {Math.abs(diff)}</span>;
  return <span className="text-muted-foreground text-xs ml-1">— 0</span>;
};

const Ranking = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [roundFilter, setRoundFilter] = useState<string>("overall");

  // Rounds for filter
  const { data: rounds = [] } = useQuery({
    queryKey: ["rounds-for-ranking"],
    queryFn: async () => {
      const { data, error } = await supabase.from("rounds").select("*").order("order_index");
      if (error) throw error;
      return data;
    },
  });

  // Rankings
  const { data: rankings = [], isLoading } = useQuery({
    queryKey: ["rankings", profile.companyId, roundFilter],
    queryFn: async () => {
      if (!profile.companyId) return [];
      let query = supabase
        .from("rankings_cache")
        .select("*, participants(name, department, avatar_url)")
        .eq("company_id", profile.companyId)
        .order("position", { ascending: true });

      if (roundFilter === "overall") {
        query = query.is("round_id", null);
      } else {
        query = query.eq("round_id", roundFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId,
  });

  // Recalculate
  const recalculate = useMutation({
    mutationFn: async () => {
      if (!profile.companyId) throw new Error("Sem empresa");
      const { error } = await supabase.rpc("recalculate_rankings", { _company_id: profile.companyId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      toast.success("Ranking recalculado com sucesso!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao recalcular ranking"),
  });

  const isAdmin = profile.role === "admin_company" || profile.role === "admin_global";
  const top3 = rankings.slice(0, 3);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Ranking" description="Acompanhe a classificação dos participantes" />

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <Select value={roundFilter} onValueChange={setRoundFilter}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Filtrar por rodada" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="overall">Ranking Geral</SelectItem>
            {rounds.map((r) => (
              <SelectItem key={r.id} value={r.id}>{r.phase} — {r.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isAdmin && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => recalculate.mutate()}
            disabled={recalculate.isPending}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${recalculate.isPending ? "animate-spin" : ""}`} />
            {recalculate.isPending ? "Recalculando..." : "Recalcular ranking"}
          </Button>
        )}
      </div>

      {/* Podium */}
      <Card className="shadow-card mb-8">
        <CardContent className="py-8">
          <div className="flex items-end justify-center gap-4">
            <PodiumSlot position={1} name={(top3[1]?.participants as any)?.name} points={top3[1]?.total_points} avatarUrl={(top3[1]?.participants as any)?.avatar_url} />
            <PodiumSlot position={0} name={(top3[0]?.participants as any)?.name} points={top3[0]?.total_points} avatarUrl={(top3[0]?.participants as any)?.avatar_url} />
            <PodiumSlot position={2} name={(top3[2]?.participants as any)?.name} points={top3[2]?.total_points} avatarUrl={(top3[2]?.participants as any)?.avatar_url} />
          </div>
          {rankings.length === 0 && (
            <p className="text-center text-muted-foreground text-sm mt-6">
              O pódio será preenchido quando os primeiros resultados forem apurados.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Full table */}
      <Card className="shadow-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : rankings.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title={roundFilter === "overall" ? "Ranking geral indisponível" : "Ranking da rodada indisponível"}
              description="O ranking será calculado automaticamente quando houver palpites e resultados registrados. O administrador pode recalcular manualmente."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">#</TableHead>
                    <TableHead>Participante</TableHead>
                    <TableHead className="hidden sm:table-cell">Setor</TableHead>
                    <TableHead className="text-center">Pontos</TableHead>
                    <TableHead className="text-center">Placares exatos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rankings.map((r, idx) => {
                    const isTop3 = r.position <= 3;
                    return (
                      <TableRow key={r.id} className={isTop3 ? "bg-muted/30" : ""}>
                        <TableCell>
                          {r.position <= 3 ? (
                            <span className="text-lg">{["🥇", "🥈", "🥉"][r.position - 1]}</span>
                          ) : (
                            <span className="font-bold text-muted-foreground">{r.position}º</span>
                          )}
                        </TableCell>
                        <TableCell className="font-heading font-semibold">
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              name={(r.participants as any)?.name}
                              url={(r.participants as any)?.avatar_url}
                              ring={!isTop3}
                              className={`h-9 w-9 sm:h-10 sm:w-10 ${isTop3 ? MEDAL_CLASSES[r.position - 1] : ""}`}
                            />
                            <span>
                              {(r.participants as any)?.name}
                              <PositionChange current={r.position} previous={r.previous_position} />
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                          {(r.participants as any)?.department || "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={isTop3 ? "default" : "secondary"} className="text-sm">
                            {r.total_points}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center font-mono">{r.exact_scores}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Ranking;
