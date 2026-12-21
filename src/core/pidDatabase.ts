import type { PIDDefinition } from '../types/torque';

export const DEFAULT_PIDS: PIDDefinition[] = [
  // Standard OBD-II Mode 01
  {
    id: '010C',
    name: 'Engine RPM',
    nameAr: 'دورات المحرك',
    shortName: 'RPM',
    modeAndPid: '010C',
    equation: '((A*256)+B)/4',
    min: 0,
    max: 8000,
    warningThreshold: 6500,
    units: 'rpm',
    header: 'Auto',
    category: 'engine',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '010D',
    name: 'Speed',
    nameAr: 'السرعة',
    shortName: 'Speed',
    modeAndPid: '010D',
    equation: 'A',
    min: 0,
    max: 240,
    warningThreshold: 140,
    units: 'km/h',
    header: 'Auto',
    category: 'speed',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '0105',
    name: 'Engine Coolant Temperature',
    nameAr: 'حرارة سائل التبريد',
    shortName: 'Coolant',
    modeAndPid: '0105',
    equation: 'A-40',
    min: -40,
    max: 140,
    warningThreshold: 105,
    units: '°C',
    header: 'Auto',
    category: 'temperature',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '0104',
    name: 'Engine Load',
    nameAr: 'حمل المحرك',
    shortName: 'Load',
    modeAndPid: '0104',
    equation: 'A*100/255',
    min: 0,
    max: 100,
    warningThreshold: 92,
    units: '%',
    header: 'Auto',
    category: 'engine',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '0111',
    name: 'Throttle Position',
    nameAr: 'موضع الدعسة',
    shortName: 'Throttle',
    modeAndPid: '0111',
    equation: 'A*100/255',
    min: 0,
    max: 100,
    units: '%',
    header: 'Auto',
    category: 'engine',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '010F',
    name: 'Intake Air Temperature',
    nameAr: 'حرارة الهواء الداخل',
    shortName: 'IAT',
    modeAndPid: '010F',
    equation: 'A-40',
    min: -40,
    max: 120,
    warningThreshold: 65,
    units: '°C',
    header: 'Auto',
    category: 'temperature',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '0110',
    name: 'Mass Air Flow Rate',
    nameAr: 'تدفق الهواء (MAF)',
    shortName: 'MAF',
    modeAndPid: '0110',
    equation: '((A*256)+B)/100',
    min: 0,
    max: 250,
    units: 'g/s',
    header: 'Auto',
    category: 'air_turbo',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '010B',
    name: 'Intake Manifold Pressure',
    nameAr: 'ضغط مجمع السحب (MAP)',
    shortName: 'MAP',
    modeAndPid: '010B',
    equation: 'A',
    min: 0,
    max: 255,
    units: 'kPa',
    header: 'Auto',
    category: 'air_turbo',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '010E',
    name: 'Timing Advance',
    nameAr: 'توقيت الإشعال',
    shortName: 'Timing',
    modeAndPid: '010E',
    equation: 'A/2-64',
    min: -64,
    max: 64,
    units: '°',
    header: 'Auto',
    category: 'engine',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '0106',
    name: 'Short Term Fuel Trim Bank 1',
    nameAr: 'تعديل الوقود القصير B1',
    shortName: 'STFT1',
    modeAndPid: '0106',
    equation: '(A-128)*100/128',
    min: -35,
    max: 35,
    warningThreshold: 20,
    units: '%',
    header: 'Auto',
    category: 'fuel',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '0107',
    name: 'Long Term Fuel Trim Bank 1',
    nameAr: 'تعديل الوقود الطويل B1',
    shortName: 'LTFT1',
    modeAndPid: '0107',
    equation: '(A-128)*100/128',
    min: -35,
    max: 35,
    warningThreshold: 18,
    units: '%',
    header: 'Auto',
    category: 'fuel',
    isStandard: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: '0114',
    name: 'O2 Sensor Bank 1 Sensor 1',
    nameAr: 'حساس الأكسجين B1S1',
    shortName: 'O2 B1S1',
    modeAndPid: '0114',
    equation: 'A/200',
    min: 0,
    max: 1.275,
    units: 'V',
    header: 'Auto',
    category: 'oxygen',
    isStandard: true,
    ecuSupported: true,
    decimals: 2
  },
  {
    id: '0115',
    name: 'O2 Sensor Bank 1 Sensor 2',
    nameAr: 'حساس الأكسجين B1S2',
    shortName: 'O2 B1S2',
    modeAndPid: '0115',
    equation: 'A/200',
    min: 0,
    max: 1.275,
    units: 'V',
    header: 'Auto',
    category: 'oxygen',
    isStandard: true,
    ecuSupported: true,
    decimals: 2
  },
  {
    id: '0142',
    name: 'Control Module Voltage',
    nameAr: 'جهد وحدة التحكم / البطارية',
    shortName: 'Voltage',
    modeAndPid: '0142',
    equation: '((A*256)+B)/1000',
    min: 9,
    max: 16,
    warningThreshold: 15.2,
    units: 'V',
    header: 'Auto',
    category: 'electrical',
    isStandard: true,
    ecuSupported: true,
    decimals: 2
  },
  {
    id: '012F',
    name: 'Fuel Tank Level',
    nameAr: 'مستوى الوقود بالخزان',
    shortName: 'Fuel Lvl',
    modeAndPid: '012F',
    equation: 'A*100/255',
    min: 0,
    max: 100,
    units: '%',
    header: 'Auto',
    category: 'fuel',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '0146',
    name: 'Ambient Air Temperature',
    nameAr: 'حرارة الجو الخارجي',
    shortName: 'Ambient',
    modeAndPid: '0146',
    equation: 'A-40',
    min: -40,
    max: 60,
    units: '°C',
    header: 'Auto',
    category: 'temperature',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '0133',
    name: 'Barometric Pressure',
    nameAr: 'الضغط الجوي',
    shortName: 'Baro',
    modeAndPid: '0133',
    equation: 'A',
    min: 50,
    max: 120,
    units: 'kPa',
    header: 'Auto',
    category: 'air_turbo',
    isStandard: true,
    ecuSupported: true,
    decimals: 0
  },
  // Calculated / Derived / Enhanced PIDs
  {
    id: 'CALC_BOOST',
    name: 'Turbo Boost & Vacuum',
    nameAr: 'ضغط التيربو والفراغ',
    shortName: 'Boost',
    modeAndPid: 'CALC',
    equation: '(val{Intake Manifold Pressure}-val{Barometric Pressure})*0.145038',
    min: -15,
    max: 30,
    warningThreshold: 22,
    units: 'psi',
    header: 'Auto',
    category: 'air_turbo',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: 'CALC_FUEL_ECONOMY',
    name: 'Fuel Economy',
    nameAr: 'استهلاك الوقود اللحظي',
    shortName: 'Fuel Econ',
    modeAndPid: 'CALC',
    equation: 'val{Mass Air Flow Rate}',
    min: 0,
    max: 30,
    units: 'L/100km',
    header: 'Auto',
    category: 'fuel',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 1
  },
  {
    id: 'CALC_HP',
    name: 'Horsepower (Dyno)',
    nameAr: 'القدرة الحصانية (داينو)',
    shortName: 'Power',
    modeAndPid: 'CALC',
    equation: '([0C]/1000)*25',
    min: 0,
    max: 450,
    units: 'HP',
    header: 'Auto',
    category: 'engine',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: 'CALC_TORQUE',
    name: 'Engine Torque (Dyno)',
    nameAr: 'عزم الدوران (داينو)',
    shortName: 'Torque',
    modeAndPid: 'CALC',
    equation: '([0C]/1000)*40',
    min: 0,
    max: 600,
    units: 'Nm',
    header: 'Auto',
    category: 'engine',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '22202F',
    name: 'Oil Temperature',
    nameAr: 'حرارة زيت المحرك',
    shortName: 'OilTemp',
    modeAndPid: '22202F',
    equation: '((A*256)+B)/10-273.15',
    min: -40,
    max: 150,
    warningThreshold: 125,
    units: '°C',
    header: '7E0',
    category: 'temperature',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '221E1C',
    name: 'Transmission Fluid Temp',
    nameAr: 'حرارة زيت القير',
    shortName: 'TransTemp',
    modeAndPid: '221E1C',
    equation: '((A*256)+B)/16-40',
    min: -20,
    max: 140,
    warningThreshold: 115,
    units: '°C',
    header: '7E1',
    category: 'transmission',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: true,
    decimals: 0
  },
  {
    id: '221156',
    name: 'Catalyst Temperature B1S1',
    nameAr: 'حرارة المحول الحفاز',
    shortName: 'CatTemp',
    modeAndPid: '221156',
    equation: '((A*256)+B)/10-40',
    min: 0,
    max: 950,
    warningThreshold: 850,
    units: '°C',
    header: '7E0',
    category: 'emissions',
    isStandard: false,
    isEnhanced: true,
    ecuSupported: false,
    decimals: 0
  },
  {
    id: 'GPS_SPEED',
    name: 'GPS Speed',
    nameAr: 'سرعة GPS',
    shortName: 'GPS Spd',
    modeAndPid: 'GPS',
    equation: 'A',
    min: 0,
    max: 240,
    units: 'km/h',
    header: 'Auto',
    category: 'gps',
    isStandard: false,
    ecuSupported: true,
    decimals: 0
  }
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Import Torque Pro 8-column Extended PIDs CSV:
 * Name, ShortName, ModeAndPID, Equation, Min Value, Max Value, Units, Header
 */
export function importCustomPidsFromCsv(csvText: string): { pids: PIDDefinition[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const pids: PIDDefinition[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const cols = parseCsvLine(line);
    // Skip header row
    if (
      idx === 0 &&
      cols[0]?.toLowerCase().includes('name') &&
      cols[2]?.toLowerCase().includes('mode')
    ) {
      return;
    }

    if (cols.length < 4) {
      errors.push(`Line ${idx + 1}: expected at least 4 columns (got ${cols.length})`);
      return;
    }

    const name = cols[0];
    const shortName = cols[1] || name.slice(0, 10);
    const modeAndPid = (cols[2] || '').toUpperCase().replace(/\s+/g, '');
    const equation = cols[3] || 'A';
    const min = parseFloat(cols[4] ?? '0');
    const max = parseFloat(cols[5] ?? '100');
    const units = cols[6] || '';
    const header = cols[7] || 'Auto';

    if (!name || !modeAndPid) {
      errors.push(`Line ${idx + 1}: missing Name or ModeAndPID`);
      return;
    }

    pids.push({
      id: `CUSTOM_${modeAndPid}_${pids.length}`,
      name,
      nameAr: name,
      shortName,
      modeAndPid,
      equation,
      min: Number.isFinite(min) ? min : 0,
      max: Number.isFinite(max) ? max : 100,
      units,
      header,
      category: 'custom',
      isStandard: false,
      isCustom: true,
      ecuSupported: true,
      decimals: 1
    });
  });

  return { pids, errors };
}

/**
 * Export custom PIDs to Torque Pro 8-column CSV format
 */
export function exportPidsToCsv(pids: PIDDefinition[]): string {
  const header = 'Name,ShortName,ModeAndPID,Equation,Min Value,Max Value,Units,Header';
  const escape = (s: string) => (s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s);
  const rows = pids.map((p) =>
    [
      escape(p.name),
      escape(p.shortName),
      escape(p.modeAndPid),
      escape(p.equation),
      String(p.min),
      String(p.max),
      escape(p.units),
      escape(p.header)
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
