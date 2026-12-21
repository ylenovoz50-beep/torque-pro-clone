import type { ScriptHeader, TorqueScript, VehicleProfile } from '../types/torque';

/**
 * Module 6: Torque Pro Scripting Sandbox
 * Supports:
 *  - Mandatory headers before any comments: scriptTitle, scriptDescription, scriptPackage, scriptVersion, scriptAuthor
 *  - CoreScripts & PushButton scripts
 *  - Lifecycle hooks: onInit() (1000ms limit), onOBDConnected(), onOBDDisconnected(), main(), stop() (1000ms limit), onSensorRead(sensor)
 *  - Whitelisted Torque API objects: Sensor, Log, OBD, Time, Dialog, PushButton, Speech, Sound, Vehicle
 *  - Safe Java-like statement interpreter (no raw eval / no access to window/document/fetch/localStorage!)
 */

const REQUIRED_HEADERS: (keyof ScriptHeader)[] = [
  'scriptTitle',
  'scriptDescription',
  'scriptPackage',
  'scriptVersion',
  'scriptAuthor'
];

export const ALLOWED_JAVA_CLASSES = [
  'Long',
  'Int',
  'Float',
  'Double',
  'Math',
  'String',
  'HashMap',
  'HashSet',
  'ArrayList',
  'Scanner',
  'StringTokenizer',
  'BigInteger',
  'BigDecimal',
  'Arrays',
  'Collections',
  'LinkedList',
  'Date',
  'SimpleDateFormat',
  'DecimalFormat',
  'NumberFormat'
];

export const ALLOWED_TORQUE_APIS = [
  'Sensor',
  'Log',
  'OBD',
  'Time',
  'Dialog',
  'PushButton',
  'Speech',
  'Sound',
  'Vehicle'
];

export function parseScriptHeaders(code: string): {
  header: ScriptHeader;
  errors: string[];
} {
  const header: ScriptHeader = {
    scriptTitle: '',
    scriptDescription: '',
    scriptPackage: '',
    scriptVersion: '',
    scriptAuthor: ''
  };
  const errors: string[] = [];

  const lines = code.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Headers must appear before any comments/code
    if (line.startsWith('//') || line.startsWith('/*')) break;
    const match = line.match(/^(\w+)\s*[:=]\s*["']?(.+?)["']?;?\s*$/);
    if (!match) break;
    const key = match[1] as keyof ScriptHeader;
    if (REQUIRED_HEADERS.includes(key)) {
      header[key] = match[2].replace(/["']$/, '').trim();
    }
  }

  for (const req of REQUIRED_HEADERS) {
    if (!header[req]) {
      errors.push(`Missing mandatory header: ${req}`);
    }
  }

  return { header, errors };
}

export interface ScriptExecutionContext {
  sensors: Record<string, number>;
  vehicle: VehicleProfile;
  onSpeech?: (text: string) => void;
  sendObd?: (cmd: string) => string;
}

export interface ScriptRunResult {
  ok: boolean;
  output: string[];
  error?: string;
  durationMs: number;
  hookCalled: string;
}

function resolveExpression(raw: string, ctx: ScriptExecutionContext, vars: Record<string, string | number>): string {
  const expr = raw.trim();
  // Concatenation by +
  const parts = splitTopLevelPlus(expr);
  if (parts.length > 1) {
    return parts.map((p) => resolveExpression(p, ctx, vars)).join('');
  }

  if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
    return expr.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(expr)) return expr;
  if (expr in vars) return String(vars[expr]);

  const sensorMatch = expr.match(/^Sensor\.getValue\(\s*["']([^"']+)["']\s*\)$/i);
  if (sensorMatch) {
    const val = ctx.sensors[sensorMatch[1]] ?? ctx.sensors[sensorMatch[1].toUpperCase()] ?? 0;
    return val.toFixed(1);
  }
  const vehicleMatch = expr.match(/^Vehicle\.get(\w+)\(\s*\)$/i);
  if (vehicleMatch) {
    const prop = vehicleMatch[1].toLowerCase();
    if (prop === 'name') return ctx.vehicle.name;
    if (prop === 'displacement') return String(ctx.vehicle.displacementL);
    if (prop === 'weight') return String(ctx.vehicle.totalWeightKg);
    if (prop === 'fueltype') return ctx.vehicle.fuelType;
  }
  const obdMatch = expr.match(/^OBD\.send\(\s*["']([^"']+)["']\s*\)$/i);
  if (obdMatch) {
    return ctx.sendObd ? ctx.sendObd(obdMatch[1]) : 'OK';
  }
  if (/^Time\.now\(\s*\)$/i.test(expr)) {
    return String(Date.now());
  }

  return expr;
}

function splitTopLevelPlus(expr: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quote: string | null = null;
  let depth = 0;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      cur += ch;
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === '(') {
      depth++;
      cur += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if (ch === '+' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function runScriptHook(
  script: TorqueScript,
  hook: 'onInit' | 'onOBDConnected' | 'onOBDDisconnected' | 'main' | 'stop' | 'onSensorRead',
  ctx: ScriptExecutionContext
): ScriptRunResult {
  const start = performance.now();
  const timeoutMs = 1000; // Strict 1000ms limit for onInit / stop per spec
  const output: string[] = [];
  const vars: Record<string, string | number> = {
    rpm: (ctx.sensors['010C'] ?? 0).toFixed(0),
    speed: (ctx.sensors['010D'] ?? 0).toFixed(0),
    coolant: (ctx.sensors['0105'] ?? 0).toFixed(1)
  };

  const { errors: headerErrors } = parseScriptHeaders(script.code);
  if (headerErrors.length > 0) {
    return {
      ok: false,
      output,
      error: headerErrors.join(' | '),
      durationMs: Math.round(performance.now() - start),
      hookCalled: hook
    };
  }

  // Block forbidden global accesses outside whitelist
  const forbidden = /\b(window|document|fetch|XMLHttpRequest|localStorage|eval|Function|process|require|import)\b/;
  if (forbidden.test(script.code)) {
    return {
      ok: false,
      output,
      error: 'Sandbox security violation: forbidden API detected outside whitelist.',
      durationMs: Math.round(performance.now() - start),
      hookCalled: hook
    };
  }

  // Extract body of requested hook function
  const hookRegex = new RegExp(`(?:void\\s+)?${hook}\\s*\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\}`, 'm');
  const match = script.code.match(hookRegex);
  if (!match) {
    return {
      ok: true,
      output: [`[${hook}] hook not defined in script.`],
      durationMs: Math.round(performance.now() - start),
      hookCalled: hook
    };
  }

  const lines = match[1].split(/\r?\n/);
  for (const rawLine of lines) {
    if (performance.now() - start > timeoutMs) {
      return {
        ok: false,
        output,
        error: `Timeout exceeded (${timeoutMs}ms limit on ${hook}())`,
        durationMs: Math.round(performance.now() - start),
        hookCalled: hook
      };
    }

    const line = rawLine.trim().replace(/;$/, '');
    if (!line || line.startsWith('//')) continue;

    // Log.info(...) / Log.d(...)
    const logMatch = line.match(/^Log\.(?:info|d|w|e)\((.+)\)$/i);
    if (logMatch) {
      output.push(`[LOG] ${resolveExpression(logMatch[1], ctx, vars)}`);
      continue;
    }

    // Speech.speak(...)
    const speechMatch = line.match(/^Speech\.speak\((.+)\)$/i);
    if (speechMatch) {
      const msg = resolveExpression(speechMatch[1], ctx, vars);
      output.push(`[SPEECH] ${msg}`);
      ctx.onSpeech?.(msg);
      continue;
    }

    // Dialog.show(...)
    const dialogMatch = line.match(/^Dialog\.show\((.+)\)$/i);
    if (dialogMatch) {
      output.push(`[DIALOG] ${resolveExpression(dialogMatch[1], ctx, vars)}`);
      continue;
    }

    // Sound.beep()
    if (/^Sound\.beep\(/i.test(line)) {
      output.push('[SOUND] beep()');
      continue;
    }

    // OBD.send(...)
    const obdMatch = line.match(/^OBD\.send\((.+)\)$/i);
    if (obdMatch) {
      const cmd = resolveExpression(obdMatch[1], ctx, vars);
      const res = ctx.sendObd ? ctx.sendObd(cmd) : 'OK';
      output.push(`[OBD] ${cmd} -> ${res}`);
      continue;
    }

    // PushButton.toast(...)
    const toastMatch = line.match(/^PushButton\.toast\((.+)\)$/i);
    if (toastMatch) {
      output.push(`[BUTTON] ${resolveExpression(toastMatch[1], ctx, vars)}`);
      continue;
    }

    // Simple variable assignment: var x = ... or String x = ...
    const varMatch = line.match(/^(?:var|String|int|double|float)\s+(\w+)\s*=\s*(.+)$/);
    if (varMatch) {
      vars[varMatch[1]] = resolveExpression(varMatch[2], ctx, vars);
      continue;
    }

    output.push(`[EXEC] ${line}`);
  }

  return {
    ok: true,
    output: output.length ? output : [`[${hook}] executed successfully.`],
    durationMs: Math.max(1, Math.round(performance.now() - start)),
    hookCalled: hook
  };
}
