'use client';

import { Member } from '@/lib/types';
import { initials } from '@/lib/helpers';

interface AvatarProps {
  member: Member;
  size?: number;
  className?: string;
}

export default function Avatar({ member, size = 28, className = '' }: AvatarProps) {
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
  return (
    <div className={`mini-avatar ${className}`} style={{ background: member.color }}>
      {initials(member.name)}
    </div>
  );
}
