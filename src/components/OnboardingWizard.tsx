import React, { useState } from 'react';
import { Bluetooth, Car, CheckCircle2, Gauge, Usb, Wifi, Cpu } from 'lucide-react';
import type { AppSettings, ConnectionType, UnitSystem } from '../types/torque';

interface Props {
  settings: AppSettings;
  onComplete: (patch: Partial<AppSettings>) => void;
}

export const OnboardingWizard: React.FC<Props> = ({ settings, onComplete }) => {
  const isAr = settings.language === 'ar';
  const [step, setStep] = useState(0);
  const [conn, setConn] = useState<ConnectionType>(settings.adapter.connectionType);
  const [units, setUnits] = useState<UnitSystem>(settings.unitSystem);
  const [carName, setCarName] = useState(settings.vehicle.name);
  const [displacement, setDisplacement] = useState(String(settings.vehicle.displacementL));
  const [fuelType, setFuelType] = useState(settings.vehicle.fuelType);

  const finish = () => {
    onComplete({
      onboardingCompleted: true,
      unitSystem: units,
      adapter: { ...settings.adapter, connectionType: conn },
      vehicle: {
        ...settings.vehicle,
        name: carName || settings.vehicle.name,
        displacementL: parseFloat(displacement) || 2.0,
        fuelType
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="gauge-card w-full max-w-xl p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-cyan-400">
              {isAr ? 'معالج الإعداد الأولي — Torque Pro' : 'Torque Pro Setup Wizard'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr
                ? `الخطوة ${step + 1} من 3 — تجهيز المحوّل وملف السيارة والوحدات`
                : `Step ${step + 1} of 3 — Adapter, vehicle profile & units`}
            </p>
          </div>
          <button
            onClick={() => onComplete({ onboardingCompleted: true })}
            className="text-xs text-slate-400 hover:text-white"
          >
            {isAr ? 'تخطي' : 'Skip'}
          </button>
        </div>

        <div className="mb-6 flex gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-cyan-400' : 'bg-slate-800'}`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <h3 className="font-bold text-slate-200">
              {isAr ? '1. اختر طريقة الاتصال بمحول OBD-II (ELM327)' : '1. Choose OBD-II (ELM327) Connection'}
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                { id: 'mock', labelAr: 'وضع المحاكاة (تجربة فورية)', labelEn: 'Simulation / Mock Mode', icon: Cpu },
                { id: 'bt_classic', labelAr: 'بلوتوث كلاسيك (موصى به)', labelEn: 'Bluetooth Classic (SPP)', icon: Bluetooth },
                { id: 'ble', labelAr: 'بلوتوث BLE (منخفض الطاقة)', labelEn: 'Bluetooth Low Energy (BLE)', icon: Bluetooth },
                { id: 'wifi', labelAr: 'واي فاي (Infrastructure)', labelEn: 'Wi-Fi (TCP 35000)', icon: Wifi },
                { id: 'usb', labelAr: 'USB Serial (الأسرع)', labelEn: 'USB Serial (FTDI/Prolific)', icon: Usb }
              ].map((item) => {
                const Icon = item.icon;
                const active = conn === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setConn(item.id as ConnectionType)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-start transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0 text-cyan-400" />
                    <span className="text-sm font-semibold">{isAr ? item.labelAr : item.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-200">
              <Car className="h-5 w-5 text-cyan-400" />
              {isAr ? '2. بيانات السيارة الأساسية (لحساب الداينو والوقود)' : '2. Basic Vehicle Profile'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">{isAr ? 'اسم السيارة / الملف' : 'Profile Name'}</span>
                <input
                  value={carName}
                  onChange={(e) => setCarName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-slate-400">{isAr ? 'سعة المحرك (لتر)' : 'Engine Displacement (L)'}</span>
                <input
                  type="number"
                  step="0.1"
                  value={displacement}
                  onChange={(e) => setDisplacement(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs sm:col-span-2">
                <span className="text-slate-400">{isAr ? 'نوع الوقود' : 'Fuel Type'}</span>
                <div className="grid grid-cols-4 gap-2">
                  {(['petrol', 'diesel', 'e85', 'hybrid'] as const).map((ft) => (
                    <button
                      key={ft}
                      onClick={() => setFuelType(ft)}
                      className={`rounded-lg border py-2 text-xs font-bold uppercase ${
                        fuelType === ft
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {ft}
                    </button>
                  ))}
                </div>
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-200">
              <Gauge className="h-5 w-5 text-cyan-400" />
              {isAr ? '3. نظام الوحدات الموحد (ميزة محسّنة عن النسخة الأصلية)' : '3. Unified Unit System'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { id: 'metric', title: isAr ? 'متري (Metric)' : 'Metric', desc: 'km/h · °C · bar · L/100km · Nm · kW' },
                { id: 'imperial', title: isAr ? 'إمبراطوري (Imperial)' : 'Imperial', desc: 'mph · °F · psi · MPG · ft-lb · HP' },
                { id: 'custom', title: isAr ? 'مخصص (Custom)' : 'Custom', desc: isAr ? 'تخصيص كل وحدة من الإعدادات' : 'Customize each unit in Settings' }
              ].map((u) => (
                <button
                  key={u.id}
                  onClick={() => setUnits(u.id as UnitSystem)}
                  className={`rounded-xl border p-4 text-start transition ${
                    units === u.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between font-bold">
                    <span>{u.title}</span>
                    {units === u.id && <CheckCircle2 className="h-4 w-4 text-cyan-400" />}
                  </div>
                  <div className="text-[11px] text-slate-400">{u.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="torque-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-200 disabled:opacity-40"
          >
            {isAr ? 'السابق' : 'Back'}
          </button>
          {step < 2 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="torque-btn-primary rounded-xl px-6 py-2.5 text-sm"
            >
              {isAr ? 'التالي' : 'Next'}
            </button>
          ) : (
            <button onClick={finish} className="torque-btn-primary rounded-xl px-6 py-2.5 text-sm">
              {isAr ? 'ابدأ استخدام التطبيق' : 'Start Using Torque Pro'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
