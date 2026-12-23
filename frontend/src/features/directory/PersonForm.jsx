import React, { useState, useEffect, useRef } from 'react';
import { RoleSelect } from '../../Accounts';
import { LocationSelect } from '../../Locations';
import { api } from '../../api';
import { usePortal } from '../../app/PortalContext';

export default function PersonForm({ loginTarget, setLoginTarget, setDirectorySubTab }) {
  const {
    people,
    setPeople,
    canInvite,
    canEditModule,
    hasGrant,
    isHeadPastor,
    snapshot,
    tokenRef,
    busyRef,
    setBusy,
    reload,
    knownLocations,
  } = usePortal();
  const [loginOptions, setLoginOptions] = useState([]);
  const [existingLogin, setExistingLogin] = useState('');
  const [workerNotice, setWorkerNotice] = useState('');
  const workerForm = useRef(null);
  const [newPersonForm, setNewPersonForm] = useState({
    category: 'Worker',
    title: 'Bro',
    fullName: '',
    phone: '',
    address: '',
    emergencyName: '',
    emergencyPhone: '',
    location: '',
    accessRole: 'member',
    unitsText: '',
  });

  useEffect(() => {
    if (!loginTarget) return;
    let current = true;
    setWorkerNotice('');
    setLoginOptions([]);
    setExistingLogin('');
    workerForm.current?.scrollIntoView({ block: 'center' });
    if (isHeadPastor) {
      const linked = new Set(people.map((person) => person.profileId));
      api('/users', {}, tokenRef.current)
        .then((users) => {
          if (current) setLoginOptions(users.filter((user) => !linked.has(user.id)));
        })
        .catch((error) => {
          if (current) setWorkerNotice(error.message);
        });
    }
    return () => {
      current = false;
    };
  }, [loginTarget, isHeadPastor]);
  const addingWorker = !!loginTarget || (canInvite && newPersonForm.category === 'Worker');
  const handleAddPerson = async (e) => {
    e.preventDefault();
    if (!canEditModule('directory') || busyRef.current || (!loginTarget && !newPersonForm.fullName.trim()))
      return;
    if (addingWorker) {
      const form = e.currentTarget;
      const fields = new FormData(form);
      const { category, fullName, unitsText, accessRole, ...details } = newPersonForm;
      const units = unitsText
        .split(',')
        .map((unit) => unit.trim())
        .filter(Boolean);
      const payload = {
        name: loginTarget?.fullName || fullName.trim(),
        email: fields.get('email'),
        role: fields.get('role') || 'public_member',
        version: snapshot.version,
        ...(loginTarget
          ? { personId: loginTarget.id, existingLogin: existingLogin || null }
          : { details: { ...details, units: units.length ? units : ['General Service'] } }),
      };
      busyRef.current = true;
      setBusy(true);
      setWorkerNotice('');
      try {
        await api('/users', { method: 'POST', body: JSON.stringify(payload) }, tokenRef.current);
        form.reset();
        setDirectorySubTab('Worker');
        setLoginTarget(null);
        setExistingLogin('');
        if (!loginTarget)
          setNewPersonForm({
            category: 'Worker',
            title: 'Bro',
            fullName: '',
            phone: '',
            address: '',
            emergencyName: '',
            emergencyPhone: '',
            location: '',
            unitsText: '',
          });
        try {
          await reload();
          setWorkerNotice(
            existingLogin
              ? 'Existing login linked. Access and password are unchanged.'
              : 'Worker saved. Invitation requested for ' + payload.email + '.'
          );
        } catch {
          setWorkerNotice('Worker saved. Refresh shared records to see the updated directory.');
        }
      } catch (error) {
        setWorkerNotice(error.message);
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
      return;
    }
    const units = newPersonForm.unitsText
      ? newPersonForm.unitsText
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean)
      : ['General Congregation'];
    const created = {
      id: 'p-' + Date.now(),
      category: 'Member',
      title: newPersonForm.title,
      fullName: newPersonForm.fullName.trim(),
      phone: newPersonForm.phone.trim(),
      address: newPersonForm.address.trim(),
      emergencyName: newPersonForm.emergencyName.trim(),
      emergencyPhone: newPersonForm.emergencyPhone.trim(),
      location: newPersonForm.location.trim(),
      accessRole: 'member',
      units,
      joinDate: new Date().toISOString().slice(0, 10),
      status: 'Active',
    };
    if (!(await setPeople([created, ...people]))) return;
    setDirectorySubTab(created.category);

    setNewPersonForm({
      category: created.category,
      title: 'Bro',
      fullName: '',
      phone: '',
      address: '',
      emergencyName: '',
      emergencyPhone: '',
      location: '',
      accessRole: 'member',
      unitsText: '',
    });
  };

  return (
    <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-bold text-[#0d2247] text-lg">
            {loginTarget
              ? 'Set up worker login for ' + loginTarget.fullName
              : canInvite
                ? 'Add worker or member'
                : 'Add member'}
          </h3>
          <p className="text-sm text-slate-500">
            {addingWorker
              ? 'New logins receive an email to set their first password.'
              : 'Members are added without a portal login.'}
          </p>
        </div>
        <a className="text-sm font-bold text-teal-800 underline" href="#directory-list">
          Browse directory
        </a>
      </div>

      {workerNotice && (
        <p role="status" className="mb-3 rounded-lg bg-blue-50 p-3">
          {workerNotice}
        </p>
      )}
      <form
        ref={workerForm}
        key={loginTarget?.id || 'new'}
        onSubmit={handleAddPerson}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {!loginTarget && (
          <>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Classification</label>
              <select
                aria-label="Classification"
                value={addingWorker ? 'Worker' : 'Member'}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, category: e.target.value })}
                className="w-full px-3 py-2 text-sm font-bold border border-[#dfc078] rounded-lg bg-[#fef9ea]"
              >
                {canInvite && <option value="Worker">Worker</option>}
                <option value="Member">Member</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Full Name</label>
              <input
                type="text"
                maxLength={100}
                placeholder="Type full name..."
                value={newPersonForm.fullName}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="Type phone number..."
                value={newPersonForm.phone}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Location</label>
              <LocationSelect
                locations={knownLocations}
                value={newPersonForm.location}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Home Address</label>
              <input
                type="text"
                placeholder="Type home address..."
                value={newPersonForm.address}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">
                Emergency Contact (Who to Contact)
              </label>
              <input
                type="text"
                placeholder="Type emergency contact name..."
                value={newPersonForm.emergencyName}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, emergencyName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">
                Emergency Contact Number
              </label>
              <input
                type="text"
                placeholder="Type emergency phone..."
                value={newPersonForm.emergencyPhone}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, emergencyPhone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">
                Ministry Units / Fellowship Group (comma-separated)
              </label>
              <input
                type="text"
                placeholder="Type units or groups..."
                value={newPersonForm.unitsText}
                onChange={(e) => setNewPersonForm({ ...newPersonForm, unitsText: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </>
        )}
        {addingWorker && (
          <>
            {loginTarget && isHeadPastor && (
              <label className="text-sm font-semibold">
                Login
                <select
                  className="w-full border rounded-lg p-2"
                  value={existingLogin}
                  onChange={(e) => setExistingLogin(e.target.value)}
                >
                  <option value="">Invite by email</option>
                  {loginOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      Link {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-sm font-semibold">
              Worker email
              <input
                name="email"
                type="email"
                autoComplete="off"
                maxLength={254}
                required
                className="w-full border rounded-lg p-2"
              />
            </label>
            {existingLogin ? (
              <p>Enter the existing login email to verify the match. No invitation will be sent.</p>
            ) : hasGrant('assign_role') ? (
              <RoleSelect admin={isHeadPastor} />
            ) : (
              <p>Role: Public member</p>
            )}
          </>
        )}
        {loginTarget && (
          <button
            type="button"
            className="underline"
            onClick={() => {
              setLoginTarget(null);
              setExistingLogin('');
              setWorkerNotice('');
            }}
          >
            Cancel
          </button>
        )}
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full px-4 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-semibold rounded-lg"
          >
            {addingWorker
              ? existingLogin
                ? 'Link existing login'
                : 'Save worker and invite'
              : 'Save member'}
          </button>
        </div>
      </form>
    </div>
  );
}
