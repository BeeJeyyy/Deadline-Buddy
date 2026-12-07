import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { User } from "@/types";

interface UserAvatarProps {
  user: Pick<User, "initials" | "avatarUrl">;
  className?: string;
  fallbackClassName?: string;
  title?: string;
}

export function UserAvatar({ user, className, fallbackClassName, title }: UserAvatarProps) {
  return (
    <Avatar className={className} title={title}>
      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className={cn("bg-primary font-semibold text-primary-foreground", fallbackClassName)}>
        {user.initials}
      </AvatarFallback>
    </Avatar>
  );
}