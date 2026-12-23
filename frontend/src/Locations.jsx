import React, { useState } from 'react';
import { api } from './api';

export function LocationSelect({ locations, filter = false, value, ...props }) {
  const historical = value && !locations.includes(value);
  return <select aria-label={filter ? 'Filter by location' : 'Location'} value={value ?? ''} {...props}>
    <option value="">{filter ? 'All locations' : 'Select location'}</option>
    {historical && <option value={value} disabled>{value} (historical)</option>}
    {locations.map(name => <option key={name} value={name}>{name}</option>)}
  </select>;
}

export function LocationManager({locations, token, reload}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get('name').trim();
    if (!name || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await api('/locations', {method:'POST', body:JSON.stringify({name})}, token);
      form.reset();
      try {
        await reload();
        setMessage(result.name + ' added.');
      } catch { setMessage('Location added. Refresh shared records to see it.'); }
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <details className="rounded-xl border bg-white p-4">
    <summary className="cursor-pointer font-bold text-[#0d2247]">Manage locations ({locations.length})</summary>
    <ul className="my-3 flex flex-wrap gap-2">
      {locations.map(name => <li className="rounded-lg bg-slate-100 px-3 py-1" key={name}>{name}</li>)}
    </ul>
    <form className="flex flex-wrap gap-2" onSubmit={add}>
      <input aria-label="New location" name="name" required maxLength={80} placeholder="New location"
        className="rounded-lg border border-slate-300 px-3 py-2" disabled={busy}/>
      <button disabled={busy} className="rounded-lg bg-[#0d2247] px-4 py-2 font-semibold text-white">Add location</button>
    </form>
    {message && <p className="mt-2 text-sm" role="status">{message}</p>}
  </details>;
}
