import type { DTCEntry, IMReadinessMonitor, Mode06TestResult } from '../types/torque';

export const DTC_DATABASE: Record<
  string,
  Omit<DTCEntry, 'status' | 'freezeFrame'>
> = {
  P0300: {
    code: 'P0300',
    descriptionEn: 'Random/Multiple Cylinder Misfire Detected',
    descriptionAr: 'تقطيع عشوائي / متعدد في الأسطوانات',
    system: 'Ignition',
    severity: 'high',
    causesAr: ['تلف البواجي أو الكويلات', 'تسريب هواء (Vacuum Leak)', 'ضعف ضغط الوقود'],
    causesEn: ['Worn spark plugs or coils', 'Vacuum leak', 'Low fuel pressure']
  },
  P0301: {
    code: 'P0301',
    descriptionEn: 'Cylinder 1 Misfire Detected',
    descriptionAr: 'اكتشاف تقطيع في الأسطوانة رقم 1',
    system: 'Ignition',
    severity: 'high',
    causesAr: ['شمعة الإشعال رقم 1 تالفة', 'ملف الإشعال (كويل) 1 معطل', 'انسداد بخاخ الوقود 1'],
    causesEn: ['Faulty spark plug #1', 'Bad ignition coil #1', 'Clogged fuel injector #1']
  },
  P0420: {
    code: 'P0420',
    descriptionEn: 'Catalyst System Efficiency Below Threshold (Bank 1)',
    descriptionAr: 'كفاءة المحول الحفاز أقل من الحد المطلوب (البنك 1)',
    system: 'Emissions',
    severity: 'medium',
    causesAr: ['تلف دبة التلوث (المحول الحفاز)', 'خلل حساس الأكسجين الخلفي', 'تسريب في نظام العادم'],
    causesEn: ['Degraded catalytic converter', 'Faulty downstream O2 sensor', 'Exhaust leak']
  },
  P0171: {
    code: 'P0171',
    descriptionEn: 'System Too Lean (Bank 1)',
    descriptionAr: 'خليط الوقود فقير جداً (البنك 1)',
    system: 'Fuel / Air',
    severity: 'medium',
    causesAr: ['تسريب هواء بعد حساس MAF', 'اتساخ حساس تدفق الهواء MAF', 'ضعف مضخة الوقود'],
    causesEn: ['Vacuum leak after MAF sensor', 'Dirty MAF sensor', 'Weak fuel pump']
  },
  P0172: {
    code: 'P0172',
    descriptionEn: 'System Too Rich (Bank 1)',
    descriptionAr: 'خليط الوقود غني جداً (البنك 1)',
    system: 'Fuel / Air',
    severity: 'medium',
    causesAr: ['تسييل أحد البخاخات', 'تلف حساس الأكسجين الأمامي', 'انسداد فلتر الهواء'],
    causesEn: ['Leaking fuel injector', 'Faulty upstream O2 sensor', 'Clogged air filter']
  },
  P0128: {
    code: 'P0128',
    descriptionEn: 'Coolant Thermostat Below Regulating Temperature',
    descriptionAr: 'حرارة سائل التبريد أقل من درجة عمل الثرموستات',
    system: 'Cooling',
    severity: 'low',
    causesAr: ['ثرموستات عالق مفتوح', 'خلل حساس حرارة الماء (ECT)'],
    causesEn: ['Thermostat stuck open', 'Faulty ECT sensor']
  },
  P0442: {
    code: 'P0442',
    descriptionEn: 'Evaporative Emission Control System Leak Detected (small leak)',
    descriptionAr: 'تسريب بسيط في نظام أبخرة الوقود (EVAP)',
    system: 'EVAP',
    severity: 'low',
    causesAr: ['غطاء خزان الوقود غير محكم', 'تشقق خرطوم أبخرة الوقود'],
    causesEn: ['Loose gas cap', 'Cracked EVAP hose']
  },
  P0101: {
    code: 'P0101',
    descriptionEn: 'Mass or Volume Air Flow Circuit Range/Performance',
    descriptionAr: 'خلل في نطاق أو أداء حساس تدفق الهواء (MAF)',
    system: 'Air Intake',
    severity: 'medium',
    causesAr: ['اتساخ سلك حساس MAF', 'تسريب في خرطوم السحب'],
    causesEn: ['Dirty MAF element', 'Intake boot leak']
  },
  P0113: {
    code: 'P0113',
    descriptionEn: 'Intake Air Temperature Circuit High Input',
    descriptionAr: 'إشارة عالية من حساس حرارة الهواء الداخل (IAT)',
    system: 'Air Intake',
    severity: 'low',
    causesAr: ['فصل فيش حساس IAT', 'قطع في أسلاك الحساس'],
    causesEn: ['Disconnected IAT sensor', 'Open wire in IAT harness']
  },
  P0130: {
    code: 'P0130',
    descriptionEn: 'O2 Sensor Circuit Malfunction (Bank 1 Sensor 1)',
    descriptionAr: 'عطل دائرة حساس الأكسجين (البنك 1 حساس 1)',
    system: 'O2 Sensor',
    severity: 'medium',
    causesAr: ['تلف حساس الأكسجين الأمامي', 'تماس أو قطع في الأسلاك'],
    causesEn: ['Failed upstream O2 sensor', 'Wiring short or open']
  },
  P0500: {
    code: 'P0500',
    descriptionEn: 'Vehicle Speed Sensor Malfunction',
    descriptionAr: 'عطل حساس سرعة المركبة (VSS)',
    system: 'Speed / ABS',
    severity: 'medium',
    causesAr: ['تلف حساس السرعة', 'مشكلة في وحدة ABS أو الأسلاك'],
    causesEn: ['Faulty VSS sensor', 'ABS module or wiring issue']
  },
  P0700: {
    code: 'P0700',
    descriptionEn: 'Transmission Control System Malfunction',
    descriptionAr: 'عطل في نظام التحكم بناقل الحركة (TCM)',
    system: 'Transmission',
    severity: 'high',
    causesAr: ['أكواد إضافية مخزنة في وحدة القير TCM', 'تلف حساسات أو صمامات القير'],
    causesEn: ['Additional codes stored in TCM', 'Shift solenoid or sensor fault']
  },
  U0100: {
    code: 'U0100',
    descriptionEn: 'Lost Communication With ECM/PCM',
    descriptionAr: 'انقطاع الاتصال مع وحدة التحكم بالمحرك (ECM/PCM)',
    system: 'CAN Network',
    severity: 'high',
    causesAr: ['انخفاض جهد البطارية', 'خلل في أسلاك شبكة CAN أو الفيوزات'],
    causesEn: ['Low battery voltage', 'CAN bus wiring or fuse issue']
  }
};

export const INITIAL_MOCK_DTCS: DTCEntry[] = [
  {
    ...DTC_DATABASE.P0301,
    status: 'stored',
    freezeFrame: {
      rpm: 2680,
      speedKmh: 72,
      coolantC: 91,
      engineLoadPct: 58,
      shortFuelTrimPct: 7.4,
      timestamp: Date.now() - 1000 * 60 * 35
    }
  },
  {
    ...DTC_DATABASE.P0420,
    status: 'stored',
    freezeFrame: {
      rpm: 2150,
      speedKmh: 94,
      coolantC: 93,
      engineLoadPct: 42,
      shortFuelTrimPct: 2.1,
      timestamp: Date.now() - 1000 * 60 * 120
    }
  },
  {
    ...DTC_DATABASE.P0171,
    status: 'pending'
  }
];

export const DEFAULT_IM_MONITORS: IMReadinessMonitor[] = [
  { id: 'misfire', nameEn: 'Misfire', nameAr: 'التقطيع', status: 'ready' },
  { id: 'fuel', nameEn: 'Fuel Sys', nameAr: 'نظام الوقود', status: 'ready' },
  { id: 'catalyst', nameEn: 'Catalyst', nameAr: 'المحول الحفاز', status: 'ready' },
  { id: 'o2', nameEn: 'O2 Sensor', nameAr: 'حساس الأكسجين', status: 'not_ready' },
  { id: 'evap', nameEn: 'EVAP', nameAr: 'أبخرة الوقود', status: 'ready' },
  { id: 'egr', nameEn: 'EGR', nameAr: 'تدوير العادم', status: 'unsupported' }
];

export const MOCK_MODE06_RESULTS: Mode06TestResult[] = [
  {
    tid: '0x01',
    cid: '0x01',
    nameEn: 'O2 Sensor Rich-to-Lean Threshold (B1S1)',
    nameAr: 'عتبة انتقال حساس الأكسجين B1S1 (غني→فقير)',
    value: 0.445,
    min: 0.35,
    max: 0.55,
    units: 'V',
    passed: true
  },
  {
    tid: '0x02',
    cid: '0x01',
    nameEn: 'O2 Sensor Lean-to-Rich Threshold (B1S1)',
    nameAr: 'عتبة انتقال حساس الأكسجين B1S1 (فقير→غني)',
    value: 0.462,
    min: 0.35,
    max: 0.55,
    units: 'V',
    passed: true
  },
  {
    tid: '0x21',
    cid: '0x01',
    nameEn: 'Catalyst Monitor Bank 1 Efficiency',
    nameAr: 'كفاءة المحول الحفاز (البنك 1)',
    value: 0.72,
    min: 0.75,
    max: 1.0,
    units: 'ratio',
    passed: false
  },
  {
    tid: '0x3C',
    cid: '0x01',
    nameEn: 'EVAP Leak Test (0.040 in)',
    nameAr: 'اختبار تسريب أبخرة الوقود (EVAP)',
    value: 14,
    min: 0,
    max: 120,
    units: 'Pa',
    passed: true
  },
  {
    tid: '0xA2',
    cid: '0x01',
    nameEn: 'Cylinder 1 Misfire Count (Current Cycle)',
    nameAr: 'عداد تقطيع الأسطوانة 1 (الدورة الحالية)',
    value: 3,
    min: 0,
    max: 15,
    units: 'count',
    passed: true
  },
  {
    tid: '0xA3',
    cid: '0x01',
    nameEn: 'Cylinder 2 Misfire Count (Current Cycle)',
    nameAr: 'عداد تقطيع الأسطوانة 2 (الدورة الحالية)',
    value: 0,
    min: 0,
    max: 15,
    units: 'count',
    passed: true
  },
  {
    tid: '0x80',
    cid: '0x01',
    nameEn: 'Heated O2 Sensor Heater Resistance (B1S1)',
    nameAr: 'مقاومة سخان حساس الأكسجين B1S1',
    value: 6.8,
    min: 2.0,
    max: 18.0,
    units: 'Ω',
    passed: true
  }
];

export function searchDtcDatabase(query: string) {
  const q = query.trim().toLowerCase();
  const list = Object.values(DTC_DATABASE);
  if (!q) return list;
  return list.filter(
    (d) =>
      d.code.toLowerCase().includes(q) ||
      d.descriptionEn.toLowerCase().includes(q) ||
      d.descriptionAr.toLowerCase().includes(q) ||
      d.system.toLowerCase().includes(q)
  );
}
