import React from 'react';
import {
  ArrowUpRight,
  CalendarRange,
  BookOpen,
  CalendarDays,
  Users,
  UserRoundCheck,
  ArrowRight,
} from 'lucide-react';
import { usePortal } from '../app/PortalContext';
import { getRecordCounts } from '../shared/records';
import Notices from './Notices';
import Services from './Services';
import landscape from './landscape.svg';

export default function Overview({ navigate }) {
  const { viewerName, currentYearData, rosters, hasOversightView, attendance, people } = usePortal();
  const now = new Date();
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
  const next = rosters.filter((r) => r.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const sundays = attendance.filter((a) => /sunday/i.test(a.serviceType));
  const average = sundays.length
    ? (sundays.reduce((sum, row) => sum + getRecordCounts(row).total, 0) / sundays.length).toFixed(1)
    : '—';
  const workers = people.filter((p) => p.category === 'Worker').length;
  return (
    <>
      <div className="welcome">
        <img className="landscape" src={landscape} alt="" />
        <div className="welcome-copy">
          <div className="eyebrow">
            <CalendarDays size={16} />
            {now.toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'Europe/Warsaw',
            })}
          </div>
          <h2>{viewerName ? 'Welcome, ' + viewerName.split(' ')[0] : 'Welcome to DLBC Poland'}</h2>
          <p>
            {currentYearData?.theme
              ? [currentYearData.theme, currentYearData.bibleReference].filter(Boolean).join(' · ')
              : 'Deeper Life Bible Church • Poland'}
          </p>
          <div className="hero-actions">
            <button onClick={() => navigate('rosters')}>
              View rosters <ArrowRight size={16} />
            </button>
            <button onClick={() => navigate('plans')}>
              <BookOpen size={16} />
              View plan
            </button>
          </div>
        </div>
      </div>
      {hasOversightView && (
        <div className="metrics">
          <button onClick={() => navigate('analytics')}>
            <UserRoundCheck />
            Sunday average<strong>{average}</strong>
          </button>
          <button onClick={() => navigate('directory')}>
            <Users />
            Workers<strong>{workers}</strong>
          </button>
          <button onClick={() => navigate('directory')}>
            <Users />
            Members<strong>{people.length - workers}</strong>
          </button>
        </div>
      )}
      <div className="overview-grid">
        <div>
          <Notices />
        </div>
        <div className="side-stack">
          <Services />
          <section className="panel upcoming">
            <h3>
              <CalendarRange size={19} />
              Next roster
              <button aria-label="View all rosters" onClick={() => navigate('rosters')}>
                <ArrowUpRight size={18} />
              </button>
            </h3>
            {next ? (
              <>
                <strong>{next.serviceType}</strong>
                <p>
                  {next.date} · {next.location}
                </p>
                {next.assignments.map((a, i) => (
                  <div className="duty" key={i}>
                    <time>{a.time}</time>
                    <div>
                      {a.slot}
                      <strong>{a.worker}</strong>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <p>No upcoming rosters have been published.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
