import React, { useState, useMemo } from 'react';
import { Download, Search, Home } from 'lucide-react';
import { LocationSelect } from '../../Locations';
import { usePortal } from '../../app/PortalContext';

export default function PeopleTable({ directorySubTab, setDirectorySubTab, startLogin }) {
  const { people, setPeople, hasOversightView, canEditModule, canInvite, knownLocations } = usePortal();
  const [dirSearch, setDirSearch] = useState('');
  const [dirLocationFilter, setDirLocationFilter] = useState('');
  const [editingPersonId, setEditingPersonId] = useState(null);
  const [editPersonDraft, setEditPersonDraft] = useState(null);
  const filteredDirectory = useMemo(() => {
    const locQ = dirLocationFilter.trim().toLowerCase();
    return people.filter((p) => {
      if (p.category !== directorySubTab) return false;
      if (locQ && (p.location || '').toLowerCase() !== locQ) return false;
      if (dirSearch.trim()) {
        const q = dirSearch.toLowerCase();
        return (
          p.fullName.toLowerCase().includes(q) ||
          (p.phone || '').toLowerCase().includes(q) ||
          p.email?.toLowerCase().includes(q) ||
          (p.address && p.address.toLowerCase().includes(q)) ||
          (p.emergencyName && p.emergencyName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [people, directorySubTab, dirLocationFilter, dirSearch]);

  const handleToggleCategory = (personId, newCat) => {
    if (!canEditModule('directory')) return;
    setPeople(
      people.map((p) =>
        p.id === personId
          ? { ...p, category: newCat, accessRole: newCat === 'Member' ? 'member' : p.accessRole }
          : p
      )
    );
  };

  const saveEditedPerson = async () => {
    if (!canEditModule('directory') || !editPersonDraft) return;
    if (!(await setPeople(people.map((p) => (p.id === editPersonDraft.id ? editPersonDraft : p))))) return;

    setEditingPersonId(null);
    setEditPersonDraft(null);
  };

  const handleDeletePerson = (person) => {
    if (!canEditModule('directory')) return;
    if (!window.confirm(`Remove ${person.fullName} from the ${person.category}s Directory?`)) return;
    setPeople((prev) => prev.filter((p) => p.id !== person.id));

    if (editingPersonId === person.id) {
      setEditingPersonId(null);
      setEditPersonDraft(null);
    }
  };
  const exportDirectoryCsv = () => {
    if (!hasOversightView) return;
    const headers = [
      'Category',
      'Title',
      'Full Name',
      'Phone',
      'Home Address',
      'Emergency Contact',
      'Emergency Phone',
      'Location',
      'Units',
      'Access Role',
    ];
    const rows = people.map((p) => [
      p.category,
      p.title,
      p.fullName,
      p.phone,
      `"${p.address || ''}"`,
      `"${p.emergencyName || ''}"`,
      p.emergencyPhone || '',
      `"${p.location || ''}"`,
      `"${p.units.join('; ')}"`,
      p.accessRole,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DLBC_Poland_Directory_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const workersCount = people.filter((p) => p.category === 'Worker').length;
  const membersCount = people.filter((p) => p.category === 'Member').length;
  return (
    <div id="directory-list" className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4 pb-3 border-b border-[#e3e9f3]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDirectorySubTab('Worker')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition ${directorySubTab === 'Worker' ? 'bg-[#0d2247] text-white shadow-xs' : 'bg-[#f4f6fa] text-[#0d2247] hover:bg-[#e6ecf6]'}`}
          >
            Workers Directory ({workersCount})
          </button>
          <button
            onClick={() => setDirectorySubTab('Member')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition ${directorySubTab === 'Member' ? 'bg-[#0d2247] text-white shadow-xs' : 'bg-[#f4f6fa] text-[#0d2247] hover:bg-[#e6ecf6]'}`}
          >
            Members Directory ({membersCount})
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportDirectoryCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6]"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search name, email, phone..."
              value={dirSearch}
              onChange={(e) => setDirSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg w-52"
            />
          </div>
          <LocationSelect
            locations={knownLocations}
            filter
            value={dirLocationFilter}
            onChange={(e) => setDirLocationFilter(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg w-40"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#dce3f0] text-slate-500">
              <th className="py-2.5">Full Name</th>
              <th className="py-2.5">Phone Number</th>
              <th className="py-2.5">Home Address</th>
              <th className="py-2.5">Emergency Contact (Who to Contact)</th>
              <th className="py-2.5">Location</th>
              <th className="py-2.5">Classification</th>
              {canEditModule('directory') && <th className="py-2.5 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDirectory.map((person) => {
              const isEditing = canEditModule('directory') && editingPersonId === person.id;
              return (
                <tr key={person.id} className="hover:bg-[#f8fafd] align-top">
                  <td className="py-3 pr-2">
                    {isEditing ? (
                      <input
                        type="text"
                        readOnly={!!person.profileId}
                        value={editPersonDraft.fullName}
                        onChange={(e) => setEditPersonDraft({ ...editPersonDraft, fullName: e.target.value })}
                        className="px-2 py-1 border border-slate-300 rounded w-full"
                      />
                    ) : (
                      <div>
                        <div className="font-bold text-[#0d2247]">{person.fullName}</div>
                        <div className="text-xs text-slate-500">{person.units.join(' • ')}</div>
                      </div>
                    )}
                    {person.email && <div className="text-sm text-slate-600">{person.email}</div>}
                    {!person.profileId && canInvite && canEditModule('directory') && (
                      <button
                        type="button"
                        className="text-blue-800 underline"
                        onClick={() => startLogin(person)}
                      >
                        {person.category === 'Worker' ? 'Set up login' : 'Make worker and set up login'}
                      </button>
                    )}
                  </td>
                  <td className="py-3 pr-2 font-mono">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editPersonDraft.phone}
                        onChange={(e) => setEditPersonDraft({ ...editPersonDraft, phone: e.target.value })}
                        className="px-2 py-1 border border-slate-300 rounded w-32"
                      />
                    ) : (
                      person.phone
                    )}
                  </td>
                  <td className="py-3 pr-2 text-slate-700">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editPersonDraft.address}
                        onChange={(e) => setEditPersonDraft({ ...editPersonDraft, address: e.target.value })}
                        className="px-2 py-1 border border-slate-300 rounded w-44"
                      />
                    ) : (
                      <span className="inline-flex items-start gap-1">
                        <Home className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        {person.address || '—'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-2">
                    {isEditing ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          placeholder="Contact name"
                          value={editPersonDraft.emergencyName}
                          onChange={(e) =>
                            setEditPersonDraft({ ...editPersonDraft, emergencyName: e.target.value })
                          }
                          className="px-2 py-1 border border-slate-300 rounded w-36 block"
                        />
                        <input
                          type="text"
                          placeholder="Contact phone"
                          value={editPersonDraft.emergencyPhone}
                          onChange={(e) =>
                            setEditPersonDraft({ ...editPersonDraft, emergencyPhone: e.target.value })
                          }
                          className="px-2 py-1 border border-slate-300 rounded w-36 block"
                        />
                      </div>
                    ) : (
                      <div>
                        <div className="font-semibold text-slate-800">{person.emergencyName || '—'}</div>
                        <div className="font-mono text-xs text-slate-500">{person.emergencyPhone || ''}</div>
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-2">
                    {isEditing ? (
                      <LocationSelect
                        locations={knownLocations}
                        value={editPersonDraft.location}
                        onChange={(e) => setEditPersonDraft({ ...editPersonDraft, location: e.target.value })}
                        className="px-2 py-1 border border-slate-300 rounded w-28"
                      />
                    ) : (
                      person.location || '—'
                    )}
                  </td>
                  <td className="py-3 pr-2">
                    {canEditModule('directory') && !person.profileId && person.category === 'Worker' ? (
                      <select
                        value={person.category}
                        onChange={(e) => handleToggleCategory(person.id, e.target.value)}
                        className={`px-2.5 py-1 rounded text-xs font-bold border ${person.category === 'Worker' ? 'bg-[#fef9ea] text-[#8a5d05] border-[#f2d488]' : 'bg-[#eef2f9] text-[#0d2247] border-[#cbd5e6]'}`}
                      >
                        <option value="Worker">Worker</option>
                        <option value="Member">Member</option>
                      </select>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded text-xs font-bold border inline-block ${person.category === 'Worker' ? 'bg-[#fef9ea] text-[#8a5d05] border-[#f2d488]' : 'bg-[#eef2f9] text-[#0d2247] border-[#cbd5e6]'}`}
                      >
                        {person.category}
                      </span>
                    )}
                  </td>
                  {canEditModule('directory') && (
                    <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={saveEditedPerson}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-semibold"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPersonId(null)}
                            className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPersonId(person.id);
                              setEditPersonDraft({ ...person });
                            }}
                            className="px-2.5 py-1 bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6] rounded text-xs font-semibold"
                          >
                            Edit
                          </button>
                          {!person.profileId && (
                            <button
                              type="button"
                              onClick={() => handleDeletePerson(person)}
                              className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded text-xs font-semibold"
                            >
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
