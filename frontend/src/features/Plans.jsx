import React, { useState } from 'react';
import { Trash2, Edit3, Check, BookOpen, X } from 'lucide-react';
import { createEmptyYearPlan } from '../shared/records';
import { usePortal } from '../app/PortalContext';
export default function Plans() {
  const {
    plansByYear,
    setPlansByYear,
    canEditModule,
    canExecutePlanStatus,
    availableYears,
    activePlanYear,
    currentYearData,
    yearQuarterKeys,
    activeQuarterKey,
    activeQuarterData,
    setSelectedPlanYear,
    newYearInput,
    setNewYearInput,
    setSelectedQuarterTab,
    customQuarterInput,
    setCustomQuarterInput,
  } = usePortal();
  const [newActivityForm, setNewActivityForm] = useState({
    activity: '',
    date: '',
    target: '',
    description: '',
    executionStatus: 'not_executed',
  });
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [editActivityDraft, setEditActivityDraft] = useState(null);

  const handleCreateYear = (e) => {
    e.preventDefault();
    if (!canEditModule('plansAndNotices')) return;
    const yr = newYearInput.trim();
    if (!yr) return;
    if (!plansByYear[yr]) setPlansByYear({ ...plansByYear, [yr]: createEmptyYearPlan() });
    setSelectedPlanYear(yr);
    setSelectedQuarterTab('Q1');
    setEditingActivityId(null);
    setEditActivityDraft(null);
    setNewYearInput('');
  };
  const handleDeleteYear = (yrToDelete) => {
    if (!canEditModule('plansAndNotices') || !yrToDelete || !plansByYear[yrToDelete]) return;
    if (
      !window.confirm(
        `Delete ${yrToDelete} completely, including its theme, notice board posts, and all quarter plans?`
      )
    )
      return;
    const updated = { ...plansByYear };
    delete updated[yrToDelete];
    setPlansByYear(updated);
    const remaining = Object.keys(updated).sort();
    setSelectedPlanYear(remaining.length > 0 ? remaining[remaining.length - 1] : '');
    setEditingActivityId(null);
    setEditActivityDraft(null);
  };

  const handleUpdateYearField = (field, newVal) => {
    if (!canEditModule('plansAndNotices') || !activePlanYear || !currentYearData) return;
    const prevVal = currentYearData[field] || '';
    if (prevVal === newVal) return;
    setPlansByYear({ ...plansByYear, [activePlanYear]: { ...currentYearData, [field]: newVal } });
  };

  const handleAddQuarterTab = (e) => {
    e.preventDefault();
    if (!canEditModule('plansAndNotices')) return;
    const qLabel = customQuarterInput.trim();
    if (!qLabel || !activePlanYear || !currentYearData) return;
    setPlansByYear({
      ...plansByYear,
      [activePlanYear]: {
        ...currentYearData,
        quarters: {
          ...currentYearData.quarters,
          [qLabel]: currentYearData.quarters[qLabel] || { team: '', activities: [] },
        },
      },
    });
    setSelectedQuarterTab(qLabel);
    setEditingActivityId(null);
    setEditActivityDraft(null);
    setCustomQuarterInput('');
  };

  const handleUpdateQuarterTeam = (newTeam) => {
    if (!canEditModule('plansAndNotices') || !activePlanYear || !currentYearData) return;
    const existingQ = currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] };
    if (existingQ.team === newTeam) return;
    setPlansByYear({
      ...plansByYear,
      [activePlanYear]: {
        ...currentYearData,
        quarters: { ...currentYearData.quarters, [activeQuarterKey]: { ...existingQ, team: newTeam } },
      },
    });
  };

  const handleAddQuarterActivity = async (e) => {
    e.preventDefault();
    if (
      !canEditModule('plansAndNotices') ||
      !activePlanYear ||
      !currentYearData ||
      !newActivityForm.activity.trim()
    )
      return;
    const existingQ = currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] };
    const createdActivity = {
      id: 'act-' + Date.now(),
      activity: newActivityForm.activity.trim(),
      date: newActivityForm.date.trim(),
      target: newActivityForm.target.trim(),
      description: newActivityForm.description.trim(),
      executionStatus: newActivityForm.executionStatus,
    };
    if (
      !(await setPlansByYear({
        ...plansByYear,
        [activePlanYear]: {
          ...currentYearData,
          quarters: {
            ...currentYearData.quarters,
            [activeQuarterKey]: { ...existingQ, activities: [...existingQ.activities, createdActivity] },
          },
        },
      }))
    )
      return;

    setNewActivityForm({
      activity: '',
      date: '',
      target: '',
      description: '',
      executionStatus: 'not_executed',
    });
  };

  // FA can execute/toggle status ("Executed" / "Not Executed") even when editing is locked
  const handleSetActivityStatus = (activityId, statusValue) => {
    if (!canExecutePlanStatus || !activePlanYear || !currentYearData) return;
    const existingQ = currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] };
    setPlansByYear({
      ...plansByYear,
      [activePlanYear]: {
        ...currentYearData,
        quarters: {
          ...currentYearData.quarters,
          [activeQuarterKey]: {
            ...existingQ,
            activities: existingQ.activities.map((item) =>
              item.id === activityId ? { ...item, executionStatus: statusValue } : item
            ),
          },
        },
      },
    });
  };

  const handleStartEditActivity = (item) => {
    if (!canEditModule('plansAndNotices')) return;
    setEditingActivityId(item.id);
    setEditActivityDraft({ ...item });
  };

  const handleSaveEditedActivity = async () => {
    if (!canEditModule('plansAndNotices') || !editActivityDraft || !activePlanYear || !currentYearData)
      return;
    const existingQ = currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] };
    const updatedItem = {
      ...editActivityDraft,
      activity: editActivityDraft.activity.trim() || editActivityDraft.activity,
      date: editActivityDraft.date.trim(),
      target: editActivityDraft.target.trim(),
    };
    if (
      !(await setPlansByYear({
        ...plansByYear,
        [activePlanYear]: {
          ...currentYearData,
          quarters: {
            ...currentYearData.quarters,
            [activeQuarterKey]: {
              ...existingQ,
              activities: existingQ.activities.map((item) =>
                item.id === editActivityDraft.id ? updatedItem : item
              ),
            },
          },
        },
      }))
    )
      return;

    setEditingActivityId(null);
    setEditActivityDraft(null);
  };

  const handleDeleteQuarterActivity = (activityId) => {
    if (!canEditModule('plansAndNotices') || !activePlanYear || !currentYearData) return;
    const existingQ = currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] };
    setPlansByYear({
      ...plansByYear,
      [activePlanYear]: {
        ...currentYearData,
        quarters: {
          ...currentYearData.quarters,
          [activeQuarterKey]: {
            ...existingQ,
            activities: existingQ.activities.filter((item) => item.id !== activityId),
          },
        },
      },
    });
    if (editingActivityId === activityId) {
      setEditingActivityId(null);
      setEditActivityDraft(null);
    }
  };
  const quarterActivities = activeQuarterData.activities || [];
  const executedCount = quarterActivities.filter((a) => a.executionStatus === 'executed').length;
  const notExecutedCount = quarterActivities.filter((a) => a.executionStatus === 'not_executed').length;

  return (
    <>
      <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#e3e9f3] pb-4">
          <div>
            <h3 className="font-bold text-[#0d2247] text-lg">Annual Strategic Plan & Vision Tracker</h3>
            <p className="text-sm text-slate-500">
              Click a quarter tab to view activities, dates, targets, descriptions, and execution status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {availableYears.map((yr) => (
              <button
                key={yr}
                onClick={() => {
                  setSelectedPlanYear(yr);
                  setEditingActivityId(null);
                  setEditActivityDraft(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition ${activePlanYear === yr ? 'bg-[#0d2247] text-white shadow-xs' : 'bg-[#f4f6fa] text-[#0d2247] hover:bg-[#e6ecf6] border border-[#dce3f0]'}`}
              >
                {yr}
              </button>
            ))}
            {canEditModule('plansAndNotices') && (
              <form onSubmit={handleCreateYear} className="flex items-center gap-1.5 ml-1">
                <input
                  type="text"
                  placeholder="Type year..."
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  className="w-32 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg"
                  required
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#eab308] hover:bg-[#facc15] text-[#0d2247] text-sm font-bold rounded-lg"
                >
                  + Year
                </button>
              </form>
            )}
          </div>
        </div>

        {!currentYearData ? (
          <div className="py-12 text-center border border-dashed border-[#cdd7e8] rounded-2xl bg-[#f8fafd] space-y-3">
            <BookOpen className="w-8 h-8 text-[#0d2247]/50 mx-auto" />
            <h4 className="font-bold text-[#0d2247] text-base">No Strategic Plan Year Created Yet</h4>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {canEditModule('plansAndNotices')
                ? 'Type a year above and click "+ Year" to begin planning.'
                : 'No annual strategic plan has been published yet.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-gradient-to-br from-[#fef9ea] to-[#fffdf7] border border-[#ebc978] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#8a5d05]">
                  {activePlanYear} Theme, Scripture & Vision Note
                </span>
                {canEditModule('plansAndNotices') && (
                  <button
                    type="button"
                    onClick={() => handleDeleteYear(activePlanYear)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete {activePlanYear}
                  </button>
                )}
              </div>
              {canEditModule('plansAndNotices') ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-8">
                      <label className="block text-xs font-bold text-[#0d2247] mb-1">Theme Title</label>
                      <input
                        type="text"
                        key={activePlanYear + '-theme-' + currentYearData.theme}
                        defaultValue={currentYearData.theme}
                        onBlur={(e) => handleUpdateYearField('theme', e.target.value)}
                        placeholder={`Type ${activePlanYear} theme...`}
                        className="w-full bg-white border border-[#dfc078] rounded-xl px-3.5 py-2 text-base font-bold text-[#0d2247]"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-xs font-bold text-[#0d2247] mb-1">Bible Reference</label>
                      <input
                        type="text"
                        key={activePlanYear + '-bibleReference-' + currentYearData.bibleReference}
                        defaultValue={currentYearData.bibleReference}
                        onBlur={(e) => handleUpdateYearField('bibleReference', e.target.value)}
                        placeholder="e.g., Romans 8:29..."
                        className="w-full bg-white border border-[#dfc078] rounded-xl px-3.5 py-2 text-sm font-semibold text-[#0d2247]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0d2247] mb-1">
                      Theme Description / Summary
                    </label>
                    <textarea
                      rows={2}
                      key={activePlanYear + '-themeDescription-' + currentYearData.themeDescription}
                      defaultValue={currentYearData.themeDescription}
                      onBlur={(e) => handleUpdateYearField('themeDescription', e.target.value)}
                      placeholder="Add a brief description or spiritual emphasis..."
                      className="w-full bg-white border border-[#dfc078] rounded-xl px-3.5 py-2 text-sm text-slate-700"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-lg font-extrabold text-[#0d2247]">
                      {currentYearData.theme || '—'}
                    </span>
                    {currentYearData.bibleReference && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0d2247] text-white text-xs font-bold">
                        {currentYearData.bibleReference}
                      </span>
                    )}
                  </div>
                  {currentYearData.themeDescription && (
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {currentYearData.themeDescription}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#e3e9f3] pb-3">
              <div className="flex flex-wrap items-center gap-2">
                {yearQuarterKeys.map((qKey) => {
                  const qObj = currentYearData.quarters[qKey] || { team: '', activities: [] };
                  const isSelected = qKey === activeQuarterKey;
                  const doneCount = (qObj.activities || []).filter(
                    (a) => a.executionStatus === 'executed'
                  ).length;
                  return (
                    <button
                      key={qKey}
                      type="button"
                      onClick={() => {
                        setSelectedQuarterTab(qKey);
                        setEditingActivityId(null);
                        setEditActivityDraft(null);
                      }}
                      className={`px-4 py-2 rounded-xl text-sm font-extrabold transition flex items-center gap-2 border ${isSelected ? 'bg-[#0d2247] text-white border-[#0d2247] shadow-xs' : 'bg-[#f8fafd] hover:bg-[#eef3fa] text-[#0d2247] border-[#dce3f0]'}`}
                    >
                      <span>{qKey}</span>
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-md ${isSelected ? 'bg-[#1a386e] text-white' : 'bg-white text-slate-600 border border-[#dce3f0]'}`}
                      >
                        {doneCount}/{qObj.activities.length}
                      </span>
                    </button>
                  );
                })}
              </div>
              {canEditModule('plansAndNotices') && (
                <form onSubmit={handleAddQuarterTab} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Custom quarter tab..."
                    value={customQuarterInput}
                    onChange={(e) => setCustomQuarterInput(e.target.value)}
                    className="w-36 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-[#f8fafd]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6] text-sm font-bold rounded-lg"
                  >
                    + Quarter
                  </button>
                </form>
              )}
            </div>

            <div className="border border-[#dce3f0] rounded-2xl p-5 bg-[#f9fbfe] space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white border border-[#dce3f0] rounded-2xl p-4">
                <div className="lg:col-span-8 space-y-1.5">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-[#0d2247]">
                    {activeQuarterKey} Driving Team (Multiple Names / Leads)
                  </label>
                  {canEditModule('plansAndNotices') ? (
                    <textarea
                      rows={3}
                      key={activePlanYear + activeQuarterKey + (activeQuarterData.team || '')}
                      defaultValue={activeQuarterData.team || ''}
                      onBlur={(e) => handleUpdateQuarterTeam(e.target.value)}
                      placeholder={`Type team members or lead driving ${activeQuarterKey}...`}
                      className="w-full px-3.5 py-2 text-sm font-semibold text-[#0d2247] border border-[#cbd5e6] rounded-xl bg-[#fcfdfe] leading-relaxed"
                    />
                  ) : (
                    <div className="p-3 rounded-xl bg-[#f8fafd] border border-[#e3e9f3] text-sm font-semibold text-[#0d2247] whitespace-pre-line min-h-[72px]">
                      {activeQuarterData.team || 'Unassigned'}
                    </div>
                  )}
                </div>
                <div className="lg:col-span-4 flex flex-col justify-between bg-[#f8fafd] border border-[#e3e9f3] rounded-xl p-3.5 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {activeQuarterKey} Execution Overview
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white border border-[#dce3f0] rounded-lg p-2">
                      <div className="text-xs text-slate-500">Activities</div>
                      <div className="text-lg font-extrabold text-[#0d2247]">{quarterActivities.length}</div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                      <div className="text-xs text-emerald-700">Executed</div>
                      <div className="text-lg font-extrabold text-emerald-800">{executedCount}</div>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-lg p-2">
                      <div className="text-xs text-rose-700">Not Exec.</div>
                      <div className="text-lg font-extrabold text-rose-800">{notExecutedCount}</div>
                    </div>
                  </div>
                </div>
              </div>
              {canEditModule('plansAndNotices') && (
                <form
                  onSubmit={handleAddQuarterActivity}
                  className="bg-white border border-[#dce3f0] rounded-2xl p-4 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0d2247]">
                    Add New Activity to {activeQuarterKey}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                    <div className="lg:col-span-5">
                      <label className="block text-xs font-semibold text-[#0d2247] mb-1">Activity</label>
                      <input
                        type="text"
                        value={newActivityForm.activity}
                        onChange={(e) => setNewActivityForm({ ...newActivityForm, activity: e.target.value })}
                        placeholder={`Type ${activeQuarterKey} activity...`}
                        className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div className="lg:col-span-3">
                      <label className="block text-xs font-semibold text-[#0d2247] mb-1">Date</label>
                      <input
                        type="text"
                        value={newActivityForm.date}
                        onChange={(e) => setNewActivityForm({ ...newActivityForm, date: e.target.value })}
                        placeholder="Type date or date range..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-xs font-semibold text-[#0d2247] mb-1">Target</label>
                      <input
                        type="text"
                        value={newActivityForm.target}
                        onChange={(e) => setNewActivityForm({ ...newActivityForm, target: e.target.value })}
                        placeholder="Type target..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <button
                        type="submit"
                        className="w-full px-4 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg transition"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0d2247] mb-1">
                      Activity Description / Notes (up to ~3 lines)
                    </label>
                    <textarea
                      rows={3}
                      value={newActivityForm.description}
                      onChange={(e) =>
                        setNewActivityForm({ ...newActivityForm, description: e.target.value })
                      }
                      placeholder="Add extra context, scope, venue, or instructions..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-[#fcfdfe] leading-relaxed"
                    />
                  </div>
                </form>
              )}

              <div className="bg-white border border-[#dce3f0] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-[#0d2247] text-white flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-bold">
                    {activePlanYear} • {activeQuarterKey} Activities
                    {activeQuarterData.team ? ` — ${activeQuarterData.team.replace(/\n+/g, ', ')}` : ''}
                  </span>
                  <span className="text-white font-semibold">{quarterActivities.length} item(s)</span>
                </div>

                {quarterActivities.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    No activities added for {activeQuarterKey} in {activePlanYear} yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#e6ecf6]">
                    {quarterActivities.map((item, idx) => {
                      const isExec = item.executionStatus === 'executed';
                      const isNotExec = item.executionStatus === 'not_executed';
                      const isEditingThis =
                        canEditModule('plansAndNotices') &&
                        editingActivityId === item.id &&
                        editActivityDraft;
                      return (
                        <div key={item.id} className="p-4 hover:bg-[#f8fafd] transition">
                          {isEditingThis ? (
                            <div className="bg-[#fef9ea] border border-[#f2d488] rounded-xl p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-[#8a5d05]">
                                  Editing Activity #{idx + 1} ({activeQuarterKey})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingActivityId(null);
                                    setEditActivityDraft(null);
                                  }}
                                  className="text-slate-400 hover:text-slate-600"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                                <div className="sm:col-span-6">
                                  <input
                                    type="text"
                                    value={editActivityDraft.activity}
                                    onChange={(e) =>
                                      setEditActivityDraft({ ...editActivityDraft, activity: e.target.value })
                                    }
                                    className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white"
                                  />
                                </div>
                                <div className="sm:col-span-3">
                                  <input
                                    type="text"
                                    value={editActivityDraft.date}
                                    onChange={(e) =>
                                      setEditActivityDraft({ ...editActivityDraft, date: e.target.value })
                                    }
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                                  />
                                </div>
                                <div className="sm:col-span-3">
                                  <input
                                    type="text"
                                    value={editActivityDraft.target}
                                    onChange={(e) =>
                                      setEditActivityDraft({ ...editActivityDraft, target: e.target.value })
                                    }
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                                  />
                                </div>
                              </div>
                              <textarea
                                rows={3}
                                value={editActivityDraft.description}
                                onChange={(e) =>
                                  setEditActivityDraft({ ...editActivityDraft, description: e.target.value })
                                }
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white leading-relaxed"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingActivityId(null);
                                    setEditActivityDraft(null);
                                  }}
                                  className="px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSaveEditedActivity}
                                  className="inline-flex items-center gap-1 px-4 py-1.5 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg"
                                >
                                  <Check className="w-4 h-4" />
                                  Save Activity
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                              <div className="space-y-1.5 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-[#eef2f9] text-[#0d2247] text-xs font-extrabold">
                                    #{idx + 1}
                                  </span>
                                  <h4 className="text-base font-bold text-[#0d2247] break-words">
                                    {item.activity}
                                  </h4>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                                  <span>
                                    <strong className="text-[#0d2247]">Date:</strong> {item.date || '—'}
                                  </span>
                                  <span>
                                    <strong className="text-[#0d2247]">Target:</strong> {item.target || '—'}
                                  </span>
                                </div>
                                <div className="mt-1.5 p-2.5 rounded-xl bg-[#f8fafd] border border-[#e6ecf6] text-sm text-slate-700 leading-relaxed line-clamp-3 min-h-[60px]">
                                  {item.description ? (
                                    item.description
                                  ) : (
                                    <span className="text-slate-400 italic">No extra description added.</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap sm:flex-nowrap lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 shrink-0">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={!canExecutePlanStatus}
                                    onClick={() => handleSetActivityStatus(item.id, 'executed')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${isExec ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-emerald-50'}`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${isExec ? 'bg-white text-emerald-700 border-white' : 'border-slate-400'}`}
                                    >
                                      {isExec && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                    </span>
                                    Executed
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canExecutePlanStatus}
                                    onClick={() => handleSetActivityStatus(item.id, 'not_executed')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${isNotExec ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-rose-50'}`}
                                  >
                                    <span
                                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${isNotExec ? 'bg-white text-rose-700 border-white' : 'border-slate-400'}`}
                                    >
                                      {isNotExec && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                    </span>
                                    Not Executed
                                  </button>
                                </div>
                                {canEditModule('plansAndNotices') && (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditActivity(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6]"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteQuarterActivity(item.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
