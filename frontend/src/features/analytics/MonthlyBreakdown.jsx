import React from 'react';
import { Layers } from 'lucide-react';
export default function MonthlyBreakdown({
  cohortMonths,
  filteredAttendance,
  activeCohortMonth,
  cohortMonthSessions,
  cohortMonthSummary,
  setSelectedCohortMonth,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h4 className="font-bold text-[#0d2247] text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#b47b08]" />
            Monthly breakdown
          </h4>
          <p className="text-sm text-slate-500">Choose a month to compare age groups and visitors.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#0d2247] inline-block" /> Adults
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block" /> Youth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-blue-500 inline-block" /> Children
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-purple-500 inline-block" /> Visitors
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Month:</span>
        {cohortMonths.map((mo) => (
          <button
            key={mo}
            type="button"
            onClick={() => setSelectedCohortMonth(mo)}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border transition ${mo === activeCohortMonth ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f8fafd] text-[#0d2247] border-[#dce3f0]'}`}
          >
            {mo}{' '}
            <span className="text-xs opacity-75">
              ({filteredAttendance.filter((a) => a.date && a.date.startsWith(mo)).length})
            </span>
          </button>
        ))}
      </div>

      {(() => {
        const safeTotal = Math.max(cohortMonthSummary.total, 1);
        const aPct = Math.round((cohortMonthSummary.adults / safeTotal) * 100);
        const yPct = Math.round((cohortMonthSummary.youths / safeTotal) * 100);
        const cPct = Math.round((cohortMonthSummary.children / safeTotal) * 100);
        const vPct = Math.max(0, 100 - aPct - yPct - cPct);
        return (
          <div className="p-4 rounded-2xl bg-[#f8fafd] border border-[#dce3f0] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#0d2247]">
                {activeCohortMonth} Cohort Total ({cohortMonthSessions.length} session
                {cohortMonthSessions.length === 1 ? '' : 's'})
              </div>
              <span className="px-3 py-1 rounded-lg bg-[#fef6df] text-[#8a5d05] text-sm font-extrabold">
                {cohortMonthSummary.total} Total
              </span>
            </div>
            <div className="w-full h-5 rounded-full overflow-hidden flex bg-slate-200">
              {cohortMonthSummary.adults > 0 && (
                <div className="bg-[#0d2247] h-full" style={{ width: `${aPct}%` }} />
              )}
              {cohortMonthSummary.youths > 0 && (
                <div className="bg-emerald-500 h-full" style={{ width: `${yPct}%` }} />
              )}
              {cohortMonthSummary.children > 0 && (
                <div className="bg-blue-500 h-full" style={{ width: `${cPct}%` }} />
              )}
              {cohortMonthSummary.visitors > 0 && (
                <div className="bg-purple-500 h-full" style={{ width: `${vPct}%` }} />
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
              <div className="bg-white rounded-xl p-2.5 border border-[#e3e9f3]">
                <div className="text-slate-500 text-xs">Adults</div>
                <div className="font-extrabold text-[#0d2247]">
                  {cohortMonthSummary.adults} ({aPct}%)
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-[#e3e9f3]">
                <div className="text-emerald-700 text-xs">Youth</div>
                <div className="font-extrabold text-emerald-900">
                  {cohortMonthSummary.youths} ({yPct}%)
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-[#e3e9f3]">
                <div className="text-blue-700 text-xs">Children</div>
                <div className="font-extrabold text-blue-900">
                  {cohortMonthSummary.children} ({cPct}%)
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-[#e3e9f3]">
                <div className="text-purple-700 text-xs">Visitors</div>
                <div className="font-extrabold text-purple-900">
                  {cohortMonthSummary.visitors} ({vPct}%)
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="overflow-x-auto border border-[#dce3f0] rounded-xl">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#dce3f0] text-slate-500 bg-[#f8fafd]">
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3">Location</th>
              <th className="py-2.5 px-3">Service</th>
              <th className="py-2.5 px-3">Adults</th>
              <th className="py-2.5 px-3">Youth</th>
              <th className="py-2.5 px-3">Children</th>
              <th className="py-2.5 px-3">Visitors</th>
              <th className="py-2.5 px-3 font-bold text-[#0d2247]">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {cohortMonthSessions.map((s) => (
              <tr key={s.id} className="hover:bg-[#f8fafd]">
                <td className="py-2.5 px-3 font-semibold text-[#0d2247]">{s.date}</td>
                <td className="py-2.5 px-3">{s.location}</td>
                <td className="py-2.5 px-3">{s.serviceType}</td>
                <td className="py-2.5 px-3 font-bold text-[#0d2247]">{s.adults}</td>
                <td className="py-2.5 px-3 font-bold text-emerald-800">{s.youths}</td>
                <td className="py-2.5 px-3 font-bold text-blue-800">{s.children}</td>
                <td className="py-2.5 px-3 font-bold text-purple-800">{s.visitors}</td>
                <td className="py-2.5 px-3 font-extrabold text-[#0d2247]">{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
