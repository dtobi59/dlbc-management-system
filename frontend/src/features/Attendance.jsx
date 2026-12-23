import AttendanceForm from './attendance/AttendanceForm';
import { getQuarterString } from '../shared/records';
import React, { useState, useMemo } from 'react';
import { getRecordCounts } from '../shared/records';
import { LocationSelect } from '../Locations';
import { usePortal } from '../app/PortalContext';
export default function Attendance() {
  const {
    viewerName,
    attendance,
    setAttendance,
    canEditModule,
    canViewOfferings,
    canEnterAttendance,
    knownLocations,
    setSelectedCohortMonth,
  } = usePortal();
  const [attForm, setAttForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    location: '',
    serviceType: '',
    adultMale: '',
    adultFemale: '',
    youthBoys: '',
    youthGirls: '',
    childrenBoys: '',
    childrenGirls: '',
    visitorMale: '',
    visitorFemale: '',
    offeringPln: '',
    recordedBy: '',
  });
  const [attBrowseMode, setAttBrowseMode] = useState('date');
  const [selectedAttDate, setSelectedAttDate] = useState('');
  const [selectedAttMonth, setSelectedAttMonth] = useState('');
  const [editingAttId, setEditingAttId] = useState(null);
  const [editAttDraft, setEditAttDraft] = useState(null);

  const availableAttDates = useMemo(
    () =>
      Array.from(new Set(attendance.map((a) => a.date).filter(Boolean))).sort((a, b) => b.localeCompare(a)),
    [attendance]
  );
  const availableAttMonths = useMemo(
    () =>
      Array.from(
        new Set(
          attendance.map((a) => (a.date && a.date.length >= 7 ? a.date.slice(0, 7) : '')).filter(Boolean)
        )
      ).sort((a, b) => b.localeCompare(a)),
    [attendance]
  );
  const activeAttDate = useMemo(
    () =>
      selectedAttDate && availableAttDates.includes(selectedAttDate)
        ? selectedAttDate
        : availableAttDates[0] || '',
    [selectedAttDate, availableAttDates]
  );
  const activeAttMonth = useMemo(
    () =>
      selectedAttMonth && availableAttMonths.includes(selectedAttMonth)
        ? selectedAttMonth
        : availableAttMonths[0] || '',
    [selectedAttMonth, availableAttMonths]
  );
  const dayRecords = useMemo(
    () => (!activeAttDate ? [] : attendance.filter((a) => a.date === activeAttDate)),
    [attendance, activeAttDate]
  );
  const monthRecords = useMemo(
    () =>
      !activeAttMonth
        ? []
        : attendance
            .filter((a) => a.date && a.date.startsWith(activeAttMonth))
            .sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, activeAttMonth]
  );

  const monthRollupByGroup = useMemo(() => {
    const map = new Map();
    monthRecords.forEach((rec) => {
      const key = `${rec.location || 'Unspecified'} — ${rec.serviceType || 'Service'}`;
      const c = getRecordCounts(rec);
      if (!map.has(key))
        map.set(key, {
          key,
          location: rec.location || 'Unspecified',
          serviceType: rec.serviceType || 'Service',
          sessions: 0,
          adults: 0,
          youths: 0,
          children: 0,
          visitors: 0,
          total: 0,
          offeringPln: 0,
        });
      const row = map.get(key);
      row.sessions += 1;
      row.adults += c.adults;
      row.youths += c.youths;
      row.children += c.children;
      row.visitors += c.visitors;
      row.total += c.total;
      row.offeringPln += Number(rec.offeringPln) || 0;
    });
    return Array.from(map.values());
  }, [monthRecords]);

  const handleAddAttendance = async (e) => {
    e.preventDefault();
    if (!canEnterAttendance) return;
    const recorder = attForm.recordedBy.trim() || viewerName.trim() || 'Authorized Worker';
    const adultMale = Number(attForm.adultMale) || 0;
    const adultFemale = Number(attForm.adultFemale) || 0;
    const youthBoys = Number(attForm.youthBoys) || 0;
    const youthGirls = Number(attForm.youthGirls) || 0;
    const childrenBoys = Number(attForm.childrenBoys) || 0;
    const childrenGirls = Number(attForm.childrenGirls) || 0;
    const visitorMale = Number(attForm.visitorMale) || 0;
    const visitorFemale = Number(attForm.visitorFemale) || 0;
    const entry = {
      id: 'att-' + Date.now(),
      date: attForm.date,
      location: attForm.location.trim(),
      serviceType: attForm.serviceType.trim(),
      period: getQuarterString(attForm.date),
      adultMale,
      adultFemale,
      youthBoys,
      youthGirls,
      childrenBoys,
      childrenGirls,
      visitorMale,
      visitorFemale,
      adults: adultMale + adultFemale,
      youths: youthBoys + youthGirls,
      children: childrenBoys + childrenGirls,
      visitors: visitorMale + visitorFemale,
      offeringPln: canViewOfferings ? Number(attForm.offeringPln) || 0 : 0,
      recordedBy: recorder,
    };
    if (!(await setAttendance([entry, ...attendance]))) return;

    setSelectedAttDate(attForm.date);
    if (attForm.date && attForm.date.length >= 7) {
      setSelectedAttMonth(attForm.date.slice(0, 7));
      setSelectedCohortMonth(attForm.date.slice(0, 7));
    }
    setAttForm({
      ...attForm,
      adultMale: '',
      adultFemale: '',
      youthBoys: '',
      youthGirls: '',
      childrenBoys: '',
      childrenGirls: '',
      visitorMale: '',
      visitorFemale: '',
      offeringPln: '',
      recordedBy: recorder,
    });
  };

  const handleStartEditAttendance = (rec) => {
    if (!canEditModule('attendance')) return;
    setEditingAttId(rec.id);
    setEditAttDraft({
      id: rec.id,
      date: rec.date || '',
      location: rec.location || '',
      serviceType: rec.serviceType || '',
      adultMale: rec.adultMale ?? '',
      adultFemale: rec.adultFemale ?? '',
      youthBoys: rec.youthBoys ?? '',
      youthGirls: rec.youthGirls ?? '',
      childrenBoys: rec.childrenBoys ?? '',
      childrenGirls: rec.childrenGirls ?? '',
      visitorMale: rec.visitorMale ?? '',
      visitorFemale: rec.visitorFemale ?? '',
      offeringPln: rec.offeringPln ?? '',
      recordedBy: rec.recordedBy || '',
    });
  };

  const handleSaveEditedAttendance = async () => {
    if (!canEditModule('attendance') || !editAttDraft) return;
    const prevRec = attendance.find((item) => item.id === editAttDraft.id);
    const adultMale = Number(editAttDraft.adultMale) || 0;
    const adultFemale = Number(editAttDraft.adultFemale) || 0;
    const youthBoys = Number(editAttDraft.youthBoys) || 0;
    const youthGirls = Number(editAttDraft.youthGirls) || 0;
    const childrenBoys = Number(editAttDraft.childrenBoys) || 0;
    const childrenGirls = Number(editAttDraft.childrenGirls) || 0;
    const visitorMale = Number(editAttDraft.visitorMale) || 0;
    const visitorFemale = Number(editAttDraft.visitorFemale) || 0;
    const updatedRec = {
      ...prevRec,
      date: editAttDraft.date || prevRec.date,
      period: getQuarterString(editAttDraft.date || prevRec.date),
      location: (editAttDraft.location || '').trim(),
      serviceType: (editAttDraft.serviceType || '').trim(),
      adultMale,
      adultFemale,
      youthBoys,
      youthGirls,
      childrenBoys,
      childrenGirls,
      visitorMale,
      visitorFemale,
      adults: adultMale + adultFemale,
      youths: youthBoys + youthGirls,
      children: childrenBoys + childrenGirls,
      visitors: visitorMale + visitorFemale,
      offeringPln: canViewOfferings ? Number(editAttDraft.offeringPln) || 0 : prevRec.offeringPln || 0,
      recordedBy: (editAttDraft.recordedBy || '').trim() || prevRec.recordedBy,
    };
    if (
      !(await setAttendance((prev) => prev.map((item) => (item.id === editAttDraft.id ? updatedRec : item))))
    )
      return;

    setEditingAttId(null);
    setEditAttDraft(null);
  };

  const handleDeleteAttendance = (id) => {
    if (!canEditModule('attendance')) return;
    setAttendance(attendance.filter((a) => a.id !== id));
    if (editingAttId === id) {
      setEditingAttId(null);
      setEditAttDraft(null);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <AttendanceForm
          handleAddAttendance={handleAddAttendance}
          canViewOfferings={canViewOfferings}
          knownLocations={knownLocations}
          attForm={attForm}
          setAttForm={setAttForm}
        />

        <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-[#e3e9f3]">
            <div>
              <h4 className="font-bold text-[#0d2247] text-base">
                Attendance Explorer ({attendance.length} total session{attendance.length === 1 ? '' : 's'}{' '}
                logged)
              </h4>
              <p className="text-sm text-slate-500">
                Click a <strong>Date</strong> or <strong>Month</strong> to view records in tabular form
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#f4f6fa] p-1 border border-[#dce3f0] self-start">
              <button
                type="button"
                onClick={() => setAttBrowseMode('date')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition ${attBrowseMode === 'date' ? 'bg-[#0d2247] text-white' : 'text-[#0d2247]'}`}
              >
                By Date
              </button>
              <button
                type="button"
                onClick={() => setAttBrowseMode('month')}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition ${attBrowseMode === 'month' ? 'bg-[#0d2247] text-white' : 'text-[#0d2247]'}`}
              >
                By Month
              </button>
            </div>
          </div>

          {attendance.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#cdd7e8] rounded-xl bg-[#f8fafd]">
              <p className="text-sm font-semibold text-[#0d2247]">
                No service attendance records logged yet.
              </p>
            </div>
          ) : attBrowseMode === 'date' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
                  Click a Date:
                </span>
                {availableAttDates.map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setSelectedAttDate(dt)}
                    className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition ${dt === activeAttDate ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f8fafd] text-[#0d2247] border-[#dce3f0]'}`}
                  >
                    {dt}{' '}
                    <span className="text-xs opacity-75">
                      ({attendance.filter((a) => a.date === dt).length})
                    </span>
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto border border-[#dce3f0] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#dce3f0] text-slate-500 bg-[#f8fafd]">
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3">Service Type</th>
                      <th className="py-2.5 px-3">Adults (M/F)</th>
                      <th className="py-2.5 px-3">Youth (B/G)</th>
                      <th className="py-2.5 px-3">Children (B/G)</th>
                      <th className="py-2.5 px-3">Visitors (M/F)</th>
                      <th className="py-2.5 px-3 font-bold text-[#0d2247]">Total</th>
                      {canViewOfferings && <th className="py-2.5 px-3">Offering</th>}
                      <th className="py-2.5 px-3">Recorded By</th>
                      {canEditModule('attendance') && <th className="py-2.5 px-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {dayRecords.map((rec) => {
                      const c = getRecordCounts(rec);
                      const isEditing =
                        canEditModule('attendance') && editingAttId === rec.id && editAttDraft;
                      if (isEditing) {
                        const draftTotal =
                          (Number(editAttDraft.adultMale) || 0) +
                          (Number(editAttDraft.adultFemale) || 0) +
                          (Number(editAttDraft.youthBoys) || 0) +
                          (Number(editAttDraft.youthGirls) || 0) +
                          (Number(editAttDraft.childrenBoys) || 0) +
                          (Number(editAttDraft.childrenGirls) || 0) +
                          (Number(editAttDraft.visitorMale) || 0) +
                          (Number(editAttDraft.visitorFemale) || 0);
                        return (
                          <tr key={rec.id} className="bg-[#fef9ea]">
                            <td className="py-2.5 px-2">
                              <LocationSelect
                                locations={knownLocations}
                                value={editAttDraft.location}
                                onChange={(e) =>
                                  setEditAttDraft({ ...editAttDraft, location: e.target.value })
                                }
                                className="w-28 px-2 py-1 text-xs font-semibold border border-slate-300 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="text"
                                list="dlbc-service-types-list"
                                autoComplete="off"
                                value={editAttDraft.serviceType}
                                onChange={(e) =>
                                  setEditAttDraft({ ...editAttDraft, serviceType: e.target.value })
                                }
                                className="w-36 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-2 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.adultMale}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, adultMale: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                                <span className="text-xs text-slate-400">/</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.adultFemale}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, adultFemale: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-2 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.youthBoys}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, youthBoys: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                                <span className="text-xs text-slate-400">/</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.youthGirls}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, youthGirls: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-2 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.childrenBoys}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, childrenBoys: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                                <span className="text-xs text-slate-400">/</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.childrenGirls}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, childrenGirls: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-2 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.visitorMale}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, visitorMale: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                                <span className="text-xs text-slate-400">/</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={editAttDraft.visitorFemale}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, visitorFemale: e.target.value })
                                  }
                                  className="w-12 px-1.5 py-1 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-extrabold text-[#0d2247]">{draftTotal}</td>
                            {canViewOfferings && (
                              <td className="py-2.5 px-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={editAttDraft.offeringPln}
                                  onChange={(e) =>
                                    setEditAttDraft({ ...editAttDraft, offeringPln: e.target.value })
                                  }
                                  className="w-20 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                                />
                              </td>
                            )}
                            <td className="py-2.5 px-2">
                              <input
                                type="text"
                                value={editAttDraft.recordedBy}
                                onChange={(e) =>
                                  setEditAttDraft({ ...editAttDraft, recordedBy: e.target.value })
                                }
                                className="w-24 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              />
                            </td>
                            {canEditModule('attendance') && (
                              <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedAttendance}
                                  className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAttId(null);
                                    setEditAttDraft(null);
                                  }}
                                  className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 text-xs font-semibold"
                                >
                                  Cancel
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      }
                      return (
                        <tr key={rec.id} className="hover:bg-[#f8fafd]">
                          <td className="py-2.5 px-3 font-semibold text-[#0d2247]">{rec.location || '—'}</td>
                          <td className="py-2.5 px-3">{rec.serviceType}</td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {c.adults} ({c.adultMale}M/{c.adultFemale}F)
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {c.youths} ({c.youthBoys}B/{c.youthGirls}G)
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {c.children} ({c.childrenBoys}B/{c.childrenGirls}G)
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {c.visitors} ({c.visitorMale}M/{c.visitorFemale}F)
                          </td>
                          <td className="py-2.5 px-3 font-extrabold text-[#0d2247]">{c.total}</td>
                          {canViewOfferings && (
                            <td className="py-2.5 px-3 font-mono">
                              {rec.offeringPln ? `${rec.offeringPln} PLN` : '—'}
                            </td>
                          )}
                          <td className="py-2.5 px-3">{rec.recordedBy}</td>
                          {canEditModule('attendance') && (
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartEditAttendance(rec)}
                                className="px-2.5 py-1 rounded bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6] text-xs font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAttendance(rec.id)}
                                className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                              >
                                Delete
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
                  Click a Month:
                </span>
                {availableAttMonths.map((mo) => (
                  <button
                    key={mo}
                    type="button"
                    onClick={() => setSelectedAttMonth(mo)}
                    className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition ${mo === activeAttMonth ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f8fafd] text-[#0d2247] border-[#dce3f0]'}`}
                  >
                    {mo}{' '}
                    <span className="text-xs opacity-75">
                      ({attendance.filter((a) => a.date && a.date.startsWith(mo)).length})
                    </span>
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto border border-[#dce3f0] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#dce3f0] text-slate-500 bg-[#fef9ea]">
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3">Service Type</th>
                      <th className="py-2.5 px-3">Sessions</th>
                      <th className="py-2.5 px-3">Adults</th>
                      <th className="py-2.5 px-3">Youth</th>
                      <th className="py-2.5 px-3">Children</th>
                      <th className="py-2.5 px-3">Visitors</th>
                      <th className="py-2.5 px-3 font-bold text-[#0d2247]">Monthly Total</th>
                      <th className="py-2.5 px-3 font-bold text-emerald-800">Avg / Service</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {monthRollupByGroup.map((row) => (
                      <tr key={row.key} className="hover:bg-[#f8fafd]">
                        <td className="py-2.5 px-3 font-semibold text-[#0d2247]">{row.location}</td>
                        <td className="py-2.5 px-3">{row.serviceType}</td>
                        <td className="py-2.5 px-3">{row.sessions}</td>
                        <td className="py-2.5 px-3 font-bold">{row.adults}</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-800">{row.youths}</td>
                        <td className="py-2.5 px-3 font-bold text-blue-800">{row.children}</td>
                        <td className="py-2.5 px-3 font-bold text-purple-800">{row.visitors}</td>
                        <td className="py-2.5 px-3 font-extrabold text-[#0d2247]">{row.total}</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-700">
                          {row.sessions ? (row.total / row.sessions).toFixed(1) : 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
