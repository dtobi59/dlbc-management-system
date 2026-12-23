import { useState, useMemo } from 'react';
import { DEFAULT_QUARTERS, normalizeYearPlan } from '../shared/records';
export function usePlan(plansByYear) {
  const availableYears = useMemo(() => Object.keys(plansByYear).sort(), [plansByYear]);
  const [selectedPlanYear, setSelectedPlanYear] = useState('');
  const [newYearInput, setNewYearInput] = useState('');
  const [selectedQuarterTab, setSelectedQuarterTab] = useState('Q1');
  const [customQuarterInput, setCustomQuarterInput] = useState('');
  const activePlanYear = useMemo(
    () =>
      selectedPlanYear && plansByYear[selectedPlanYear]
        ? selectedPlanYear
        : availableYears[availableYears.length - 1] || '',
    [selectedPlanYear, plansByYear, availableYears]
  );
  const currentYearData = useMemo(
    () =>
      !activePlanYear || !plansByYear[activePlanYear] ? null : normalizeYearPlan(plansByYear[activePlanYear]),
    [activePlanYear, plansByYear]
  );
  const yearQuarterKeys = useMemo(
    () =>
      !currentYearData
        ? DEFAULT_QUARTERS
        : Array.from(new Set([...DEFAULT_QUARTERS, ...Object.keys(currentYearData.quarters || {})])),
    [currentYearData]
  );
  const activeQuarterKey = useMemo(
    () =>
      selectedQuarterTab && yearQuarterKeys.includes(selectedQuarterTab)
        ? selectedQuarterTab
        : yearQuarterKeys[0] || 'Q1',
    [selectedQuarterTab, yearQuarterKeys]
  );
  const activeQuarterData = useMemo(
    () =>
      !currentYearData
        ? { team: '', activities: [] }
        : currentYearData.quarters[activeQuarterKey] || { team: '', activities: [] },
    [currentYearData, activeQuarterKey]
  );

  return {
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
  };
}
