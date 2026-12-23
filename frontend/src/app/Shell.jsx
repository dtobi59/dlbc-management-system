import ChurchLogo from '../shared/ChurchLogo';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  ClipboardList,
  UserPlus,
  ChartColumn,
  Users,
  Menu,
  X,
  LogIn,
  LogOut,
  RefreshCw,
  Globe2,
  Check,
  ArrowRight,
} from 'lucide-react';
import { usePortal } from './PortalContext';
import { PasswordSetup } from '../Accounts';
import Login from './Login';
import Overview from '../features/Overview';

const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, Page: Overview },
  {
    id: 'rosters',
    label: 'Ministering Rosters',
    icon: CalendarDays,
    Page: lazy(() => import('../features/Rosters')),
  },
  { id: 'plans', label: 'Strategic Plan', icon: BookOpen, Page: lazy(() => import('../features/Plans')) },
  {
    id: 'attendance',
    label: 'Attendance & Services',
    icon: ClipboardList,
    Page: lazy(() => import('../features/Attendance')),
    allow: (p) => p.canEnterAttendance,
  },
  {
    id: 'newcomers',
    label: 'Newcomers & Follow-Up',
    icon: UserPlus,
    Page: lazy(() => import('../features/Newcomers')),
    allow: (p) => p.canEnterNewcomers,
  },
  {
    id: 'analytics',
    label: 'Growth & Service Analytics',
    icon: ChartColumn,
    Page: lazy(() => import('../features/Analytics')),
    allow: (p) => p.hasOversightView,
  },
  {
    id: 'directory',
    label: 'Workers, Access & Audit',
    icon: Users,
    Page: lazy(() => import('../features/Directory')),
    allow: (p) => p.hasOversightView || p.canInvite || p.hasGrant('read'),
  },
];

function Navigation({ items, current, navigate, close }) {
  const { viewerName, session, roleLabel, accessLevel } = usePortal();
  return (
    <>
      <div className="brand">
        <ChurchLogo />
        <div>
          DLBC Poland<small>Church portal</small>
        </div>
        {close && (
          <button className="ml-auto" onClick={close} aria-label="Close menu">
            <X />
          </button>
        )}
      </div>
      <nav aria-label="Main navigation">
        {items.map(({ id, icon: Icon, label }, i) => (
          <React.Fragment key={id}>
            {(i === 0 || i === 3) && <div className="nav-label">{i ? 'Administration' : 'Church life'}</div>}
            <button aria-current={current === id ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon size={19} />
              {label}
            </button>
          </React.Fragment>
        ))}
      </nav>
      <div className="profile">
        <div className="avatar">{session ? viewerName.slice(0, 1) : <Globe2 size={20} />}</div>
        <div>
          {session ? viewerName : 'Public view'}
          <small>{session ? (accessLevel === 'public_member' ? 'Member' : roleLabel) : 'Guest access'}</small>
        </div>
      </div>
    </>
  );
}

export default function Shell() {
  const portal = usePortal();
  const {
    session,
    leave,
    setup,
    snapshot,
    serverError,
    reload,
    setServerError,
    setFeedback,
    feedback,
    notice,
    busy,
    activeTab,
    setActiveTab,
    knownServiceTypes,
  } = portal;
  const items = pages.filter((item) => !item.allow || item.allow(portal));
  const current = items.find((item) => item.id === activeTab) || items[0];
  const [visited, setVisited] = useState(['overview']);
  const [login, setLogin] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const menu = useRef(null);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    if (!drawer) return;
    menu.current.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawer]);
  const title = useRef(null);
  const navigate = (id) => {
    menu.current?.close();
    setActiveTab(id);
    setVisited((prev) => (prev.includes(id) ? prev : [...prev, id]));
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    setVisited((prev) => prev.filter((id) => items.some((item) => item.id === id)));
    if (current.id !== activeTab) setActiveTab('overview');
  }, [snapshot]);
  async function refresh() {
    setRefreshing(true);
    try {
      await reload();
      setServerError('');
      setFeedback('Records refreshed');
    } catch (error) {
      setServerError(error.message);
    } finally {
      setRefreshing(false);
    }
  }
  if (setup && session) return <PasswordSetup session={session} mode={setup} leave={leave} />;
  if (!snapshot)
    return (
      <div className="loading">
        <ChurchLogo />
        <strong>DLBC Poland</strong>
        {serverError ? (
          <>
            <p role="alert">{serverError}</p>
            <button className="primary" onClick={refresh} disabled={refreshing}>
              Retry
            </button>
          </>
        ) : (
          <p role="status">Loading church records…</p>
        )}
      </div>
    );
  const navigation = { items, current: current.id, navigate };
  return (
    <div className="workspace">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside className="rail">
        <Navigation {...navigation} />
      </aside>
      <dialog
        onClose={() => setDrawer(false)}
        className="drawer"
        ref={menu}
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close();
        }}
      >
        {drawer && (
          <div className="rail">
            <Navigation {...navigation} close={() => menu.current.close()} />
          </div>
        )}
      </dialog>
      <div className="page">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Menu />
          </button>
          <ChurchLogo className="mobile-logo" />
          <h1 tabIndex={-1} ref={title}>
            {current.label}
          </h1>
          <button
            className="refresh"
            title="Refresh shared records"
            disabled={refreshing || busy}
            onClick={refresh}
          >
            <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} />
            <span className="sr-only">Refresh shared records</span>
          </button>
          <button className="primary" onClick={() => (session ? leave() : setLogin(true))}>
            {session ? <LogOut size={17} /> : <LogIn size={17} />}
            {session ? 'Exit Admin' : 'Special Entry'}
          </button>
        </header>
        <main id="content">
          <datalist id="dlbc-service-types-list">
            {knownServiceTypes.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          {notice && (
            <p role="alert" className="banner">
              {notice}
            </p>
          )}
          {serverError && (
            <div role="alert" className="banner error">
              {serverError}
              <button onClick={refresh}>
                Refresh <ArrowRight size={15} />
              </button>
            </div>
          )}
          {items
            .filter((item) => visited.includes(item.id) || item.id === current.id)
            .map(({ Page, id }) => (
              <section
                key={id}
                hidden={id !== current.id}
                className={'feature ' + id}
                inert={busy || undefined}
              >
                <SectionBoundary>
                  <Suspense fallback={<p role="status">Opening section…</p>}>
                    <Page navigate={navigate} />
                  </Suspense>
                </SectionBoundary>
              </section>
            ))}
        </main>
        {busy && (
          <div className="toast" role="status">
            Saving…
          </div>
        )}
        {!busy && feedback && (
          <div className="toast" role="status">
            <Check size={18} />
            {feedback}
          </div>
        )}
      </div>
      {login && <Login close={() => setLogin(false)} />}
    </div>
  );
}

class SectionBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="panel" role="alert">
        <h2>This section could not be opened.</h2>
        <p>Other sections are still available. Reloading will discard unsaved drafts.</p>
        <button className="primary mt-3" onClick={() => location.reload()}>
          Reload portal
        </button>
      </div>
    );
  }
}
