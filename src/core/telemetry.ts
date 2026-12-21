import type {
  LogRecord,
  PIDDefinition,
  TelemetrySnapshot,
  TripSummary,
  VehicleProfile
} from '../types/torque';

export interface FuelCalcOutput {
  lPer100km: number;
  mpg: number;
  kpl: number;
  co2Gkm: number;
}

/**
 * Calculate real-time fuel economy and CO2 emissions supporting petrol, diesel, E85, and hybrid.
 */
export function calculateFuelEconomy(
  mafGs: number,
  speedKmh: number,
  profile: VehicleProfile
): FuelCalcOutput {
  const afr =
    profile.fuelType === 'diesel'
      ? 14.5
      : profile.fuelType === 'e85'
      ? 9.8
      : 14.7;
  const densityGperL =
    profile.fuelType === 'diesel'
      ? 832
      : profile.fuelType === 'e85'
      ? 785
      : 745;
  const co2GperL =
    profile.fuelType === 'diesel'
      ? 2640
      : profile.fuelType === 'e85'
      ? 1610
      : 2310;

  // Liters per hour
  const fuelGs = mafGs / afr;
  let lph = (fuelGs * 3600) / densityGperL;
  if (profile.fuelType === 'hybrid' && speedKmh < 22) {
    lph *= 0.25;
  }
  const trimFactor = 1 + profile.mpgTrim / 100;
  lph *= trimFactor;

  if (speedKmh < 3) {
    return { lPer100km: 0, mpg: 0, kpl: 0, co2Gkm: Math.round(lph * co2GperL) };
  }

  const lPer100km = Math.min(45, Math.max(0.5, (lph / speedKmh) * 100));
  const kpl = 100 / lPer100km;
  const mpg = 235.215 / lPer100km;
  const co2Gkm = (lPer100km / 100) * co2GperL;

  return {
    lPer100km: Number(lPer100km.toFixed(1)),
    mpg: Number(mpg.toFixed(1)),
    kpl: Number(kpl.toFixed(1)),
    co2Gkm: Math.round(co2Gkm)
  };
}

/**
 * Virtual Dyno calculation using vehicle profile, RPM, load, and volumetric efficiency.
 */
export function calculateVirtualDyno(
  rpm: number,
  loadPct: number,
  mafGs: number,
  profile: VehicleProfile
): { hp: number; kw: number; torqueNm: number } {
  const veFactor = Math.max(0.4, Math.min(1.4, profile.volumetricEfficiencyPct / 100));
  const fuelMult = profile.fuelType === 'diesel' ? 1.12 : profile.fuelType === 'e85' ? 1.05 : 1.0;

  // Estimate HP from MAF (~0.85 g/s per HP baseline for petrol, adjusted by VE & fuel)
  const hpFromMaf = (mafGs / 0.85) * veFactor * fuelMult;
  const hpFromDisp = (profile.displacementL * (rpm / 1000) * (loadPct / 100)) * 18.5 * veFactor;
  const hp = Math.max(0, hpFromMaf * 0.65 + hpFromDisp * 0.35);
  const kw = hp * 0.7457;
  const torqueNm = rpm > 100 ? (kw * 9549) / rpm : 0;

  return {
    hp: Math.round(hp),
    kw: Math.round(kw),
    torqueNm: Math.round(torqueNm)
  };
}

/**
 * Exact Torque Pro trackLog-*.csv header & row formatter.
 * Rules from report section 2.5:
 *  - Device Time in milliseconds is the primary time axis
 *  - GPS Time in 1s precision
 *  - '-' written when a sensor reading is missing in that cycle
 */
export function exportTrackLogCsv(
  records: LogRecord[],
  pids: PIDDefinition[]
): string {
  const baseHeaders = [
    'GPS Time',
    'Device Time',
    'Longitude',
    'Latitude',
    'GPS Speed (Meters/second)',
    'Horizontal Dilution of Precision',
    'Altitude',
    'Bearing',
    'G(x)',
    'G(y)',
    'G(z)',
    'G(calibrated)'
  ];

  const pidHeaders = pids.map((p) => (p.units ? `${p.name}(${p.units})` : p.name));
  const headerLine = [...baseHeaders, ...pidHeaders].join(',');

  const rows = records.map((r) => {
    const gpsDate = new Date(r.gpsTime).toISOString();
    const devDate = new Date(r.deviceTime).toISOString();
    const baseCols = [
      gpsDate,
      `${devDate} (${r.deviceTime})`,
      r.longitude.toFixed(6),
      r.latitude.toFixed(6),
      r.gpsSpeedMps.toFixed(2),
      r.hdop.toFixed(1),
      r.altitude.toFixed(1),
      r.bearing.toFixed(1),
      r.gx.toFixed(3),
      r.gy.toFixed(3),
      r.gz.toFixed(3),
      r.gCalibrated.toFixed(3)
    ];

    const pidCols = pids.map((p) => {
      const v = r.values[p.id];
      return v === null || v === undefined || !Number.isFinite(v) ? '-' : v.toFixed(p.decimals ?? 1);
    });

    return [...baseCols, ...pidCols].join(',');
  });

  return [headerLine, ...rows].join('\n');
}

/**
 * Export trip track as KML for Google Earth.
 */
export function exportTripToKml(trip: TripSummary): string {
  const coords = trip.points
    .map((pt) => `${pt.lon.toFixed(6)},${pt.lat.toFixed(6)},0`)
    .join('\n          ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${trip.name}</name>
    <description>Distance: ${trip.distanceKm.toFixed(2)} km | Avg Speed: ${trip.avgSpeedKmh.toFixed(1)} km/h | CO2: ${trip.co2Kg.toFixed(2)} kg</description>
    <Style id="torqueRoute">
      <LineStyle>
        <color>ffffd400</color>
        <width>4</width>
      </LineStyle>
    </Style>
    <Placemark>
      <name>${trip.name}</name>
      <styleUrl>#torqueRoute</styleUrl>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>
          ${coords}
        </coordinates>
      </LineString>
    </Placemark>
  </Document>
</kml>`;
}

/**
 * Build HTTP Query String matching Torque Web Logging (MDPI Entropy spec)
 */
export function buildWebLoggingQuery(
  email: string,
  protocolVersion: string,
  sessionId: string,
  timestampMs: number,
  values: Record<string, number>
): string {
  const params = new URLSearchParams();
  params.set('eml', email || 'driver@example.com');
  params.set('v', protocolVersion || '8');
  params.set('session', sessionId);
  params.set('id', 'org.prowl.torque.clone');
  params.set('time', String(timestampMs));

  for (const [k, v] of Object.entries(values)) {
    params.set(`k${k.toLowerCase()}`, v.toFixed(2));
  }
  return params.toString();
}

export function createInitialTelemetry(): TelemetrySnapshot {
  return {
    lat: 24.7136,
    lon: 46.6753,
    gpsSpeedKmh: 0,
    altitudeM: 612,
    bearingDeg: 45,
    hdop: 0.9,
    gx: 0.01,
    gy: -0.02,
    gz: 0.99,
    estimatedHp: 0,
    estimatedKw: 0,
    estimatedTorqueNm: 0,
    boostPsi: -8.5,
    fuelL100km: 7.4,
    fuelMpg: 31.8,
    fuelKpl: 13.5,
    co2Gkm: 171,
    idlePct: 18,
    cityPct: 52,
    highwayPct: 30,
    zeroToSixtyMphSec: null,
    zeroToHundredKmhSec: null,
    currentAccelRunSec: null,
    isAccelArmed: false
  };
}
