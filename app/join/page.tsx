'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoginPage from '@/components/LoginPage';

function Join() {
  const router = useRouter();
  const mode = useSearchParams().get('mode') === 'signup' ? 'signup' : 'login';

  return (
    <LoginPage
      initialMode={mode}
      onBack={() => router.push('/')}
      onAuthed={() => router.push('/trips')}
    />
  );
}

export default function JoinPage() {
  return (
    <div className="lp-page">
      <Suspense>
        <Join />
      </Suspense>
    </div>
  );
}
