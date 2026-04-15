import { TeamFlag } from "@/components/MatchTeams";

interface BracketTeam {
  name: string;
  score?: number | null;
  isWinner?: boolean;
}

interface MatchBracketCardProps {
  homeTeam: BracketTeam;
  awayTeam: BracketTeam;
  isFinished: boolean;
  isLive?: boolean;
  matchTime?: string;
  compact?: boolean;
}

const MatchBracketCard = ({
  homeTeam,
  awayTeam,
  isFinished,
  isLive = false,
  matchTime,
  compact = false,
}: MatchBracketCardProps) => {
  const flagSize = compact ? 20 : 24;

  return (
    <div
      className={`
        rounded-lg border bg-card shadow-sm overflow-hidden transition-all duration-200
        hover:-translate-y-0.5 hover:shadow-md
        ${isLive ? "ring-2 ring-sport-green" : ""}
      `}
      style={{ minWidth: compact ? 160 : 200 }}
    >
      {/* Live indicator */}
      {isLive && (
        <div className="flex items-center justify-center gap-1.5 bg-sport-green/10 py-0.5 text-[10px] font-bold text-sport-green">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-sport-green animate-pulse" />
          AO VIVO
        </div>
      )}

      {/* Home team row */}
      <TeamRow team={homeTeam} flagSize={flagSize} isFinished={isFinished} />

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Away team row */}
      <TeamRow team={awayTeam} flagSize={flagSize} isFinished={isFinished} />

      {/* Time footer for scheduled */}
      {!isFinished && !isLive && matchTime && (
        <div className="text-center text-[10px] text-muted-foreground bg-muted/50 py-0.5">
          {matchTime}
        </div>
      )}
    </div>
  );
};

const TeamRow = ({
  team,
  flagSize,
  isFinished,
}: {
  team: BracketTeam;
  flagSize: number;
  isFinished: boolean;
}) => {
  const dimmed = isFinished && team.isWinner === false;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 transition-opacity ${
        dimmed ? "opacity-40" : ""
      } ${team.isWinner ? "bg-sport-green/5" : ""}`}
    >
      <TeamFlag team={team.name} size={flagSize} />
      <span className={`flex-1 text-xs font-semibold truncate ${team.isWinner ? "text-sport-green" : ""}`}>
        {team.name}
      </span>
      {team.score != null && (
        <span className={`text-sm font-extrabold tabular-nums ${team.isWinner ? "text-sport-green" : ""}`}>
          {team.score}
        </span>
      )}
    </div>
  );
};

export default MatchBracketCard;
