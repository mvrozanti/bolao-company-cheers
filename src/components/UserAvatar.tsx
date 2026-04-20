import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  url?: string | null;
  className?: string;
}

const getInitials = (name?: string | null) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const UserAvatar = ({ name, url, className }: UserAvatarProps) => {
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      {url && <AvatarImage src={url} alt={name || "Avatar"} />}
      <AvatarFallback className="bg-primary/10 text-primary font-heading font-semibold">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
};

export default UserAvatar;
