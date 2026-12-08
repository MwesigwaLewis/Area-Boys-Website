'use client';

import { useEffect } from 'react';
import { SessionProvider, useSession } from 'next-auth/react';
import { MEMBER_PRESENCE_HEARTBEAT_INTERVAL_MS } from '@/lib/member-presence';

function MemberPresenceHeartbeat() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== 'authenticated' || session?.user?.role !== 'MEMBER') return;

    let requestInFlight = false;
    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible' || requestInFlight) return;

      requestInFlight = true;
      void fetch('/api/members/me/presence', { method: 'POST', keepalive: true })
        .then((response) => {
          if (!response.ok) throw new Error('Presence heartbeat request failed');
        })
        .catch((error) => console.error('Error updating member presence:', error))
        .finally(() => {
          requestInFlight = false;
        });
    };

    sendHeartbeat();
    const intervalId = window.setInterval(sendHeartbeat, MEMBER_PRESENCE_HEARTBEAT_INTERVAL_MS);
    document.addEventListener('visibilitychange', sendHeartbeat);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', sendHeartbeat);
    };
  }, [status, session?.user?.role]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <MemberPresenceHeartbeat />
      {children}
    </SessionProvider>
  );
}
