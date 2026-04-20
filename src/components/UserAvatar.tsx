import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  url?: string | null;
  className?: string;
  /** Show subtle ring/border around avatar. Default: true */
  ring?: boolean;
  /** Loading strategy for the image. Default: "lazy" */
  loading?: "lazy" | "eager";
}

const getInitials = (name?: string | null) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

// Deterministic color palette for fallback backgrounds — uses theme tokens.
const FALLBACK_PALETTE = [
  "bg-primary/15 text-primary",
  "bg-sport-orange/20 text-sport-orange",
  "bg-sport-green/20 text-sport-green",
  "bg-accent/30 text-accent-foreground",
  "bg-secondary/40 text-secondary-foreground",
  "bg-muted text-foreground",
];

const hashString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

const getFallbackColor = (name?: string | null) => {
  if (!name) return FALLBACK_PALETTE[0];
  return FALLBACK_PALETTE[hashString(name) % FALLBACK_PALETTE.length];
};

const UserAvatar = ({ name, url, className, ring = true, loading = "lazy" }: UserAvatarProps) => {
  const fallbackColor = getFallbackColor(name);
  const altText = name ? `Foto de perfil de ${name}` : "Avatar";

  return (
    <Avatar
      className={cn(
        "h-10 w-10 shadow-sm",
        ring && "ring-2 ring-background ring-offset-1 ring-offset-border/40",
        className
      )}
    >
      {url && (
        <AvatarImage
          src={url}
          alt={altText}
          loading={loading}
          decoding="async"
          className="object-cover"
        />
      )}
      <AvatarFallback
        className={cn("font-heading font-semibold text-xs sm:text-sm", fallbackColor)}
        aria-label={altText}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
};

export default UserAvatar;
