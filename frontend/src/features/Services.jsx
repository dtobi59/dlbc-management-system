import React, { useState } from 'react';
import { Clock3, Plus, Trash2, Edit3, Check } from 'lucide-react';
import { usePortal } from '../app/PortalContext';
export default function Services() {
  const { weeklyServices, setWeeklyServices, canEditModule } = usePortal();
  const [isEditingServices, setIsEditingServices] = useState(false);
  const [servicesDraft, setServicesDraft] = useState([]);

  const startEditingServices = () => {
    if (!canEditModule('plansAndNotices')) return;
    setServicesDraft(weeklyServices.map((s) => ({ ...s })));
    setIsEditingServices(true);
  };

  const handleServiceDraftChange = (id, field, value) => {
    setServicesDraft((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleAddServiceDraft = () => {
    setServicesDraft((prev) => [...prev, { id: 'ws-' + Date.now(), name: '', schedule: '' }]);
  };

  const handleRemoveServiceDraft = (id) => {
    setServicesDraft((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveServices = async (e) => {
    e.preventDefault();
    if (!canEditModule('plansAndNotices')) return;
    const cleaned = servicesDraft
      .filter((s) => s.name.trim() || s.schedule.trim())
      .map((s) => ({
        id: s.id,
        name: s.name.trim() || 'Church Service',
        schedule: s.schedule.trim() || 'Schedule TBD',
      }));
    if (!(await setWeeklyServices(cleaned))) return;
    setIsEditingServices(false);
  };

  return (
    <>
      <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-[#0d2247] text-base flex items-center gap-2">
            <Clock3 className="w-4 h-4 text-[#b47b08]" />
            Weekly services
          </h3>
          {canEditModule('plansAndNotices') && !isEditingServices && (
            <button
              onClick={startEditingServices}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#f4f6fa] hover:bg-[#e6ecf6] text-[#0d2247] border border-[#cbd5e6] transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
        </div>

        {canEditModule('plansAndNotices') && isEditingServices ? (
          <form onSubmit={handleSaveServices} className="space-y-3">
            {servicesDraft.map((svc, idx) => (
              <div key={svc.id} className="p-3 rounded-xl bg-[#fef9ea] border border-[#f2d488] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8a5d05]">
                    Service #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveServiceDraft(svc.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Service name..."
                  value={svc.name}
                  onChange={(e) => handleServiceDraftChange(svc.id, 'name', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white"
                  required
                />
                <input
                  type="text"
                  placeholder="Day, time & venue..."
                  value={svc.schedule}
                  onChange={(e) => handleServiceDraftChange(svc.id, 'schedule', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  required
                />
              </div>
            ))}
            <button
              type="button"
              onClick={handleAddServiceDraft}
              className="w-full py-2 border border-dashed border-slate-300 hover:border-slate-400 rounded-xl text-sm font-semibold text-slate-700 flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add Another Service Day
            </button>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingServices(false)}
                className="px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg"
              >
                <Check className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="text-sm">
            {weeklyServices.length === 0 ? (
              <p className="text-slate-500 py-3 text-center">No weekly service days listed.</p>
            ) : (
              weeklyServices.map((svc) => (
                <div key={svc.id} className="service-line">
                  <Clock3 size={18} />
                  <div>
                    <div className="font-bold text-[#0d2247]">{svc.name}</div>
                    <div className="text-slate-600 mt-0.5">{svc.schedule}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}
