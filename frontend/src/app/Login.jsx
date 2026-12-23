import ChurchLogo from '../shared/ChurchLogo';
import React, { useEffect, useRef, useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../api';
export default function Login({ close }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.get('email').trim(),
        password: form.get('password'),
      });
      if (error) throw error;
      close();
    } catch (e) {
      setError(e.message);
      setPending(false);
    }
  }
  return (
    <dialog className="login" ref={ref} aria-labelledby="entry-title" onCancel={close}>
      <button className="absolute top-5 right-5" aria-label="Close sign in" onClick={close}>
        <X size={20} />
      </button>
      <ChurchLogo />
      <h2 id="entry-title">Sign in to DLBC Poland</h2>
      <p>Use your church portal account to continue.</p>
      <form onSubmit={submit}>
        <label>
          Email address
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <span className="relative block">
            <input
              autoComplete="current-password"
              name="password"
              type={visible ? 'text' : 'password'}
              required
            />
            <button
              type="button"
              className="absolute right-3 top-3"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary w-full" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </dialog>
  );
}
