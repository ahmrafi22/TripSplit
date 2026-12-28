import type { User } from '@supabase/supabase-js';
import { AV_COLORS } from '@/lib/constants';

/** Builds the trip_members row for a user joining a trip. */
export function memberRow(tripId: string, user: User) {
  const colorIdx =
    user.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length;

  return {
    trip_id: tripId,
    user_id: user.id,
    name: user.user_metadata?.name || user.email?.split('@')[0] || 'Unknown',
    color: AV_COLORS[colorIdx],
    avatar_url: user.user_metadata?.avatar_url || null,
  };
}
