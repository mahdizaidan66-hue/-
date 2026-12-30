import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  GraduationCap,
  Layers,
  MapPin,
  Moon,
  Play,
  ShieldAlert,
  Square,
  Sun,
  Sunset,
  Trash2,
  Upload,
  Volume2,
  LocateFixed,
  RotateCcw,
  ImagePlus,
  Search,
  Palette,
  Type,
} from 'lucide-react';
import {
  AppSettings,
  BgMode,
  BUILTIN_ADHAN_TRACKS,
  CITY_PRESETS,
  OBLIGATORY_PRAYERS,
  PRAYER_NAMES,
  PrayerKey,
  ThemeMode,
} from '../types';
import { adhanPlayer, deleteCustomAudioBlob, saveCustomAudioBlob } from '../utils/audioStorage';
import { deleteCustomBackgroundBlob, saveCustomBackgroundBlob } from '../utils/imageStorage';
import { playSoftTap, playTasbihTick, playToggleClick, setUiSoundsEnabled } from '../utils/uiSounds';

interface SettingsViewProps {
  settings: AppSettings;
  customBgUrl?: string | null;
  autoThemeLabel: string;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onCustomBgChanged: (blob: Blob | null) => void;
  onOpenCityPicker: () => void;
  onTestAlarmNow: (prayer: PrayerKey) => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  customBgUrl,
  autoThemeLabel,
  onUpdateSettings,
  onCustomBgChanged,
  onOpenCityPicker,
  onTestAlarmNow,
  onResetAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const [previewPrayer, setPreviewPrayer] = useState<PrayerKey>('fajr');
  const [locStatus, setLocStatus] = useState<string>('');
  const [bgFeedback, setBgFeedback] = useState<string>('');
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification === 'undefined'
      ? 'المتصفح لا يدعم الإشعارات'
      : Notification.permission === 'granted'
        ? 'الإشعارات مفعّلة'
        : Notification.permission === 'denied'
          ? 'الإشعارات محظورة من إعدادات المتصفح'
          : 'غير مفعّلة بعد'
  );
  const [showOverlayGuide, setShowOverlayGuide] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState('');

  const handleDetectLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocStatus('جهازك لا يدعم تحديد الموقع الجغرافي');
      return;
    }
    setLocStatus('جارٍ تحديد موقعك...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        let cityName = `موقعي (${lat}, ${lng})`;
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=ar`
          );
          if (res.ok) {
            const data = (await res.json()) as { city?: string; locality?: string; principalSubdivision?: string };
            cityName = data.city || data.locality || data.principalSubdivision || cityName;
          }
        } catch {
          // keep coordinates label
        }
        onUpdateSettings({
          locationMode: 'auto',
          customLat: lat,
          customLng: lng,
          customCityName: cityName,
          customTzOffsetMinutes: -new Date().getTimezoneOffset(),
        });
        setLocStatus(`تم تحديث الموقع: ${cityName}`);
      },
      () => {
        setLocStatus('تعذر تحديد الموقع؛ تأكد من تفعيل إذن الموقع أو اختر مدينتك من القائمة.');
      },
      { timeout: 10000 }
    );
  };

  const handleRequestNotification = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('هذا المتصفح لا يدعم إشعارات النظام');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setNotifStatus('تم تفعيل الإشعارات بنجاح');
        try {
          new Notification('نور الولاية', {
            body: 'تم تفعيل تنبيهات مواقيت الصلاة الجعفرية بنجاح.',
            icon: '/pwa-192x192.png',
          });
        } catch {
          // ignore mobile constructor restrictions
        }
      } else {
        setNotifStatus('تم رفض إذن الإشعارات — يمكنك تغييره من إعدادات التطبيق في هاتفك.');
      }
    } catch {
      setNotifStatus('تعذر طلب الإذن حالياً.');
    }
  };

  const handlePreviewTrack = async (trackId: string) => {
    if (previewPlayingId === trackId) {
      adhanPlayer.stop();
      setPreviewPlayingId(null);
      return;
    }
    setPreviewPlayingId(trackId);
    await adhanPlayer.play(
      trackId,
      settings.alarmVolume,
      false,
      settings.customAudioMeta?.id,
      () => setPreviewPlayingId((cur) => (cur === trackId ? null : cur))
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) {
      setUploadFeedback('يرجى اختيار ملف صوتي صالح (MP3 / M4A / WAV).');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      setUploadFeedback('حجم الملف كبير جداً (الحد الأقصى 18 ميجابايت).');
      return;
    }
    try {
      const id = `custom_${Date.now()}`;
      if (settings.customAudioMeta?.id) {
        await deleteCustomAudioBlob(settings.customAudioMeta.id).catch(() => {});
      }
      await saveCustomAudioBlob(id, file);
      onUpdateSettings({
        selectedAdhanId: 'custom',
        customAudioMeta: {
          id,
          name: file.name.replace(/\.[^/.]+$/, ''),
          size: file.size,
          type: file.type,
          addedAt: new Date().toISOString(),
        },
      });
      setUploadFeedback('تم حفظ ملف الأذان الخاص بك واختياره كمنبه أساسي.');
    } catch {
      setUploadFeedback('تعذر حفظ الملف الصوتي على مساحة الجهاز.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustomAudio = async () => {
    if (settings.customAudioMeta?.id) {
      await deleteCustomAudioBlob(settings.customAudioMeta.id).catch(() => {});
    }
    adhanPlayer.stop();
    setPreviewPlayingId(null);
    onUpdateSettings({
      customAudioMeta: null,
      selectedAdhanId: 'shia-adhan-halawaji',
    });
    setUploadFeedback('تم حذف الملف الصوتي والعودة للأذان الشيعي الأساسي (أباذر الحلواجي).');
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBgFeedback('يرجى اختيار صورة صالحة من معرض الهاتف (JPG / PNG / WebP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setBgFeedback('حجم الصورة كبير جداً (الحد الأقصى 15 ميجابايت).');
      return;
    }
    try {
      const id = `bg_${Date.now()}`;
      if (settings.customBgMeta?.id) {
        await deleteCustomBackgroundBlob(settings.customBgMeta.id).catch(() => {});
      }
      await saveCustomBackgroundBlob(id, file);
      onCustomBgChanged(file);
      onUpdateSettings({
        bgMode: 'gallery',
        useCustomBg: true,
        customBgMeta: {
          id,
          name: file.name,
          size: file.size,
          type: file.type,
          addedAt: new Date().toISOString(),
        },
      });
      setBgFeedback('تم تعيين صورتك من المعرض كخلفية للتطبيق والمنبه.');
    } catch {
      setBgFeedback('تعذر حفظ الصورة على مساحة الجهاز.');
    } finally {
      if (bgFileInputRef.current) bgFileInputRef.current.value = '';
    }
  };

  const handleRemoveBg = async () => {
    if (settings.customBgMeta?.id) {
      await deleteCustomBackgroundBlob(settings.customBgMeta.id).catch(() => {});
    }
    onCustomBgChanged(null);
    onUpdateSettings({
      bgMode: 'nature',
      useCustomBg: false,
      customBgMeta: null,
    });
    setBgFeedback('تمت العودة للخلفيات الطبيعية التلقائية حسب وقت كل صلاة.');
  };

  const updateOffset = (prayer: PrayerKey, delta: number) => {
    const current = settings.minuteOffsets[prayer] || 0;
    const next = Math.max(-60, Math.min(60, current + delta));
    onUpdateSettings({
      minuteOffsets: { ...settings.minuteOffsets, [prayer]: next },
    });
  };

  const themeOptions: Array<{ id: ThemeMode; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: 'auto',
      label: 'تلقائي مع الغروب',
      desc: `يتدرج بسلاسة عند الشروق والغروب (${autoThemeLabel})`,
      icon: <Sunset className="w-4 h-4" />,
    },
    {
      id: 'light',
      label: 'نهاري فاتح',
      desc: 'إضاءة ناعمة واضحة لأوقات النهار',
      icon: <Sun className="w-4 h-4" />,
    },
    {
      id: 'dark',
      label: 'ليلي داكن',
      desc: 'ألوان هادئة مريحة للعين ليلاً',
      icon: <Moon className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6 animate-soft-in max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold theme-text">الإعدادات والمنبه</h1>
        <p className="text-sm theme-text-muted mt-1">
          تخصيص المواقيت الجعفرية، أصوات الأذان، توقيت المدرسة، والوضع الليلي التلقائي
        </p>
      </div>

      {/* Test Alarm Preview Card */}
      <section className="rounded-3xl border border-amber-500/40 theme-gold-bg p-5 space-y-4">
        <div className="flex items-start gap-3">
          <BellRing className="w-5 h-5 theme-gold shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold theme-text">تجربة شاشة المنبه الآن</h2>
            <p className="text-xs theme-text-secondary mt-1 leading-relaxed">
              عاين شاشة المنبه الكاملة مع صورة المنظر الطبيعي المناسبة للصلاة المختارة، صوت الأذان، وزر تأكيد القسم.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['fajr', 'dhuhr', 'maghrib', 'isha'] as PrayerKey[]).map((pk) => (
            <button
              key={pk}
              onClick={() => setPreviewPrayer(pk)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                previewPrayer === pk
                  ? 'bg-amber-600 text-white'
                  : 'border theme-divider theme-card theme-text'
              }`}
            >
              {PRAYER_NAMES[pk]}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            adhanPlayer.stop();
            setPreviewPlayingId(null);
            onTestAlarmNow(previewPrayer);
          }}
          className="w-full min-h-[48px] rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
        >
          <BellRing className="w-4 h-4" />
          <span>تجربة شاشة المنبه الآن ({PRAYER_NAMES[previewPrayer]})</span>
        </button>
      </section>

      {/* Appearance, Font Color & Background Controls */}
      <section className="rounded-3xl border theme-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 theme-gold" />
            <div>
              <h2 className="text-base font-bold theme-text">لون الواجهة والخط والخلفية</h2>
              <p className="text-xs theme-text-muted mt-0.5">
                في الوضع الأبيض تظهر جميع الكتابات باللون الأسود الواضح تلقائياً · تُستثنى الآيات القرآنية من تغيير لون الخط والخلفية للحفاظ على وضوح المصحف
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playSoftTap();
              onUpdateSettings({
                themeMode: 'light',
                bgMode: 'nature',
                customBgColor: '#ffffff',
                customTextColor: '',
                useCustomBg: false,
              });
              setBgFeedback('تمت إعادة الألوان والخط والخلفية للوضع الافتراضي.');
            }}
            className="min-h-[36px] px-3 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 text-xs font-semibold theme-text flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 theme-gold" />
            <span>إعادة الافتراضي</span>
          </button>
        </div>

        {/* Theme Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                playSoftTap();
                onUpdateSettings({
                  themeMode: opt.id,
                  ...(settings.bgMode === 'color' ? { bgMode: 'nature' as BgMode } : {}),
                });
              }}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1.5 ${
                settings.themeMode === opt.id && settings.bgMode !== 'color'
                  ? 'border-amber-500/60 theme-gold-bg'
                  : 'theme-divider theme-subtle hover:opacity-90'
              }`}
            >
              <span
                className={`flex items-center gap-2 text-sm font-bold ${
                  settings.themeMode === opt.id && settings.bgMode !== 'color'
                    ? 'theme-gold'
                    : 'theme-text'
                }`}
              >
                {opt.icon}
                {opt.label}
              </span>
              <span className="text-[11px] theme-text-muted leading-snug">{opt.desc}</span>
            </button>
          ))}
        </div>

        {/* Font / Text Color Control */}
        <div className="pt-4 border-t theme-divider space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 theme-gold" />
              <h3 className="text-sm font-bold theme-text">لون الخط والكتابات</h3>
            </div>
            {settings.customTextColor && (
              <button
                onClick={() => {
                  playSoftTap();
                  onUpdateSettings({ customTextColor: '' });
                }}
                className="text-xs font-semibold theme-gold hover:underline cursor-pointer"
              >
                إعادة اللون الأسود / التلقائي
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { hex: '#000000', label: 'أسود واضح' },
              { hex: '#1e293b', label: 'رمادي داكن' },
              { hex: '#0f525c', label: 'أزرق فيروزي' },
              { hex: '#14532d', label: 'أخضر مسجد' },
              { hex: '#1e3a8a', label: 'أزرق ليلي' },
              { hex: '#5c2d0c', label: 'بني دافئ' },
              { hex: '#7f1d1d', label: 'عنابي' },
              { hex: '#ffffff', label: 'أبيض' },
            ].map((c) => {
              const isSelected =
                settings.customTextColor.toLowerCase() === c.hex.toLowerCase() ||
                (!settings.customTextColor && c.hex === '#000000' && settings.themeMode === 'light');
              return (
                <button
                  key={c.hex}
                  onClick={() => {
                    playSoftTap();
                    onUpdateSettings({ customTextColor: c.hex });
                  }}
                  title={c.label}
                  className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-600 ring-2 ring-amber-500/35 theme-gold-bg'
                      : 'theme-divider theme-subtle hover:opacity-90'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="theme-text">{c.label}</span>
                </button>
              );
            })}

            <label
              className="min-h-[38px] px-3 rounded-xl border theme-divider theme-subtle flex items-center gap-2 text-xs font-semibold theme-text cursor-pointer"
              title="اختيار أي لون مخصص للخط"
            >
              <input
                type="color"
                value={settings.customTextColor || '#000000'}
                onChange={(e) => onUpdateSettings({ customTextColor: e.target.value })}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
              />
              <span>لون مخصص</span>
            </label>
          </div>
        </div>

        {/* Background Mode Selector (Nature / Solid Color / Gallery Photo) */}
        <div className="pt-4 border-t theme-divider space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ImagePlus className="w-4 h-4 theme-gold" />
              <h3 className="text-sm font-bold theme-text">خلفية التطبيق</h3>
            </div>
            {(settings.bgMode !== 'nature' || settings.customBgColor !== '#ffffff') && (
              <button
                onClick={() => {
                  playSoftTap();
                  onUpdateSettings({
                    bgMode: 'nature',
                    useCustomBg: false,
                    customBgColor: '#ffffff',
                  });
                  setBgFeedback('تمت إعادة الخلفية للوضع الافتراضي.');
                }}
                className="text-xs font-semibold theme-gold hover:underline cursor-pointer"
              >
                إعادة الخلفية الافتراضية
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'nature', label: 'طبيعة تلقائية' },
                { id: 'color', label: 'لون مخصص' },
                { id: 'gallery', label: 'صورة من المعرض' },
              ] as Array<{ id: BgMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  playSoftTap();
                  if (m.id === 'gallery' && !settings.customBgMeta) {
                    bgFileInputRef.current?.click();
                    return;
                  }
                  onUpdateSettings({
                    bgMode: m.id,
                    useCustomBg: m.id === 'gallery' && Boolean(settings.customBgMeta),
                  });
                }}
                className={`min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                  settings.bgMode === m.id
                    ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                    : 'theme-divider theme-subtle theme-text hover:border-amber-500/50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Solid Background Color Picker */}
          {settings.bgMode === 'color' && (
            <div className="space-y-2.5 pt-1 animate-soft-in">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { hex: '#ffffff', label: 'أبيض ناصع' },
                  { hex: '#fbf6ec', label: 'عاجي مريح' },
                  { hex: '#eef6f2', label: 'أخضر هادئ' },
                  { hex: '#eef4fb', label: 'سماوي هادئ' },
                  { hex: '#f3f4f6', label: 'رمادي فاتح' },
                  { hex: '#0f172a', label: 'أزرق ليلي' },
                  { hex: '#050505', label: 'أسود داكن' },
                ].map((bg) => {
                  const selected = settings.customBgColor.toLowerCase() === bg.hex.toLowerCase();
                  return (
                    <button
                      key={bg.hex}
                      onClick={() => {
                        playSoftTap();
                        onUpdateSettings({ bgMode: 'color', customBgColor: bg.hex, useCustomBg: false });
                      }}
                      className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold transition cursor-pointer ${
                        selected
                          ? 'border-amber-600 ring-2 ring-amber-500/35 theme-gold-bg'
                          : 'theme-divider theme-subtle hover:opacity-90'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: bg.hex }}
                      />
                      <span className="theme-text">{bg.label}</span>
                    </button>
                  );
                })}

                <label
                  className="min-h-[38px] px-3 rounded-xl border theme-divider theme-subtle flex items-center gap-2 text-xs font-semibold theme-text cursor-pointer"
                  title="اختيار أي لون مخصص للخلفية"
                >
                  <input
                    type="color"
                    value={settings.customBgColor || '#ffffff'}
                    onChange={(e) =>
                      onUpdateSettings({ bgMode: 'color', customBgColor: e.target.value, useCustomBg: false })
                    }
                    className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span>اختيار لون</span>
                </label>
              </div>
            </div>
          )}

          {/* Gallery Photo Upload (always accessible) */}
          <input
            ref={bgFileInputRef}
            type="file"
            accept="image/*"
            onChange={handleBgUpload}
            className="hidden"
          />

          {customBgUrl && settings.customBgMeta && (
            <div className="relative rounded-2xl overflow-hidden border theme-divider h-36 sm:h-44">
              <img
                src={customBgUrl}
                alt="معاينة الخلفية المختارة"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent flex items-center justify-between gap-2 text-white">
                <span className="text-xs font-medium truncate">{settings.customBgMeta.name}</span>
                <button
                  onClick={handleRemoveBg}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>إزالة</span>
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => bgFileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 rounded-xl border border-dashed theme-divider theme-subtle hover:border-amber-500/60 text-sm font-semibold theme-text flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 theme-gold" />
            <span>
              {settings.customBgMeta
                ? 'تغيير الصورة من معرض الهاتف'
                : 'اختيار صورة خلفية من معرض الهاتف'}
            </span>
          </button>

          {bgFeedback && <p className="text-xs theme-text-secondary">{bgFeedback}</p>}

          {/* Live Readability Preview */}
          <div className="rounded-2xl border theme-divider theme-subtle px-4 py-3 text-center">
            <p className="text-sm font-bold theme-text">
              معاينة وضوح الخط: مواقيت الصلاة والأذان والعبادات اليومية
            </p>
            <p className="text-xs theme-text-muted mt-1">
              نور الولاية — نص ثانوي للمعاينة في الشاشات والقوائم (تبقى الآيات القرآنية ثابتة على صفحة بيضاء بخط أسود واضح)
            </p>
          </div>
        </div>
      </section>

      {/* Location & Ja'fari Method */}
      <section className="rounded-3xl border theme-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-5 h-5 theme-gold" />
          <h2 className="text-base font-bold theme-text">الموقع الجغرافي وطريقة الحساب الجعفري</h2>
        </div>

        <button
          onClick={onOpenCityPicker}
          className="w-full min-h-[48px] px-4 rounded-xl border border-amber-500/50 theme-gold-bg theme-gold text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>البحث عن مدينتك وتحديد موقعها تلقائياً</span>
        </button>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={settings.locationMode === 'auto' ? '__auto__' : settings.cityId}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== '__auto__') {
                const preset = CITY_PRESETS.find((c) => c.id === val);
                onUpdateSettings({
                  locationMode: 'manual',
                  cityId: val,
                  ...(preset
                    ? {
                        customLat: preset.lat,
                        customLng: preset.lng,
                        customCityName: preset.name,
                        customTzOffsetMinutes: preset.tzOffsetMinutes,
                      }
                    : {}),
                });
                setLocStatus('');
              }
            }}
            className="flex-1 min-h-[46px] px-4 rounded-xl border theme-divider theme-subtle theme-text text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          >
            {settings.locationMode === 'auto' && (
              <option value="__auto__">موقعي الحالي ({settings.customCityName})</option>
            )}
            {CITY_PRESETS.map((city) => (
              <option key={city.id} value={city.id} className="bg-white text-black dark:bg-slate-900 dark:text-white">
                {city.name} — {city.country}
              </option>
            ))}
          </select>

          <button
            onClick={handleDetectLocation}
            className="min-h-[46px] px-4 rounded-xl border theme-divider theme-subtle theme-text text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-4 h-4 theme-gold" />
            <span>GPS</span>
          </button>
        </div>

        {locStatus && <p className="text-xs theme-text-secondary">{locStatus}</p>}

        {/* Calculation Method Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={() => onUpdateSettings({ calculationMethod: 'tehran' })}
            className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
              settings.calculationMethod === 'tehran'
                ? 'border-amber-500/60 theme-gold-bg'
                : 'theme-divider theme-subtle'
            }`}
          >
            <span className="block text-sm font-bold theme-text">معهد الجيوفيزياء — جامعة طهران</span>
            <span className="block text-[11px] theme-text-muted mt-0.5 tabular-nums">
              الفجر 17.7° · المغرب 4.5° · العشاء 14°
            </span>
          </button>
          <button
            onClick={() => onUpdateSettings({ calculationMethod: 'qom' })}
            className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
              settings.calculationMethod === 'qom'
                ? 'border-amber-500/60 theme-gold-bg'
                : 'theme-divider theme-subtle'
            }`}
          >
            <span className="block text-sm font-bold theme-text">معهد لواء قم المقدسة</span>
            <span className="block text-[11px] theme-text-muted mt-0.5 tabular-nums">
              الفجر 16° · المغرب 4° · العشاء 14°
            </span>
          </button>
        </div>

        {/* Time Format & Hijri Offset */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t theme-divider">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium theme-text">تعديل التاريخ الهجري</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  onUpdateSettings({ hijriOffsetDays: Math.max(-2, settings.hijriOffsetDays - 1) })
                }
                className="w-9 h-9 rounded-lg border theme-divider theme-subtle theme-text font-bold cursor-pointer"
              >
                -
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums theme-text">
                {settings.hijriOffsetDays > 0 ? `+${settings.hijriOffsetDays}` : settings.hijriOffsetDays}
              </span>
              <button
                onClick={() =>
                  onUpdateSettings({ hijriOffsetDays: Math.min(2, settings.hijriOffsetDays + 1) })
                }
                className="w-9 h-9 rounded-lg border theme-divider theme-subtle theme-text font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium theme-text">نظام الساعة</span>
            <button
              onClick={() => onUpdateSettings({ use24Hour: !settings.use24Hour })}
              className="min-h-[38px] px-3.5 rounded-xl border theme-divider theme-subtle text-xs font-semibold theme-text cursor-pointer"
            >
              {settings.use24Hour ? '24 ساعة' : '12 ساعة (ص/م)'}
            </button>
          </div>
        </div>

        {/* Manual Minute Offsets per prayer */}
        <div className="pt-2 border-t theme-divider space-y-2.5">
          <p className="text-xs font-bold theme-text-secondary">تعديل الدقائق يدوياً لكل صلاة</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OBLIGATORY_PRAYERS.map((pk) => {
              const offset = settings.minuteOffsets[pk] || 0;
              return (
                <div
                  key={pk}
                  className="flex items-center justify-between px-3 py-2 rounded-xl theme-subtle"
                >
                  <span className="text-sm theme-text">{PRAYER_NAMES[pk]}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateOffset(pk, -1)}
                      className="w-8 h-8 rounded-lg border theme-divider theme-card theme-text font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-10 text-center text-xs font-bold tabular-nums theme-text">
                      {offset > 0 ? `+${offset}` : offset} د
                    </span>
                    <button
                      onClick={() => updateOffset(pk, 1)}
                      className="w-8 h-8 rounded-lg border theme-divider theme-card theme-text font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Combining Prayers & School Mode */}
      <section className="rounded-3xl border theme-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Layers className="w-5 h-5 theme-gold shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm sm:text-base font-bold theme-text">الجمع بين الصلاتين</h2>
              <p className="text-xs theme-text-muted mt-0.5">
                دمج تنبيهات الظهر والعصر في وقت واحد، والمغرب والعشاء في وقت واحد
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={settings.combinePrayers}
            onChange={(v) => onUpdateSettings({ combinePrayers: v })}
            label="تفعيل الجمع بين الصلاتين"
          />
        </div>

        <div className="border-t theme-divider pt-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <GraduationCap className="w-5 h-5 theme-gold shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm sm:text-base font-bold theme-text">توقيت المدرسة</h2>
                <p className="text-xs theme-text-muted mt-0.5 leading-relaxed">
                  يُستثنى وقت صلاة الظهر أيام الدراسة (الاثنين–الجمعة فقط) من شرط الساعتين ويمتد حتى الوقت المحدد أدناه، ويعود في السبت والأحد لشرط الساعتين.
                </p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.schoolModeEnabled}
              onChange={(v) => onUpdateSettings({ schoolModeEnabled: v })}
              label="تفعيل توقيت المدرسة"
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl theme-subtle">
            <label htmlFor="school-end-time" className="text-xs sm:text-sm font-medium theme-text">
              نهاية وقت احتساب الظهر في أيام الدراسة
            </label>
            <input
              id="school-end-time"
              type="time"
              value={settings.schoolEndTime}
              onChange={(e) => onUpdateSettings({ schoolEndTime: e.target.value })}
              className="min-h-[38px] px-3 rounded-lg border theme-divider theme-card theme-text text-sm font-bold tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Adhan Audio Selection & Custom MP3 Upload */}
      <section className="rounded-3xl border theme-card p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 theme-gold" />
            <h2 className="text-base font-bold theme-text">أصوات الأذان والمنبه</h2>
          </div>
          <p className="text-xs theme-text-muted leading-relaxed">
            الصوت الأساسي للمنبه هو الأذان الشيعي الحقيقي (بصوت القارئ أباذر الحلواجي)، محفوظ داخل التطبيق ويعمل بدون إنترنت.
          </p>
        </div>

        <div className="space-y-2.5">
          {BUILTIN_ADHAN_TRACKS.map((track) => {
            const selected = settings.selectedAdhanId === track.id;
            const playing = previewPlayingId === track.id;
            return (
              <div
                key={track.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                  selected ? 'border-amber-500/60 theme-gold-bg' : 'theme-divider theme-subtle'
                }`}
              >
                <button
                  onClick={() => onUpdateSettings({ selectedAdhanId: track.id })}
                  className="flex-1 text-right cursor-pointer min-w-0"
                >
                  <p className="text-sm font-bold theme-text truncate">{track.name}</p>
                  <p className="text-[11px] theme-text-muted mt-0.5 truncate">{track.reciter}</p>
                </button>
                <button
                  onClick={() => handlePreviewTrack(track.id)}
                  className="w-10 h-10 rounded-xl border theme-divider theme-card flex items-center justify-center theme-text shrink-0 cursor-pointer"
                  aria-label={playing ? 'إيقاف المعاينة' : 'استماع للمعاينة'}
                >
                  {playing ? <Square className="w-4 h-4 fill-current theme-gold" /> : <Play className="w-4 h-4" />}
                </button>
              </div>
            );
          })}

          {/* Uploaded custom MP3 item */}
          {settings.customAudioMeta && (
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                settings.selectedAdhanId === 'custom'
                  ? 'border-amber-500/60 theme-gold-bg'
                  : 'theme-divider theme-subtle'
              }`}
            >
              <button
                onClick={() => onUpdateSettings({ selectedAdhanId: 'custom' })}
                className="flex-1 text-right cursor-pointer min-w-0"
              >
                <p className="text-sm font-bold theme-text truncate">
                  {settings.customAudioMeta.name}
                </p>
                <p className="text-[11px] theme-text-muted mt-0.5">
                  صوت مخصص من جهازك · {(settings.customAudioMeta.size / (1024 * 1024)).toFixed(1)} MB
                </p>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handlePreviewTrack('custom')}
                  className="w-10 h-10 rounded-xl border theme-divider theme-card flex items-center justify-center theme-text cursor-pointer"
                  aria-label="استماع للصوت المخصص"
                >
                  {previewPlayingId === 'custom' ? (
                    <Square className="w-4 h-4 fill-current theme-gold" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={handleDeleteCustomAudio}
                  className="w-10 h-10 rounded-xl border theme-divider theme-card flex items-center justify-center text-rose-500 cursor-pointer"
                  aria-label="حذف الملف الصوتي"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Upload MP3 Button */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 rounded-xl border border-dashed theme-divider theme-subtle hover:border-amber-500/50 text-sm font-semibold theme-text flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Upload className="w-4 h-4 theme-gold" />
            <span>رفع ملف أذان صوتي (MP3) من ذاكرة الهاتف</span>
          </button>
          {uploadFeedback && (
            <p className="text-xs theme-text-secondary mt-2">{uploadFeedback}</p>
          )}
        </div>

        {/* Volume Slider */}
        <div className="pt-2 border-t theme-divider">
          <div className="flex items-center justify-between text-xs theme-text-muted mb-1.5">
            <span>مستوى صوت المنبه والأذان</span>
            <span className="tabular-nums font-semibold theme-text">
              {Math.round(settings.alarmVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={settings.alarmVolume}
            onChange={(e) => {
              const v = Number(e.target.value);
              onUpdateSettings({ alarmVolume: v });
              adhanPlayer.setVolume(v);
            }}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Subtle UI Touch Sounds Toggle */}
        <div className="pt-4 border-t theme-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold theme-text">أصوات اللمس الخفيفة</p>
            <p className="text-xs theme-text-muted mt-0.5 leading-relaxed">
              نغمات هادئة عند الضغط على الأزرار والتنقل والتسبيح وتأكيد الصلاة (تعمل بدون إنترنت)
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                const prev = settings.uiSoundsEnabled !== false;
                setUiSoundsEnabled(true);
                playTasbihTick();
                window.setTimeout(() => {
                  playSoftTap();
                  if (!prev) {
                    setUiSoundsEnabled(false);
                  }
                }, 130);
              }}
              className="min-h-[38px] px-3 rounded-xl border theme-divider theme-subtle text-xs font-semibold theme-text cursor-pointer whitespace-nowrap"
            >
              تجربة الصوت
            </button>
            <ToggleSwitch
              checked={settings.uiSoundsEnabled !== false}
              onChange={(v) => {
                setUiSoundsEnabled(v);
                if (v) playToggleClick(true);
                onUpdateSettings({ uiSoundsEnabled: v });
              }}
              label="تفعيل أصوات اللمس الخفيفة"
            />
          </div>
        </div>
      </section>

      {/* Alarm Toggles & Device Permissions Guidance */}
      <section className="rounded-3xl border theme-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 theme-gold" />
            <h2 className="text-base font-bold theme-text">إعدادات التنبيهات وصلاحيات الجهاز</h2>
          </div>
          <ToggleSwitch
            checked={settings.alarmsEnabled}
            onChange={(v) => onUpdateSettings({ alarmsEnabled: v })}
            label="تفعيل جميع المنبهات"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {OBLIGATORY_PRAYERS.map((pk) => {
            const on = settings.alarmsEnabled && settings.prayerAlarms[pk];
            return (
              <button
                key={pk}
                onClick={() =>
                  onUpdateSettings({
                    prayerAlarms: {
                      ...settings.prayerAlarms,
                      [pk]: !settings.prayerAlarms[pk],
                    },
                  })
                }
                disabled={!settings.alarmsEnabled}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition cursor-pointer disabled:opacity-45 ${
                  on
                    ? 'border-amber-500/50 theme-gold-bg theme-gold'
                    : 'theme-divider theme-subtle theme-text-muted'
                }`}
              >
                {PRAYER_NAMES[pk]} · {on ? 'مفعّل' : 'مغلق'}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t theme-divider">
          <div>
            <p className="text-sm font-medium theme-text">إبقاء الشاشة مضاءة أثناء المنبه</p>
            <p className="text-[11px] theme-text-muted">لمنع إغلاق شاشة الأذان قبل تأكيد الصلاة</p>
          </div>
          <ToggleSwitch
            checked={settings.keepAwake}
            onChange={(v) => onUpdateSettings({ keepAwake: v })}
            label="إبقاء الشاشة مضاءة"
          />
        </div>

        {/* Permission Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t theme-divider">
          <button
            onClick={handleRequestNotification}
            className="min-h-[46px] px-4 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 text-xs sm:text-sm font-semibold theme-text cursor-pointer"
          >
            تفعيل صلاحيات الرنين والإشعارات
          </button>
          <button
            onClick={() => setShowOverlayGuide((v) => !v)}
            className="min-h-[46px] px-4 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 text-xs sm:text-sm font-semibold theme-text cursor-pointer flex items-center justify-center gap-2"
          >
            <ShieldAlert className="w-4 h-4 theme-gold" />
            <span>الظهور فوق التطبيقات</span>
          </button>
        </div>

        <p className="text-xs theme-text-muted">حالة الإشعارات: {notifStatus}</p>

        {showOverlayGuide && (
          <div className="rounded-2xl border theme-divider theme-subtle p-4 space-y-2.5 text-xs theme-text-secondary leading-relaxed animate-soft-in">
            <p className="font-bold theme-text text-sm">
              إرشادات تفعيل «الظهور فوق التطبيقات» والرنين في إعدادات الهاتف
            </p>
            <p>
              لأسباب أمنية في أنظمة الهواتف، لا يسمح المتصفح بتفعيل صلاحية الظهور فوق التطبيقات تلقائياً من داخل الصفحة، ويمكنك تفعيلها يدوياً من إعدادات جهازك كالتالي:
            </p>
            <ul className="list-disc pr-5 space-y-1.5">
              <li>
                <strong className="theme-text">أندرويد:</strong> الإعدادات ← التطبيقات ← «نور الولاية» (أو المتصفح) ← الظهور فوق التطبيقات الأخرى ← تفعيل.
              </li>
              <li>
                <strong className="theme-text">البطارية والأداء:</strong> الإعدادات ← البطارية ← عدم تقييد التطبيق / إيقاف تحسين البطارية لضمان الرنين في وقته.
              </li>
              <li>
                <strong className="theme-text">الإشعارات والصوت:</strong> الإعدادات ← الإشعارات ← السماح بالصوت والأولوية العالية.
              </li>
              <li>
                <strong className="theme-text">آيفون (iOS):</strong> ثبّت التطبيق عبر Safari (إضافة إلى الشاشة الرئيسية) ثم فعّل الإشعارات من الإعدادات.
              </li>
            </ul>
          </div>
        )}
      </section>

      {/* Reset Local Data */}
      <section className="rounded-3xl border theme-card p-5">
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full min-h-[44px] rounded-xl border theme-divider theme-subtle text-xs sm:text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط جميع الإعدادات والعدادات المحلية</span>
          </button>
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-sm font-semibold theme-text">
              هل أنت متأكد من مسح جميع السجلات والعدادات والعودة للإعدادات الافتراضية؟
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[42px] px-5 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer"
              >
                نعم، إعادة ضبط
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] px-5 rounded-xl border theme-divider theme-subtle theme-text text-sm font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => {
      const next = !checked;
      playToggleClick(next);
      onChange(next);
    }}
    className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
      checked ? 'bg-amber-600' : 'bg-slate-400/40 dark:bg-slate-700'
    }`}
  >
    <span
      className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
        checked ? 'right-1' : 'left-1'
      }`}
    />
  </button>
);
