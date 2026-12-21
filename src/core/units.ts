import type { AppSettings, UnitSystem } from '../types/torque';

export interface ConvertedValue {
  value: number;
  unit: string;
}

export function getEffectiveUnits(settings: Pick<AppSettings, 'unitSystem' | 'customUnits'>) {
  if (settings.unitSystem === 'metric') {
    return {
      speed: 'km/h' as const,
      temp: '°C' as const,
      pressure: 'bar' as const,
      fuel: 'L/100km' as const,
      distance: 'km' as const,
      torque: 'Nm' as const,
      power: 'kW' as const
    };
  }
  if (settings.unitSystem === 'imperial') {
    return {
      speed: 'mph' as const,
      temp: '°F' as const,
      pressure: 'psi' as const,
      fuel: 'MPG' as const,
      distance: 'mi' as const,
      torque: 'ft-lb' as const,
      power: 'HP' as const
    };
  }
  return settings.customUnits;
}

export function convertMeasurement(
  value: number,
  baseUnit: string,
  settings: Pick<AppSettings, 'unitSystem' | 'customUnits'>
): ConvertedValue {
  const u = getEffectiveUnits(settings);

  if (baseUnit === 'km/h' && u.speed === 'mph') {
    return { value: value * 0.621371, unit: 'mph' };
  }
  if (baseUnit === '°C' && u.temp === '°F') {
    return { value: value * 1.8 + 32, unit: '°F' };
  }
  if (baseUnit === 'psi') {
    if (u.pressure === 'bar') return { value: value * 0.0689476, unit: 'bar' };
    if (u.pressure === 'kPa') return { value: value * 6.89476, unit: 'kPa' };
  }
  if (baseUnit === 'kPa') {
    if (u.pressure === 'psi') return { value: value * 0.145038, unit: 'psi' };
    if (u.pressure === 'bar') return { value: value / 100, unit: 'bar' };
  }
  if (baseUnit === 'L/100km') {
    if (u.fuel === 'MPG') {
      return { value: value > 0.2 ? 235.215 / value : 0, unit: 'MPG' };
    }
    if (u.fuel === 'km/L') {
      return { value: value > 0.2 ? 100 / value : 0, unit: 'km/L' };
    }
  }
  if (baseUnit === 'km' && u.distance === 'mi') {
    return { value: value * 0.621371, unit: 'mi' };
  }
  if (baseUnit === 'HP' && u.power === 'kW') {
    return { value: value * 0.7457, unit: 'kW' };
  }
  if (baseUnit === 'Nm' && u.torque === 'ft-lb') {
    return { value: value * 0.737562, unit: 'ft-lb' };
  }

  return { value, unit: baseUnit };
}

export function getPreferredUnitString(
  baseUnit: string,
  unitSystem: UnitSystem,
  customUnits: AppSettings['customUnits']
): string {
  return convertMeasurement(1, baseUnit, { unitSystem, customUnits }).unit;
}
