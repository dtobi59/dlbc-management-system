import ChurchLogo from './shared/ChurchLogo';
import React, { useState, useEffect, useRef } from 'react';
import { supabase, recovery, linkError } from './api';
import { PortalProvider } from './app/PortalContext';
import Shell from './app/Shell';
export default function App() {
  const recovering = useRef(recovery);
  const [session, setSession] = useState(undefined);
  const [notice, setNotice] = useState(
    linkError ? 'This email link is invalid or expired. Request a new link.' : ''
  );
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (next) setNotice('');
    });
    return () => subscription.unsubscribe();
  }, []);
  const leave = async (message = '') => {
    recovering.current = false;
    if (location.search.includes('setup=password')) history.replaceState(null, '', '/');
    setSession(null);
    setNotice(message);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch {
      setNotice('Sign-out could not be confirmed. Clear site data before leaving this device.');
    }
  };
  if (session === undefined) return <div className="loading"><ChurchLogo /><p role="status">Loading portal...</p></div>;
  return (
    <PortalProvider
      key={session?.user.id || 'public'}
      session={session}
      leave={leave}
      notice={notice}
      recovering={recovering.current}
    >
      <Shell />
    </PortalProvider>
  );
}
