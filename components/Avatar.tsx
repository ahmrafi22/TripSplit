'use client';

import { Member } from '@/lib/types';
import { initials } from '@/lib/helpers';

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
        fontSize: size * 0.32,
        background: member.color,
      }}
    >
      {initials(member.name)}
    </div>
  );
}

interface MiniAvatarProps {
  member: Member;
  className?: string;
}

export function MiniAvatar({ member, className = '' }: MiniAvatarProps) {
  if (member.avatar_url) {
    return (
      <img
        src={member.avatar_url}
        alt={member.name}
        className={`mini-avatar mini-avatar-img ${className}`}
      />
    );
  }

  return (
    <div className={`mini-avatar ${className}`} style={{ background: member.color }}>
      {initials(member.name)}
    </div>
  );
}
