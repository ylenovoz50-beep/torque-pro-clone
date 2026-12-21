import type { AppSettings, LiveReading, PIDDefinition } from '../types/torque';
import type { ELM327Engine } from './elm327';
import { getPreferredUnitString } from './units';

/**
 * Module 5: ITorqueService (org.prowl.torque.remote)
 * Complete non-deprecated method surface documented in Torque Pro 1.12.108 report (pages 7–8).
 */
export interface ITorqueServiceContract {
  getVersion(): number;
  isConnectedToECU(): boolean;
  getProtocolNumber(): number;
  getProtocolName(): string;
  listAllPIDs(): string[];
  listActivePIDs(): string[];
  listECUSupportedPIDs(): string[];
  getPIDValues(pids: string[]): number[];
  getPIDInformation(pidIDs: string[]): string[];
  getPIDUpdateTime(pidIDs: string[]): number[];
  getPIDRawResponse(obdCommand: string): string;
  hasFullPermissions(): boolean;
  sendCommandGetResponse(header: string, command: string): string;
  sendPIDDataV2(
    pluginName: string,
    names: string[],
    shortNames: string[],
    modeAndPids: string[],
    equations: string[],
    mins: number[],
    maxs: number[],
    units: string[]
  ): boolean;
  sendPIDDataPrivateV2(
    pluginName: string,
    names: string[],
    shortNames: string[],
    modeAndPids: string[],
    equations: string[],
    mins: number[],
    maxs: number[],
    units: string[]
  ): boolean;
  setPIDInformation(name: string, shortName: string, unit: string, value: number, stringValue?: string): boolean;
  requestExclusiveLock(pluginName: string): boolean;
  releaseExclusiveLock(pluginName: string, startDiagnostic: boolean): boolean;
  getVehicleProfileInformation(): string[];
  storeInProfile(key: string, value: string): boolean;
  retrieveProfileData(key: string): string;
  getPIDReadSpeed(): number;
  getConfiguredSpeed(): number;
  getDataErrorCount(): number;
  isFileLoggingEnabled(): boolean;
  isWebLoggingEnabled(): boolean;
  getNumberOfLoggedItems(): number;
  getPreferredUnit(unit: string): string;
  translate(text: string): string;
}

const AR_TRANSLATIONS: Record<string, string> = {
  'Realtime Information': 'المعلومات اللحظية',
  'Fault Codes': 'أكواد الأعطال',
  'Map View': 'عرض الخريطة',
  'Test Results': 'نتائج الفحص',
  Graphing: 'الرسوم البيانية',
  'Adapter Status': 'حالة المحول',
  'Help / Get Plugins': 'المساعدة والإضافات'
};

export interface TorqueServiceContext {
  elm: ELM327Engine;
  getPids: () => PIDDefinition[];
  getActivePidIds: () => string[];
  getReadings: () => Record<string, LiveReading>;
  getSettings: () => AppSettings;
  getLoggedItemCount: () => number;
  getPidReadSpeed: () => number;
  onAddCustomPids: (pids: PIDDefinition[]) => void;
  onOverridePidValue: (pidId: string, value: number) => void;
}

export function createTorqueService(ctx: TorqueServiceContext): ITorqueServiceContract {
  const profileStore = new Map<string, string>();

  return {
    getVersion: () => 12108,
    isConnectedToECU: () => ctx.elm.isConnected(),
    getProtocolNumber: () => ctx.elm.getProtocolNumber(),
    getProtocolName: () => ctx.elm.getProtocolName(),
    listAllPIDs: () => ctx.getPids().map((p) => p.id),
    listActivePIDs: () => ctx.getActivePidIds(),
    listECUSupportedPIDs: () => ctx.getPids().filter((p) => p.ecuSupported).map((p) => p.id),
    getPIDValues: (pids) => pids.map((id) => ctx.getReadings()[id]?.value ?? 0),
    getPIDInformation: (pidIDs) =>
      pidIDs.map((id) => {
        const p = ctx.getPids().find((x) => x.id === id);
        if (!p) return '';
        return [p.name, p.shortName, p.units, p.max, p.min, p.modeAndPid, p.equation, p.header].join(',');
      }),
    getPIDUpdateTime: (pidIDs) => pidIDs.map((id) => ctx.getReadings()[id]?.timestamp ?? 0),
    getPIDRawResponse: (cmd) => ctx.elm.sendRawCommand('Auto', cmd),
    hasFullPermissions: () => true,
    sendCommandGetResponse: (header, cmd) => ctx.elm.sendRawCommand(header, cmd),
    sendPIDDataV2: (pluginName, names, shortNames, modeAndPids, equations, mins, maxs, units) => {
      const created: PIDDefinition[] = names.map((name, i) => ({
        id: `PLUGIN_${pluginName}_${modeAndPids[i] ?? i}`,
        name,
        nameAr: name,
        shortName: shortNames[i] ?? name.slice(0, 8),
        modeAndPid: modeAndPids[i] ?? '220000',
        equation: equations[i] ?? 'A',
        min: mins[i] ?? 0,
        max: maxs[i] ?? 100,
        units: units[i] ?? '',
        header: 'Auto',
        category: 'custom',
        isStandard: false,
        isCustom: true,
        ecuSupported: true
      }));
      ctx.onAddCustomPids(created);
      return true;
    },
    sendPIDDataPrivateV2: (pluginName, names, shortNames, modeAndPids, equations, mins, maxs, units) => {
      const created: PIDDefinition[] = names.map((name, i) => ({
        id: `PRIV_${pluginName}_${modeAndPids[i] ?? i}`,
        name,
        nameAr: name,
        shortName: shortNames[i] ?? name.slice(0, 8),
        modeAndPid: modeAndPids[i] ?? '220001',
        equation: equations[i] ?? 'A',
        min: mins[i] ?? 0,
        max: maxs[i] ?? 100,
        units: units[i] ?? '',
        header: 'Auto',
        category: 'custom',
        isStandard: false,
        isCustom: true,
        ecuSupported: true
      }));
      ctx.onAddCustomPids(created);
      return true;
    },
    setPIDInformation: (name, _shortName, _unit, value) => {
      const match = ctx.getPids().find((p) => p.name.toLowerCase() === name.toLowerCase() || p.id === name);
      if (!match) return false;
      ctx.onOverridePidValue(match.id, value);
      return true;
    },
    requestExclusiveLock: (pluginName) => ctx.elm.requestExclusiveLock(pluginName),
    releaseExclusiveLock: (pluginName) => ctx.elm.releaseExclusiveLock(pluginName),
    getVehicleProfileInformation: () => {
      const v = ctx.getSettings().vehicle;
      return [
        v.name,
        String(v.displacementL),
        String(v.totalWeightKg),
        v.fuelType,
        String(v.maxRpmDial),
        String(v.volumetricEfficiencyPct),
        String(v.odometerKm)
      ];
    },
    storeInProfile: (key, value) => {
      profileStore.set(key, value);
      return true;
    },
    retrieveProfileData: (key) => profileStore.get(key) ?? '',
    getPIDReadSpeed: () => ctx.getPidReadSpeed(),
    getConfiguredSpeed: () => ctx.getSettings().adapter.configuredSpeed,
    getDataErrorCount: () => ctx.elm.getDataErrorCount(),
    isFileLoggingEnabled: () => ctx.getSettings().logging.fileLoggingEnabled,
    isWebLoggingEnabled: () => ctx.getSettings().logging.webLoggingEnabled,
    getNumberOfLoggedItems: () => ctx.getLoggedItemCount(),
    getPreferredUnit: (unit) => {
      const s = ctx.getSettings();
      return getPreferredUnitString(unit, s.unitSystem, s.customUnits);
    },
    translate: (text) => {
      if (ctx.getSettings().language === 'ar') return AR_TRANSLATIONS[text] ?? text;
      return text;
    }
  };
}
