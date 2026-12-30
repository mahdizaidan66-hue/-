import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Compass,
  HandHeart,
  Home,
  Moon,
  Settings,
  Sun,
  Sunset,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  AppDataState,
  AppSettings,
  DEFAULT_APP_STATE,
  DEFAULT_SETTINGS,
  OATH_TEXT,
  OBLIGATORY_PRAYERS,
  PRAYER_NAMES,
  PrayerKey,
  SCENE_IMAGES,
  TabKey,
  ThemeMode,
} from './types';
import {
  calculatePrayerTimesForDate,
  calculateStreakFromLogs,
  computeAutoThemeProgress,
  formatTimeArabic,
  getActiveScene,
  getLocalDateKey,
  getPrayerStreakWindow,
} from './utils/prayerTimes';
import { HomeView } from './components/HomeView';
import { PrayersGuideView } from './components/PrayersGuideView';
import { IbadahView } from './components/IbadahView';
import { QuranView } from './components/QuranView';
import { QiblaView } from './components/QiblaView';
import { SettingsView } from './components/SettingsView';
import { AlarmOverlay } from './components/AlarmOverlay';
import { CityPickerModal } from './components/CityPickerModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { deleteCustomAudioBlob } from './utils/audioStorage';
import { deleteCustomBackgroundBlob, getCustomBackgroundBlob } from './utils/imageStorage';
import { playConfirmChime, playSoftTap, setUiSoundsEnabled } from './utils/uiSounds';

const STORAGE_KEY = 'salat_almumin_state_v1';
const LIGHT_MIGRATION_KEY = 'salat_almumin_light_ui_v2';
const ADHAN_MIGRATION_KEY = 'salat_almumin_real_adhan_v3';

function isDarkHexColor(hex: string): boolean {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

function loadInitialState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    const shouldMigrateLight = !localStorage.getItem(LIGHT_MIGRATION_KEY);
    if (shouldMigrateLight) {
      localStorage.setItem(LIGHT_MIGRATION_KEY, '1');
    }
    const mergedUseCustomBg = parsed.settings?.useCustomBg ?? false;
    const mergedBgMode =
      parsed.settings?.bgMode ?? (mergedUseCustomBg ? 'gallery' : 'nature');
    const shouldMigrateAdhan = !localStorage.getItem(ADHAN_MIGRATION_KEY);
    if (shouldMigrateAdhan) {
      localStorage.setItem(ADHAN_MIGRATION_KEY, '1');
    }
    const savedAdhanId = parsed.settings?.selectedAdhanId;
    const isOldSynthId =
      savedAdhanId === 'shia-najaf' ||
      savedAdhanId === 'shia-radawi' ||
      savedAdhanId === 'shia-karbala' ||
      !savedAdhanId;
    const mergedSelectedAdhanId =
      isOldSynthId || (shouldMigrateAdhan && savedAdhanId !== 'custom' && savedAdhanId !== 'calm-fajr' && savedAdhanId !== 'shia-adhan-moazenzadeh')
        ? 'shia-adhan-halawaji'
        : savedAdhanId;

    return {
      ...DEFAULT_APP_STATE,
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        themeMode: shouldMigrateLight
          ? 'light'
          : (parsed.settings?.themeMode ?? 'light'),
        bgMode: mergedBgMode,
        customBgColor: parsed.settings?.customBgColor ?? '#ffffff',
        customTextColor: parsed.settings?.customTextColor ?? '',
        selectedAdhanId: mergedSelectedAdhanId,
        minuteOffsets: {
          ...DEFAULT_SETTINGS.minuteOffsets,
          ...(parsed.settings?.minuteOffsets || {}),
        },
        prayerAlarms: {
          ...DEFAULT_SETTINGS.prayerAlarms,
          ...(parsed.settings?.prayerAlarms || {}),
        },
      },
      tasbih: {
        ...DEFAULT_APP_STATE.tasbih,
        ...(parsed.tasbih || {}),
      },
      streak: {
        ...DEFAULT_APP_STATE.streak,
        ...(parsed.streak || {}),
      },
      logs: parsed.logs || {},
      quranBookmarks: parsed.quranBookmarks || [],
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

interface ActiveAlarm {
  prayerKey: PrayerKey;
  prayerTime: Date;
  isPreview: boolean;
  isCombined: boolean;
}

function getInitialTab(): TabKey {
  try {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (
      t === 'home' ||
      t === 'prayers' ||
      t === 'ibadah' ||
      t === 'quran' ||
      t === 'qibla' ||
      t === 'settings'
    ) {
      return t;
    }
  } catch {
    // ignore
  }
  return 'home';
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SectionErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Prevent blank screen if a view encounters an unexpected error
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl border theme-card p-8 text-center space-y-4 max-w-md mx-auto my-8">
          <h2 className="text-lg font-bold theme-text">حدث خطأ غير متوقع في عرض هذه الصفحة</h2>
          <p className="text-sm theme-text-muted leading-relaxed">
            يمكنك العودة مباشرة إلى الشاشة الرئيسية ومتابعة استخدام التطبيق بشكل طبيعي.
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onReset();
            }}
            className="min-h-[44px] px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold cursor-pointer"
          >
            إعادة المحاولة والعودة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [state, setState] = useState<AppDataState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<TabKey>(() => getInitialTab());
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [now, setNow] = useState<Date>(() => new Date());
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const [pendingManualConfirm, setPendingManualConfirm] = useState<PrayerKey | null>(null);
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [bgImgFailed, setBgImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!showSplash) return;
    const t = window.setTimeout(() => setShowSplash(false), 750);
    return () => window.clearTimeout(t);
  }, [showSplash]);

  // Load persisted custom gallery background from IndexedDB
  useEffect(() => {
    let active = true;
    let urlToRevoke: string | null = null;
    const metaId = state.settings.customBgMeta?.id;
    if (!metaId) {
      setCustomBgUrl(null);
      return;
    }
    getCustomBackgroundBlob(metaId)
      .then((blob) => {
        if (!active || !blob) return;
        const url = URL.createObjectURL(blob);
        urlToRevoke = url;
        setCustomBgUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [state.settings.customBgMeta?.id]);

  // Persist everything to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full — safe fallback
    }
  }, [state]);

  // Sync subtle UI touch sounds flag
  useEffect(() => {
    setUiSoundsEnabled(state.settings.uiSoundsEnabled !== false);
  }, [state.settings.uiSoundsEnabled]);

  // Live 1-second clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayCalc = useMemo(
    () => calculatePrayerTimesForDate(now, state.settings),
    [
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      state.settings.locationMode,
      state.settings.cityId,
      state.settings.customLat,
      state.settings.customLng,
      state.settings.customTzOffsetMinutes,
      state.settings.calculationMethod,
      state.settings.minuteOffsets.fajr,
      state.settings.minuteOffsets.dhuhr,
      state.settings.minuteOffsets.asr,
      state.settings.minuteOffsets.maghrib,
      state.settings.minuteOffsets.isha,
    ]
  );

  const activeScene = useMemo(
    () => getActiveScene(now, todayCalc.minutes),
    [now, todayCalc.minutes]
  );

  // Automatic gradual sunset-aware Dark Mode calculation
  const autoTheme = useMemo(
    () => computeAutoThemeProgress(now, todayCalc.minutes),
    [now, todayCalc.minutes]
  );

  const effectiveDark =
    state.settings.themeMode === 'dark'
      ? true
      : state.settings.themeMode === 'light'
        ? false
        : autoTheme.shouldBeDark;

  const effectiveNightFactor =
    state.settings.themeMode === 'dark'
      ? 1
      : state.settings.themeMode === 'light'
        ? 0
        : autoTheme.nightFactor;

  const effectiveDuskFactor =
    state.settings.themeMode === 'auto' ? autoTheme.duskFactor : 0;

  const usingColorBg =
    state.settings.bgMode === 'color' && Boolean(state.settings.customBgColor);
  const effectiveCustomBgIsDark =
    usingColorBg && isDarkHexColor(state.settings.customBgColor);
  const effectiveUiDark = usingColorBg ? effectiveCustomBgIsDark : effectiveDark;

  // Apply .dark class, progressive scrim variables, and custom font/background overrides on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveUiDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--theme-night', effectiveNightFactor.toFixed(3));
    root.style.setProperty('--theme-dusk', effectiveDuskFactor.toFixed(3));

    // Custom background color override
    if (usingColorBg) {
      const bgHex = state.settings.customBgColor;
      root.style.setProperty('--surface-canvas', bgHex);
      if (effectiveCustomBgIsDark) {
        root.style.setProperty('--surface-card', `color-mix(in srgb, ${bgHex} 78%, rgba(255,255,255,0.12))`);
        root.style.setProperty('--surface-card-strong', `color-mix(in srgb, ${bgHex} 88%, rgba(255,255,255,0.1))`);
      } else {
        root.style.setProperty('--surface-card', `color-mix(in srgb, ${bgHex} 60%, rgba(255,255,255,0.92))`);
        root.style.setProperty('--surface-card-strong', `color-mix(in srgb, ${bgHex} 50%, #ffffff)`);
      }
    } else {
      root.style.removeProperty('--surface-canvas');
      root.style.removeProperty('--surface-card');
      root.style.removeProperty('--surface-card-strong');
    }

    // Custom font/text color override (empty string -> #000000 in light mode, #f8fafc in dark mode)
    const customText = (state.settings.customTextColor || '').trim();
    if (customText) {
      root.style.setProperty('--text-primary', customText);
      root.style.setProperty('--text-secondary', `color-mix(in srgb, ${customText} 88%, transparent)`);
      root.style.setProperty('--text-muted', `color-mix(in srgb, ${customText} 74%, transparent)`);
    } else {
      root.style.removeProperty('--text-primary');
      root.style.removeProperty('--text-secondary');
      root.style.removeProperty('--text-muted');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        usingColorBg ? state.settings.customBgColor : effectiveUiDark ? '#0b191e' : '#ffffff'
      );
    }
  }, [
    effectiveUiDark,
    effectiveNightFactor,
    effectiveDuskFactor,
    usingColorBg,
    effectiveCustomBgIsDark,
    state.settings.customBgColor,
    state.settings.customTextColor,
  ]);

  // Real-time prayer alarm watcher (checks every second)
  useEffect(() => {
    if (!state.settings.alarmsEnabled || activeAlarm) return;

    const todayKey = getLocalDateKey(now);
    const curMin = now.getHours() * 60 + now.getMinutes();
    const curSec = now.getSeconds();
    if (curSec > 25) return; // Fire only at entry window

    const candidates: PrayerKey[] = state.settings.combinePrayers
      ? ['fajr', 'dhuhr', 'maghrib']
      : OBLIGATORY_PRAYERS;

    for (const pk of candidates) {
      if (!state.settings.prayerAlarms[pk]) continue;
      if (todayCalc.minutes[pk] !== curMin) continue;
      const triggerKey = `${todayKey}_${pk}`;
      if (state.lastAlarmTriggerKey === triggerKey) continue;
      if (state.logs[todayKey]?.[pk]) continue;

      setState((prev) => ({ ...prev, lastAlarmTriggerKey: triggerKey }));
      setActiveAlarm({
        prayerKey: pk,
        prayerTime: todayCalc.times[pk],
        isPreview: false,
        isCombined: state.settings.combinePrayers && (pk === 'dhuhr' || pk === 'maghrib'),
      });

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`حان وقت ${PRAYER_NAMES[pk]}`, {
            body: 'اضغط لتأكيد الصلاة وإيقاف الأذان — نور الولاية',
            icon: '/pwa-192x192.png',
            tag: triggerKey,
            requireInteraction: true,
          });
        } catch {
          // ignore mobile browser restriction
        }
      }
      break;
    }
  }, [now, todayCalc, state.settings, state.lastAlarmTriggerKey, state.logs, activeAlarm]);

  const updateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const recordPrayerConfirmed = (
    prayerKey: PrayerKey,
    viaAlarm: boolean,
    alsoMarkPaired: boolean
  ) => {
    const confirmNow = new Date();
    const todayKey = getLocalDateKey(confirmNow);
    const prayersToRecord: PrayerKey[] = alsoMarkPaired
      ? prayerKey === 'dhuhr'
        ? ['dhuhr', 'asr']
        : prayerKey === 'maghrib'
          ? ['maghrib', 'isha']
          : [prayerKey]
      : [prayerKey];

    setState((prev) => {
      const existingDay = prev.logs[todayKey] || {};
      const nextDay = { ...existingDay };

      for (const pk of prayersToRecord) {
        const win = getPrayerStreakWindow(pk, confirmNow, todayCalc, prev.settings);
        nextDay[pk] = {
          confirmedAt: confirmNow.toISOString(),
          inTimeWindow: win.isOpenNow,
          schoolExtended: win.isSchoolExtended && win.isOpenNow,
          viaAlarm,
        };
      }

      const nextLogs = { ...prev.logs, [todayKey]: nextDay };
      const stats = calculateStreakFromLogs(nextLogs, confirmNow);

      return {
        ...prev,
        logs: nextLogs,
        streak: {
          current: stats.current,
          longest: Math.max(prev.streak.longest, stats.longest),
          lastEvaluatedDate: todayKey,
        },
      };
    });
  };

  const handleConfirmAlarmOath = () => {
    if (!activeAlarm) return;
    playConfirmChime();
    if (!activeAlarm.isPreview) {
      recordPrayerConfirmed(activeAlarm.prayerKey, true, activeAlarm.isCombined);
    }
    setActiveAlarm(null);
  };

  const handleToggleBookmark = (surah: number, ayah: number, name: string) => {
    playSoftTap();
    setState((prev) => {
      const exists = prev.quranBookmarks.some((b) => b.surah === surah && b.ayah === ayah);
      const next = exists
        ? prev.quranBookmarks.filter((b) => !(b.surah === surah && b.ayah === ayah))
        : [{ surah, ayah, name, savedAt: new Date().toISOString() }, ...prev.quranBookmarks].slice(0, 12);
      return { ...prev, quranBookmarks: next };
    });
  };

  const cycleThemeMode = () => {
    playSoftTap();
    const order: ThemeMode[] = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(state.settings.themeMode) + 1) % order.length];
    updateSettings({ themeMode: next });
  };

  const navigateTab = (tab: TabKey) => {
    if (tab !== activeTab) playSoftTap();
    setActiveTab(tab);
  };

  const navItems: Array<{ id: TabKey; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'المواقيت', icon: <Home className="w-5 h-5" /> },
    { id: 'prayers', label: 'الصلاة', icon: <BookOpenCheck className="w-5 h-5" /> },
    { id: 'ibadah', label: 'الأدعية', icon: <HandHeart className="w-5 h-5" /> },
    { id: 'quran', label: 'القرآن', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'qibla', label: 'القبلة', icon: <Compass className="w-5 h-5" /> },
    { id: 'settings', label: 'الإعدادات', icon: <Settings className="w-5 h-5" /> },
  ];

  const alarmWindowInfo = activeAlarm
    ? getPrayerStreakWindow(
        activeAlarm.prayerKey,
        activeAlarm.isPreview ? activeAlarm.prayerTime : now,
        todayCalc,
        state.settings
      )
    : null;

  const manualWindowInfo = pendingManualConfirm
    ? getPrayerStreakWindow(pendingManualConfirm, now, todayCalc, state.settings)
    : null;

  // Dynamic backdrop tint shifts smoothly with dusk warmth and sunset darkness
  const backdropOverlayOpacity = 0.28 + effectiveNightFactor * 0.56;
  const warmTintOpacity = effectiveDuskFactor * 0.22;

  const usingCustomPhoto = Boolean(
    (state.settings.bgMode === 'gallery' || state.settings.useCustomBg) &&
      state.settings.bgMode !== 'color' &&
      state.settings.bgMode !== 'nature' &&
      customBgUrl
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Global Dynamic Nature Landscape, Solid Custom Color, or Custom Gallery Background */}
      <div
        className="fixed inset-0 -z-20 pointer-events-none transition-all duration-700"
        style={{
          background: usingColorBg
            ? state.settings.customBgColor
            : effectiveUiDark
              ? '#0b191e'
              : '#ffffff',
        }}
      >
        {!usingColorBg && usingCustomPhoto ? (
          <img
            src={customBgUrl!}
            alt="خلفية التطبيق المختارة من معرض الهاتف"
            className="w-full h-full object-cover"
          />
        ) : (
          !usingColorBg &&
          !bgImgFailed[activeScene] && (
            <img
              key={activeScene}
              src={SCENE_IMAGES[activeScene]}
              alt="منظر طبيعي يتغير حسب وقت الصلاة"
              referrerPolicy="no-referrer"
              onError={() => setBgImgFailed((p) => ({ ...p, [activeScene]: true }))}
              className="w-full h-full object-cover transition-opacity duration-1000"
            />
          )
        )}
      </div>

      {/* Clean White UI Overlay in Light Mode / Progressive Sunset Overlay in Dark Mode */}
      {!usingColorBg && (
        <div
          className="fixed inset-0 -z-10 pointer-events-none transition-all duration-1000"
          style={{
            backgroundColor: effectiveUiDark
              ? `rgba(7, 19, 24, ${backdropOverlayOpacity})`
              : usingCustomPhoto
                ? 'rgba(255, 255, 255, 0.56)'
                : 'rgba(255, 255, 255, 0.92)',
          }}
        />
      )}
      {!usingColorBg && warmTintOpacity > 0.01 && (
        <div
          className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-1000"
          style={{
            background: `radial-gradient(circle at 50% 25%, rgba(235, 148, 72, ${warmTintOpacity}), rgba(72, 42, 68, ${
              warmTintOpacity * 0.7
            }))`,
          }}
        />
      )}

      <OfflineIndicator />

      {/* Clean Single-Row Top Bar (3 zones) */}
      <header className="sticky top-0 z-30 border-b theme-divider theme-card pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Mosque app icon + Brand Name */}
          <button
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-tight theme-text whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/app-icon.png"
              alt="شعار جامع نور الولاية"
              className="w-8 h-8 rounded-lg object-cover shadow-sm shrink-0"
            />
            <span>نور الولاية</span>
          </button>

          {/* Zone 2: Desktop concise nav links */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition cursor-pointer ${
                  activeTab === item.id
                    ? 'border-amber-500 theme-gold'
                    : 'border-transparent theme-text-secondary hover:theme-text'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Theme cycle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={cycleThemeMode}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl border theme-divider theme-subtle theme-text flex items-center justify-center gap-1.5 text-xs font-semibold hover:opacity-85 transition cursor-pointer"
              title={
                state.settings.themeMode === 'auto'
                  ? 'المظهر: تلقائي مع الغروب'
                  : state.settings.themeMode === 'light'
                    ? 'المظهر: نهاري'
                    : 'المظهر: ليلي'
              }
              aria-label="تبديل الوضع الليلي والنهاري والتلقائي"
            >
              {state.settings.themeMode === 'auto' ? (
                <Sunset className="w-4 h-4 theme-gold" />
              ) : state.settings.themeMode === 'light' ? (
                <Sun className="w-4 h-4 theme-gold" />
              ) : (
                <Moon className="w-4 h-4 theme-gold" />
              )}
              <span className="hidden sm:inline whitespace-nowrap">
                {state.settings.themeMode === 'auto'
                  ? 'تلقائي'
                  : state.settings.themeMode === 'light'
                    ? 'نهاري'
                    : 'ليلي'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container wrapped in ErrorBoundary so no view can blank the app */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        <SectionErrorBoundary key={activeTab} onReset={() => setActiveTab('home')}>
          {activeTab === 'home' && (
            <HomeView
              now={now}
              todayCalc={todayCalc}
              settings={state.settings}
              logs={state.logs}
              activeScene={activeScene}
              customBgUrl={customBgUrl}
              autoThemeLabel={autoTheme.label}
              onUpdateSettings={updateSettings}
              onRequestConfirmPrayer={(pk) => {
                playSoftTap();
                setPendingManualConfirm(pk);
              }}
              onNavigateTab={(tab) => navigateTab(tab)}
              onOpenCityPicker={() => {
                playSoftTap();
                setIsCityPickerOpen(true);
              }}
            />
          )}

          {activeTab === 'prayers' && (
            <PrayersGuideView
              readerFontSize={state.settings.readerFontSize}
              onChangeFontSize={(size) => updateSettings({ readerFontSize: size })}
            />
          )}

          {activeTab === 'ibadah' && (
            <IbadahView
              tasbih={state.tasbih}
              readerFontSize={state.settings.readerFontSize}
              onUpdateTasbih={(tasbih) => setState((prev) => ({ ...prev, tasbih }))}
              onChangeFontSize={(size) => updateSettings({ readerFontSize: size })}
            />
          )}

          {activeTab === 'quran' && (
            <QuranView
              readerFontSize={state.settings.readerFontSize}
              bookmarks={state.quranBookmarks}
              onChangeFontSize={(size) => updateSettings({ readerFontSize: size })}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {activeTab === 'qibla' && (
            <QiblaView
              settings={state.settings}
              onOpenCityPicker={() => {
                playSoftTap();
                setIsCityPickerOpen(true);
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={state.settings}
              customBgUrl={customBgUrl}
              autoThemeLabel={autoTheme.label}
              onUpdateSettings={updateSettings}
              onCustomBgChanged={(blob) => {
                setCustomBgUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return blob ? URL.createObjectURL(blob) : null;
                });
              }}
              onOpenCityPicker={() => {
                playSoftTap();
                setIsCityPickerOpen(true);
              }}
              onTestAlarmNow={(pk) => {
                playSoftTap();
                setActiveAlarm({
                  prayerKey: pk,
                  prayerTime: todayCalc.times[pk],
                  isPreview: true,
                  isCombined: state.settings.combinePrayers && (pk === 'dhuhr' || pk === 'maghrib'),
                });
              }}
              onResetAllData={() => {
                const bgId = state.settings.customBgMeta?.id;
                const audioId = state.settings.customAudioMeta?.id;
                if (bgId) deleteCustomBackgroundBlob(bgId).catch(() => {});
                if (audioId) deleteCustomAudioBlob(audioId).catch(() => {});
                localStorage.removeItem(STORAGE_KEY);
                setCustomBgUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return null;
                });
                setState(DEFAULT_APP_STATE);
              }}
            />
          )}
        </SectionErrorBoundary>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-zone navigation, compact height, 6 single-line items) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t theme-divider theme-card-strong pb-safe"
        aria-label="التنقل الرئيسي"
      >
        <div className="grid grid-cols-6 h-16 items-center px-0.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                className={`min-h-[48px] px-0.5 flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'theme-gold font-bold' : 'theme-text-muted'
                }`}
              >
                {item.icon}
                <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Manual Oath Confirmation Modal when pressing "تأكيد" on prayer row */}
      {pendingManualConfirm && manualWindowInfo && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setPendingManualConfirm(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border theme-card-strong p-6 shadow-2xl animate-soft-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold theme-text">
                تأكيد أداء {PRAYER_NAMES[pendingManualConfirm]}
              </h2>
              <button
                onClick={() => setPendingManualConfirm(null)}
                className="w-9 h-9 rounded-full theme-subtle flex items-center justify-center theme-text cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm theme-text-secondary leading-relaxed">
              موعد دخول الصلاة الساعة{' '}
              <span className="font-bold theme-text tabular-nums">
                {formatTimeArabic(todayCalc.times[pendingManualConfirm], state.settings.use24Hour)}
              </span>
              .{' '}
              {manualWindowInfo.isOpenNow ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  يُحتسب الآن في العداد الذكي ({manualWindowInfo.windowLabel}).
                </span>
              ) : (
                <span className="theme-text-muted">
                  تُحفظ كصلاة مؤداة دون زيادة العداد الذكي لأنها خارج مهلة الساعتين
                  {manualWindowInfo.isSchoolExtended ? ' / توقيت المدرسة' : ''}.
                </span>
              )}
            </p>

            <button
              onClick={() => {
                playConfirmChime();
                const isPaired =
                  state.settings.combinePrayers &&
                  (pendingManualConfirm === 'dhuhr' || pendingManualConfirm === 'maghrib');
                recordPrayerConfirmed(pendingManualConfirm, false, isPaired);
                setPendingManualConfirm(null);
              }}
              className="w-full min-h-[64px] py-3.5 px-4 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm leading-relaxed flex items-center justify-center gap-2.5 transition cursor-pointer shadow-lg"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span className="text-center">{OATH_TEXT}</span>
            </button>
          </div>
        </div>
      )}

      {/* City / Location Picker Modal */}
      <CityPickerModal
        isOpen={isCityPickerOpen}
        settings={state.settings}
        onClose={() => setIsCityPickerOpen(false)}
        onSelectLocation={(payload) =>
          updateSettings({
            locationMode: payload.locationMode,
            cityId: payload.cityId ?? state.settings.cityId,
            customLat: payload.customLat,
            customLng: payload.customLng,
            customCityName: payload.customCityName,
            customTzOffsetMinutes: payload.customTzOffsetMinutes,
          })
        }
      />

      {/* Full-Screen Interactive Alarm Overlay */}
      {activeAlarm && alarmWindowInfo && (
        <AlarmOverlay
          prayerKey={activeAlarm.prayerKey}
          prayerTime={activeAlarm.prayerTime}
          settings={state.settings}
          customBgUrl={customBgUrl}
          isPreview={activeAlarm.isPreview}
          isCombined={activeAlarm.isCombined}
          streakEligible={activeAlarm.isPreview ? true : alarmWindowInfo.isOpenNow}
          windowLabel={alarmWindowInfo.windowLabel}
          onConfirmOath={handleConfirmAlarmOath}
        />
      )}

      {/* Brief Native App Boot Splash Screen (standalone installed mode) */}
      {showSplash && (
        <div className="fixed inset-0 z-[120] bg-white flex flex-col items-center justify-center gap-4 transition-opacity duration-300">
          <img
            src="/pwa-192x192.png"
            alt="شعار نور الولاية"
            className="w-24 h-24 rounded-3xl object-cover shadow-xl"
          />
          <div className="text-center">
            <h1 className="text-2xl font-extrabold text-black">نور الولاية</h1>
            <p className="text-xs text-neutral-700 mt-1">المواقيت الجعفرية والأذان والعبادات</p>
          </div>
        </div>
      )}
    </div>
  );
}
