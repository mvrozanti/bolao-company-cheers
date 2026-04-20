import { MessageSquare, ThumbsUp, Flame, Laugh, Loader2 } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/UserAvatar";
import { toast } from "sonner";

const PAGE_SIZE = 12;

const REACTION_OPTIONS = [
  { type: "👍", icon: ThumbsUp, label: "Curtir" },
  { type: "🔥", icon: Flame, label: "Fogo" },
  { type: "😂", icon: Laugh, label: "Haha" },
] as const;

const Feed = () => {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);

  const { data: feedPages = [], isLoading } = useQuery({
    queryKey: ["feed", profile.companyId, page],
    queryFn: async () => {
      if (!profile.companyId) return [];
      const from = 0;
      const to = (page + 1) * PAGE_SIZE - 1;

      const { data, error } = await supabase
        .from("predictions")
        .select(`
          id, predicted_home_score, predicted_away_score, comment, submitted_at,
          participants!inner(name, company_id, avatar_url),
          matches!inner(home_team, away_team, match_datetime, status)
        `)
        .eq("participants.company_id", profile.companyId)
        .order("submitted_at", { ascending: false })
        .range(from, to);

      if (error) throw error;
      return data;
    },
    enabled: !!profile.companyId,
  });

  const { data: reactions = [] } = useQuery({
    queryKey: ["feed-reactions", feedPages.map((p: any) => p.id)],
    queryFn: async () => {
      if (!feedPages.length) return [];
      const ids = feedPages.map((p: any) => p.id);
      const { data, error } = await supabase
        .from("feed_reactions")
        .select("*")
        .in("prediction_id", ids);
      if (error) throw error;
      return data;
    },
    enabled: feedPages.length > 0,
  });

  const toggleReaction = useMutation({
    mutationFn: async ({ predictionId, reactionType }: { predictionId: string; reactionType: string }) => {
      if (!user?.id) throw new Error("Não autenticado");
      const existing = reactions.find(
        (r: any) => r.prediction_id === predictionId && r.user_id === user.id && r.reaction_type === reactionType
      );
      if (existing) {
        const { error } = await supabase.from("feed_reactions").delete().eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("feed_reactions").insert({
          prediction_id: predictionId,
          user_id: user.id,
          reaction_type: reactionType,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed-reactions"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Erro ao reagir");
    },
  });

  const getReactionCount = (predictionId: string, type: string) =>
    reactions.filter((r: any) => r.prediction_id === predictionId && r.reaction_type === type).length;

  const hasReacted = (predictionId: string, type: string) =>
    reactions.some((r: any) => r.prediction_id === predictionId && r.user_id === user?.id && r.reaction_type === type);

  const hasMore = feedPages.length === (page + 1) * PAGE_SIZE;

  // Check which predictions should show scores (only finished matches)
  const shouldShowScore = (match: any) => match.status === "finished";

  if (!profile.companyId) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Feed" description="Acompanhe os palpites dos participantes" />
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={MessageSquare} title="Sem empresa vinculada" description="Você precisa estar vinculado a uma empresa." />
        </CardContent></Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Feed" description="Acompanhe os palpites dos participantes da sua empresa" />

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : feedPages.length === 0 ? (
        <Card className="shadow-card"><CardContent className="p-8">
          <EmptyState icon={MessageSquare} title="Nenhum palpite ainda" description="Quando os participantes enviarem palpites, eles aparecerão aqui." />
        </CardContent></Card>
      ) : (
        <>
          <div className="grid gap-4">
            {feedPages.map((item: any) => {
              const participant = item.participants;
              const match = item.matches;
              const showScore = shouldShowScore(match);

              return (
                <Card key={item.id} className="shadow-card hover:shadow-elevated transition-shadow">
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={participant?.name}
                          url={participant?.avatar_url}
                          className="h-10 w-10 sm:h-11 sm:w-11"
                        />
                        <div>
                          <p className="font-heading font-semibold text-sm">{participant?.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(item.submitted_at).toLocaleDateString("pt-BR", {
                              day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {match?.status === "finished" ? "Finalizado" : "Aguardando"}
                      </Badge>
                    </div>

                    {/* Match & Activity */}
                    <div className="bg-muted/50 rounded-lg p-3 mb-3">
                      <p className="text-xs text-muted-foreground mb-1">
                        {match?.home_team} vs {match?.away_team}
                      </p>
                      {showScore ? (
                        <p className="font-heading font-bold text-lg">
                          Palpite: {item.predicted_home_score} × {item.predicted_away_score}
                        </p>
                      ) : (
                        <p className="text-sm font-medium">
                          🔮 Fez um palpite{" "}
                          <span className="text-muted-foreground font-normal italic">
                            — placar oculto até o jogo terminar
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Comment */}
                    {item.comment && (
                      <div className="mb-3 flex items-start gap-2">
                        <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-foreground">{item.comment}</p>
                      </div>
                    )}

                    {/* Reactions */}
                    <div className="flex items-center gap-2 pt-2 border-t border-border">
                      {REACTION_OPTIONS.map(({ type, icon: Icon, label }) => {
                        const count = getReactionCount(item.id, type);
                        const reacted = hasReacted(item.id, type);
                        return (
                          <Button
                            key={type}
                            variant={reacted ? "default" : "outline"}
                            size="sm"
                            className="h-8 gap-1.5 text-xs"
                            onClick={() => toggleReaction.mutate({ predictionId: item.id, reactionType: type })}
                            disabled={toggleReaction.isPending}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {count > 0 && <span>{count}</span>}
                          </Button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {hasMore && (
            <div className="flex justify-center mt-6">
              <Button
                variant="outline"
                onClick={() => setPage((p) => p + 1)}
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Carregar mais
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Feed;
