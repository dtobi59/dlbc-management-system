import { getPermissions } from './getPermissions';
import { usePlan } from './usePlan';
import { useRecords } from './useRecords';
import React, { useState, useMemo, useEffect } from 'react';
import { createContext, useContext } from 'react';
const PortalContext = createContext(null);
export const usePortal = () => useContext(PortalContext);
export function PortalProvider({ session, leave, notice, recovering, children }) {
  const [feedback, setFeedback] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const { busy, busyRef, setBusy, tokenRef, snapshot, reload, save, serverError, setServerError, setup } =
    useRecords(session, leave, recovering, setFeedback);
  const data = snapshot?.data || {};
  const viewerName = snapshot?.actor.name || '';
  const accessLevel = snapshot?.actor.role || 'public_member';
  const people = data.people || [];
  const weeklyServices = data.weeklyServices || [];
  const attendance = data.attendance || [];
  const newcomers = data.newcomers || [];
  const plansByYear = data.plansByYear || {};
  const rosters = data.rosters || [];
  const faPolicy = data.faPolicy || { canEdit: false, restrictedModules: {} };
  const activityLog = data.activityLog || [];
  const setPeople = (change) => save('people', change);
  const setWeeklyServices = (change) => save('weeklyServices', change);
  const setAttendance = (change) => save('attendance', change);
  const setNewcomers = (change) => save('newcomers', change);
  const setPlansByYear = (change) => save('plansByYear', change);
  const setRosters = (change) => save('rosters', change);
  const setFaPolicy = (change) => save('faPolicy', change);
  const {
    roleLabel,
    isHeadPastor,
    isFullAccessRole,
    hasOversightView,
    canEditModule,
    canExecutePlanStatus,
    canViewOfferings,
    canEnterAttendance,
    canEnterNewcomers,
  } = getPermissions(accessLevel, faPolicy);
  const knownLocations = snapshot?.locations ?? ['Warsaw', 'Gliwice'];

  const knownServiceTypes = useMemo(() => {
    const set = new Set();
    weeklyServices.forEach((ws) => ws.name && set.add(ws.name.trim()));
    attendance.forEach((a) => a.serviceType && set.add(a.serviceType.trim()));
    rosters.forEach((r) => r.serviceType && set.add(r.serviceType.trim()));
    return Array.from(set).filter(Boolean);
  }, [weeklyServices, attendance, rosters]);
  const [selectedCohortMonth, setSelectedCohortMonth] = useState('');
  const hasGrant = (key) => isHeadPastor || snapshot?.actor.permissions?.includes('user.' + key);
  const canInvite = hasGrant('create');
  const {
    availableYears,
    activePlanYear,
    currentYearData,
    yearQuarterKeys,
    activeQuarterKey,
    activeQuarterData,
    selectedPlanYear,
    setSelectedPlanYear,
    newYearInput,
    setNewYearInput,
    selectedQuarterTab,
    setSelectedQuarterTab,
    customQuarterInput,
    setCustomQuarterInput,
  } = usePlan(plansByYear);

  useEffect(() => {
    if (!feedback) return;
    const timeout = setTimeout(() => setFeedback(''), 3200);
    return () => clearTimeout(timeout);
  }, [feedback]);
  return (
    <PortalContext.Provider
      value={{
        data,
        viewerName,
        accessLevel,
        people,
        weeklyServices,
        attendance,
        newcomers,
        plansByYear,
        rosters,
        faPolicy,
        activityLog,
        setPeople,
        setWeeklyServices,
        setAttendance,
        setNewcomers,
        setPlansByYear,
        setRosters,
        setFaPolicy,
        roleLabel,
        isHeadPastor,
        isFullAccessRole,
        hasOversightView,
        canEditModule,
        canExecutePlanStatus,
        canViewOfferings,
        canEnterAttendance,
        canEnterNewcomers,
        knownLocations,
        knownServiceTypes,
        hasGrant,
        canInvite,
        availableYears,
        activePlanYear,
        currentYearData,
        yearQuarterKeys,
        activeQuarterKey,
        activeQuarterData,
        selectedCohortMonth,
        setSelectedCohortMonth,
        selectedPlanYear,
        setSelectedPlanYear,
        newYearInput,
        setNewYearInput,
        selectedQuarterTab,
        setSelectedQuarterTab,
        customQuarterInput,
        setCustomQuarterInput,
        session,
        leave,
        notice,
        reload,
        busy,
        serverError,
        setServerError,
        feedback,
        setFeedback,
        snapshot,
        setup,
        busyRef,
        setBusy,
        tokenRef,
        activeTab,
        setActiveTab,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}
