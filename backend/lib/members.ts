import type { User } from '@supabase/supabase-js';
import { avatarColor } from '@/lib/helpers';

/** Builds the trip_members row for a user joining a trip. */
export function memberRow(tripId: string, user: User) {
  return {
    trip_id: tripId,
    user_id: user.id,
    name: user.user_metadata?.name || user.email?.split('@')[0] || 'Unknown',
    color: avatarColor(user.id),
    avatar_url: user.user_metadata?.avatar_url || null,
  };
}
