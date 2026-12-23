import ChurchLogo from './shared/ChurchLogo';
import React, { useEffect, useState } from 'react';
import { api, supabase } from './api';

const grants = {
  'user.create': 'Invite users', 'user.read': 'View accounts', 'user.update': 'Edit names',
  'user.assign_role': 'Assign roles', 'user.deactivate': 'Disable or restore access',
  'user.reset_password': 'Send password resets'
};
const roles = { public_member: 'Public member', usher_entry: 'Usher / Data Entry', full_access: 'Full Access', head_pastor: 'Head Pastor' };
const field = 'block w-full border border-slate-300 rounded-lg p-2 mt-1 bg-white';
const button = 'rounded-lg bg-brand text-white px-4 py-2 font-semibold disabled:opacity-50';
const card = 'bg-white border rounded-xl p-5 space-y-4 shadow-sm';

export function PasswordSetup({session, mode, leave}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = data.get('password');
    if (password !== data.get('confirmation')) return setMessage('Passwords do not match.');
    setBusy(true);
    try {
      if (mode === 'invite') {
        await api('/me/password', {method:'PUT', body:JSON.stringify({password})}, session.access_token);
      } else {
        const {error} = await supabase.auth.updateUser({password});
        if (error) throw error;
      }
      await leave('Password saved. Choose Special Entry to sign in.');
    } catch (error) { setMessage(error.message); setBusy(false); }
  }
  return <main className="max-w-md mx-auto px-4 py-16">
    <form className={card} onSubmit={submit}>
      <ChurchLogo />
      <h1 className="text-xl font-bold">{mode === 'invite' ? 'Set your first password' : 'Reset your password'}</h1>
      <p>DLBC Poland · {session.user.email}</p>
      <p>Use at least 12 characters.</p>
      {['password','confirmation'].map(name => <label className="block" key={name}>
        {name === 'password' ? 'New password' : 'Confirm password'}
        <input className={field} required type="password" autoComplete="new-password" name={name} minLength={12} maxLength={128}/>
      </label>)}
      {message && <p role="alert">{message}</p>}
      <button className={button} disabled={busy}>Save password</button>
      <button type="button" className="ml-4 underline" disabled={busy} onClick={() => leave()}>Sign out</button>
    </form>
  </main>;
}

export function RoleSelect({admin, value}) {
  return <label>Role<select className={field} name="role" defaultValue={value}>
    <option value="public_member">Public member</option>
    <option value="usher_entry">Usher / Data Entry</option>
    {admin && <option value="full_access">Full Access</option>}
  </select></label>;
}

export function UserManagement({actor, token, reload, showInvite, people, locations, version}) {
  const admin = actor.role === 'head_pastor';
  const can = action => admin || actor.permissions?.includes('user.' + action);
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const read = !!can('read');
  useEffect(() => {
    let current = true;
    if (read) api('/users', {}, token).then(rows => { if (current) setUsers(rows); })
      .catch(error => { if (current) setMessage(error.message); });
    return () => { current = false; };
  }, [read, token, version]);
  async function send(path, method, data, success, form) {
    setBusy(true);
    setMessage('');
    try {
      await api(path, {method, body:JSON.stringify(data)}, token);
      form?.reset();
      setMessage(success);
      try {
        if (read) setUsers(await api('/users', {}, token));
        await reload();
      } catch { setMessage(success + ' Refresh to load the latest accounts.'); }
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  function invite(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const {location, ...account} = Object.fromEntries(new FormData(form));
    send('/users', 'POST', {...account, details:{location}}, 'Invitation requested. Ask the recipient to check their email.', form);
  }
  function edit(event, user) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const changes = {};
    for (const key of ['name','role']) if (data.has(key) && data.get(key) !== user[key]) changes[key] = data.get(key);
    if (admin) changes.permissions = data.getAll('permissions');
    if (Object.keys(changes).length) send('/users/' + user.id, 'PATCH', changes, 'Account updated.');
  }
  const [search, setSearch] = useState('');
  const emailById = new Map(people.filter(p => p.profileId).map(p => [p.profileId,p.email]));
  const filtered = users.filter(u => [u.name, emailById.get(u.id)].some(v => v?.toLowerCase().includes(search.trim().toLowerCase())));
  return <section className="space-y-4">
    <h2 className="text-2xl font-bold">Worker logins</h2>
    {message && <p className="bg-blue-50 p-3 rounded-lg" role="status">{message}</p>}
    <fieldset disabled={busy} className="space-y-4 min-w-0">
      {showInvite && can('create') && <form className={card} onSubmit={invite}>
        <h3 className="font-bold">Add a worker</h3>
        <p>We’ll email a link to set a password before first sign-in. This creates a worker in the directory.</p>
        <div className="grid md:grid-cols-3 gap-3">
          <label>Full name<input className={field} name="name" required maxLength={100}/></label>
          <label>Email address<input className={field} name="email" type="email" required maxLength={254}/></label>
          <label>Location<select className={field} name="location" aria-label="Location" required defaultValue="">
            <option value="">Select location</option>
            {locations.map(name => <option key={name}>{name}</option>)}
          </select></label>
          {can('assign_role') ? <RoleSelect admin={admin}/> : <p>Role · Public member</p>}
        </div>
        <button className={button}>Send invitation</button>
      </form>}
      {read && <h3 className="font-bold">Portal accounts ({users.length})</h3>}
      {read && <input type="search" className={field} placeholder="Find login by name or email" value={search} onChange={e => setSearch(e.target.value)}/>}
      {read && filtered.map(user => {
        const protectedUser = user.id === actor.id || user.role === 'head_pastor' ||
          (!admin && (user.role === 'full_access' || user.permissions.length));
        const path = '/users/' + user.id;
        return <article className={card} key={JSON.stringify(user)}>
          <div><strong>{user.name}</strong> · {roles[user.role]} · {!user.active ? 'Disabled' : user.pending ? 'Awaiting password' : 'Active'}
            <small className="block break-all text-slate-500">{emailById.get(user.id) || user.id}</small></div>
          {!protectedUser && <details>
            <summary className="cursor-pointer font-semibold">Manage account</summary>
            <form className="space-y-3 my-4" onSubmit={event => edit(event,user)}>
              {can('update') && <label className="block">Full name<input name="name" required maxLength={100} className={field} defaultValue={user.name}/></label>}
              {can('assign_role') && <RoleSelect admin={admin} value={user.role}/>}
              {admin && <fieldset className="grid md:grid-cols-2 gap-2">
                <legend className="font-bold mb-2">User management permissions</legend>
                {Object.entries(grants).map(([key,label]) => <label key={key}>
                  <input type="checkbox" name="permissions" value={key} defaultChecked={user.permissions.includes(key)}/> {label}
                </label>)}
                <p className="text-sm">Grant View accounts to manage existing users here.</p>
              </fieldset>}
              {(can('update') || can('assign_role')) && <button className={button}>Save changes</button>}
            </form>
            <div className="flex flex-wrap gap-4">
              {can('reset_password') && user.active && <button className="underline" onClick={() => send(path+'/reset','POST',undefined,'Password email requested.')}>Send password reset</button>}
              {can('deactivate') && <button className="text-red-700 underline" onClick={() => {
                if (window.confirm((user.active ? 'Disable' : 'Restore') + ' portal access for ' + user.name + '?'))
                  send(path,'PATCH',{active:!user.active},'Access updated.');
              }}>{user.active ? 'Disable access' : 'Restore access'}</button>}
            </div>
          </details>}
        </article>;
      })}
    </fieldset>
  </section>;
}
