import MatchBracketCard from "./MatchBracketCard";

interface BracketMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  matchDatetime: string;
}

interface BracketColumnProps {
  title: string;
  matches: BracketMatch[];
  phaseIndex: number;
  totalPhases: number;
}

const BracketColumn = ({ title, matches, phaseIndex, totalPhases }: BracketColumnProps) => {
  // Calculate spacing to align with previous phase pairs
  const gapMultiplier = Math.pow(2, phaseIndex);

  return (
    <div className="flex flex-col items-center shrink-0" style={{ minWidth: 210 }}>
      {/* Phase header */}
      <div className="mb-4 text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
      </div>

      {/* Matches */}
      <div
        className="flex flex-col justify-around flex-1 w-full"
        style={{ gap: `${gapMultiplier * 16}px` }}
      >
        {matches.map((match) => {
          const isFinished = match.status === "finished";
          const isLive = match.status === "in_progress";
          const homeWins =
            isFinished &&
            match.homeScore != null &&
            match.awayScore != null &&
            match.homeScore > match.awayScore;
          const awayWins =
            isFinished &&
            match.homeScore != null &&
            match.awayScore != null &&
            match.awayScore > match.homeScore;

          return (
            <MatchBracketCard
              key={match.id}
              homeTeam={{
                name: match.homeTeam,
                score: isFinished || isLive ? match.homeScore : null,
                isWinner: homeWins,
              }}
              awayTeam={{
                name: match.awayTeam,
                score: isFinished || isLive ? match.awayScore : null,
                isWinner: awayWins,
              }}
              isFinished={isFinished}
              isLive={isLive}
              matchTime={
                !isFinished && !isLive
                  ? new Date(match.matchDatetime).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : undefined
              }
              compact={totalPhases > 3}
            />
          );
        })}
      </div>
    </div>
  );
};

export { type BracketMatch };
export default BracketColumn;
