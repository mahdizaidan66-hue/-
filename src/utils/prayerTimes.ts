import {
  AppSettings,
  BackgroundScene,
  CalculationMethod,
  CITY_PRESETS,
  DailyPrayerLog,
  ExtendedTimeKey,
  OBLIGATORY_PRAYERS,
  PrayerKey,
} from '../types';

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function sinD(d: number) {
  return Math.sin(d * DEG);
}
function cosD(d: number) {
  return Math.cos(d * DEG);
}
function tanD(d: number) {
  return Math.tan(d * DEG);
}
function arcsinD(x: number) {
  return Math.asin(Math.max(-1, Math.min(1, x))) * RAD;
}
function arccosD(x: number) {
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD;
}
function arccotD(x: number) {
  return Math.atan(1 / x) * RAD;
}
function arctan2D(y: number, x: number) {
  return Math.atan2(y, x) * RAD;
}
function fixAngle(a: number) {
  return a - 360 * Math.floor(a / 360);
}
function fixHour(h: number) {
  return h - 24 * Math.floor(h / 24);
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; equation: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sinD(g) + 0.02 * sinD(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = arctan2D(cosD(e) * sinD(L), cosD(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = arcsinD(sinD(e) * sinD(L));
  return { declination: decl, equation: eqt };
}

function computeMidDay(jd: number, t: number): number {
  const eqt = sunPosition(jd + t).equation;
  return fixHour(12 - eqt);
}

function computeTimeAtAngle(jd: number, lat: number, angle: number, t: number, ccw = false): number {
  const D = sunPosition(jd + t).declination;
  const Z = computeMidDay(jd, t);
  const num = -sinD(angle) - sinD(D) * sinD(lat);
  const den = cosD(D) * cosD(lat);
  const ratio = num / den;
  if (ratio < -1 || ratio > 1) return Number.NaN;
  const V = arccosD(ratio) / 15;
  return Z + (ccw ? -V : V);
}

function computeAsrTime(jd: number, lat: number, factor: number, t: number): number {
  const D = sunPosition(jd + t).declination;
  const G = -arccotD(factor + tanD(Math.abs(lat - D)));
  return computeTimeAtAngle(jd, lat, G, t, false);
}

export interface MethodParams {
  id: CalculationMethod;
  name: string;
  shortName: string;
  fajrAngle: number;
  maghribAngle: number;
  ishaAngle: number;
  imsakMinutesBeforeFajr: number;
}

export const CALCULATION_METHODS: Record<CalculationMethod, MethodParams> = {
  tehran: {
    id: 'tehran',
    name: 'معهد الجيوفيزياء بجامعة طهران',
    shortName: 'جامعة طهران',
    fajrAngle: 17.7,
    maghribAngle: 4.5,
    ishaAngle: 14,
    imsakMinutesBeforeFajr: 10,
  },
  qom: {
    id: 'qom',
    name: 'معهد لواء قم المقدسة',
    shortName: 'لواء قم',
    fajrAngle: 16,
    maghribAngle: 4,
    ishaAngle: 14,
    imsakMinutesBeforeFajr: 10,
  },
};

export interface CalculatedTimes {
  dateKey: string;
  times: Record<ExtendedTimeKey, Date>;
  minutes: Record<ExtendedTimeKey, number>;
}

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getEffectiveCoordinates(settings: AppSettings): {
  lat: number;
  lng: number;
  cityName: string;
  tzOffsetMinutes: number;
} {
  const browserTz = -new Date().getTimezoneOffset();
  if (settings.locationMode === 'auto') {
    return {
      lat: settings.customLat,
      lng: settings.customLng,
      cityName: settings.customCityName || 'موقعي الحالي',
      tzOffsetMinutes:
        typeof settings.customTzOffsetMinutes === 'number'
          ? settings.customTzOffsetMinutes
          : browserTz,
    };
  }
  const preset = CITY_PRESETS.find((c) => c.id === settings.cityId) || CITY_PRESETS[0];
  return {
    lat: preset.lat,
    lng: preset.lng,
    cityName: preset.name,
    tzOffsetMinutes: preset.tzOffsetMinutes ?? browserTz,
  };
}

export function calculatePrayerTimesForDate(
  baseDate: Date,
  settings: AppSettings
): CalculatedTimes {
  const { lat, lng, tzOffsetMinutes } = getEffectiveCoordinates(settings);
  const method = CALCULATION_METHODS[settings.calculationMethod] || CALCULATION_METHODS.tehran;
  const tzHours = tzOffsetMinutes / 60;

  const year = baseDate.getFullYear();
  const month = baseDate.getMonth() + 1;
  const day = baseDate.getDate();

  let jd = julianDate(year, month, day) - lng / (15 * 24);

  // Two-pass iterative refinement for high precision
  let fajrH = computeTimeAtAngle(jd, lat, method.fajrAngle, 5 / 24, true);
  let sunriseH = computeTimeAtAngle(jd, lat, 0.833, 6 / 24, true);
  let dhuhrH = computeMidDay(jd, 12 / 24);
  let asrH = computeAsrTime(jd, lat, 1, 13 / 24);
  let sunsetH = computeTimeAtAngle(jd, lat, 0.833, 18 / 24, false);
  let maghribH = computeTimeAtAngle(jd, lat, method.maghribAngle, 18 / 24, false);
  let ishaH = computeTimeAtAngle(jd, lat, method.ishaAngle, 18 / 24, false);

  // Second pass
  fajrH = computeTimeAtAngle(jd, lat, method.fajrAngle, (Number.isNaN(fajrH) ? 5 : fajrH) / 24, true);
  sunriseH = computeTimeAtAngle(jd, lat, 0.833, (Number.isNaN(sunriseH) ? 6 : sunriseH) / 24, true);
  dhuhrH = computeMidDay(jd, dhuhrH / 24);
  asrH = computeAsrTime(jd, lat, 1, asrH / 24);
  sunsetH = computeTimeAtAngle(jd, lat, 0.833, (Number.isNaN(sunsetH) ? 18 : sunsetH) / 24, false);
  maghribH = computeTimeAtAngle(jd, lat, method.maghribAngle, (Number.isNaN(maghribH) ? 18 : maghribH) / 24, false);
  ishaH = computeTimeAtAngle(jd, lat, method.ishaAngle, (Number.isNaN(ishaH) ? 18 : ishaH) / 24, false);

  // Safe high-latitude fallbacks
  if (Number.isNaN(fajrH)) fajrH = 4.5;
  if (Number.isNaN(sunriseH)) sunriseH = 6.0;
  if (Number.isNaN(sunsetH)) sunsetH = 18.0;
  if (Number.isNaN(maghribH)) maghribH = sunsetH + 0.28;
  if (Number.isNaN(ishaH)) ishaH = sunsetH + 1.25;

  const toLocalMin = (utcSolarH: number) => {
    const shifted = utcSolarH + tzHours - lng / 15;
    return Math.round(fixHour(shifted) * 60);
  };

  let fajrMin = toLocalMin(fajrH) + (settings.minuteOffsets.fajr || 0);
  const sunriseMin = toLocalMin(sunriseH);
  const dhuhrMin = toLocalMin(dhuhrH) + (settings.minuteOffsets.dhuhr || 0);
  const asrMin = toLocalMin(asrH) + (settings.minuteOffsets.asr || 0);
  const sunsetMin = toLocalMin(sunsetH);
  const maghribMin = toLocalMin(maghribH) + (settings.minuteOffsets.maghrib || 0);
  const ishaMin = toLocalMin(ishaH) + (settings.minuteOffsets.isha || 0);

  // Ja'fari Sharia Midnight: exact midpoint between Sunset and next day Fajr
  let nightSpan = (fajrMin + 1440) - sunsetMin;
  if (nightSpan < 0) nightSpan += 1440;
  const midnightMin = (sunsetMin + Math.round(nightSpan / 2)) % 1440;
  const imsakMin = (fajrMin - method.imsakMinutesBeforeFajr + 1440) % 1440;

  fajrMin = (fajrMin + 1440) % 1440;

  const minutes: Record<ExtendedTimeKey, number> = {
    imsak: imsakMin,
    fajr: fajrMin,
    sunrise: (sunriseMin + 1440) % 1440,
    dhuhr: (dhuhrMin + 1440) % 1440,
    asr: (asrMin + 1440) % 1440,
    sunset: (sunsetMin + 1440) % 1440,
    maghrib: (maghribMin + 1440) % 1440,
    isha: (ishaMin + 1440) % 1440,
    midnight: midnightMin,
  };

  const makeDate = (mins: number) => {
    const d = new Date(year, month - 1, day, 0, 0, 0, 0);
    d.setMinutes(mins);
    return d;
  };

  const times: Record<ExtendedTimeKey, Date> = {
    imsak: makeDate(minutes.imsak),
    fajr: makeDate(minutes.fajr),
    sunrise: makeDate(minutes.sunrise),
    dhuhr: makeDate(minutes.dhuhr),
    asr: makeDate(minutes.asr),
    sunset: makeDate(minutes.sunset),
    maghrib: makeDate(minutes.maghrib),
    isha: makeDate(minutes.isha),
    midnight: makeDate(minutes.midnight),
  };

  // Midnight after midnight belongs to next day start visually if < 12:00
  if (minutes.midnight < minutes.sunset) {
    times.midnight.setDate(times.midnight.getDate() + 1);
  }

  return {
    dateKey: getLocalDateKey(baseDate),
    times,
    minutes,
  };
}

export function formatTimeArabic(minutesOrDate: number | Date, use24Hour = false): string {
  let totalMin: number;
  if (minutesOrDate instanceof Date) {
    totalMin = minutesOrDate.getHours() * 60 + minutesOrDate.getMinutes();
  } else {
    totalMin = ((minutesOrDate % 1440) + 1440) % 1440;
  }
  const h24 = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  const mm = String(m).padStart(2, '0');
  if (use24Hour) {
    return `${String(h24).padStart(2, '0')}:${mm}`;
  }
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${period}`;
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getActiveScene(now: Date, minutes: Record<ExtendedTimeKey, number>): BackgroundScene {
  const cur = now.getHours() * 60 + now.getMinutes();
  if (cur >= minutes.fajr && cur < minutes.sunrise + 75) return 'fajr';
  if (cur >= minutes.sunrise + 75 && cur < minutes.sunset - 45) return 'dhuhr';
  if (cur >= minutes.sunset - 45 && cur < minutes.isha + 15) return 'maghrib';
  return 'isha';
}

export function getPrayerScene(prayer: PrayerKey): BackgroundScene {
  if (prayer === 'fajr') return 'fajr';
  if (prayer === 'dhuhr' || prayer === 'asr') return 'dhuhr';
  if (prayer === 'maghrib') return 'maghrib';
  return 'isha';
}

/**
 * Computes progressive darkness (0 = bright daytime, 1 = deep night) and dusk warmth (0..1)
 * around Sunrise and Sunset/Maghrib for automatic eye-comfort Dark Mode.
 */
export function computeAutoThemeProgress(
  now: Date,
  minutes: Record<ExtendedTimeKey, number>
): { nightFactor: number; duskFactor: number; shouldBeDark: boolean; label: string } {
  const cur = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const sunrise = minutes.sunrise;
  const sunset = minutes.sunset;
  const fadeHalf = 35; // 70-minute gradual transition centered around sunrise & sunset

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  // Smoothstep for serene eye-comfort transition
  const smooth = (t: number) => {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  };

  let nightFactor = 1;
  let duskFactor = 0;
  let label = 'ليلي هادئ';

  if (cur >= sunrise + fadeHalf && cur <= sunset - fadeHalf) {
    nightFactor = 0;
    duskFactor = 0;
    label = 'نهاري صافٍ';
  } else if (cur > sunrise - fadeHalf && cur < sunrise + fadeHalf) {
    const t = (cur - (sunrise - fadeHalf)) / (fadeHalf * 2);
    nightFactor = 1 - smooth(t);
    duskFactor = Math.sin(clamp01(t) * Math.PI);
    label = 'تدرج الفجر';
  } else if (cur > sunset - fadeHalf && cur < sunset + fadeHalf) {
    const t = (cur - (sunset - fadeHalf)) / (fadeHalf * 2);
    nightFactor = smooth(t);
    duskFactor = Math.sin(clamp01(t) * Math.PI);
    label = 'تدرج الغروب';
  } else {
    nightFactor = 1;
    duskFactor = 0;
    label = 'ليلي مريح للعين';
  }

  return {
    nightFactor,
    duskFactor,
    shouldBeDark: nightFactor >= 0.48,
    label,
  };
}

export function getNextPrayer(
  now: Date,
  todayCalc: CalculatedTimes,
  combinePrayers: boolean
): { key: PrayerKey; time: Date; secondsRemaining: number; isCombinedLabel?: string } {
  const activeList: PrayerKey[] = combinePrayers
    ? ['fajr', 'dhuhr', 'maghrib']
    : OBLIGATORY_PRAYERS;

  const nowMs = now.getTime();
  for (const key of activeList) {
    const t = todayCalc.times[key];
    if (t.getTime() > nowMs) {
      return {
        key,
        time: t,
        secondsRemaining: Math.floor((t.getTime() - nowMs) / 1000),
        isCombinedLabel:
          combinePrayers && key === 'dhuhr'
            ? 'الظهر والعصر'
            : combinePrayers && key === 'maghrib'
              ? 'المغرب والعشاء'
              : undefined,
      };
    }
  }

  // Next day Fajr
  const tomorrowFajr = new Date(todayCalc.times.fajr.getTime() + 86400 * 1000);
  return {
    key: 'fajr',
    time: tomorrowFajr,
    secondsRemaining: Math.floor((tomorrowFajr.getTime() - nowMs) / 1000),
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '15:30').split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 15 * 60 + 30;
  return h * 60 + m;
}

export function isSchoolDay(date: Date): boolean {
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 5 = Fri, 6 = Sat
  return day >= 1 && day <= 5;
}

export interface PrayerStreakWindow {
  deadlineMinutes: number;
  deadlineTime: Date;
  isSchoolExtended: boolean;
  isOpenNow: boolean;
  hasStarted: boolean;
  remainingMinutes: number;
  windowLabel: string;
}

export function getPrayerStreakWindow(
  prayer: PrayerKey,
  date: Date,
  calc: CalculatedTimes,
  settings: AppSettings
): PrayerStreakWindow {
  const startMin = calc.minutes[prayer];
  const standardDeadlineMin = startMin + 120; // Strict 2-hour rule
  const schoolActive = settings.schoolModeEnabled && prayer === 'dhuhr' && isSchoolDay(date);
  const schoolEndMin = parseTimeToMinutes(settings.schoolEndTime || '15:30');
  const isSchoolExtended = schoolActive && schoolEndMin > standardDeadlineMin;

  const deadlineMinutes = isSchoolExtended ? schoolEndMin : standardDeadlineMin;
  const startDate = calc.times[prayer];
  const deadlineTime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  deadlineTime.setMinutes(deadlineMinutes);

  const nowMs = date.getTime();
  const hasStarted = nowMs >= startDate.getTime();
  const isOpenNow = hasStarted && nowMs <= deadlineTime.getTime();
  const remainingMinutes = isOpenNow
    ? Math.max(0, Math.ceil((deadlineTime.getTime() - nowMs) / 60000))
    : 0;

  let windowLabel = `ساعتان حتى ${formatTimeArabic(deadlineMinutes, settings.use24Hour)}`;
  if (isSchoolExtended) {
    windowLabel = `توقيت المدرسة: ممتد حتى ${formatTimeArabic(deadlineMinutes, settings.use24Hour)}`;
  }

  return {
    deadlineMinutes,
    deadlineTime,
    isSchoolExtended,
    isOpenNow,
    hasStarted,
    remainingMinutes,
    windowLabel,
  };
}

export function calculateStreakFromLogs(
  logs: Record<string, DailyPrayerLog>,
  todayDate: Date
): { current: number; longest: number; todayQualifiedCount: number; totalQualifiedAllTime: number } {
  const todayKey = getLocalDateKey(todayDate);
  const todayLog = logs[todayKey] || {};
  const todayQualifiedCount = OBLIGATORY_PRAYERS.filter((p) => todayLog[p]?.inTimeWindow).length;

  let totalQualifiedAllTime = 0;
  const dateKeys = Object.keys(logs).sort();
  for (const k of dateKeys) {
    const l = logs[k];
    if (!l) continue;
    for (const p of OBLIGATORY_PRAYERS) {
      if (l[p]?.inTimeWindow) totalQualifiedAllTime += 1;
    }
  }

  // Consecutive on-time prayers streak (latest backwards from today)
  let current = 0;
  const cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  for (let i = 0; i < 365; i++) {
    const k = getLocalDateKey(cursor);
    const l = logs[k] || {};
    const countOnDay = OBLIGATORY_PRAYERS.filter((p) => l[p]?.inTimeWindow).length;
    if (i === 0) {
      current += countOnDay;
    } else if (countOnDay > 0) {
      current += countOnDay;
      if (countOnDay < 5) break;
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest run of consecutive qualified days/prayers
  let longest = current;
  let running = 0;
  for (const k of dateKeys) {
    const l = logs[k] || {};
    for (const p of OBLIGATORY_PRAYERS) {
      if (l[p]?.inTimeWindow) {
        running += 1;
        if (running > longest) longest = running;
      } else {
        running = 0;
      }
    }
  }

  return { current, longest, todayQualifiedCount, totalQualifiedAllTime };
}

export function calculateQibla(lat: number, lng: number): { bearing: number; distanceKm: number } {
  const kaabaLat = 21.422487;
  const kaabaLng = 39.826206;

  const φ1 = lat * DEG;
  const φ2 = kaabaLat * DEG;
  const Δλ = (kaabaLng - lng) * DEG;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = (Math.atan2(y, x) * RAD + 360) % 360;

  // Haversine distance
  const R = 6371;
  const Δφ = (kaabaLat - lat) * DEG;
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return { bearing, distanceKm: Math.round(R * c) };
}
