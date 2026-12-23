export const DEFAULT_QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
export const createEmptyYearPlan = () => ({
  theme: '',
  bibleReference: '',
  themeDescription: '',
  noticeBoard: [],
  quarters: {
    Q1: { team: '', activities: [] },
    Q2: { team: '', activities: [] },
    Q3: { team: '', activities: [] },
    Q4: { team: '', activities: [] },
  },
});

export const normalizeYearPlan = (raw) => {
  const base = createEmptyYearPlan();
  if (!raw || typeof raw !== 'object') return base;

  const normalizedQuarters = { ...base.quarters };
  if (raw.quarters && typeof raw.quarters === 'object') {
    Object.entries(raw.quarters).forEach(([qKey, qVal]) => {
      normalizedQuarters[qKey] = {
        team: typeof qVal?.team === 'string' ? qVal.team : '',
        activities: Array.isArray(qVal?.activities)
          ? qVal.activities.map((act) => ({
              id: act.id || 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
              activity: act.activity || '',
              date: act.date || '',
              target: act.target || '',
              description: typeof act.description === 'string' ? act.description : '',
              executionStatus: act.executionStatus === 'executed' ? 'executed' : 'not_executed',
            }))
          : [],
      };
    });
  }

  return {
    theme: typeof raw.theme === 'string' ? raw.theme : '',
    bibleReference: typeof raw.bibleReference === 'string' ? raw.bibleReference : '',
    themeDescription: typeof raw.themeDescription === 'string' ? raw.themeDescription : '',
    noticeBoard: Array.isArray(raw.noticeBoard) ? raw.noticeBoard : [],
    quarters: normalizedQuarters,
  };
};
export const getRecordCounts = (rec) => {
  const adultMale = Number(rec.adultMale) || 0;
  const adultFemale = Number(rec.adultFemale) || 0;
  const youthBoys = Number(rec.youthBoys) || 0;
  const youthGirls = Number(rec.youthGirls) || 0;
  const childrenBoys = Number(rec.childrenBoys) || 0;
  const childrenGirls = Number(rec.childrenGirls) || 0;
  const visitorMale = Number(rec.visitorMale) || 0;
  const visitorFemale = Number(rec.visitorFemale) || 0;

  const hasGenderFields =
    'adultMale' in rec ||
    'adultFemale' in rec ||
    'youthBoys' in rec ||
    'youthGirls' in rec ||
    'childrenBoys' in rec ||
    'childrenGirls' in rec ||
    'visitorMale' in rec ||
    'visitorFemale' in rec;

  const adults = hasGenderFields ? adultMale + adultFemale : Number(rec.adults) || 0;
  const youths = hasGenderFields ? youthBoys + youthGirls : Number(rec.youths) || 0;
  const children = hasGenderFields ? childrenBoys + childrenGirls : Number(rec.children) || 0;
  const visitors = hasGenderFields ? visitorMale + visitorFemale : Number(rec.visitors) || 0;
  const maleTotal = adultMale + youthBoys + childrenBoys + visitorMale;
  const femaleTotal = adultFemale + youthGirls + childrenGirls + visitorFemale;
  const total = adults + youths + children + visitors;

  return {
    adultMale,
    adultFemale,
    youthBoys,
    youthGirls,
    childrenBoys,
    childrenGirls,
    visitorMale,
    visitorFemale,
    adults,
    youths,
    children,
    visitors,
    maleTotal,
    femaleTotal,
    total,
  };
};

export const getWeekNumberInMonth = (dateStr) => {
  if (!dateStr || dateStr.length < 10) return 1;
  const day = parseInt(dateStr.slice(8, 10), 10);
  if (Number.isNaN(day) || day < 1) return 1;
  return Math.min(5, Math.ceil(day / 7));
};
export const getQuarterString = (dateStr) => {
  if (!dateStr) return '';
  const [y, m] = dateStr.split('-');
  return `${y}-Q${Math.ceil(parseInt(m, 10) / 3)}`;
};
