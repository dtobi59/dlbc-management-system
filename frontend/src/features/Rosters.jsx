import RosterBuilder from './rosters/RosterBuilder';
import React, { useState, useMemo } from 'react';
import { Calendar, Plus, Trash2, Edit3 } from 'lucide-react';
import { getWeekNumberInMonth } from '../shared/records';
import { LocationSelect } from '../Locations';
import { usePortal } from '../app/PortalContext';
export default function Rosters() {
  const { setFeedback, people, rosters, setRosters, canEditModule, knownLocations } = usePortal();
  const [rosterLocationFilter, setRosterLocationFilter] = useState('');
  const [rosterServiceFilter, setRosterServiceFilter] = useState('');
  const [selectedRosterProgram, setSelectedRosterProgram] = useState('');
  const [selectedRosterMonth, setSelectedRosterMonth] = useState('');
  const [selectedRosterWeek, setSelectedRosterWeek] = useState('ALL');
  const [showRosterBuilder, setShowRosterBuilder] = useState(false);
  const rosterWorkers = useMemo(
    () =>
      [
        ...new Set(
          people.filter((person) => person.category === 'Worker').map((person) => person.fullName.trim())
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [people]
  );
  const [editingRosterId, setEditingRosterId] = useState(null);
  const [rosterDraft, setRosterDraft] = useState({
    date: new Date().toISOString().slice(0, 10),
    location: '',
    serviceType: '',
    assignments: [],
  });

  const openNewRosterBuilder = () => {
    if (!canEditModule('rosters')) return;
    setEditingRosterId(null);
    setRosterDraft({
      date: new Date().toISOString().slice(0, 10),
      location: knownLocations.includes(rosterLocationFilter) ? rosterLocationFilter : '',
      serviceType: rosterServiceFilter || '',
      assignments: [
        { time: '09:30', slot: 'Opening Prayer & Moderation', worker: '' },
        { time: '10:00', slot: 'Main Ministration / Message', worker: '' },
      ],
    });
    setShowRosterBuilder(true);
  };

  const openEditRosterBuilder = (roster) => {
    if (!canEditModule('rosters')) return;
    setEditingRosterId(roster.id);
    setRosterDraft({
      date: roster.date,
      location: roster.location,
      serviceType: roster.serviceType,
      assignments: roster.assignments.map((a) => ({ ...a })),
    });
    setShowRosterBuilder(true);
  };

  const handleDraftSlotChange = (index, field, value) =>
    setRosterDraft((prev) => ({
      ...prev,
      assignments: prev.assignments.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }));
  const handleAddDraftSlot = () =>
    setRosterDraft((prev) => ({
      ...prev,
      assignments: [...prev.assignments, { time: '', slot: '', worker: '' }],
    }));
  const handleRemoveDraftSlot = (index) =>
    setRosterDraft((prev) => ({ ...prev, assignments: prev.assignments.filter((_, idx) => idx !== index) }));

  const handleSaveRoster = async (e) => {
    e.preventDefault();
    if (!canEditModule('rosters')) return;
    const finalServiceTitle = rosterDraft.serviceType.trim() || 'Church Service';
    const finalLocation = rosterDraft.location.trim() || 'General';
    const cleanAssignments = rosterDraft.assignments
      .filter((a) => a.slot.trim() || a.worker.trim())
      .map((a) => ({
        time: a.time.trim() || '—',
        slot: a.slot.trim() || 'Duty Assignment',
        worker: a.worker.trim() || 'Unassigned',
      }));
    if (editingRosterId) {
      if (
        !(await setRosters(
          rosters.map((r) =>
            r.id === editingRosterId
              ? {
                  ...r,
                  date: rosterDraft.date,
                  location: finalLocation,
                  serviceType: finalServiceTitle,
                  assignments: cleanAssignments,
                }
              : r
          )
        ))
      )
        return;
    } else {
      if (
        !(await setRosters([
          {
            id: 'r-' + Date.now(),
            date: rosterDraft.date,
            location: finalLocation,
            serviceType: finalServiceTitle,
            assignments: cleanAssignments,
          },
          ...rosters,
        ]))
      )
        return;
    }
    setSelectedRosterProgram(finalServiceTitle);
    if (rosterDraft.date && rosterDraft.date.length >= 7)
      setSelectedRosterMonth(rosterDraft.date.slice(0, 7));
    setSelectedRosterWeek(String(getWeekNumberInMonth(rosterDraft.date)));
    setShowRosterBuilder(false);
    setEditingRosterId(null);
  };

  const handleDeleteRoster = (id) => {
    if (!canEditModule('rosters')) return;
    if (!window.confirm('Delete this roster and its assignments?')) return;
    setRosters(rosters.filter((r) => r.id !== id));
  };

  const locationFilteredRosters = useMemo(() => {
    const locQ = rosterLocationFilter.trim().toLowerCase();
    const svcQ = rosterServiceFilter.trim().toLowerCase();
    return rosters
      .filter(
        (r) =>
          (!locQ || (r.location || '').toLowerCase() === locQ) &&
          (!svcQ || (r.serviceType || '').toLowerCase().includes(svcQ))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [rosters, rosterLocationFilter, rosterServiceFilter]);

  const rosterPrograms = useMemo(() => {
    const map = new Map();
    locationFilteredRosters.forEach((r) => {
      const prog = (r.serviceType || 'Church Service').trim();
      map.set(prog, (map.get(prog) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [locationFilteredRosters]);

  const activeRosterProgram = useMemo(() => {
    if (selectedRosterProgram && rosterPrograms.some((p) => p.name === selectedRosterProgram))
      return selectedRosterProgram;
    return rosterPrograms[0]?.name || '';
  }, [selectedRosterProgram, rosterPrograms]);

  const programRosters = useMemo(() => {
    if (!activeRosterProgram) return [];
    return locationFilteredRosters.filter(
      (r) => (r.serviceType || 'Church Service').trim() === activeRosterProgram
    );
  }, [locationFilteredRosters, activeRosterProgram]);

  const rosterMonthsForProgram = useMemo(() => {
    const map = new Map();
    programRosters.forEach((r) => {
      const mo = r.date && r.date.length >= 7 ? r.date.slice(0, 7) : 'Undated';
      map.set(mo, (map.get(mo) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([month, count]) => ({ month, count }));
  }, [programRosters]);

  const activeRosterMonth = useMemo(() => {
    if (selectedRosterMonth && rosterMonthsForProgram.some((m) => m.month === selectedRosterMonth))
      return selectedRosterMonth;
    return rosterMonthsForProgram[0]?.month || '';
  }, [selectedRosterMonth, rosterMonthsForProgram]);

  const monthRostersForProgram = useMemo(() => {
    if (!activeRosterMonth) return programRosters;
    return programRosters.filter(
      (r) => (r.date && r.date.length >= 7 ? r.date.slice(0, 7) : 'Undated') === activeRosterMonth
    );
  }, [programRosters, activeRosterMonth]);

  const rosterWeeksForMonth = useMemo(() => {
    const map = new Map();
    monthRostersForProgram.forEach((r) => {
      const wk = getWeekNumberInMonth(r.date);
      map.set(wk, (map.get(wk) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([week, count]) => ({ week, count }));
  }, [monthRostersForProgram]);

  const filteredRosters = useMemo(() => {
    if (selectedRosterWeek === 'ALL') return monthRostersForProgram;
    const wkNum = Number(selectedRosterWeek);
    return monthRostersForProgram.filter((r) => getWeekNumberInMonth(r.date) === wkNum);
  }, [monthRostersForProgram, selectedRosterWeek]);

  return (
    <>
      <div className="space-y-5">
        <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="font-bold text-[#0d2247] text-lg">Service roster</h3>
              <p className="text-sm text-slate-500">Choose a program, month and week to see assignments.</p>
            </div>
            {canEditModule('rosters') && (
              <button
                onClick={openNewRosterBuilder}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-xl shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                Create New Roster
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Search Program Name
              </label>
              <input
                type="text"
                list="dlbc-service-types-list"
                autoComplete="off"
                placeholder="Type program name..."
                value={rosterServiceFilter}
                onChange={(e) => setRosterServiceFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl bg-[#f8fafd]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Filter by Location
              </label>
              <LocationSelect
                locations={knownLocations}
                filter
                value={rosterLocationFilter}
                onChange={(e) => setRosterLocationFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl bg-[#f8fafd]"
              />
            </div>
            <div className="flex items-end">
              <div className="text-sm text-slate-500 bg-[#f8fafd] border border-[#dce3f0] rounded-xl px-3.5 py-2 w-full">
                Showing <strong className="text-[#0d2247]">{filteredRosters.length}</strong> in selected view
                ({locationFilteredRosters.length} total)
              </div>
            </div>
          </div>
        </div>

        {canEditModule('rosters') && showRosterBuilder && (
          <RosterBuilder
            rosterWorkers={rosterWorkers}
            handleDraftSlotChange={handleDraftSlotChange}
            handleAddDraftSlot={handleAddDraftSlot}
            handleRemoveDraftSlot={handleRemoveDraftSlot}
            handleSaveRoster={handleSaveRoster}
            knownLocations={knownLocations}
            setShowRosterBuilder={setShowRosterBuilder}
            editingRosterId={editingRosterId}
            rosterDraft={rosterDraft}
            setRosterDraft={setRosterDraft}
          />
        )}

        {locationFilteredRosters.length === 0 ? (
          <div className="bg-white border border-dashed border-[#cdd7e8] rounded-2xl p-10 text-center">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h4 className="font-bold text-[#0d2247] text-base">
              No rosters match this service or location filter
            </h4>
            <p className="text-sm text-slate-500 mt-1">Clear the filters above or create a new roster.</p>
          </div>
        ) : (
          <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                1. Program / Service Cluster
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {rosterPrograms.map((prog) => {
                  const active = prog.name === activeRosterProgram;
                  return (
                    <button
                      key={prog.name}
                      type="button"
                      onClick={() => {
                        setSelectedRosterProgram(prog.name);
                        setSelectedRosterMonth('');
                        setSelectedRosterWeek('ALL');
                      }}
                      className={`px-4 py-2 rounded-xl text-sm font-bold border transition flex items-center gap-2 ${active ? 'bg-[#0d2247] text-white border-[#0d2247] shadow-xs' : 'bg-[#f8fafd] hover:bg-[#eef3fa] text-[#0d2247] border-[#dce3f0]'}`}
                    >
                      <span>{prog.name}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-md ${active ? 'bg-[#1a386e] text-white' : 'bg-white text-slate-600 border border-[#dce3f0]'}`}
                      >
                        {prog.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                2. Month for {activeRosterProgram}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {rosterMonthsForProgram.map((m) => {
                  const active = m.month === activeRosterMonth;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => {
                        setSelectedRosterMonth(m.month);
                        setSelectedRosterWeek('ALL');
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition flex items-center gap-1.5 ${active ? 'bg-[#9a6b06] text-white border-[#9a6b06]' : 'bg-[#fef9ea] hover:bg-[#fef0c7] text-[#8a5d05] border-[#f2d488]'}`}
                    >
                      <span>{m.month}</span>
                      <span className="text-xs opacity-85">({m.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                3. Week ({activeRosterMonth})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRosterWeek('ALL')}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition ${selectedRosterWeek === 'ALL' ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f4f6fa] text-[#0d2247] border-[#dce3f0]'}`}
                >
                  All Weeks ({monthRostersForProgram.length})
                </button>
                {rosterWeeksForMonth.map((w) => {
                  const active = selectedRosterWeek === String(w.week);
                  return (
                    <button
                      key={w.week}
                      type="button"
                      onClick={() => setSelectedRosterWeek(String(w.week))}
                      className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition ${active ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f8fafd] hover:bg-[#eef3fa] text-[#0d2247] border-[#dce3f0]'}`}
                    >
                      Week {w.week} <span className="text-xs opacity-75">({w.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              {filteredRosters.map((r) => (
                <div
                  key={r.id}
                  className="border border-[#dce3f0] rounded-2xl p-4 bg-[#f9fbfe] shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {r.location && (
                            <span className="px-2.5 py-0.5 rounded bg-[#fef6df] text-[#8a5d05] border border-[#f2d488] text-xs font-bold">
                              {r.location}
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded bg-[#eef2f9] text-[#0d2247] text-xs font-semibold">
                            {r.date} • Week {getWeekNumberInMonth(r.date)}
                          </span>
                        </div>
                        <h4 className="font-bold text-[#0d2247] text-base mt-1.5">{r.serviceType}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={async () => {
                            const txt =
                              `*DLBC Poland Roster (${r.date}${r.location ? ` - ${r.location}` : ''})*\n*${r.serviceType}*\n` +
                              r.assignments.map((a) => `• ${a.time} ${a.slot}: *${a.worker}*`).join('\n');
                            try {
                              await navigator.clipboard.writeText(txt);
                              setFeedback('Roster copied for WhatsApp');
                            } catch {
                              setFeedback('Clipboard unavailable. Select and copy the roster manually.');
                            }
                          }}
                          className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg"
                        >
                          Copy for WhatsApp
                        </button>
                        {canEditModule('rosters') && (
                          <>
                            <button
                              aria-label="Edit roster"
                              onClick={() => openEditRosterBuilder(r)}
                              className="p-1.5 bg-white hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6] rounded-lg"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              aria-label="Delete roster"
                              onClick={() => handleDeleteRoster(r.id)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white rounded-xl border border-[#dce3f0] px-3.5">
                      {r.assignments.map((a, i) => (
                        <div key={i} className="py-2 flex items-center justify-between text-sm">
                          <div>
                            <span className="font-mono text-slate-400 mr-2">{a.time}</span>
                            <span className="text-slate-700">{a.slot}</span>
                          </div>
                          <span className="font-bold text-[#0d2247]">{a.worker}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
