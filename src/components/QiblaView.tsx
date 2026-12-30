import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, MapPin, Navigation, RotateCcw } from 'lucide-react';
import { AppSettings } from '../types';
import { calculateQibla, getEffectiveCoordinates } from '../utils/prayerTimes';

interface QiblaViewProps {
  settings: AppSettings;
  onOpenCityPicker: () => void;
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

function cardinalName(deg: number): string {
  const d = normalizeDeg(deg);
  if (d >= 337.5 || d < 22.5) return 'شمال';
  if (d < 67.5) return 'شمال شرق';
  if (d < 112.5) return 'شرق';
  if (d < 157.5) return 'جنوب شرق';
  if (d < 202.5) return 'جنوب';
  if (d < 247.5) return 'جنوب غرب';
  if (d < 292.5) return 'غرب';
  return 'شمال غرب';
}

export const QiblaView: React.FC<QiblaViewProps> = ({ settings, onOpenCityPicker }) => {
  const coords = getEffectiveCoordinates(settings);
  const { bearing, distanceKm } = useMemo(
    () => calculateQibla(coords.lat, coords.lng),
    [coords.lat, coords.lng]
  );

  // Raw heading (0..360 clockwise from True/Magnetic North)
  const [heading, setHeading] = useState<number>(0);
  // Continuous unwrapped angle for smooth CSS dial rotation without 359->0 spin bug
  const [dialAngle, setDialAngle] = useState<number>(0);
  const dialAngleRef = useRef<number>(0);

  const [sensorActive, setSensorActive] = useState(false);
  const [headingSource, setHeadingSource] = useState<'manual' | 'absolute' | 'webkit' | 'relative'>('manual');
  const [sensorMessage, setSensorMessage] = useState<string>(
    'فعّل بوصلة الهاتف لتوجيه الجهاز نحو مكة المكرمة، أو استخدم مؤشر التدوير اليدوي بالأسفل.'
  );

  const applyHeading = useCallback((rawHeading: number) => {
    const clean = normalizeDeg(rawHeading);
    setHeading(clean);
    // Smooth shortest-path unwrap so dial never jumps 360° across North
    const currentNorm = normalizeDeg(dialAngleRef.current);
    const delta = shortestDelta(currentNorm, clean);
    dialAngleRef.current += delta;
    setDialAngle(dialAngleRef.current);
  }, []);

  useEffect(() => {
    if (!sensorActive) return;

    let receivedAbsolute = false;

    const handleOrientation = (e: DeviceOrientationEvent, isAbsoluteEvent: boolean) => {
      const webkitHeading = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      const screenAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : 0;

      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        applyHeading(webkitHeading + screenAngle);
        setHeadingSource('webkit');
        return;
      }

      if (typeof e.alpha !== 'number' || Number.isNaN(e.alpha)) return;

      if (isAbsoluteEvent || e.absolute) {
        receivedAbsolute = true;
        // W3C spec: alpha increases counter-clockwise around Z, so compass bearing is 360 - alpha
        applyHeading(360 - e.alpha + screenAngle);
        setHeadingSource('absolute');
      } else if (!receivedAbsolute) {
        applyHeading(360 - e.alpha + screenAngle);
        setHeadingSource('relative');
      }
    };

    const onAbsolute = (e: Event) => handleOrientation(e as DeviceOrientationEvent, true);
    const onStandard = (e: Event) => handleOrientation(e as DeviceOrientationEvent, false);

    // Prefer deviceorientationabsolute on Android Chrome for True North
    window.addEventListener('deviceorientationabsolute', onAbsolute, true);
    window.addEventListener('deviceorientation', onStandard, true);

    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
      window.removeEventListener('deviceorientation', onStandard, true);
    };
  }, [sensorActive, applyHeading]);

  const enableCompassSensor = async () => {
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri !== 'undefined' && typeof devOri.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res === 'granted') {
          setSensorActive(true);
          setSensorMessage('البوصلة مفعّلة — ضع الهاتف أفقياً وحرّكه بشكل رقم 8 إذا لزم للمعايرة.');
        } else {
          setSensorMessage('تم رفض إذن مستشعر الاتجاه. يمكنك استخدام التدوير اليدوي بالأسفل.');
        }
      } catch {
        setSensorMessage('تعذر الوصول إلى مستشعر الاتجاه في هذا الجهاز.');
      }
    } else if ('DeviceOrientationEvent' in window) {
      setSensorActive(true);
      setSensorMessage('تم تشغيل البوصلة — ضع الهاتف بشكل مسطح وأدره حتى يطابق السهم الذهبي أعلى الشاشة.');
    } else {
      setSensorMessage('هذا الجهاز لا يحتوي على مستشعر بوصلة. استخدم زاوية القبلة الظاهرة بالدرجات.');
    }
  };

  const handleManualSlider = (value: number) => {
    setSensorActive(false);
    setHeadingSource('manual');
    applyHeading(value);
  };

  const handleResetNorth = () => {
    setSensorActive(false);
    setHeadingSource('manual');
    applyHeading(0);
  };

  // Relative turn needed from current heading to reach Qibla bearing (-180..+180)
  const relativeAngle = shortestDelta(heading, bearing);
  const isAligned = Math.abs(relativeAngle) <= 5;

  const sourceLabel =
    headingSource === 'absolute' || headingSource === 'webkit'
      ? 'مستشعر البوصلة الحقيقي'
      : headingSource === 'relative'
        ? 'اتجاه نسبي (يفضّل المعايرة)'
        : 'معاينة يدوية';

  // Cardinal markers placed with upright counter-rotated Arabic full words (no ش/ش ambiguity!)
  const cardinals: Array<{ deg: number; label: string; isNorth?: boolean }> = [
    { deg: 0, label: 'شمال', isNorth: true },
    { deg: 90, label: 'شرق' },
    { deg: 180, label: 'جنوب' },
    { deg: 270, label: 'غرب' },
  ];

  // Degree tick marks every 15 degrees
  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let d = 0; d < 360; d += 15) arr.push(d);
    return arr;
  }, []);

  return (
    <div className="space-y-6 animate-soft-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold theme-text">اتجاه القبلة</h1>
        <p className="text-sm theme-text-muted mt-1">
          بوصلة دقيقة نحو الكعبة المشرفة مع أسماء الجهات الأربع بوضوح
        </p>
      </div>

      <div className="rounded-3xl border theme-card p-6 sm:p-8 flex flex-col items-center text-center max-w-2xl mx-auto">
        {/* Location & Exact Qibla Bearing Strip */}
        <button
          onClick={onOpenCityPicker}
          className="mb-5 px-4 py-2 rounded-2xl border theme-divider theme-subtle hover:border-amber-500/50 transition flex items-center gap-2 text-xs sm:text-sm flex-wrap justify-center cursor-pointer"
          title="اضغط لتغيير المدينة"
        >
          <MapPin className="w-4 h-4 theme-gold shrink-0" />
          <span className="font-bold theme-text">{coords.cityName}</span>
          <span aria-hidden="true" className="theme-text-muted">·</span>
          <span className="theme-text-secondary tabular-nums">
            زاوية القبلة <strong className="theme-text">{bearing.toFixed(1)}°</strong> ({cardinalName(bearing)})
          </span>
          <span aria-hidden="true" className="theme-text-muted">·</span>
          <span className="theme-text-secondary tabular-nums">
            {distanceKm.toLocaleString('en-US')} كم
          </span>
        </button>

        {/* Precision Compass Dial */}
        <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center my-2 select-none">
          {/* Fixed Phone Top Direction Pointer */}
          <div
            className={`absolute -top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-colors ${
              isAligned ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            <Navigation className="w-6 h-6 fill-current" />
          </div>

          {/* Outer static alignment ring glow */}
          <div
            className={`absolute inset-1 rounded-full border-2 transition-colors duration-300 pointer-events-none ${
              isAligned
                ? 'border-emerald-500/70 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                : 'border-transparent'
            }`}
          />

          <svg
            viewBox="0 0 300 300"
            className="w-full h-full transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${-dialAngle}deg)` }}
          >
            {/* Outer compass circle */}
            <circle
              cx="150"
              cy="150"
              r="134"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="2"
            />
            <circle
              cx="150"
              cy="150"
              r="102"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.1"
              strokeWidth="1"
            />

            {/* Ticks around the rim */}
            {ticks.map((d) => {
              const isMajor = d % 90 === 0;
              const isMedium = d % 45 === 0 && !isMajor;
              const innerR = isMajor ? 118 : isMedium ? 123 : 128;
              return (
                <line
                  key={d}
                  x1="150"
                  y1={150 - 134}
                  x2="150"
                  y2={150 - innerR}
                  stroke={d === 0 ? '#dc2626' : 'currentColor'}
                  strokeOpacity={d === 0 ? 0.9 : isMajor ? 0.45 : 0.22}
                  strokeWidth={isMajor ? 2.5 : 1.5}
                  transform={`rotate(${d} 150 150)`}
                />
              );
            })}

            {/* Always-upright full Arabic cardinal labels (counter-rotated by +dialAngle!) */}
            {cardinals.map((c) => {
              const rad = ((c.deg - 90) * Math.PI) / 180;
              const x = 150 + 92 * Math.cos(rad);
              const y = 150 + 92 * Math.sin(rad);
              return (
                <text
                  key={c.deg}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${dialAngle} ${x} ${y})`}
                  className={`font-sans font-bold ${
                    c.isNorth
                      ? 'fill-rose-600 dark:fill-rose-400 text-[13px]'
                      : 'fill-current opacity-75 text-[12px]'
                  }`}
                >
                  {c.label}
                </text>
              );
            })}

            {/* Exact Qibla Bearing Vector & Kaaba Marker */}
            <g transform={`rotate(${bearing} 150 150)`}>
              <line
                x1="150"
                y1="150"
                x2="150"
                y2="46"
                stroke={isAligned ? '#059669' : '#c68f1e'}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <polygon
                points="150,24 140,48 160,48"
                fill={isAligned ? '#059669' : '#c68f1e'}
              />
              {/* Kaaba marker kept crisp */}
              <g transform={`rotate(${dialAngle - bearing} 150 62)`}>
                <rect
                  x="139"
                  y="51"
                  width="22"
                  height="22"
                  rx="4"
                  fill="#111827"
                  stroke={isAligned ? '#10b981' : '#e5b84b'}
                  strokeWidth="2.2"
                />
                <line x1="139" y1="58" x2="161" y2="58" stroke="#e5b84b" strokeWidth="2" />
              </g>
            </g>

            {/* Center pivot */}
            <circle cx="150" cy="150" r="8" fill={isAligned ? '#059669' : '#c68f1e'} />
            <circle cx="150" cy="150" r="3" fill="#ffffff" />
          </svg>
        </div>

        {/* Live Direction Instruction */}
        <p
          className={`mt-4 text-lg font-extrabold transition-colors ${
            isAligned ? 'text-emerald-600 dark:text-emerald-400' : 'theme-text'
          }`}
        >
          {isAligned
            ? 'أنت متجه الآن نحو القبلة الشريفة'
            : relativeAngle > 0
              ? `استدر يميناً بمقدار ${Math.abs(Math.round(relativeAngle))}°`
              : `استدر يساراً بمقدار ${Math.abs(Math.round(relativeAngle))}°`}
        </p>

        <p className="text-xs theme-text-muted mt-1 tabular-nums">
          اتجاه الهاتف الحالي: {Math.round(heading)}° ({cardinalName(heading)}) · {sourceLabel}
        </p>

        <p className="text-xs theme-text-secondary mt-2 max-w-md leading-relaxed">
          {sensorMessage}
        </p>

        {/* Controls */}
        <div className="mt-6 flex flex-col items-center gap-4 w-full max-w-sm">
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={enableCompassSensor}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{sensorActive ? 'إعادة تشغيل المستشعر' : 'تفعيل بوصلة الهاتف'}</span>
            </button>
            <button
              onClick={handleResetNorth}
              className="min-h-[46px] px-3.5 rounded-xl border theme-divider theme-subtle theme-text text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="إعادة التوجيه نحو الشمال (0°)"
            >
              <RotateCcw className="w-4 h-4" />
              <span>الشمال</span>
            </button>
          </div>

          <div className="w-full">
            <div className="flex items-center justify-between text-xs theme-text-muted mb-1.5">
              <span>تدوير يدوي للمعاينة (شمال 0° → 359°)</span>
              <span className="tabular-nums font-semibold theme-text">{Math.round(heading)}°</span>
            </div>
            <input
              dir="ltr"
              type="range"
              min={0}
              max={359}
              value={Math.round(heading)}
              onChange={(e) => handleManualSlider(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer"
            />
          </div>

          <p className="text-[11px] theme-text-muted leading-relaxed">
            لأدق نتيجة: ابتعد عن الأجهزة المغناطيسية، وضع الهاتف بشكل أفقي مستوٍ أمامك.
          </p>
        </div>
      </div>
    </div>
  );
};
