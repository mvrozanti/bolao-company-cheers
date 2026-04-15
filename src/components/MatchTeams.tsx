import { getFlagUrl } from "@/lib/countryFlags";

interface TeamFlagProps {
  team: string;
  size?: number;
}

const TeamFlag = ({ team, size = 32 }: TeamFlagProps) => {
  const flagUrl = getFlagUrl(team, size * 2);
  return flagUrl ? (
    <img
      src={flagUrl}
      alt={team}
      width={size}
      height={size * 0.67}
      className="rounded-sm shadow-md object-cover transition-transform duration-200 hover:scale-110"
      loading="lazy"
    />
  ) : (
    <span className="text-base" title={team}>🌍</span>
  );
};

interface MatchTeamsProps {
  homeTeam: string;
  awayTeam: string;
  homeScore?: number | null;
  awayScore?: number | null;
  flagSize?: number;
  showScore?: boolean;
  isLive?: boolean;
  className?: string;
}

const MatchTeams = ({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  flagSize = 32,
  showScore = false,
  isLive = false,
  className = "",
}: MatchTeamsProps) => {
  const hasScore = showScore && homeScore != null && awayScore != null;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Home */}
      <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
        <span className="font-semibold text-sm truncate">{homeTeam}</span>
        <TeamFlag team={homeTeam} size={flagSize} />
      </div>

      {/* Center */}
      <div className="flex-shrink-0 text-center px-2">
        {hasScore ? (
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-extrabold">{homeScore}</span>
            <span className="text-xs text-muted-foreground">×</span>
            <span className="text-xl font-extrabold">{awayScore}</span>
          </div>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">VS</span>
        )}
      </div>

      {/* Away */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <TeamFlag team={awayTeam} size={flagSize} />
        <span className="font-semibold text-sm truncate">{awayTeam}</span>
      </div>
    </div>
  );
};

export { MatchTeams, TeamFlag };
export default MatchTeams;
