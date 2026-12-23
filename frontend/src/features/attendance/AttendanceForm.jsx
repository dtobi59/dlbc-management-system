import React from 'react';
import { LocationSelect } from '../../Locations';
export default function AttendanceForm({
  handleAddAttendance,
  canViewOfferings,
  knownLocations,
  attForm,
  setAttForm,
}) {
  return (
    <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs">
      <h3 className="font-bold text-[#0d2247] text-lg mb-1">Log Service Attendance</h3>
      <p className="text-sm text-slate-500 mb-4">
        Select a location, enter a service type, and log Adults (M/F), Youth (B/G), Children (B/G), and
        Visitors (M/F)
      </p>

      <form onSubmit={handleAddAttendance} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Service Date</label>
            <input
              type="date"
              value={attForm.date}
              onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Location</label>
            <LocationSelect
              locations={knownLocations}
              value={attForm.location}
              onChange={(e) => setAttForm({ ...attForm, location: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">
              Service Type (Type Yourself)
            </label>
            <input
              type="text"
              list="dlbc-service-types-list"
              autoComplete="off"
              placeholder="Type service type..."
              value={attForm.serviceType}
              onChange={(e) => setAttForm({ ...attForm, serviceType: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Recorded By (Name)</label>
            <input
              type="text"
              placeholder="Public visitor"
              value={attForm.recordedBy}
              onChange={(e) => setAttForm({ ...attForm, recordedBy: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#f8fafd] border border-[#dce3f0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0d2247]">Adults</span>
              <span className="text-xs font-semibold text-slate-500">
                Subtotal: {(Number(attForm.adultMale) || 0) + (Number(attForm.adultFemale) || 0)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Male</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.adultMale}
                  onChange={(e) => setAttForm({ ...attForm, adultMale: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Female</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.adultFemale}
                  onChange={(e) => setAttForm({ ...attForm, adultFemale: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-950">Youth</span>
              <span className="text-xs font-semibold text-emerald-700">
                Subtotal: {(Number(attForm.youthBoys) || 0) + (Number(attForm.youthGirls) || 0)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Boys</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.youthBoys}
                  onChange={(e) => setAttForm({ ...attForm, youthBoys: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Girls</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.youthGirls}
                  onChange={(e) => setAttForm({ ...attForm, youthGirls: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-blue-950">Children</span>
              <span className="text-xs font-semibold text-blue-700">
                Subtotal: {(Number(attForm.childrenBoys) || 0) + (Number(attForm.childrenGirls) || 0)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Boys</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.childrenBoys}
                  onChange={(e) => setAttForm({ ...attForm, childrenBoys: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Girls</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.childrenGirls}
                  onChange={(e) => setAttForm({ ...attForm, childrenGirls: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-purple-950">Visitors</span>
              <span className="text-xs font-semibold text-purple-700">
                Subtotal: {(Number(attForm.visitorMale) || 0) + (Number(attForm.visitorFemale) || 0)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Male</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.visitorMale}
                  onChange={(e) => setAttForm({ ...attForm, visitorMale: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Female</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={attForm.visitorFemale}
                  onChange={(e) => setAttForm({ ...attForm, visitorFemale: e.target.value })}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <div className="px-3.5 py-2 rounded-xl bg-[#fef9ea] border border-[#f2d488] text-sm font-bold text-[#0d2247]">
              Grand Total:{' '}
              <span className="text-base font-extrabold">
                {(Number(attForm.adultMale) || 0) +
                  (Number(attForm.adultFemale) || 0) +
                  (Number(attForm.youthBoys) || 0) +
                  (Number(attForm.youthGirls) || 0) +
                  (Number(attForm.childrenBoys) || 0) +
                  (Number(attForm.childrenGirls) || 0) +
                  (Number(attForm.visitorMale) || 0) +
                  (Number(attForm.visitorFemale) || 0)}
              </span>
            </div>
            {canViewOfferings && (
              <div className="w-48">
                <label className="block text-xs font-semibold text-[#0d2247] mb-1">
                  Offering (PLN) <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={attForm.offeringPln}
                  onChange={(e) => setAttForm({ ...attForm, offeringPln: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-semibold rounded-lg"
          >
            + Save Attendance Record
          </button>
        </div>
      </form>
    </div>
  );
}
