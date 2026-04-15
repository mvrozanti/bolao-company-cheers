import { Trophy } from "lucide-react";
import { TeamFlag } from "@/components/MatchTeams";

interface ChampionCardProps {
  teamName: string | null;
}

const ChampionCard = ({ teamName }: ChampionCardProps) => {
  return (
    <div className="flex flex-col items-center gap-2">
      <Trophy className="h-8 w-8 text-sport-gold" />
      {teamName ? (
        <div className="flex flex-col items-center gap-1.5 animate-fade-in">
          <TeamFlag team={teamName} size={48} />
          <span className="font-heading font-bold text-sm text-sport-gold">{teamName}</span>
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Campeão
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1">
          <div className="w-12 h-8 rounded bg-muted/50 border border-dashed border-muted-foreground/30" />
          <span className="text-[10px] text-muted-foreground">A definir</span>
        </div>
      )}
    </div>
  );
};

export default ChampionCard;
