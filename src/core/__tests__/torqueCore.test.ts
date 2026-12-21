import { describe, expect, it } from 'vitest';
import { createTorqueService } from '../aidlService';
import { DEFAULT_SCRIPTS, DEFAULT_SETTINGS } from '../defaults';
import { searchDtcDatabase } from '../dtcDatabase';
import { DEFAULT_DBC_SAMPLE, ELM327Engine, parseDbcFile } from '../elm327';
import { evaluateEquation, validateEquation } from '../equationParser';
import { DEFAULT_PIDS, exportPidsToCsv, importCustomPidsFromCsv } from '../pidDatabase';
import { parseScriptHeaders, runScriptHook } from '../scriptingSandbox';
import {
  buildWebLoggingQuery,
  calculateFuelEconomy,
  calculateVirtualDyno,
  exportTrackLogCsv,
  exportTripToKml
} from '../telemetry';
import { convertMeasurement } from '../units';

describe('Equation Parser (Module 2)', () => {
  it('computes standard RPM formula ((A*256)+B)/4', () => {
    expect(evaluateEquation('((A*256)+B)/4', { bytes: [0x1b, 0x58] })).toBe(1750);
  });

  it('computes Signed(A) two-complement byte', () => {
    expect(evaluateEquation('Signed(A)', { bytes: [250] })).toBe(-6);
    expect(evaluateEquation('Signed(A)', { bytes: [42] })).toBe(42);
  });

  it('supports bit test {A:n}', () => {
    expect(evaluateEquation('{A:0}', { bytes: [0b00001001] })).toBe(1);
    expect(evaluateEquation('{A:1}', { bytes: [0b00001001] })).toBe(0);
    expect(evaluateEquation('{A:3}', { bytes: [0b00001001] })).toBe(1);
  });

  it('supports [hh] Mode 01 PID cross-reference and val{Long Name}', () => {
    const val = evaluateEquation('[0C]/100 + val{Speed}', {
      bytes: [],
      standardPids: { '0C': 2500 },
      namedSensors: { Speed: 80 }
    });
    expect(val).toBe(105);
  });

  it('supports multi-frame lowercase bytes (k, l, m, q, r)', () => {
    const bytes = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(evaluateEquation('k + r', { bytes })).toBe(11 + 18);
  });

  it('rejects malformed equations cleanly', () => {
    expect(validateEquation('((A+B)').valid).toBe(false);
    expect(validateEquation('A + * 2').valid).toBe(false);
  });
});

describe('PID Database & 8-Column CSV (Module 2)', () => {
  it('exports and re-imports Torque 8-column CSV accurately', () => {
    const csv = exportPidsToCsv(DEFAULT_PIDS.slice(0, 3));
    expect(csv.startsWith('Name,ShortName,ModeAndPID,Equation,Min Value,Max Value,Units,Header')).toBe(true);
    const imported = importCustomPidsFromCsv(csv);
    expect(imported.errors.length).toBe(0);
    expect(imported.pids.length).toBe(3);
    expect(imported.pids[0].modeAndPid).toBe('010C');
  });
});

describe('DTC Database (Module 2)', () => {
  it('finds P0301 by code and Arabic/English keywords', () => {
    expect(searchDtcDatabase('P0301').some((d) => d.code === 'P0301')).toBe(true);
    expect(searchDtcDatabase('misfire').length).toBeGreaterThan(0);
    expect(searchDtcDatabase('تقطيع').length).toBeGreaterThan(0);
  });
});

describe('ELM327 Engine & CAN/DBC (Module 1 & 2)', () => {
  it('runs full AT initialization sequence and handles raw commands', () => {
    const elm = new ELM327Engine();
    const res = elm.initialize(DEFAULT_SETTINGS.adapter);
    expect(res.ok).toBe(true);
    expect(elm.isConnected()).toBe(true);
    expect(elm.getCommandLogs().some((l) => l.command === 'ATZ')).toBe(true);
    expect(elm.sendRawCommand('Auto', '04')).toBe('44');
    expect(elm.sendRawCommand('Auto', 'ATRV')).toMatch(/V$/);
  });

  it('enforces exclusive lock semantics', () => {
    const elm = new ELM327Engine();
    elm.initialize(DEFAULT_SETTINGS.adapter);
    expect(elm.requestExclusiveLock('PluginA')).toBe(true);
    expect(elm.requestExclusiveLock('PluginB')).toBe(false);
    expect(elm.releaseExclusiveLock('PluginA')).toBe(true);
    expect(elm.requestExclusiveLock('PluginB')).toBe(true);
  });

  it('parses DBC and decodes live CAN frames', () => {
    const elm = new ELM327Engine();
    elm.stepSimulation(0.5);
    const msgs = parseDbcFile(DEFAULT_DBC_SAMPLE);
    expect(msgs.length).toBe(2);
    const frames = elm.generateCanFrames(msgs);
    expect(frames.some((f) => f.decodedName === 'ENGINE_DATA')).toBe(true);
  });
});

describe('Telemetry, CSV/KML Logging & Units (Module 3)', () => {
  it('calculates virtual dyno & fuel economy (petrol and diesel)', () => {
    const dyno = calculateVirtualDyno(5200, 90, 120, DEFAULT_SETTINGS.vehicle);
    expect(dyno.hp).toBeGreaterThan(80);
    expect(dyno.torqueNm).toBeGreaterThan(100);

    const petrol = calculateFuelEconomy(14, 80, DEFAULT_SETTINGS.vehicle);
    const diesel = calculateFuelEconomy(14, 80, { ...DEFAULT_SETTINGS.vehicle, fuelType: 'diesel' });
    expect(petrol.lPer100km).toBeGreaterThan(0);
    expect(diesel.co2Gkm).not.toBe(petrol.co2Gkm);
  });

  it('exports exact Torque trackLog CSV headers with "-" for missing sensor values', () => {
    const csv = exportTrackLogCsv(
      [
        {
          gpsTime: 1700000000000,
          deviceTime: 1700000000123,
          longitude: 46.6753,
          latitude: 24.7136,
          gpsSpeedMps: 20,
          hdop: 0.9,
          altitude: 612,
          bearing: 45,
          gx: 0.01,
          gy: -0.02,
          gz: 0.99,
          gCalibrated: 1.0,
          values: { '010C': 2400, '010D': null }
        }
      ],
      DEFAULT_PIDS.slice(0, 2)
    );
    expect(csv).toContain('GPS Time,Device Time,Longitude,Latitude,GPS Speed (Meters/second)');
    expect(csv.endsWith(',-')).toBe(true);
  });

  it('builds KML and Web Logging query string', () => {
    const kml = exportTripToKml({
      id: 't1',
      name: 'Test',
      startedAt: 0,
      endedAt: 1,
      distanceKm: 5,
      avgSpeedKmh: 50,
      maxSpeedKmh: 80,
      avgFuelL100: 7,
      co2Kg: 1.2,
      idlePct: 10,
      cityPct: 50,
      highwayPct: 40,
      points: [{ lat: 24.7, lon: 46.6, speedKmh: 50, rpm: 2000, t: 1 }]
    });
    expect(kml).toContain('<kml');
    const qs = buildWebLoggingQuery('test@mail.com', '8', 's1', 123, { c: 2000 });
    expect(qs).toContain('eml=test%40mail.com');
    expect(qs).toContain('kc=2000.00');
  });

  it('converts unified metric/imperial units cleanly', () => {
    const mph = convertMeasurement(100, 'km/h', { unitSystem: 'imperial', customUnits: DEFAULT_SETTINGS.customUnits });
    expect(mph.unit).toBe('mph');
    expect(Math.round(mph.value)).toBe(62);
    const f = convertMeasurement(100, '°C', { unitSystem: 'imperial', customUnits: DEFAULT_SETTINGS.customUnits });
    expect(f.unit).toBe('°F');
    expect(Math.round(f.value)).toBe(212);
  });
});

describe('AIDL ITorqueService (Module 5)', () => {
  it('supports documented modern methods and profile store', () => {
    const elm = new ELM327Engine();
    elm.initialize(DEFAULT_SETTINGS.adapter);
    const svc = createTorqueService({
      elm,
      getPids: () => DEFAULT_PIDS,
      getActivePidIds: () => ['010C', '010D'],
      getReadings: () => ({}),
      getSettings: () => DEFAULT_SETTINGS,
      getLoggedItemCount: () => 42,
      getPidReadSpeed: () => 48,
      onAddCustomPids: () => {},
      onOverridePidValue: () => {}
    });

    expect(svc.getVersion()).toBe(12108);
    expect(svc.isConnectedToECU()).toBe(true);
    expect(svc.getNumberOfLoggedItems()).toBe(42);
    expect(svc.storeInProfile('k1', 'v1')).toBe(true);
    expect(svc.retrieveProfileData('k1')).toBe('v1');
    expect(svc.translate('Fault Codes')).toBe('أكواد الأعطال');
  });
});

describe('Scripting Sandbox (Module 6)', () => {
  it('validates mandatory headers and runs whitelisted hooks', () => {
    const s = DEFAULT_SCRIPTS[0];
    expect(parseScriptHeaders(s.code).errors.length).toBe(0);
    const res = runScriptHook(s, 'onInit', {
      sensors: { '0105': 92 },
      vehicle: DEFAULT_SETTINGS.vehicle
    });
    expect(res.ok).toBe(true);
    expect(res.output[0]).toContain('Thermal Guard initialized');
  });

  it('blocks forbidden globals outside whitelist', () => {
    const bad = {
      ...DEFAULT_SCRIPTS[0],
      code: DEFAULT_SCRIPTS[0].code.replace('Log.info("Thermal Guard stopped cleanly.");', 'window.alert("hack");')
    };
    const res = runScriptHook(bad, 'stop', {
      sensors: {},
      vehicle: DEFAULT_SETTINGS.vehicle
    });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Sandbox security violation');
  });
});
