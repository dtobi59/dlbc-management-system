import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { LocationSelect } from '../../Locations';
import WorkerPicker from '../../WorkerPicker';
export default function RosterBuilder({
  rosterWorkers,
  handleDraftSlotChange,
  handleAddDraftSlot,
  handleRemoveDraftSlot,
  handleSaveRoster,
  knownLocations,
  setShowRosterBuilder,
  editingRosterId,
  rosterDraft,
  setRosterDraft,
}) {
  return (
    <div className="bg-white border-2 border-[#eab308] rounded-2xl p-5 shadow-md space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h4 className="font-bold text-[#0d2247] text-base">
            {editingRosterId ? 'Edit Ministering Roster' : 'Build Service / Program Roster'}
          </h4>
          <p className="text-sm text-slate-500">
            Enter the program name and date, select a location, then customize duty slots.
          </p>
        </div>
        <button
          aria-label="Close roster builder"
          onClick={() => setShowRosterBuilder(false)}
          className="text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSaveRoster} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Service / Program Name</label>
            <input
              type="text"
              list="dlbc-service-types-list"
              autoComplete="off"
              placeholder="Type service or program name..."
              value={rosterDraft.serviceType}
              onChange={(e) => setRosterDraft({ ...rosterDraft, serviceType: e.target.value })}
              className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-[#fef9ea]"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Date</label>
            <input
              type="date"
              value={rosterDraft.date}
              onChange={(e) => setRosterDraft({ ...rosterDraft, date: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2247] mb-1">Location</label>
            <LocationSelect
              locations={knownLocations}
              value={rosterDraft.location}
              onChange={(e) => setRosterDraft({ ...rosterDraft, location: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>
        </div>

        <div className="space-y-2 bg-[#f8fafd] border border-[#dce3f0] rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-[#0d2247]">
              Program Line-Up & Assigned Ministers / Workers
            </span>
            <button
              type="button"
              onClick={handleAddDraftSlot}
              className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-semibold text-[#0d2247]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Program Slot
            </button>
          </div>
          <p className="text-sm text-slate-600">
            {rosterWorkers.length
              ? 'Select ministers and other workers from the Workers directory.'
              : 'No workers are listed. Add ministers and other workers under Workers, Access & Audit, then refresh shared records.'}
          </p>
          {rosterDraft.assignments.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                placeholder="Time..."
                value={row.time}
                onChange={(e) => handleDraftSlotChange(idx, 'time', e.target.value)}
                className="col-span-3 sm:col-span-2 px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Duty / Ministration Slot..."
                value={row.slot}
                onChange={(e) => handleDraftSlotChange(idx, 'slot', e.target.value)}
                className="col-span-9 sm:col-span-5 px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
              <WorkerPicker
                workers={rosterWorkers}
                value={row.worker}
                slot={idx + 1}
                onSelect={(name) => handleDraftSlotChange(idx, 'worker', name)}
              />
              <button
                type="button"
                aria-label={`Remove slot ${idx + 1}`}
                onClick={() => handleRemoveDraftSlot(idx)}
                className="col-span-2 sm:col-span-1 flex justify-center text-slate-400 hover:text-red-600 py-1.5"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowRosterBuilder(false)}
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 bg-[#0d2247] hover:bg-[#163466] text-white text-sm font-bold rounded-lg"
          >
            {editingRosterId ? 'Save Updated Roster' : 'Publish Roster'}
          </button>
        </div>
      </form>
    </div>
  );
}
