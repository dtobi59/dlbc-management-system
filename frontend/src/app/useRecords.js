import { useState, useRef, useEffect } from 'react';
import { api } from '../api';
export function useRecords(session, leave, recovering, setFeedback) {
  const [setup, setSetup] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const snapshotRef = useRef(null);
  const tokenRef = useRef(session?.access_token);
  const mounted = useRef(true);
  useEffect(() => {
    tokenRef.current = session?.access_token;
  }, [session]);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const apply = (value) => {
    snapshotRef.current = value;
    setSnapshot(value);
  };
  const reload = async () => {
    const token = tokenRef.current;
    try {
      const result = await api('/state', {}, token);
      if (mounted.current && token && recovering && !snapshotRef.current) setSetup('reset');
      if (mounted.current && (!snapshotRef.current || result.version >= snapshotRef.current.version))
        apply(result);
    } catch (error) {
      if (mounted.current && token && error.status === 428) {
        setSetup('invite');
        return;
      }
      if (mounted.current && token && token === tokenRef.current && [401, 403].includes(error.status)) {
        await leave(
          error.status === 401 ? 'Session expired. Please sign in again.' : 'Account access unavailable.'
        );
      }
      throw error;
    }
  };
  useEffect(() => {
    mounted.current = true;
    reload().catch((e) => setServerError(e.message));
    return () => {
      mounted.current = false;
      snapshotRef.current = null;
    };
  }, []);
  const save = async (module, change) => {
    if (!snapshotRef.current || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setServerError('');
    try {
      const current = snapshotRef.current;
      const value = typeof change === 'function' ? change(current.data[module]) : change;
      apply(
        await api(
          '/modules/' + module,
          { method: 'PUT', body: JSON.stringify({ version: current.version, value }) },
          tokenRef.current
        )
      );
      setFeedback('Changes saved');
      return true;
    } catch (e) {
      setServerError(e.message);
      try {
        await reload();
      } catch {}
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return { busy, busyRef, setBusy, tokenRef, snapshot, reload, save, serverError, setServerError, setup };
}
