import { getQuarterString } from '../shared/records';
import React, { useState, useMemo } from 'react';
import { Trash2, Archive, RotateCcw } from 'lucide-react';
import { LocationSelect } from '../Locations';
import { usePortal } from '../app/PortalContext';
export default function Newcomers() {
  const { newcomers, setNewcomers, canEditModule, canEnterNewcomers, knownLocations } = usePortal();
  const [ncViewMode, setNcViewMode] = useState('month');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedQuarter, setSelectedQuarter] = useState(
    `${new Date().getFullYear()}-Q${Math.floor(new Date().getMonth() / 3) + 1}`
  );
  const [ncForm, setNcForm] = useState({
    fullName: '',
    phone: '',
    location: '',
    visitDate: new Date().toISOString().slice(0, 10),
    invitedBy: '',
    assignedFollowUp: '',
    notes: '',
  });

  const visibleNewcomers = useMemo(() => {
    if (ncViewMode === 'archived') return newcomers.filter((n) => n.archived);
    return newcomers.filter((n) => {
      if (n.archived) return false;
      if (ncViewMode === 'month') return n.visitDate.startsWith(selectedMonth);
      if (ncViewMode === 'quarter') return getQuarterString(n.visitDate) === selectedQuarter;
      return true;
    });
  }, [newcomers, ncViewMode, selectedMonth, selectedQuarter]);

  const handleAddNewcomer = async (e) => {
    e.preventDefault();
    if (!canEnterNewcomers || !ncForm.fullName.trim()) return;
    const created = {
      id: 'nc-' + Date.now(),
      ...ncForm,
      location: ncForm.location.trim(),
      status: 'First-Timer',
      archived: false,
    };
    if (!(await setNewcomers([created, ...newcomers]))) return;

    setNcForm({
      fullName: '',
      phone: '',
      location: '',
      visitDate: new Date().toISOString().slice(0, 10),
      invitedBy: '',
      assignedFollowUp: '',
      notes: '',
    });
  };

  const toggleArchiveNewcomer = (id) => {
    if (!canEditModule('newcomers')) return;
    const target = newcomers.find((n) => n.id === id);
    if (!target) return;
    const nextArchived = !target.archived;
    setNewcomers(newcomers.map((n) => (n.id === id ? { ...n, archived: nextArchived } : n)));
  };

  const deleteNewcomer = (id) => {
    if (!canEditModule('newcomers')) return;
    if (!window.confirm('Delete this newcomer record?')) return;
    setNewcomers(newcomers.filter((n) => n.id !== id));
  };
  const archivedNewcomersCount = newcomers.filter((n) => n.archived).length;

  return (
    <>
      <div className="space-y-6">
        <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
          <h3 className="font-bold text-[#0d2247] text-lg mb-1">Register First-Timer / Newcomer</h3>
          <p className="text-sm text-slate-500 mb-4">
            Active view displays newcomers by selected Month or Quarter; older records can be archived safely.
          </p>
          <form
            onSubmit={handleAddNewcomer}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Full Name</label>
              <input
                type="text"
                value={ncForm.fullName}
                onChange={(e) => setNcForm({ ...ncForm, fullName: e.target.value })}
                placeholder="Type full name..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Phone Number</label>
              <input
                type="text"
                value={ncForm.phone}
                onChange={(e) => setNcForm({ ...ncForm, phone: e.target.value })}
                placeholder="Type phone..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Location</label>
              <LocationSelect
                locations={knownLocations}
                value={ncForm.location}
                onChange={(e) => setNcForm({ ...ncForm, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Visit Date</label>
              <input
                type="date"
                value={ncForm.visitDate}
                onChange={(e) => setNcForm({ ...ncForm, visitDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0d2247] mb-1">Follow-Up Worker</label>
              <input
                type="text"
                value={ncForm.assignedFollowUp}
                onChange={(e) => setNcForm({ ...ncForm, assignedFollowUp: e.target.value })}
                placeholder="Type worker name..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-semibold rounded-lg"
            >
              + Save Newcomer
            </button>
          </form>
        </div>

        <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-3 border-b border-[#e3e9f3]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setNcViewMode('month')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold ${ncViewMode === 'month' ? 'bg-[#0d2247] text-white' : 'bg-[#f4f6fa] text-[#0d2247]'}`}
              >
                Monthly View
              </button>
              <button
                onClick={() => setNcViewMode('quarter')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold ${ncViewMode === 'quarter' ? 'bg-[#0d2247] text-white' : 'bg-[#f4f6fa] text-[#0d2247]'}`}
              >
                Quarterly View
              </button>
              <button
                onClick={() => setNcViewMode('archived')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 ${ncViewMode === 'archived' ? 'bg-[#9a6b06] text-white' : 'bg-[#fef9ea] text-[#8a5d05] border border-[#f2d488]'}`}
              >
                <Archive className="w-4 h-4" />
                Archived Vault ({archivedNewcomersCount})
              </button>
            </div>
            {ncViewMode === 'month' && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Month:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
            {ncViewMode === 'quarter' && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Quarter:</span>
                <input
                  type="text"
                  value={selectedQuarter}
                  onChange={(e) => setSelectedQuarter(e.target.value)}
                  placeholder="Type quarter..."
                  className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg w-32"
                />
              </div>
            )}
          </div>

          {visibleNewcomers.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No newcomer records found for this filter period.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#dce3f0] text-slate-500">
                    <th className="py-2.5">Name</th>
                    <th className="py-2.5">Phone</th>
                    <th className="py-2.5">Location</th>
                    <th className="py-2.5">Visit Date</th>
                    <th className="py-2.5">Assigned Worker</th>
                    <th className="py-2.5">Notes</th>
                    {canEditModule('newcomers') && <th className="py-2.5 text-right">Archive / Delete</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleNewcomers.map((nc) => (
                    <tr key={nc.id} className="hover:bg-[#f8fafd]">
                      <td className="py-2.5 font-bold text-[#0d2247]">{nc.fullName}</td>
                      <td className="py-2.5 font-mono">{nc.phone}</td>
                      <td className="py-2.5">{nc.location || '—'}</td>
                      <td className="py-2.5">{nc.visitDate}</td>
                      <td className="py-2.5 text-emerald-700 font-semibold">{nc.assignedFollowUp}</td>
                      <td className="py-2.5 text-slate-500 max-w-xs truncate">{nc.notes}</td>
                      {canEditModule('newcomers') && (
                        <td className="py-2.5 text-right space-x-2">
                          <button
                            onClick={() => toggleArchiveNewcomer(nc.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#fef9ea] hover:bg-[#fef0c7] text-[#8a5d05] border border-[#f2d488] text-xs font-semibold"
                          >
                            {nc.archived ? (
                              <RotateCcw className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                            {nc.archived ? 'Restore' : 'Archive'}
                          </button>
                          <button
                            onClick={() => deleteNewcomer(nc.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
