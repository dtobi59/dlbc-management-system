import React from 'react';
import { Sliders } from 'lucide-react';
import { usePortal } from '../../app/PortalContext';
export default function AccessPolicy() {
  const { isHeadPastor, faPolicy, setFaPolicy } = usePortal();
  const toggleFaEditPermission = () => {
    if (!isHeadPastor) return;
    const nextCanEdit = !faPolicy.canEdit;
    setFaPolicy((prev) => ({ ...prev, canEdit: nextCanEdit }));
  };

  const toggleFaModuleRestriction = (moduleKey, label) => {
    if (!isHeadPastor) return;
    const currentRestricted = Boolean(faPolicy.restrictedModules?.[moduleKey]);
    const nextRestricted = !currentRestricted;
    setFaPolicy((prev) => ({
      ...prev,
      restrictedModules: {
        ...prev.restrictedModules,
        [moduleKey]: nextRestricted,
      },
    }));
  };
  return (
    <details className="panel access-options">
      <summary>Full Access permissions</summary>{' '}
      <div className="bg-white border-2 border-[#dfc078] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="font-bold text-[#0d2247] text-lg flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#9a6b06]" />
              Full Access permissions
            </h3>
            <p className="text-sm text-slate-500">
              FA always has full view access and can click <strong>Executed / Not Executed</strong>. Toggle
              whether FA can edit records and restrict specific areas when needed.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleFaEditPermission}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold border transition shrink-0 ${
              faPolicy.canEdit
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                : 'bg-[#fef9ea] hover:bg-[#fef0c7] text-[#8a5d05] border-[#f2d488]'
            }`}
          >
            {faPolicy.canEdit
              ? 'FA Edit Permission: ENABLED (Click to Restrict)'
              : 'FA Edit Permission: VIEW & EXECUTE ONLY (Click to Grant)'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-3 border-t border-slate-100">
          {[
            { key: 'directory', label: 'Directory' },
            { key: 'offerings', label: 'Offerings' },
            { key: 'rosters', label: 'Rosters' },
            { key: 'plansAndNotices', label: 'Plan & Notices' },
            { key: 'attendance', label: 'Attendance' },
            { key: 'newcomers', label: 'Newcomers' },
          ].map((mod) => {
            const restricted = Boolean(faPolicy.restrictedModules?.[mod.key]);
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => toggleFaModuleRestriction(mod.key, mod.label)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  restricted
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-[#f8fafd] border-[#dce3f0] text-[#0d2247]'
                }`}
              >
                <div className="text-xs font-extrabold">{mod.label}</div>
                <div className="text-[11px] font-semibold mt-0.5">
                  {restricted ? 'Restricted' : 'Allowed'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </details>
  );
}
