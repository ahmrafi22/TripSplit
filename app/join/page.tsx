'use client';

import { useRouter } from 'next/navigation';
import LoginPage from '@/components/LoginPage';

export default function JoinPage() {
  const router = useRouter();

  return (
    <div className="frame">
      <div className="app">
        <LoginPage
          onBack={() => router.push('/')}
          onAuthed={() => router.push('/trips')}
        />
      </div>
    </div>
  );
}
