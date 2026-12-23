import AuditLog from './directory/AuditLog';
import AccessPolicy from './directory/AccessPolicy';
import React, { useState } from 'react';
import PersonForm from './directory/PersonForm';
import PeopleTable from './directory/PeopleTable';
import { LocationManager } from '../Locations';
import { UserManagement } from '../Accounts';
import { usePortal } from '../app/PortalContext';
export default function Directory() {
  const {
    people,
    hasGrant,
    canInvite,
    canEditModule,
    hasOversightView,
    snapshot,
    session,
    reload,
    knownLocations,
    isHeadPastor,
  } = usePortal();
  const [loginTarget, setLoginTarget] = useState(null);
  const [directorySubTab, setDirectorySubTab] = useState('Worker');
  return (
    <>
      <div className="settings-row">
        {(hasGrant('read') || (canInvite && !canEditModule('directory'))) && (
          <details open={!canEditModule('directory')} className="bg-white border rounded-xl p-4">
            <summary className="cursor-pointer font-bold">
              {canEditModule('directory') ? 'Worker logins & roles' : 'Worker accounts'}
            </summary>
            <UserManagement
              actor={snapshot.actor}
              token={session?.access_token}
              reload={reload}
              people={people}
              locations={knownLocations}
              version={snapshot.version}
              showInvite={!canEditModule('directory')}
            />
          </details>
        )}
        {isHeadPastor && (
          <LocationManager locations={knownLocations} token={session?.access_token} reload={reload} />
        )}
        {isHeadPastor && <AccessPolicy />}
      </div>
      {hasOversightView && (
        <div className="space-y-6">
          {canEditModule('directory') && (
            <PersonForm
              loginTarget={loginTarget}
              setLoginTarget={setLoginTarget}
              setDirectorySubTab={setDirectorySubTab}
            />
          )}
          <PeopleTable
            directorySubTab={directorySubTab}
            setDirectorySubTab={setDirectorySubTab}
            startLogin={setLoginTarget}
          />
          {isHeadPastor && <AuditLog />}
        </div>
      )}
    </>
  );
}
