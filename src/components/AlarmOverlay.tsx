import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, CheckCircle2, Clock } from 'lucide-react';
import {
  AppSettings,
  OATH_TEXT,
  PRAYER_NAMES,
  PrayerKey,
  SCENE_GRADIENTS,
  SCENE_IMAGES,
} from '../types';
import { formatTimeArabic, getPrayerScene } from '../utils/prayerTimes';
import { adhanPlayer, SHIA_ADHAN_LINES } from '../utils/audioStorage';

interface AlarmOverlayProps {
  prayerKey: PrayerKey;
  prayerTime: Date;
  settings: AppSettings;
  customBgUrl?: string | null;
  isPreview?: boolean;
  isCombined?: boolean;
  streakEligible: boolean;
  windowLabel: string;
  onConfirmOath: () => void;
}

export const AlarmOverlay: React.FC<AlarmOverlayProps> = ({
  prayerKey,
  prayerTime,
  settings,
  customBgUrl,
  isPreview = false,
  isCombined = false,
  streakEligible,
  windowLabel,
  onConfirmOath,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [audioStatus, setAudioStatus] = useState<string>('جارٍ تشغيل الأذان الشيعي...');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmPulse, setConfirmPulse] = useState(false);
  const [nowText, setNowText] = useState(() => formatTimeArabic(new Date(), settings.use24Hour));

  const scene = getPrayerScene(prayerKey);
  const titleLabel =
    isCombined && prayerKey === 'dhuhr'
      ? 'حان وقت صلاتي الظهر والعصر'
      : isCombined && prayerKey === 'maghrib'
        ? 'حان وقت صلاتي المغرب والعشاء'
        : `حان وقت ${PRAYER_NAMES[prayerKey]}`;

  useEffect(() => {
    let active = true;
    adhanPlayer
      .play(
        settings.selectedAdhanId,
        settings.alarmVolume,
        true,
        settings.customAudioMeta?.id
      )
      .then((res) => {
        if (!active) return;
        setAutoplayBlocked(Boolean(res.blocked));
        if (res.blocked) {
          setAudioStatus('المتصفح منع التشغيل التلقائي — اضغط الزر لتشغيل الأذان');
        } else if (res.mode === 'custom') {
          setAudioStatus(`يُتلى الآن: ${settings.customAudioMeta?.name || 'صوت مخصص'}`);
        } else if (res.mode === 'local') {
          setAudioStatus(`يُتلى الآن: ${res.trackName || 'الأذان الشيعي الكامل'}`);
        } else {
          setAudioStatus(res.trackName || 'نغمة التنبيه الهادئة');
        }
      });

    // Wake lock to keep alarm visible
    let wakeLock: { release?: () => Promise<void> } | null = null;
    if (settings.keepAwake && 'wakeLock' in navigator) {
      (navigator as unknown as { wakeLock: { request: (type: string) => Promise<{ release: () => Promise<void> }> } })
        .wakeLock.request('screen')
        .then((wl) => {
          wakeLock = wl;
        })
        .catch(() => {});
    }

    const lineTimer = window.setInterval(() => {
      setLineIndex((i) => (i + 1) % SHIA_ADHAN_LINES.length);
    }, 4500);

    return () => {
      active = false;
      window.clearInterval(lineTimer);
      adhanPlayer.stop();
      if (wakeLock?.release) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [settings.selectedAdhanId, settings.alarmVolume, settings.customAudioMeta?.id, settings.customAudioMeta?.name, settings.keepAwake]);

  useEffect(() => {
    setNowText(formatTimeArabic(new Date(), settings.use24Hour));
    const clockTimer = window.setInterval(() => {
      setNowText(formatTimeArabic(new Date(), settings.use24Hour));
    }, 10000);
    return () => window.clearInterval(clockTimer);
  }, [settings.use24Hour]);

  useEffect(() => {
    setImgFailed(false);
  }, [customBgUrl, scene]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    adhanPlayer.setVolume(next ? 0 : settings.alarmVolume);
  };

  const handleOathClick = () => {
    setConfirmPulse(true);
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([40, 30, 80]);
      } catch {
        // ignore
      }
    }
    adhanPlayer.stop();
    window.setTimeout(() => {
      onConfirmOath();
    }, 280);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden text-white select-none"
      style={{ background: SCENE_GRADIENTS[scene] }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
    >
      {/* Dynamic Landscape Photo or Custom Gallery Photo */}
      {!imgFailed && (
        <img
          src={settings.bgMode === 'gallery' && customBgUrl ? customBgUrl : SCENE_IMAGES[scene]}
          alt={titleLabel}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-1000"
        />
      )}

      {/* Measured contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/45 to-black/85" />

      {/* Top row: subtle preview tag + audio mute button (NO close/escape X button) */}
      <div className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-safe pt-5">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-white/90">
          <img
            src="/app-icon.png"
            alt="شعار نور الولاية"
            className="w-6 h-6 rounded-md object-cover shrink-0"
          />
          <span className="font-bold">نور الولاية</span>
          {isPreview && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-semibold">معاينة تجريبية للمنبه</span>
            </>
          )}
        </div>
        <button
          onClick={toggleMute}
          className="min-h-[44px] px-3.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md flex items-center gap-2 text-xs font-medium text-white transition cursor-pointer"
          aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت مؤقتاً'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-amber-300" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          <span>{isMuted ? 'الصوت مكتوم' : 'كتم مؤقت'}</span>
        </button>
      </div>

      {/* Center serene clock & live Shia Adhan ticker */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 my-auto">
        <div className="relative mb-6 flex items-center justify-center">
          <span className="absolute w-24 h-24 rounded-full border border-amber-300/40 animate-pulse-ring" />
          <div className="w-16 h-16 rounded-full bg-black/35 border border-amber-300/40 backdrop-blur-md flex items-center justify-center">
            <Clock className="w-7 h-7 text-amber-200" />
          </div>
        </div>

        <p className="text-sm sm:text-base text-amber-200/95 font-medium mb-2">
          {formatTimeArabic(prayerTime, settings.use24Hour)}
        </p>

        <h1
          id="alarm-title"
          className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-3"
          style={{ textWrap: 'balance' }}
        >
          {titleLabel}
        </h1>

        <p className="text-sm text-white/80 tabular-nums mb-5">
          الساعة الآن {nowText} · {audioStatus}
        </p>

        {autoplayBlocked && (
          <button
            onClick={async () => {
              const ok = await adhanPlayer.resumeBlockedAudio(isMuted ? 0 : settings.alarmVolume);
              if (ok) {
                setAutoplayBlocked(false);
                setIsMuted(false);
                setAudioStatus('يُتلى الآن: الأذان الشيعي الكامل');
              }
            }}
            className="mb-5 min-h-[46px] px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg animate-pulse cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>اضغط هنا لتشغيل صوت الأذان الشيعي</span>
          </button>
        )}

        {/* Live Shia Adhan recitation text */}
        <div className="max-w-xl w-full px-5 py-4 rounded-2xl bg-black/35 backdrop-blur-md border border-white/15">
          <p className="font-quran text-xl sm:text-2xl text-amber-100 leading-relaxed min-h-[3.2rem] flex items-center justify-center transition-opacity duration-500">
            {SHIA_ADHAN_LINES[lineIndex]}
          </p>
        </div>
      </div>

      {/* Bottom oath confirmation — ONLY way to close alarm & mark prayer done */}
      <div className="relative z-10 px-5 sm:px-8 pb-safe pb-8 max-w-2xl w-full mx-auto">
        <p className="text-center text-xs sm:text-sm text-white/80 mb-3 leading-relaxed">
          لا يُغلق هذا المنبه ولا يُسجَّل إتمام الصلاة إلا بعد تأكيد القسم التالي:
          <br />
          <span className={streakEligible ? 'text-emerald-300 font-medium' : 'text-amber-200/90'}>
            {streakEligible ? `يُحتسب في العداد الذكي (${windowLabel})` : 'تجاوزت مهلة الاحتساب في العداد، لكن تُسجل كصلاة مؤداة'}
          </span>
        </p>

        <button
          onClick={handleOathClick}
          className={`w-full min-h-[68px] py-4 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-sm sm:text-base leading-relaxed shadow-2xl shadow-amber-950/50 transition flex items-center justify-center gap-3 cursor-pointer ${
            confirmPulse ? 'scale-[0.98] bg-emerald-400' : ''
          }`}
        >
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <span className="text-center">{OATH_TEXT}</span>
        </button>

        {isPreview && (
          <p className="text-center text-[11px] text-white/60 mt-2.5">
            في وضع المعاينة التجريبية لن يتغير عداد الصلوات الحقيقي بعد التأكيد.
          </p>
        )}
      </div>
    </div>
  );
};
