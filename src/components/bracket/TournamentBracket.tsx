import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import BracketColumn, { type BracketMatch } from "./BracketColumn";
import ChampionCard from "./ChampionCard";

// Knockout phases in order
const KNOCKOUT_PHASES = [
  "16-avos de Final",
  "Oitavas de Final",
  "Quartas de Final",
  "Semifinal",
  "Disputa 3º Lugar",
  "Final",
];

const TournamentBracket = () => {
  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["bracket-matches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("matches")
        .select("*, rounds(name, phase, order_index)")
        .order("bracket_position", { ascending: true, nullsFirst: false })
        .order("match_datetime", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Filter only knockout matches
  const knockoutMatches = matches.filter((m) => {
    const phase = (m.rounds as any)?.phase;
    return phase && KNOCKOUT_PHASES.includes(phase);
  });

  if (isLoading || knockoutMatches.length === 0) return null;

  // Group by phase
  const phaseGroups: Record<string, BracketMatch[]> = {};
  for (const m of knockoutMatches) {
    const phase = (m.rounds as any)?.phase || "";
    if (!phaseGroups[phase]) phaseGroups[phase] = [];
    phaseGroups[phase].push({
      id: m.id,
      homeTeam: m.home_team,
      awayTeam: m.away_team,
      homeScore: m.home_score,
      awayScore: m.away_score,
      status: m.status,
      matchDatetime: m.match_datetime,
    });
  }

  // Order phases, separate 3rd place
  const mainBracketPhases = KNOCKOUT_PHASES.filter(
    (p) => p !== "Disputa 3º Lugar" && phaseGroups[p]
  );
  const hasThirdPlace = !!phaseGroups["Disputa 3º Lugar"];

  // Find champion
  const finalMatches = phaseGroups["Final"] || [];
  const finalMatch = finalMatches[0];
  let champion: string | null = null;
  if (finalMatch && finalMatch.status === "finished" && finalMatch.homeScore != null && finalMatch.awayScore != null) {
    champion = finalMatch.homeScore > finalMatch.awayScore ? finalMatch.homeTeam : finalMatch.awayTeam;
  }

  return (
    <div className="mb-8 animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="font-heading font-bold text-lg">Chaveamento</h2>
        <span className="text-xs text-muted-foreground">Mata-mata</span>
      </div>

      <div className="rounded-xl border bg-card/50 p-4 md:p-6 overflow-hidden">
        <ScrollArea className="w-full">
          <div className="flex items-center gap-6 md:gap-8 pb-4" style={{ minHeight: 300 }}>
            {mainBracketPhases.map((phase, idx) => (
              <BracketColumn
                key={phase}
                title={phase}
                matches={phaseGroups[phase]}
                phaseIndex={idx}
                totalPhases={mainBracketPhases.length}
              />
            ))}

            {/* Champion */}
            <div className="flex flex-col items-center justify-center shrink-0" style={{ minWidth: 120 }}>
              <ChampionCard teamName={champion} />
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        {/* 3rd place match */}
        {hasThirdPlace && (
          <div className="mt-4 pt-4 border-t">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">
              Disputa 3º Lugar
            </span>
            <div className="max-w-[220px]">
              {phaseGroups["Disputa 3º Lugar"].map((m) => {
                const isFinished = m.status === "finished";
                const isLive = m.status === "in_progress";
                const homeWins = isFinished && m.homeScore != null && m.awayScore != null && m.homeScore > m.awayScore;
                const awayWins = isFinished && m.homeScore != null && m.awayScore != null && m.awayScore > m.homeScore;

                return (
                  <div key={m.id}>
                    {/* Inline import to avoid circular — just reuse the card */}
                    <div className="rounded-lg border bg-card shadow-sm overflow-hidden">
                      <TeamRowInline name={m.homeTeam} score={isFinished || isLive ? m.homeScore : null} isWinner={homeWins} isFinished={isFinished} />
                      <div className="h-px bg-border" />
                      <TeamRowInline name={m.awayTeam} score={isFinished || isLive ? m.awayScore : null} isWinner={awayWins} isFinished={isFinished} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Small inline team row to avoid importing MatchBracketCard in same file
import { TeamFlag } from "@/components/MatchTeams";

const TeamRowInline = ({
  name,
  score,
  isWinner,
  isFinished,
}: {
  name: string;
  score: number | null;
  isWinner: boolean;
  isFinished: boolean;
}) => {
  const dimmed = isFinished && !isWinner;
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 ${dimmed ? "opacity-40" : ""} ${isWinner ? "bg-sport-green/5" : ""}`}>
      <TeamFlag team={name} size={20} />
      <span className={`flex-1 text-xs font-semibold truncate ${isWinner ? "text-sport-green" : ""}`}>{name}</span>
      {score != null && <span className={`text-sm font-extrabold tabular-nums ${isWinner ? "text-sport-green" : ""}`}>{score}</span>}
    </div>
  );
};

export default TournamentBracket;
