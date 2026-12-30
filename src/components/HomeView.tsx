import React, { useMemo } from 'react';
import {
  Check,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  CalendarDays,
  ChevronLeft,
} from 'lucide-react';
import {
  AppSettings,
  BackgroundScene,
  DailyPrayerLog,
  OBLIGATORY_PRAYERS,
  PRAYER_NAMES,
  PrayerKey,
  SCENE_GRADIENTS,
  SCENE_IMAGES,
  SCENE_LABELS,
} from '../types';
import {
  CALCULATION_METHODS,
  CalculatedTimes,
  calculateStreakFromLogs,
  formatCountdown,
  formatTimeArabic,
  getEffectiveCoordinates,
  getLocalDateKey,
  getNextPrayer,
  getPrayerStreakWindow,
  isSchoolDay,
} from '../utils/prayerTimes';
import {
  getGregorianFormatted,
  getHijriParts,
  getUpcomingOccasions,
  OCCASION_TYPE_LABELS,
} from '../utils/hijriCalendar';
import { playToggleClick } from '../utils/uiSounds';

interface HomeViewProps {
  now: Date;
  todayCalc: CalculatedTimes;
  settings: AppSettings;
  logs: Record<string, DailyPrayerLog>;
  activeScene: BackgroundScene;
  customBgUrl?: string | null;
  autoThemeLabel: string;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onRequestConfirmPrayer: (prayer: PrayerKey) => void;
  onNavigateTab: (tab: 'prayers' | 'ibadah' | 'quran' | 'qibla' | 'settings') => void;
  onOpenCityPicker: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  now,
  todayCalc,
  settings,
  logs,
  activeScene,
  customBgUrl,
  autoThemeLabel,
  onUpdateSettings,
  onRequestConfirmPrayer,
  onNavigateTab,
  onOpenCityPicker,
}) => {
  const coords = getEffectiveCoordinates(settings);
  const methodInfo = CALCULATION_METHODS[settings.calculationMethod];
  const nextPrayer = useMemo(
    () => getNextPrayer(now, todayCalc, settings.combinePrayers),
    [now, todayCalc, settings.combinePrayers]
  );

  const hijri = useMemo(
    () => getHijriParts(now, settings.hijriOffsetDays),
    [now, settings.hijriOffsetDays]
  );
  const gregorian = useMemo(() => getGregorianFormatted(now), [now]);
  const upcomingOccasions = useMemo(
    () => getUpcomingOccasions(now, settings.hijriOffsetDays, 4),
    [now, settings.hijriOffsetDays]
  );

  const todayKey = getLocalDateKey(now);
  const todayLog = logs[todayKey] || {};
  const streakStats = useMemo(() => calculateStreakFromLogs(logs, now), [logs, now]);

  // Day progress bar (Fajr -> Midnight)
  const dayProgress = useMemo(() => {
    const curMin = now.getHours() * 60 + now.getMinutes();
    const start = todayCalc.minutes.fajr;
    let end = todayCalc.minutes.midnight;
    if (end <= start) end += 1440;
    let pos = curMin;
    if (pos < start) pos += 1440;
    const pct = Math.max(0, Math.min(100, ((pos - start) / (end - start)) * 100));
    return pct;
  }, [now, todayCalc.minutes.fajr, todayCalc.minutes.midnight]);

  // Last 7 days mini-tracker
  const last7Days = useMemo(() => {
    const arr: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = getLocalDateKey(d);
      const l = logs[key] || {};
      const count = OBLIGATORY_PRAYERS.filter((p) => l[p]?.inTimeWindow).length;
      const label = new Intl.DateTimeFormat('ar', { weekday: 'narrow' }).format(d);
      arr.push({ key, label, count, isToday: i === 0 });
    }
    return arr;
  }, [now, logs]);

  const schoolDayNow = isSchoolDay(now);

  // Prayer display rows (supports combining Dhuhr+Asr and Maghrib+Isha)
  const rows: Array<{
    key: PrayerKey;
    label: string;
    secondaryTime?: string;
    time: Date;
    icon: React.ReactNode;
    isNext: boolean;
  }> = useMemo(() => {
    if (settings.combinePrayers) {
      return [
        {
          key: 'fajr',
          label: 'صلاة الصبح',
          time: todayCalc.times.fajr,
          icon: <Sunrise className="w-5 h-5" />,
          isNext: nextPrayer.key === 'fajr',
        },
        {
          key: 'dhuhr',
          label: 'صلاتا الظهر والعصر',
          secondaryTime: `العصر ${formatTimeArabic(todayCalc.times.asr, settings.use24Hour)}`,
          time: todayCalc.times.dhuhr,
          icon: <Sun className="w-5 h-5" />,
          isNext: nextPrayer.key === 'dhuhr',
        },
        {
          key: 'maghrib',
          label: 'صلاتا المغرب والعشاء',
          secondaryTime: `العشاء ${formatTimeArabic(todayCalc.times.isha, settings.use24Hour)}`,
          time: todayCalc.times.maghrib,
          icon: <Sunset className="w-5 h-5" />,
          isNext: nextPrayer.key === 'maghrib',
        },
      ];
    }

    return [
      {
        key: 'fajr',
        label: PRAYER_NAMES.fajr,
        time: todayCalc.times.fajr,
        icon: <Sunrise className="w-5 h-5" />,
        isNext: nextPrayer.key === 'fajr',
      },
      {
        key: 'dhuhr',
        label: PRAYER_NAMES.dhuhr,
        time: todayCalc.times.dhuhr,
        icon: <Sun className="w-5 h-5" />,
        isNext: nextPrayer.key === 'dhuhr',
      },
      {
        key: 'asr',
        label: PRAYER_NAMES.asr,
        time: todayCalc.times.asr,
        icon: <Sun className="w-5 h-5 opacity-80" />,
        isNext: nextPrayer.key === 'asr',
      },
      {
        key: 'maghrib',
        label: PRAYER_NAMES.maghrib,
        time: todayCalc.times.maghrib,
        icon: <Sunset className="w-5 h-5" />,
        isNext: nextPrayer.key === 'maghrib',
      },
      {
        key: 'isha',
        label: PRAYER_NAMES.isha,
        time: todayCalc.times.isha,
        icon: <Moon className="w-5 h-5" />,
        isNext: nextPrayer.key === 'isha',
      },
    ];
  }, [settings.combinePrayers, settings.use24Hour, todayCalc, nextPrayer.key]);

  return (
    <div className="space-y-5 animate-soft-in">
      {/* Prominent Date Strip right at the front of the app */}
      <section className="rounded-3xl border theme-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl theme-gold-bg flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5 theme-gold" />
          </div>
          <div>
            <p className="text-lg sm:text-xl font-extrabold theme-text leading-tight">
              {hijri.weekdayName} · {hijri.formatted}
            </p>
            <p className="text-xs sm:text-sm theme-text-muted mt-0.5 tabular-nums">
              {gregorian}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenCityPicker}
          className="min-h-[42px] px-4 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 transition flex items-center justify-center sm:justify-start gap-2 text-sm font-semibold theme-text cursor-pointer shrink-0"
          title="اضغط لاختيار المدينة وتحديد موقعها"
        >
          <MapPin className="w-4 h-4 theme-gold shrink-0" />
          <span className="truncate max-w-[180px]">{coords.cityName}</span>
          <span className="text-xs theme-gold font-bold whitespace-nowrap">تغيير</span>
        </button>
      </section>

      {/* Hero Focal Section — Serene next prayer countdown over dynamic landscape photo */}
      <section
        className="relative overflow-hidden rounded-3xl border theme-divider min-h-[235px] sm:min-h-[275px] flex flex-col justify-between p-6 sm:p-8 text-white shadow-lg"
        style={{ background: SCENE_GRADIENTS[activeScene] }}
      >
        <img
          src={
            settings.bgMode === 'gallery' && customBgUrl
              ? customBgUrl
              : SCENE_IMAGES[activeScene]
          }
          alt={SCENE_LABELS[activeScene]}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Background scrim so text is ultra-legible over both bright day and night photos */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/30 pointer-events-none" />

        {/* Quiet metadata line */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-white/90">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold">{methodInfo.shortName}</span>
            <span aria-hidden="true" className="text-white/50">·</span>
            <span className="text-white/85">
              {settings.bgMode === 'gallery' && settings.customBgMeta
                ? 'خلفيتك الخاصة'
                : SCENE_LABELS[activeScene]}
            </span>
          </div>
          <span className="text-xs text-white/80 tabular-nums">
            {coords.lat.toFixed(2)}° , {coords.lng.toFixed(2)}°
          </span>
        </div>

        {/* Focal Countdown */}
        <div className="relative z-10 my-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm text-amber-200/95 font-medium mb-1">
              الصلاة القادمة
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              {nextPrayer.isCombinedLabel ? `صلاتا ${nextPrayer.isCombinedLabel}` : PRAYER_NAMES[nextPrayer.key]}
            </h1>
            <p className="mt-1.5 text-sm text-white/80 tabular-nums">
              موعد الأذان الساعة {formatTimeArabic(nextPrayer.time, settings.use24Hour)}
            </p>
          </div>

          <div className="sm:text-left">
            <p className="text-xs text-white/75 mb-1">متبقي على الأذان</p>
            <div className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight text-white">
              {formatCountdown(nextPrayer.secondsRemaining)}
            </div>
          </div>
        </div>

        {/* Subtle Day Timeline Progress (Fajr → Sunrise → Sunset → Midnight) */}
        <div className="relative z-10">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-white/80 mb-2 tabular-nums">
            <span>إمساك {formatTimeArabic(todayCalc.times.imsak, settings.use24Hour)}</span>
            <span>شروق {formatTimeArabic(todayCalc.times.sunrise, settings.use24Hour)}</span>
            <span>غروب {formatTimeArabic(todayCalc.times.sunset, settings.use24Hour)}</span>
            <span>منتصف الليل {formatTimeArabic(todayCalc.times.midnight, settings.use24Hour)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-300 transition-all duration-700"
              style={{ width: `${dayProgress}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Responsive Desktop Grid: 2 columns on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right/Primary Column (7 cols): Prayer Schedule + Smart Toggles */}
        <div className="lg:col-span-7 space-y-5">
          {/* Two essential quick mode switches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => {
                playToggleClick(!settings.combinePrayers);
                onUpdateSettings({ combinePrayers: !settings.combinePrayers });
              }}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border transition cursor-pointer min-h-[56px] text-right ${
                settings.combinePrayers
                  ? 'border-amber-500/50 theme-gold-bg theme-text'
                  : 'theme-card theme-text hover:opacity-95'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Layers className={`w-5 h-5 shrink-0 ${settings.combinePrayers ? 'theme-gold' : 'theme-text-muted'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold truncate">الجمع بين الصلاتين</span>
                  <span className="block text-[11px] theme-text-muted truncate">
                    {settings.combinePrayers ? 'مفعّل: الظهر والعصر، المغرب والعشاء' : 'دمج تنبيهات الظهر والعصر / المغرب والعشاء'}
                  </span>
                </span>
              </span>
              <span
                className={`text-xs font-bold shrink-0 ${
                  settings.combinePrayers ? 'theme-gold' : 'theme-text-muted'
                }`}
              >
                {settings.combinePrayers ? 'مفعّل' : 'إيقاف'}
              </span>
            </button>

            <button
              onClick={() => {
                playToggleClick(!settings.schoolModeEnabled);
                onUpdateSettings({ schoolModeEnabled: !settings.schoolModeEnabled });
              }}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border transition cursor-pointer min-h-[56px] text-right ${
                settings.schoolModeEnabled
                  ? 'border-amber-500/50 theme-gold-bg theme-text'
                  : 'theme-card theme-text hover:opacity-95'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <GraduationCap className={`w-5 h-5 shrink-0 ${settings.schoolModeEnabled ? 'theme-gold' : 'theme-text-muted'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold truncate">توقيت المدرسة</span>
                  <span className="block text-[11px] theme-text-muted truncate">
                    {settings.schoolModeEnabled
                      ? schoolDayNow
                        ? `اليوم دوام: الظهر ممتد حتى ${formatTimeArabic(
                            parseHHMM(settings.schoolEndTime),
                            settings.use24Hour
                          )}`
                        : 'عطلة نهاية الأسبوع: شرط الساعتين'
                      : `استثناء الظهر الاثنين–الجمعة حتى ${settings.schoolEndTime}`}
                  </span>
                </span>
              </span>
              <span
                className={`text-xs font-bold shrink-0 ${
                  settings.schoolModeEnabled ? 'theme-gold' : 'theme-text-muted'
                }`}
              >
                {settings.schoolModeEnabled ? 'مفعّل' : 'إيقاف'}
              </span>
            </button>
          </div>

          {/* Prayer Times List */}
          <div className="rounded-3xl border theme-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b theme-divider">
              <h2 className="text-base font-bold theme-text">مواقيت اليوم</h2>
              <span className="text-xs theme-text-muted tabular-nums">
                {settings.themeMode === 'auto' ? `الإضاءة: ${autoThemeLabel}` : settings.themeMode === 'dark' ? 'الوضع الليلي' : 'الوضع النهاري'}
              </span>
            </div>

            <div className="divide-y theme-divider">
              {rows.map((row) => {
                const logEntry = todayLog[row.key];
                const isDone = Boolean(logEntry);
                const win = getPrayerStreakWindow(row.key, now, todayCalc, settings);

                return (
                  <div
                    key={row.key}
                    className={`flex items-center justify-between gap-3 px-5 py-4 transition ${
                      row.isNext ? 'theme-gold-bg' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : row.isNext
                              ? 'theme-gold-bg theme-gold'
                              : 'theme-subtle theme-text-secondary'
                        }`}
                      >
                        {isDone ? <Check className="w-5 h-5" /> : row.icon}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm sm:text-base font-bold truncate ${row.isNext ? 'theme-gold' : 'theme-text'}`}>
                            {row.label}
                          </span>
                          {row.isNext && (
                            <span className="text-[11px] font-semibold theme-gold shrink-0">
                              القادمة
                            </span>
                          )}
                        </div>
                        <p className="text-xs theme-text-muted mt-0.5 truncate tabular-nums">
                          {isDone ? (
                            <span className={logEntry?.inTimeWindow ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'theme-text-muted'}>
                              {logEntry?.inTimeWindow
                                ? logEntry.schoolExtended
                                  ? 'مؤداة في توقيت المدرسة · احتُسبت في العداد'
                                  : 'مؤداة ضمن الساعتين · احتُسبت في العداد'
                                : 'تم تسجيل الأداء'}
                            </span>
                          ) : row.secondaryTime ? (
                            `${row.secondaryTime} · ${win.isSchoolExtended ? win.windowLabel : `مهلة العداد ساعتان`}`
                          ) : win.isOpenNow ? (
                            <span className="text-amber-600 dark:text-amber-300 font-medium">
                              متاح للعداد · متبقي {win.remainingMinutes} د
                              {win.isSchoolExtended ? ' (توقيت المدرسة)' : ''}
                            </span>
                          ) : win.isSchoolExtended ? (
                            win.windowLabel
                          ) : (
                            `مهلة العداد: ساعتان من دخول الوقت`
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-base sm:text-lg font-bold tabular-nums theme-text">
                        {formatTimeArabic(row.time, settings.use24Hour)}
                      </span>
                      {!isDone ? (
                        <button
                          onClick={() => onRequestConfirmPrayer(row.key)}
                          className="min-h-[40px] px-3 rounded-xl border theme-divider theme-subtle hover:border-amber-500/60 text-xs font-semibold theme-text transition cursor-pointer whitespace-nowrap"
                          title="تأكيد أداء الصلاة بالقسم"
                        >
                          تأكيد
                        </button>
                      ) : (
                        <span className="min-w-[52px] text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          تمت
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Left/Secondary Column (5 cols): Smart Streak + Upcoming Shia Occasions + Quick Links */}
        <div className="lg:col-span-5 space-y-5">
          {/* Smart Streak Card */}
          <div className="rounded-3xl border theme-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Flame className="w-5 h-5 theme-gold" />
                <h2 className="text-base font-bold theme-text">العداد الذكي للصلوات</h2>
              </div>
              <span className="text-xs theme-text-muted tabular-nums">
                اليوم {streakStats.todayQualifiedCount}/5
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl theme-subtle py-3 px-2">
                <div className="text-2xl font-extrabold tabular-nums theme-gold">
                  {streakStats.current}
                </div>
                <div className="text-[11px] theme-text-muted mt-0.5">العداد الحالي</div>
              </div>
              <div className="rounded-2xl theme-subtle py-3 px-2">
                <div className="text-2xl font-extrabold tabular-nums theme-text">
                  {streakStats.longest}
                </div>
                <div className="text-[11px] theme-text-muted mt-0.5">أعلى سلسلة</div>
              </div>
              <div className="rounded-2xl theme-subtle py-3 px-2">
                <div className="text-2xl font-extrabold tabular-nums theme-text">
                  {streakStats.totalQualifiedAllTime}
                </div>
                <div className="text-[11px] theme-text-muted mt-0.5">بوقتها إجمالاً</div>
              </div>
            </div>

            {/* 7-day minimal bar grid */}
            <div>
              <p className="text-xs theme-text-muted mb-2">آخر 7 أيام (ضمن مهلة الساعتين)</p>
              <div className="grid grid-cols-7 gap-2">
                {last7Days.map((day) => (
                  <div key={day.key} className="flex flex-col items-center gap-1.5">
                    <div className="w-full h-12 rounded-xl theme-subtle flex items-end overflow-hidden p-1">
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          day.count === 5
                            ? 'bg-emerald-500'
                            : day.count > 0
                              ? 'bg-amber-500/85'
                              : 'bg-transparent'
                        }`}
                        style={{ height: `${(day.count / 5) * 100}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] tabular-nums ${
                        day.isToday ? 'font-bold theme-gold' : 'theme-text-muted'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] theme-text-muted leading-relaxed">
              يزداد العداد فقط عند تأكيد الصلاة بالقسم خلال ساعتين من دخول وقتها، وعند تفعيل{' '}
              <strong className="theme-text">توقيت المدرسة</strong> تمتد صلاة الظهر من الاثنين إلى الجمعة حتى{' '}
              {formatTimeArabic(parseHHMM(settings.schoolEndTime), settings.use24Hour)}.
            </p>
          </div>

          {/* Upcoming Shia Islamic Occasions */}
          <div className="rounded-3xl border theme-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b theme-divider">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="w-5 h-5 theme-gold" />
                <h2 className="text-base font-bold theme-text">المناسبات الإسلامية والشيعية</h2>
              </div>
              <span className="text-xs theme-text-muted">{hijri.monthName}</span>
            </div>

            <div className="divide-y theme-divider">
              {upcomingOccasions.map((occ, idx) => (
                <div key={`${occ.title}-${idx}`} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold theme-text leading-snug">{occ.title}</p>
                    <p className="text-xs theme-text-muted mt-1 leading-relaxed">
                      {OCCASION_TYPE_LABELS[occ.type]} · {occ.day} {getMonthNameSafe(occ.month)}
                    </p>
                  </div>
                  <div className="text-left shrink-0 pt-0.5">
                    {occ.daysRemaining === 0 ? (
                      <span className="text-xs font-bold theme-gold">اليوم</span>
                    ) : occ.daysRemaining === 1 ? (
                      <span className="text-xs font-bold theme-gold">غداً</span>
                    ) : (
                      <div className="text-center">
                        <span className="block text-base font-extrabold tabular-nums theme-text leading-none">
                          {occ.daysRemaining}
                        </span>
                        <span className="text-[10px] theme-text-muted">يوم</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Jump Rows */}
          <div className="space-y-3">
            <button
              onClick={() => onNavigateTab('prayers')}
              className="w-full rounded-2xl border theme-card px-5 py-4 flex items-center justify-between gap-3 hover:opacity-95 transition cursor-pointer min-h-[56px]"
            >
              <div className="text-right">
                <p className="text-sm font-bold theme-text">دليل الصلاة بالصور والخطوات</p>
                <p className="text-xs theme-text-muted mt-0.5">
                  الواجبة والمستحبة · صلاة الآيات · صلاة الليل · الغفيلة وجعفر الطيار
                </p>
              </div>
              <ChevronLeft className="w-5 h-5 theme-text-muted shrink-0" />
            </button>

            <button
              onClick={() => onNavigateTab('ibadah')}
              className="w-full rounded-2xl border theme-card px-5 py-4 flex items-center justify-between gap-3 hover:opacity-95 transition cursor-pointer min-h-[56px]"
            >
              <div className="text-right">
                <p className="text-sm font-bold theme-text">تسبيحة الزهراء والأدعية والزيارات</p>
                <p className="text-xs theme-text-muted mt-0.5">
                  دعاء الصباح · العهد · كميل · التوسل · زيارات الأئمة (ع)
                </p>
              </div>
              <ChevronLeft className="w-5 h-5 theme-text-muted shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Extra Quiet Utility Bar */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs theme-text-muted pt-1">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          الأذان الشيعي الأساسي مع الشهادة الثالثة
        </span>
        <span aria-hidden="true">·</span>
        <span>القرآن والأدعية والصلوات والخطوط مدمجة بالكامل بدون إنترنت</span>
      </div>
    </div>
  );
};

function parseHHMM(val: string): number {
  const [h, m] = (val || '15:30').split(':').map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 930;
  return h * 60 + m;
}

const MONTH_MAP = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

function getMonthNameSafe(m: number): string {
  return MONTH_MAP[Math.max(0, Math.min(11, m - 1))];
}
