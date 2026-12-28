'use client';

import { useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { createClient } from '@/backend/lib/supabase/client';
import { type Account, getState, load, setAccount, setState, useOffline } from './store';
import { onReconnect, sync } from './sync';
import { prepareOffline } from './worker';

/**
 * The signed-in user: right away from this device, then confirmed online.
 * Goes to the login page when nobody is signed in, but not just because there is no connection.
 */
export function useAccount(): { user: Account | null; checkLogin: () => Promise<void> } {
  const router = useRouter();
  const user = useOffline((s) => s.user);

  const checkLogin = useCallback(async () => {
    const { data, error } = await createClient().auth.getUser();
    if (data.user) {
      await setAccount({
        id: data.user.id,
        email: data.user.email ?? '',
        name: data.user.user_metadata?.name ?? '',
        avatar_url: data.user.user_metadata?.avatar_url ?? null,
      });
      setState({ verified: true, needsLogin: false });
      void prepareOffline();
      void sync();
      return;
    }
    setState({ verified: false });
    if (isAuthRetryableFetchError(error) && getState().user) return;
    router.replace('/join');
  }, [router]);

  useEffect(() => {
    const checkOnce = () => { if (!getState().verified) void checkLogin(); };
    void load().then(checkOnce);
    return onReconnect(checkOnce);
  }, [checkLogin]);

  return { user, checkLogin };
}
