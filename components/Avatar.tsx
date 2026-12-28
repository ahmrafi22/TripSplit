import { Member } from '@/lib/types';
import { initials } from '@/lib/helpers';

// White letters disappear on the yellow one
const textColor = (background: string) => (background.toUpperCase() === '#E8B84B' ? '#3A2A05' : '#fff');

interface AvatarProps {
  member: Member;
  size?: number;
  className?: string;
}

export default function Avatar({ member, size = 28, className = '' }: AvatarProps) {
  if (member.avatar_url) {
    return (
      <img
        src={member.avatar_url}
        alt={member.name}
        width={size}
        height={size}
        decoding="async"
        className={`avatar avatar-img ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: member.color,
        color: textColor(member.color),
      }}
      aria-hidden="true"
    >
      {initials(member.name)}
    </div>
  );
}

export function MiniAvatar({ member }: { member: Member }) {
  if (member.avatar_url) {
    return (
      <img
        src={member.avatar_url}
        alt=""
        width={20}
        height={20}
        decoding="async"
        className="mini-avatar mini-avatar-img"
      />
    );
  }

  return (
    <span
      className="mini-avatar"
      style={{ background: member.color, color: textColor(member.color) }}
      aria-hidden="true"
    >
      {initials(member.name)}
    </span>
  );
}
