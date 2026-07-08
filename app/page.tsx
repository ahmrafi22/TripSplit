'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/backend/lib/supabase/client';
import LandingPage from '@/components/LandingPage';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        router.replace('/trips');
      }
    });
  }, [router]);

  return (
    <div className="frame">
      <div className="app">
        <div className="scroll">
          <LandingPage onGetStarted={() => router.push('/join')} />
        </div>
      </div>
    </div>
  );
}
