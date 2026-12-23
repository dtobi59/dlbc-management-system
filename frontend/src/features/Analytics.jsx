import { TREND_SERIES_OPTIONS } from './analytics/series';
import TrendChart from './analytics/TrendChart';
import MonthlyBreakdown from './analytics/MonthlyBreakdown';
import ServiceComparison from './analytics/ServiceComparison';
import LocationComparison from './analytics/LocationComparison';
import React, { useState, useMemo } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { getRecordCounts } from '../shared/records';
import { LocationSelect } from '../Locations';
import { usePortal } from '../app/PortalContext';
export default function Analytics() {
  const { attendance, canViewOfferings, knownLocations, selectedCohortMonth, setSelectedCohortMonth } =
    usePortal();

  const [analyticsLocation, setAnalyticsLocation] = useState('');
  const [analyticsChartType, setAnalyticsChartType] = useState('trend');
  const [analyticsServiceFilter, setAnalyticsServiceFilter] = useState('');
  const [analyticsMetric, setAnalyticsMetric] = useState('total');
  const [selectedTrendSeries, setSelectedTrendSeries] = useState(['total']);
  const [showAreaFill, setShowAreaFill] = useState(true);

  const toggleTrendSeries = (key) => {
    setSelectedTrendSeries((prev) => {
      if (prev.includes(key)) return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      return [...prev, key];
    });
  };

  const getMetricValue = (rec, metricKey) => {
    const c = getRecordCounts(rec);
    if (metricKey === 'adults') return c.adults;
    if (metricKey === 'adultMale') return c.adultMale;
    if (metricKey === 'adultFemale') return c.adultFemale;
    if (metricKey === 'youths') return c.youths;
    if (metricKey === 'youthBoys') return c.youthBoys;
    if (metricKey === 'youthGirls') return c.youthGirls;
    if (metricKey === 'children') return c.children;
    if (metricKey === 'childrenBoys') return c.childrenBoys;
    if (metricKey === 'childrenGirls') return c.childrenGirls;
    if (metricKey === 'visitors') return c.visitors;
    if (metricKey === 'visitorMale') return c.visitorMale;
    if (metricKey === 'visitorFemale') return c.visitorFemale;
    if (metricKey === 'maleTotal') return c.maleTotal;
    if (metricKey === 'femaleTotal') return c.femaleTotal;
    if (metricKey === 'offeringPln') return canViewOfferings ? Number(rec.offeringPln) || 0 : 0;
    return c.total;
  };

  const filteredAttendance = useMemo(() => {
    const locQ = analyticsLocation.trim().toLowerCase();
    const svcQ = analyticsServiceFilter.trim().toLowerCase();
    return attendance.filter((a) => {
      const locMatch = !locQ || (a.location || '').toLowerCase() === locQ;
      const svcMatch = !svcQ || (a.serviceType || '').toLowerCase().includes(svcQ);
      return locMatch && svcMatch;
    });
  }, [attendance, analyticsLocation, analyticsServiceFilter]);

  const chronologicalTrendData = useMemo(() => {
    const sorted = [...filteredAttendance].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.map((rec) => {
      const row = {
        id: rec.id,
        label: rec.location ? `${rec.date} (${rec.location})` : rec.date,
        shortDate: rec.date,
        serviceType: rec.serviceType,
        value: getMetricValue(rec, analyticsMetric),
      };
      TREND_SERIES_OPTIONS.forEach((opt) => {
        row[opt.key] = getMetricValue(rec, opt.key);
      });
      return row;
    });
  }, [filteredAttendance, analyticsMetric, canViewOfferings]);
  const cohortMonths = useMemo(() => {
    const set = new Set(
      filteredAttendance.map((a) => (a.date && a.date.length >= 7 ? a.date.slice(0, 7) : '')).filter(Boolean)
    );
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [filteredAttendance]);

  const activeCohortMonth = useMemo(() => {
    if (selectedCohortMonth && cohortMonths.includes(selectedCohortMonth)) return selectedCohortMonth;
    return cohortMonths[0] || '';
  }, [selectedCohortMonth, cohortMonths]);

  const cohortMonthSessions = useMemo(() => {
    const base = activeCohortMonth
      ? filteredAttendance.filter((a) => a.date && a.date.startsWith(activeCohortMonth))
      : filteredAttendance;
    return [...base]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((rec) => {
        const c = getRecordCounts(rec);
        return {
          id: rec.id,
          date: rec.date,
          location: rec.location || 'Unspecified',
          serviceType: rec.serviceType || 'Service',
          adults: c.adults,
          youths: c.youths,
          children: c.children,
          visitors: c.visitors,
          total: c.total,
        };
      });
  }, [filteredAttendance, activeCohortMonth]);

  const cohortMonthSummary = useMemo(
    () =>
      cohortMonthSessions.reduce(
        (acc, s) => ({
          adults: acc.adults + s.adults,
          youths: acc.youths + s.youths,
          children: acc.children + s.children,
          visitors: acc.visitors + s.visitors,
          total: acc.total + s.total,
        }),
        { adults: 0, youths: 0, children: 0, visitors: 0, total: 0 }
      ),
    [cohortMonthSessions]
  );

  const serviceComparisonData = useMemo(() => {
    const locQ = analyticsLocation.trim().toLowerCase();
    const locFiltered = !locQ
      ? attendance
      : attendance.filter((a) => (a.location || '').toLowerCase() === locQ);
    const uniqueTypes = Array.from(new Set(locFiltered.map((a) => a.serviceType).filter(Boolean)));
    return uniqueTypes.map((type) => {
      const recs = locFiltered.filter((a) => a.serviceType === type);
      const totalSum = recs.reduce((s, r) => s + getMetricValue(r, analyticsMetric), 0);
      const avg = recs.length ? +(totalSum / recs.length).toFixed(1) : 0;
      return { type, avg, sessions: recs.length };
    });
  }, [attendance, analyticsLocation, analyticsMetric, canViewOfferings]);

  const locationBreakdownData = useMemo(() => {
    const svcQ = analyticsServiceFilter.trim().toLowerCase();
    const svcFiltered = !svcQ
      ? attendance
      : attendance.filter((a) => (a.serviceType || '').toLowerCase().includes(svcQ));
    const uniqueLocs = Array.from(new Set(svcFiltered.map((a) => a.location).filter(Boolean)));
    return uniqueLocs.map((loc) => {
      const recs = svcFiltered.filter((a) => a.location === loc);
      const sum = recs.reduce((s, r) => s + getMetricValue(r, analyticsMetric), 0);
      return {
        location: loc,
        sessions: recs.length,
        avg: recs.length ? +(sum / recs.length).toFixed(1) : 0,
        total: sum,
      };
    });
  }, [attendance, analyticsServiceFilter, analyticsMetric, canViewOfferings]);

  const firstVal = chronologicalTrendData.length ? chronologicalTrendData[0].value : 0;
  const lastVal = chronologicalTrendData.length
    ? chronologicalTrendData[chronologicalTrendData.length - 1].value
    : 0;
  const overallGrowthPct = firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 100) : 0;
  const avgSelectedMetric = filteredAttendance.length
    ? +(
        filteredAttendance.reduce((s, r) => s + getMetricValue(r, analyticsMetric), 0) /
        filteredAttendance.length
      ).toFixed(1)
    : 0;
  const peakSelectedMetric = filteredAttendance.length
    ? Math.max(...filteredAttendance.map((r) => getMetricValue(r, analyticsMetric)))
    : 0;

  return (
    <>
      <div className="space-y-6">
        <div className="bg-white border border-[#dce3f0] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="font-bold text-[#0d2247] text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#9a6b06]" />
                Growth & Service Analytics
              </h3>
              <p className="text-sm text-slate-500">
                Explore attendance trends, monthly cohorts, service averages, and location comparisons
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                1. Visualization Type
              </label>
              <select
                aria-label="Chart type"
                value={analyticsChartType}
                onChange={(e) => setAnalyticsChartType(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold border border-[#dfc078] rounded-xl bg-[#fef9ea] text-[#0d2247]"
              >
                <option value="trend">Attendance trends</option>
                <option value="cohort_stack">Monthly breakdown</option>
                <option value="service_compare">Service averages</option>
                <option value="location_split">Location comparison</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                2. Summary Metric
              </label>
              <select
                value={analyticsMetric}
                onChange={(e) => setAnalyticsMetric(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl bg-[#f8fafd] text-[#0d2247]"
              >
                <option value="total">Total Attendance</option>
                <option value="maleTotal">All Male</option>
                <option value="femaleTotal">All Female</option>
                <option value="adults">Adults</option>
                <option value="adultMale">Adult Male</option>
                <option value="adultFemale">Adult Female</option>
                <option value="youths">Youth</option>
                <option value="youthBoys">Youth Boys</option>
                <option value="youthGirls">Youth Girls</option>
                <option value="children">Children</option>
                <option value="childrenBoys">Children Boys</option>
                <option value="childrenGirls">Children Girls</option>
                <option value="visitors">Visitors</option>
                <option value="visitorMale">Visitor Male</option>
                <option value="visitorFemale">Visitor Female</option>
                {canViewOfferings && <option value="offeringPln">Offering (PLN)</option>}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                3. Service Type Filter
              </label>
              <input
                type="text"
                list="dlbc-service-types-list"
                autoComplete="off"
                placeholder="Type service to filter..."
                value={analyticsServiceFilter}
                onChange={(e) => setAnalyticsServiceFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl bg-[#f8fafd] text-[#0d2247]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                4. Location Filter
              </label>
              <LocationSelect
                locations={knownLocations}
                filter
                value={analyticsLocation}
                onChange={(e) => setAnalyticsLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl bg-[#f8fafd] text-[#0d2247]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-[#f8fafd] border border-[#dce3f0]">
              <div className="text-xs text-slate-500">Matching Sessions</div>
              <div className="text-xl font-extrabold text-[#0d2247]">{filteredAttendance.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#f8fafd] border border-[#dce3f0]">
              <div className="text-xs text-slate-500">Average per Service</div>
              <div className="text-xl font-extrabold text-[#0d2247]">
                {avgSelectedMetric} {analyticsMetric === 'offeringPln' ? 'PLN' : ''}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#f8fafd] border border-[#dce3f0]">
              <div className="text-xs text-slate-500">Highest Recorded Peak</div>
              <div className="text-xl font-extrabold text-[#9a6b06]">
                {peakSelectedMetric} {analyticsMetric === 'offeringPln' ? 'PLN' : ''}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#f8fafd] border border-[#dce3f0]">
              <div className="text-xs text-slate-500">First-to-Latest Change</div>
              <div
                className={`text-xl font-extrabold ${overallGrowthPct >= 0 ? 'text-emerald-700' : 'text-red-600'}`}
              >
                {overallGrowthPct >= 0 ? `+${overallGrowthPct}%` : `${overallGrowthPct}%`}
              </div>
            </div>
          </div>
        </div>

        {filteredAttendance.length === 0 ? (
          <div className="bg-white border border-dashed border-[#cdd7e8] rounded-2xl p-12 text-center">
            <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h4 className="font-bold text-[#0d2247] text-base">No attendance data matches this filter yet</h4>
          </div>
        ) : (
          <div className="bg-white border border-[#dce3f0] rounded-2xl p-6 shadow-xs">
            {analyticsChartType === 'trend' && (
              <TrendChart
                toggleTrendSeries={toggleTrendSeries}
                chronologicalTrendData={chronologicalTrendData}
                analyticsLocation={analyticsLocation}
                analyticsServiceFilter={analyticsServiceFilter}
                selectedTrendSeries={selectedTrendSeries}
                showAreaFill={showAreaFill}
                setShowAreaFill={setShowAreaFill}
              />
            )}

            {analyticsChartType === 'cohort_stack' && (
              <MonthlyBreakdown
                cohortMonths={cohortMonths}
                filteredAttendance={filteredAttendance}
                activeCohortMonth={activeCohortMonth}
                cohortMonthSessions={cohortMonthSessions}
                cohortMonthSummary={cohortMonthSummary}
                setSelectedCohortMonth={setSelectedCohortMonth}
              />
            )}

            {analyticsChartType === 'service_compare' && (
              <ServiceComparison
                serviceComparisonData={serviceComparisonData}
                analyticsMetric={analyticsMetric}
              />
            )}

            {analyticsChartType === 'location_split' && (
              <LocationComparison
                locationBreakdownData={locationBreakdownData}
                analyticsMetric={analyticsMetric}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
}
