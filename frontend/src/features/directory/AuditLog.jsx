import React, { useState } from 'react';
import { History } from 'lucide-react';
import { usePortal } from '../../app/PortalContext';
export default function AuditLog() {
  const { activityLog } = usePortal();
  const [logActionFilter, setLogActionFilter] = useState('ALL');
  const [logActorFilter, setLogActorFilter] = useState('ALL');
  return (
    <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#e3e9f3]">
        <div>
          <h3 className="font-bold text-[#0d2247] text-lg flex items-center gap-2">
            <History className="w-5 h-5 text-[#0d2247]" />
            Head Pastor Change Activity Log ({activityLog.length})
          </h3>
          <p className="text-sm text-slate-500">
            Shows who made changes, when, what changed, and on which record
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={logActionFilter}
            onChange={(e) => setLogActionFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-[#f8fafd]"
          >
            <option value="ALL">All Actions</option>
            <option value="Created">Created</option>
            <option value="Edited">Edited</option>
            <option value="Deleted">Deleted</option>
            <option value="Marked Executed">Marked Executed</option>
            <option value="Marked Not Executed">Marked Not Executed</option>
            <option value="Permission Changed">Permission Changed</option>
          </select>
          <select
            value={logActorFilter}
            onChange={(e) => setLogActorFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-[#f8fafd]"
          >
            <option value="ALL">All Roles</option>
            <option value="head_pastor">Head Pastor (HP)</option>
            <option value="full_access">Full Access (FA)</option>
            <option value="usher_entry">Usher / Data Entry</option>
          </select>
        </div>
      </div>

      {(() => {
        const visibleLogs = activityLog.filter((entry) => {
          const actionOk = logActionFilter === 'ALL' || entry.action === logActionFilter;
          const actorOk = logActorFilter === 'ALL' || entry.actorRole === logActorFilter;
          return actionOk && actorOk;
        });

        if (visibleLogs.length === 0) {
          return (
            <p className="text-sm text-slate-500 py-6 text-center">
              No recorded changes match the current filter.
            </p>
          );
        }

        return (
          <div className="overflow-x-auto border border-[#dce3f0] rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#dce3f0] text-slate-500 bg-[#f8fafd]">
                  <th className="py-2.5 px-3">When</th>
                  <th className="py-2.5 px-3">Who</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Area & Target</th>
                  <th className="py-2.5 px-3">What Changed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {visibleLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#f8fafd] align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-bold text-[#0d2247]">{entry.actorName}</div>
                      <div className="text-xs text-slate-500">{entry.actorRoleLabel}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-[#eef2f9] text-[#0d2247] text-xs font-bold">
                        {entry.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#0d2247]">{entry.targetLabel}</div>
                      <div className="text-xs text-slate-500">{entry.moduleName}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })()}
    </div>
  );
}
