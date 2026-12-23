import React, { useState } from 'react';
import { Trash2, Edit3, Check, Bell, X, MailOpen } from 'lucide-react';
import { createEmptyYearPlan } from '../shared/records';
import { usePortal } from '../app/PortalContext';
export default function Notices() {
  const {
    plansByYear,
    setPlansByYear,
    canEditModule,
    availableYears,
    activePlanYear,
    currentYearData,
    setSelectedPlanYear,
    newYearInput,
    setNewYearInput,
    setSelectedQuarterTab,
  } = usePortal();
  const [newNoticeForm, setNewNoticeForm] = useState({
    title: '',
    date: '',
    audience: '',
    priority: 'Normal',
    body: '',
  });
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [editNoticeDraft, setEditNoticeDraft] = useState(null);
  const handleCreateYear = (e) => {
    e.preventDefault();
    if (!canEditModule('plansAndNotices')) return;
    const yr = newYearInput.trim();
    if (!yr) return;
    if (!plansByYear[yr]) setPlansByYear({ ...plansByYear, [yr]: createEmptyYearPlan() });
    setSelectedPlanYear(yr);
    setSelectedQuarterTab('Q1');
    setEditingNoticeId(null);
    setEditNoticeDraft(null);
    setNewYearInput('');
  };
  const handleAddNotice = async (e) => {
    e.preventDefault();
    if (
      !canEditModule('plansAndNotices') ||
      !activePlanYear ||
      !currentYearData ||
      !newNoticeForm.title.trim()
    )
      return;
    const createdNotice = {
      id: 'not-' + Date.now(),
      ...newNoticeForm,
      date: newNoticeForm.date || new Date().toISOString().slice(0, 10),
    };
    if (
      !(await setPlansByYear({
        ...plansByYear,
        [activePlanYear]: {
          ...currentYearData,
          noticeBoard: [createdNotice, ...currentYearData.noticeBoard],
        },
      }))
    )
      return;

    setNewNoticeForm({ title: '', date: '', audience: '', priority: 'Normal', body: '' });
  };

  const handleStartEditNotice = (notice) => {
    if (!canEditModule('plansAndNotices')) return;
    setEditingNoticeId(notice.id);
    setEditNoticeDraft({ ...notice });
  };

  const handleSaveEditedNotice = async () => {
    if (!canEditModule('plansAndNotices') || !editNoticeDraft || !activePlanYear || !currentYearData) return;
    const updatedNotice = {
      ...editNoticeDraft,
      title: (editNoticeDraft.title || '').trim() || editNoticeDraft.title,
      audience: (editNoticeDraft.audience || '').trim(),
    };
    if (
      !(await setPlansByYear({
        ...plansByYear,
        [activePlanYear]: {
          ...currentYearData,
          noticeBoard: currentYearData.noticeBoard.map((n) =>
            n.id === editNoticeDraft.id ? updatedNotice : n
          ),
        },
      }))
    )
      return;

    setEditingNoticeId(null);
    setEditNoticeDraft(null);
  };

  const handleDeleteNotice = (noticeId) => {
    if (!canEditModule('plansAndNotices') || !activePlanYear || !currentYearData) return;
    setPlansByYear({
      ...plansByYear,
      [activePlanYear]: {
        ...currentYearData,
        noticeBoard: currentYearData.noticeBoard.filter((n) => n.id !== noticeId),
      },
    });
    if (editingNoticeId === noticeId) {
      setEditingNoticeId(null);
      setEditNoticeDraft(null);
    }
  };

  return (
    <>
      <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#b47b08]" />
            <h3 className="font-bold text-[#0d2247] text-lg">Notice board</h3>
          </div>
          {availableYears.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-500 font-medium">Year:</label>
              <select
                value={activePlanYear}
                onChange={(e) => setSelectedPlanYear(e.target.value)}
                className="text-sm font-semibold bg-[#f4f6fa] border border-slate-300 rounded-lg px-3 py-1.5"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!currentYearData ? (
          <div className="empty-notices">
            <MailOpen />
            <strong>No announcements yet</strong>
            {canEditModule('plansAndNotices') ? (
              <form onSubmit={handleCreateYear} className="inline-flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type year..."
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  className="w-40 px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  required
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg"
                >
                  + Create Year
                </button>
              </form>
            ) : (
              <p className="text-sm text-slate-500">Church announcements will appear here when published.</p>
            )}
          </div>
        ) : (
          <>
            {canEditModule('plansAndNotices') && (
              <details className="mb-4">
                <summary className="mb-3">Post an announcement</summary>
                <form
                  onSubmit={handleAddNotice}
                  className="bg-[#f8fafd] border border-[#dce3f0] rounded-xl p-4 mb-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0d2247]">
                    Post New Announcement to {activePlanYear} Notice Board
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder="Announcement title..."
                      value={newNoticeForm.title}
                      onChange={(e) => setNewNoticeForm({ ...newNoticeForm, title: e.target.value })}
                      className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      required
                    />
                    <input
                      type="date"
                      value={newNoticeForm.date}
                      onChange={(e) => setNewNoticeForm({ ...newNoticeForm, date: e.target.value })}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="Audience (type freely)..."
                      value={newNoticeForm.audience}
                      onChange={(e) => setNewNoticeForm({ ...newNoticeForm, audience: e.target.value })}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                    <select
                      value={newNoticeForm.priority}
                      onChange={(e) => setNewNoticeForm({ ...newNoticeForm, priority: e.target.value })}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Normal">Normal Notice</option>
                      <option value="Urgent">Urgent / Priority</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Announcement details..."
                    value={newNoticeForm.body}
                    onChange={(e) => setNewNoticeForm({ ...newNoticeForm, body: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-semibold rounded-lg"
                  >
                    Publish Notice
                  </button>
                </form>
              </details>
            )}

            {currentYearData.noticeBoard.length === 0 ? (
              <div className="empty-notices">
                <MailOpen />
                <strong>No announcements yet</strong>
                <p>New updates for {activePlanYear} will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentYearData.noticeBoard.map((notice) => {
                  const isEditingNotice =
                    canEditModule('plansAndNotices') && editingNoticeId === notice.id && editNoticeDraft;
                  if (isEditingNotice) {
                    return (
                      <div
                        key={notice.id}
                        className="border-2 border-[#eab308] bg-[#fef9ea] rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[#8a5d05]">
                            Editing Announcement
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoticeId(null);
                              setEditNoticeDraft(null);
                            }}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            value={editNoticeDraft.title}
                            onChange={(e) =>
                              setEditNoticeDraft({ ...editNoticeDraft, title: e.target.value })
                            }
                            className="sm:col-span-2 px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white"
                            required
                          />
                          <input
                            type="date"
                            value={editNoticeDraft.date}
                            onChange={(e) => setEditNoticeDraft({ ...editNoticeDraft, date: e.target.value })}
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Audience..."
                            value={editNoticeDraft.audience}
                            onChange={(e) =>
                              setEditNoticeDraft({ ...editNoticeDraft, audience: e.target.value })
                            }
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          />
                          <select
                            value={editNoticeDraft.priority}
                            onChange={(e) =>
                              setEditNoticeDraft({ ...editNoticeDraft, priority: e.target.value })
                            }
                            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Normal">Normal Notice</option>
                            <option value="Urgent">Urgent / Priority</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={editNoticeDraft.body}
                          onChange={(e) => setEditNoticeDraft({ ...editNoticeDraft, body: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoticeId(null);
                              setEditNoticeDraft(null);
                            }}
                            className="px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEditedNotice}
                            className="inline-flex items-center gap-1 px-4 py-1.5 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg"
                          >
                            <Check className="w-4 h-4" />
                            Save Notice
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={notice.id}
                      className="border border-[#dce3f0] rounded-xl p-4 hover:border-[#b9c7df] transition bg-white"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${notice.priority === 'Urgent' ? 'bg-red-100 text-red-700' : 'bg-[#e8effa] text-[#0d2247]'}`}
                            >
                              {notice.priority}
                            </span>
                            <span className="text-sm text-slate-500">
                              {notice.date}
                              {notice.audience ? ` • ${notice.audience}` : ''}
                            </span>
                          </div>
                          <h4 className="font-bold text-[#0d2247] text-base mt-1">{notice.title}</h4>
                        </div>
                        {canEditModule('plansAndNotices') && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEditNotice(notice)}
                              className="text-slate-400 hover:text-[#0d2247] p-1"
                              title="Edit notice"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNotice(notice.id)}
                              className="text-slate-400 hover:text-red-600 p-1"
                              title="Delete notice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{notice.body}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
