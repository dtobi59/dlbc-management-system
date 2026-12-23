export function getPermissions(accessLevel, faPolicy) {
  const roleLabel =
    accessLevel === 'head_pastor'
      ? 'Head Pastor (HP)'
      : accessLevel === 'full_access'
        ? 'Full Access (FA)'
        : accessLevel === 'usher_entry'
          ? 'Usher / Data Entry'
          : 'Public View';

  const isHeadPastor = accessLevel === 'head_pastor';
  const isFullAccessRole = accessLevel === 'full_access';
  const hasOversightView = isHeadPastor || isFullAccessRole;

  const canEditModule = (moduleKey) => {
    if (isHeadPastor) return true;
    if (isFullAccessRole) return Boolean(faPolicy.canEdit) && !faPolicy.restrictedModules?.[moduleKey];
    return false;
  };

  const canExecutePlanStatus = isHeadPastor || isFullAccessRole;
  const canViewOfferings = isHeadPastor || (isFullAccessRole && !faPolicy.restrictedModules?.offerings);
  const canEnterAttendance = isHeadPastor || accessLevel === 'usher_entry' || canEditModule('attendance');
  const canEnterNewcomers = isHeadPastor || accessLevel === 'usher_entry' || canEditModule('newcomers');

  return {
    roleLabel,
    isHeadPastor,
    isFullAccessRole,
    hasOversightView,
    canEditModule,
    canExecutePlanStatus,
    canViewOfferings,
    canEnterAttendance,
    canEnterNewcomers,
  };
}
