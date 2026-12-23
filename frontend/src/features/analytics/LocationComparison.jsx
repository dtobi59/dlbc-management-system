import React from 'react';
export default function LocationComparison({ locationBreakdownData, analyticsMetric }) {
  return (
    <div className="space-y-3">
      <h4 className="font-bold text-brand text-base">Location Comparison</h4>
      {(() => {
        const maxLocAvg = Math.max(...locationBreakdownData.map((l) => l.avg), 1);
        return locationBreakdownData.map((loc) => (
          <div key={loc.location} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-bold text-brand">
                {loc.location} <span className="font-normal text-slate-400">({loc.sessions} sessions)</span>
              </span>
              <span className="font-extrabold text-brand">
                {loc.avg} avg {analyticsMetric === 'offeringPln' ? 'PLN' : ''}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-brand h-3 rounded-full"
                style={{ width: `${Math.round((loc.avg / maxLocAvg) * 100)}%` }}
              />
            </div>
          </div>
        ));
      })()}
    </div>
  );
}
