import React, { useId, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ł', 'l');

export default function WorkerPicker({ workers, value, slot, onSelect }) {
  const id = useId();
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(0);
  const open = query !== null;
  const selected = value === 'Unassigned' ? '' : value;
  const words = normalize(query || '').trim().split(/\s+/);
  const matches = open ? workers.filter(name => {
    const text = normalize(name);
    return words.every(word => text.includes(word));
  }) : [];
  const options = query?.trim() ? matches : ['', ...matches];
  const index = Math.min(active, options.length - 1);

  function choose(name) {
    onSelect(name);
    setQuery(null);
  }

  function search(text) {
    setQuery(text);
    setActive(0);
    const list = document.getElementById(id);
    if (list) list.scrollTop = 0;
  }

  function navigate(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setQuery(null);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (index >= 0) choose(options[index]);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      if (!open) return search('');
      const next = Math.max(0, Math.min(options.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
      setActive(next);
      document.getElementById(id + '-' + next)?.scrollIntoView({block:'nearest'});
    }
  }

  return <div className="relative col-span-10 sm:col-span-4 min-w-0">
    <input role="combobox" aria-label={`Minister or worker for slot ${slot}`} autoComplete="off"
      aria-autocomplete="list" aria-expanded={open} aria-controls={open ? id : undefined}
      aria-activedescendant={open && index >= 0 ? id + '-' + index : undefined}
      className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:ring-2 focus:ring-blue-500"
      placeholder={open ? 'Search workers…' : 'Unassigned · Search workers'}
      value={query ?? selected} onChange={event => search(event.target.value)}
      onFocus={() => search('')} onClick={() => { if (!open) search(''); }}
      onBlur={() => setQuery(null)} onKeyDown={navigate}/>
    {selected && !open
      ? <button type="button" aria-label={`Clear worker for slot ${slot}`} onClick={() => choose('')}
          className="absolute right-0 top-0 p-2.5 text-slate-500"><X size={16}/></button>
      : <ChevronDown size={16} className="pointer-events-none absolute right-3 top-3 text-slate-500"/>}
    {selected && !workers.includes(selected) && <small>{selected} (no longer listed)</small>}
    {open && <div className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white text-sm shadow-lg">
      <div role="status" className="px-3 py-2 text-xs text-slate-600">
        {matches.length ? `${matches.length} matching worker${matches.length === 1 ? '' : 's'}` : 'No matching workers'}
      </div>
      <ul id={id} role="listbox" aria-label="Workers" className="max-h-48 overflow-y-auto overscroll-contain">
        {options.map((name, i) => <li key={name} id={id + '-' + i} role="option" aria-selected={i === index}
          className={`cursor-pointer break-words px-3 py-2.5 hover:bg-blue-50 ${i === index ? 'bg-blue-100 font-semibold' : ''}`}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(name)}>
          {name || 'Unassigned'}
        </li>)}
      </ul>
    </div>}
  </div>;
}
