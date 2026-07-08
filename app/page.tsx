'use client';

import { useRouter } from 'next/navigation';
import LandingPage from '@/components/LandingPage';

export default function Home() {
  const router = useRouter();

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
