import type {
  ATCommandLog,
  AdapterSettings,
  CANFrame,
  DBCMessage,
  DrivingScenario,
  PIDDefinition
} from '../types/torque';

export const ELM327_INIT_SEQUENCE: { cmd: string; note: string; mockResponse: string }[] = [
  { cmd: 'ATZ', note: 'Reset adapter to defaults', mockResponse: 'ELM327 v1.5' },
  { cmd: 'ATE0', note: 'Echo Off', mockResponse: 'OK' },
  { cmd: 'ATL0', note: 'Linefeeds Off', mockResponse: 'OK' },
  { cmd: 'ATS0', note: 'Spaces Off', mockResponse: 'OK' },
  { cmd: 'ATH0', note: 'Headers Off (toggle ATH1 for multi-ECU)', mockResponse: 'OK' },
  { cmd: 'ATSP0', note: 'Auto-detect OBD-II protocol', mockResponse: 'OK' },
  { cmd: 'ATDPN', note: 'Describe Protocol Number', mockResponse: 'A6' },
  { cmd: 'ATDP', note: 'Describe Protocol', mockResponse: 'AUTO, ISO 15765-4 (CAN 11/500)' }
];

export const PROTOCOL_NAMES: Record<number, string> = {
  0: 'Automatic',
  1: 'SAE J1850 PWM (41.6 kbaud)',
  2: 'SAE J1850 VPW (10.4 kbaud)',
  3: 'ISO 9141-2 (5 baud init)',
  4: 'ISO 14230-4 KWP (5 baud init)',
  5: 'ISO 14230-4 KWP (fast init)',
  6: 'ISO 15765-4 CAN (11 bit ID, 500 kbaud)',
  7: 'ISO 15765-4 CAN (29 bit ID, 500 kbaud)',
  8: 'ISO 15765-4 CAN (11 bit ID, 250 kbaud)',
  9: 'ISO 15765-4 CAN (29 bit ID, 250 kbaud)'
};

export interface SimVehicleState {
  t: number;
  rpm: number;
  speedKmh: number;
  throttlePct: number;
  loadPct: number;
  coolantC: number;
  iatC: number;
  oilTempC: number;
  transTempC: number;
  mafGs: number;
  mapKpa: number;
  baroKpa: number;
  timingDeg: number;
  stft1: number;
  ltft1: number;
  o2b1s1: number;
  o2b1s2: number;
  voltage: number;
  fuelLevelPct: number;
  ambientC: number;
  catTempC: number;
}

export class ELM327Engine {
  private connected = false;
  private debugTestMode = true;
  private exclusiveLockOwner: string | null = null;
  private dataErrorCount = 0;
  private scenario: DrivingScenario = 'city';
  private simTime = 0;
  private protocolNumber = 6;
  private commandLogs: ATCommandLog[] = [];
  private state: SimVehicleState = {
    t: 0,
    rpm: 820,
    speedKmh: 0,
    throttlePct: 12,
    loadPct: 24,
    coolantC: 88,
    iatC: 29,
    oilTempC: 94,
    transTempC: 76,
    mafGs: 3.8,
    mapKpa: 36,
    baroKpa: 101,
    timingDeg: 11,
    stft1: 0.8,
    ltft1: 1.6,
    o2b1s1: 0.45,
    o2b1s2: 0.68,
    voltage: 14.1,
    fuelLevelPct: 68,
    ambientC: 27,
    catTempC: 490
  };

  setDebugTestMode(enabled: boolean) {
    this.debugTestMode = enabled;
  }

  isDebugTestMode() {
    return this.debugTestMode;
  }

  setScenario(s: DrivingScenario) {
    this.scenario = s;
  }

  getScenario() {
    return this.scenario;
  }

  isConnected() {
    return this.connected;
  }

  getProtocolNumber() {
    return this.protocolNumber;
  }

  getProtocolName() {
    return PROTOCOL_NAMES[this.protocolNumber] ?? 'ISO 15765-4 CAN (11 bit ID, 500 kbaud)';
  }

  getDataErrorCount() {
    return this.dataErrorCount;
  }

  getCommandLogs() {
    return [...this.commandLogs];
  }

  requestExclusiveLock(owner: string): boolean {
    if (this.exclusiveLockOwner && this.exclusiveLockOwner !== owner) return false;
    this.exclusiveLockOwner = owner;
    return true;
  }

  releaseExclusiveLock(owner: string): boolean {
    if (this.exclusiveLockOwner === owner) {
      this.exclusiveLockOwner = null;
      return true;
    }
    return false;
  }

  getExclusiveLockOwner() {
    return this.exclusiveLockOwner;
  }

  private pushLog(command: string, response: string, latencyMs: number, note?: string) {
    this.commandLogs.unshift({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      command,
      response,
      latencyMs,
      note
    });
    if (this.commandLogs.length > 60) this.commandLogs.length = 60;
  }

  initialize(settings: AdapterSettings): { ok: boolean; logs: ATCommandLog[] } {
    this.protocolNumber = settings.preferredProtocol === 0 ? 6 : settings.preferredProtocol;
    this.connected = true;
    this.commandLogs = [];

    for (const step of ELM327_INIT_SEQUENCE) {
      const cmd = step.cmd === 'ATSP0' ? `ATSP${settings.preferredProtocol}` : step.cmd;
      const latency = settings.fasterCommunication ? 14 : settings.disableAutoTiming ? 85 : 32;
      this.pushLog(cmd, step.mockResponse, latency, step.note);
    }

    if (settings.customHeader && settings.customHeader !== 'Auto') {
      this.pushLog(`ATSH${settings.customHeader}`, 'OK', 18, 'Set custom CAN header');
    }
    if (settings.cloneWorkarounds) {
      this.pushLog('ATFCSM0', 'OK', 20, 'Flow control workaround for ELM327 clones');
    }

    return { ok: true, logs: this.getCommandLogs() };
  }

  disconnect() {
    this.connected = false;
    this.exclusiveLockOwner = null;
    this.pushLog('DISC', 'CLOSED', 5, 'Adapter disconnected');
  }

  sendRawCommand(header: string, command: string): string {
    const clean = command.trim().toUpperCase().replace(/\s+/g, '');
    const t0 = performance.now();
    let resp = 'NO DATA';

    if (header && header !== 'Auto') {
      this.pushLog(`ATSH${header}`, 'OK', 8, 'Header switch');
    }

    if (clean === 'ATZ') resp = 'ELM327 v1.5';
    else if (clean.startsWith('ATE') || clean.startsWith('ATL') || clean.startsWith('ATS') || clean.startsWith('ATH') || clean.startsWith('ATSP') || clean.startsWith('ATFC')) resp = 'OK';
    else if (clean === 'ATRV') resp = `${this.state.voltage.toFixed(1)}V`;
    else if (clean === 'ATDP') resp = `AUTO, ${this.getProtocolName()}`;
    else if (clean === 'ATDPN') resp = `A${this.protocolNumber}`;
    else if (clean === '0100') resp = '4100BE3FA813';
    else if (clean === '03') resp = '430301042000';
    else if (clean === '04') resp = '44';
    else if (clean === '07') resp = '470171000000';
    else if (clean === '010C') {
      const v = Math.round(this.state.rpm * 4);
      resp = `410C${((v >> 8) & 0xff).toString(16).padStart(2, '0').toUpperCase()}${(v & 0xff).toString(16).padStart(2, '0').toUpperCase()}`;
    } else if (clean === '010D') {
      resp = `410D${Math.round(this.state.speedKmh).toString(16).padStart(2, '0').toUpperCase()}`;
    } else if (clean === '0105') {
      resp = `4105${Math.round(this.state.coolantC + 40).toString(16).padStart(2, '0').toUpperCase()}`;
    } else {
      resp = '41' + clean.slice(2, 4) + '4A';
    }

    const latency = Math.max(8, Math.round(performance.now() - t0 + 18));
    this.pushLog(clean, resp, latency);
    return resp;
  }

  /** Advance vehicle physics simulation by dt seconds */
  stepSimulation(dtSec: number): SimVehicleState {
    this.simTime += dtSec;
    const t = this.simTime;

    let targetSpeed = 0;
    let targetThrottle = 12;
    let targetRpm = 800;

    switch (this.scenario) {
      case 'idle':
        targetSpeed = 0;
        targetThrottle = 11 + Math.sin(t * 1.4) * 1.2;
        targetRpm = 790 + Math.sin(t * 2.1) * 35;
        break;
      case 'city':
        targetSpeed = Math.max(0, 38 + Math.sin(t * 0.28) * 28 + Math.sin(t * 0.11) * 14);
        targetThrottle = Math.min(72, Math.max(12, 18 + (targetSpeed - this.state.speedKmh) * 2.4 + Math.sin(t * 0.9) * 8));
        targetRpm = targetSpeed < 2 ? 820 : 1250 + (targetSpeed % 28) * 82 + targetThrottle * 8;
        break;
      case 'highway':
        targetSpeed = 108 + Math.sin(t * 0.22) * 12;
        targetThrottle = 28 + Math.sin(t * 0.4) * 7;
        targetRpm = 2450 + (targetSpeed - 100) * 26;
        break;
      case 'sport':
        targetSpeed = Math.max(15, 92 + Math.sin(t * 0.45) * 68);
        targetThrottle = Math.min(100, Math.max(18, 46 + Math.cos(t * 0.45) * 44));
        targetRpm = Math.min(6850, 2400 + (targetSpeed % 42) * 95 + targetThrottle * 14);
        break;
      case 'fault_demo':
        targetSpeed = 48 + Math.sin(t * 0.35) * 20;
        targetThrottle = 28 + Math.sin(t * 3.5) * 10;
        targetRpm = 1950 + Math.sin(t * 4.2) * 280;
        break;
    }

    const alpha = Math.min(1, dtSec * 3.2);
    this.state.speedKmh += (targetSpeed - this.state.speedKmh) * alpha;
    this.state.throttlePct += (targetThrottle - this.state.throttlePct) * alpha;
    this.state.rpm += (targetRpm - this.state.rpm) * alpha;

    const loadBase = 16 + this.state.throttlePct * 0.78 + (this.state.speedKmh / 200) * 18;
    this.state.loadPct = Math.min(100, Math.max(12, loadBase + Math.sin(t * 1.7) * 3));

    const targetCoolant = this.scenario === 'fault_demo' ? 109 : this.scenario === 'sport' ? 96 : 90;
    this.state.coolantC += (targetCoolant - this.state.coolantC) * Math.min(1, dtSec * 0.35);

    this.state.iatC = 27 + Math.sin(t * 0.1) * 3 + (this.state.loadPct / 100) * 12;
    this.state.oilTempC = this.state.coolantC + 6 + (this.state.loadPct / 100) * 14;
    this.state.transTempC = 72 + (this.state.speedKmh / 140) * 22;

    this.state.mafGs = Math.max(
      2.2,
      (this.state.rpm / 1000) * (this.state.loadPct / 100) * 22 + Math.sin(t * 2) * 0.5
    );
    this.state.mapKpa = Math.min(
      235,
      Math.max(28, 30 + this.state.throttlePct * 1.75 + (this.scenario === 'sport' ? 28 : 0))
    );
    this.state.baroKpa = 101;
    this.state.timingDeg = Math.min(42, Math.max(-4, 10 + (this.state.rpm / 6500) * 24 - (this.state.loadPct / 100) * 8));

    this.state.stft1 = this.scenario === 'fault_demo' ? 14.2 + Math.sin(t * 2.5) * 4 : Math.sin(t * 1.1) * 3.8;
    this.state.ltft1 = this.scenario === 'fault_demo' ? 11.5 : 1.4 + Math.sin(t * 0.08) * 1.2;

    this.state.o2b1s1 = 0.45 + Math.sin(t * 4.5) * 0.38;
    this.state.o2b1s2 = this.scenario === 'fault_demo' ? 0.45 + Math.sin(t * 3.9) * 0.35 : 0.68 + Math.sin(t * 0.6) * 0.06;

    this.state.voltage = this.scenario === 'fault_demo' ? 12.4 + Math.sin(t * 2) * 0.2 : 14.15 + Math.sin(t * 0.5) * 0.12;
    this.state.fuelLevelPct = Math.max(8, 68 - t * 0.004);
    this.state.ambientC = 27;
    this.state.catTempC = 430 + (this.state.loadPct / 100) * 310;
    this.state.t = t;

    return { ...this.state };
  }

  getSimState(): SimVehicleState {
    return { ...this.state };
  }

  /** Synthesize raw ELM327 response bytes matching Torque's Equation formulas */
  getRawBytesForPid(pid: PIDDefinition): number[] {
    const s = this.state;
    switch (pid.modeAndPid) {
      case '010C': {
        const v = Math.round(s.rpm * 4);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case '010D':
        return [Math.round(s.speedKmh) & 0xff];
      case '0105':
        return [Math.round(s.coolantC + 40) & 0xff];
      case '0104':
        return [Math.round((s.loadPct * 255) / 100) & 0xff];
      case '0111':
        return [Math.round((s.throttlePct * 255) / 100) & 0xff];
      case '010F':
        return [Math.round(s.iatC + 40) & 0xff];
      case '0110': {
        const v = Math.round(s.mafGs * 100);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case '010B':
        return [Math.round(s.mapKpa) & 0xff];
      case '010E':
        return [Math.round((s.timingDeg + 64) * 2) & 0xff];
      case '0106':
        return [Math.round((s.stft1 * 128) / 100 + 128) & 0xff];
      case '0107':
        return [Math.round((s.ltft1 * 128) / 100 + 128) & 0xff];
      case '0114':
        return [Math.round(Math.max(0, Math.min(255, s.o2b1s1 * 200))) & 0xff];
      case '0115':
        return [Math.round(Math.max(0, Math.min(255, s.o2b1s2 * 200))) & 0xff];
      case '0142': {
        const v = Math.round(s.voltage * 1000);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case '012F':
        return [Math.round((s.fuelLevelPct * 255) / 100) & 0xff];
      case '0146':
        return [Math.round(s.ambientC + 40) & 0xff];
      case '0133':
        return [Math.round(s.baroKpa) & 0xff];
      case '22202F': {
        const v = Math.round((s.oilTempC + 273.15) * 10);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case '221E1C': {
        const v = Math.round((s.transTempC + 40) * 16);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case '221156': {
        const v = Math.round((s.catTempC + 40) * 10);
        return [(v >> 8) & 0xff, v & 0xff];
      }
      case 'GPS':
        return [Math.round(Math.max(0, s.speedKmh + Math.sin(s.t * 0.7) * 1.2)) & 0xff];
      default:
        // Deterministic realistic bytes for custom user PIDs
        return [
          Math.round(100 + Math.sin(s.t * 1.3) * 40) & 0xff,
          Math.round(64 + Math.cos(s.t * 0.9) * 32) & 0xff
        ];
    }
  }

  /** Synthesize CAN bus frames with optional DBC decoding */
  generateCanFrames(dbcMessages: DBCMessage[]): CANFrame[] {
    const s = this.state;
    const rpmRaw = Math.round(s.rpm * 4);
    const spdRaw = Math.round(s.speedKmh);
    const coolantRaw = Math.round(s.coolantC + 40);
    const throttleRaw = Math.round((s.throttlePct * 255) / 100);

    const rawFrames: { idHex: string; bytes: number[] }[] = [
      { idHex: '0x0C6', bytes: [(rpmRaw >> 8) & 0xff, rpmRaw & 0xff, throttleRaw, 0x10, 0x00, 0x00, 0x00, 0x2a] },
      { idHex: '0x1A0', bytes: [spdRaw, (spdRaw >> 1) & 0xff, 0x00, coolantRaw, 0x44, 0x12, 0x00, 0x01] },
      { idHex: '0x2C4', bytes: [Math.round(s.voltage * 10), Math.round(s.fuelLevelPct), 0x80, 0x00, 0x05, 0x00, 0x00, 0x00] },
      { idHex: '0x7E8', bytes: [0x04, 0x41, 0x0c, (rpmRaw >> 8) & 0xff, rpmRaw & 0xff, 0xaa, 0xaa, 0xaa] }
    ];

    const now = Date.now();
    return rawFrames.map((rf) => {
      const dbc = dbcMessages.find((m) => m.idHex.toLowerCase() === rf.idHex.toLowerCase());
      const decodedSignals: Record<string, string> = {};
      if (dbc) {
        for (const sig of dbc.signals) {
          const byteIdx = Math.floor(sig.startBit / 8);
          const raw =
            sig.length >= 16
              ? ((rf.bytes[byteIdx] ?? 0) << 8) | (rf.bytes[byteIdx + 1] ?? 0)
              : rf.bytes[byteIdx] ?? 0;
          const val = raw * sig.scale + sig.offset;
          decodedSignals[sig.name] = `${val.toFixed(1)} ${sig.unit}`;
        }
      }
      return {
        timestamp: now,
        idHex: rf.idHex,
        dlc: rf.bytes.length,
        bytes: rf.bytes,
        decodedName: dbc?.name,
        decodedSignals: Object.keys(decodedSignals).length ? decodedSignals : undefined
      };
    });
  }
}

export const DEFAULT_DBC_SAMPLE = `BO_ 198 ENGINE_DATA: 8 ECM
 SG_ RPM : 0|16@0+ (0.25,0) "rpm"
 SG_ Throttle : 16|8@0+ (0.392,0) "%"
BO_ 416 VEHICLE_STATUS: 8 BCM
 SG_ Speed : 0|8@0+ (1,0) "km/h"
 SG_ CoolantTemp : 24|8@0+ (1,-40) "°C"`;

export function parseDbcFile(dbcText: string): DBCMessage[] {
  const messages: DBCMessage[] = [];
  let current: DBCMessage | null = null;

  for (const rawLine of dbcText.split(/\r?\n/)) {
    const line = rawLine.trim();
    const boMatch = line.match(/^BO_\s+(\d+)\s+(\w+):\s+(\d+)/);
    if (boMatch) {
      const decId = parseInt(boMatch[1], 10);
      current = {
        idHex: `0x${decId.toString(16).toUpperCase().padStart(3, '0')}`,
        name: boMatch[2],
        dlc: parseInt(boMatch[3], 10),
        signals: []
      };
      messages.push(current);
      continue;
    }

    const sgMatch = line.match(
      /^SG_\s+(\w+)\s*:\s*(\d+)\|(\d+)@[01][+-]\s*\(([^,]+),([^)]+)\)\s*"([^"]*)"/
    );
    if (sgMatch && current) {
      current.signals.push({
        name: sgMatch[1],
        startBit: parseInt(sgMatch[2], 10),
        length: parseInt(sgMatch[3], 10),
        scale: parseFloat(sgMatch[4]),
        offset: parseFloat(sgMatch[5]),
        unit: sgMatch[6]
      });
    }
  }

  return messages;
}
