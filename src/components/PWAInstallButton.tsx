import React, { useState } from 'react';
import { Download, Share, X, WifiOff, Smartphone, Copy, Check, MoreVertical } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok && variant === 'card') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const copyAppUrl = () => {
    const url = window.location.origin;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {});
    }
  };

  // Keep compact header button hidden if already installed standalone
  if (variant === 'compact' && isInstalled) return null;

  return (
    <>
      {variant === 'card' ? (
        <div className="rounded-3xl border theme-card p-5 space-y-3.5">
          <div className="flex items-center gap-3.5">
            <img
              src="/app-icon.png"
              alt="أيقونة نور الولاية"
              className="w-12 h-12 rounded-2xl object-cover shadow-md shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base font-bold theme-text">
                {isInstalled ? 'التطبيق مثبّت كبرنامج مستقل' : 'تحويل إلى تطبيق على هاتفك'}
              </h2>
              <p className="text-xs theme-text-muted mt-0.5 leading-relaxed">
                {isInstalled
                  ? 'يعمل «نور الولاية» الآن بملء الشاشة بدون شريط المتصفح.'
                  : 'ثبّته مباشرة على الشاشة الرئيسية ليعمل كبرنامج مستقل بدون شريط المتصفح وبدون إنترنت.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {!isInstalled && (
              <button
                onClick={handleClick}
                className="min-h-[46px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isInstallable ? 'تثبيت التطبيق الآن' : 'طريقة التثبيت على الهاتف'}</span>
              </button>
            )}
            <button
              onClick={() => setShowGuide(true)}
              className={`min-h-[46px] px-4 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 text-xs sm:text-sm font-semibold theme-text flex items-center justify-center gap-2 transition cursor-pointer ${
                isInstalled ? 'sm:col-span-2' : ''
              }`}
            >
              <Smartphone className="w-4 h-4 theme-gold" />
              <span>دليل تحويله إلى ملف APK لأندرويد</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={handleClick}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border theme-divider theme-gold-bg theme-gold hover:opacity-90 transition whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          title="تثبيت نور الولاية كتطبيق"
        >
          <Download className="w-4 h-4" />
          <span>تثبيت</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border theme-card-strong p-6 shadow-2xl animate-soft-in space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/app-icon.png"
                  alt="شعار نور الولاية"
                  className="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <h3 className="text-base font-bold theme-text">تشغيل «نور الولاية» كتطبيق كامل</h3>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center theme-subtle theme-text cursor-pointer shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct Phone Home Screen Install */}
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold theme-gold">
                1. تثبيت فوري كتطبيق مستقل (بدون شريط متصفح)
              </h4>
              {isIOS ? (
                <ol className="space-y-2 text-xs sm:text-sm theme-text-secondary leading-relaxed">
                  <li>
                    1. اضغط على زر{' '}
                    <strong className="theme-text inline-flex items-center gap-1">
                      المشاركة <Share className="w-3.5 h-3.5" />
                    </strong>{' '}
                    في متصفح Safari.
                  </li>
                  <li>
                    2. اختر <strong className="theme-text">إضافة إلى الشاشة الرئيسية</strong>.
                  </li>
                  <li>
                    3. اضغط <strong className="theme-text">إضافة</strong> ليظهر بأيقونة الجامع ويعمل كتطبيق مستقل.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2 text-xs sm:text-sm theme-text-secondary leading-relaxed">
                  <li>
                    1. افتح الرابط في <strong className="theme-text">Google Chrome</strong> على هاتفك.
                  </li>
                  <li>
                    2. اضغط على القائمة{' '}
                    <strong className="theme-text inline-flex items-center">
                      <MoreVertical className="w-3.5 h-3.5" />
                    </strong>{' '}
                    أعلى المتصفح.
                  </li>
                  <li>
                    3. اختر <strong className="theme-text">تثبيت التطبيق</strong> أو{' '}
                    <strong className="theme-text">إضافة إلى الشاشة الرئيسية</strong>.
                  </li>
                </ol>
              )}
            </div>

            {/* Native APK Packaging Info */}
            <div className="border-t theme-divider pt-4 space-y-2.5">
              <h4 className="text-sm font-bold theme-gold">
                2. لتحويله إلى ملف APK حقيقي لأندرويد
              </h4>
              <p className="text-xs theme-text-secondary leading-relaxed">
                للحصول على ملف تثبيت <strong className="theme-text">APK</strong> يدعم منبه الخلفية الكامل وصلاحية <strong className="theme-text">الظهور فوق التطبيقات</strong>:
              </p>
              <ol className="space-y-2 text-xs theme-text-secondary leading-relaxed list-decimal pr-4">
                <li>انسخ رابط التطبيق بالأسفل بعد نشره (Publish).</li>
                <li>
                  افتح موقع <strong className="theme-text">pwabuilder.com</strong> وألصق الرابط.
                </li>
                <li>
                  اضغط <strong className="theme-text">Package for Stores ← Android</strong> لتحميل حزمة APK جاهزة للتثبيت على أندرويد.
                </li>
              </ol>

              <button
                onClick={copyAppUrl}
                className="w-full min-h-[42px] px-3 rounded-xl border theme-divider theme-subtle hover:border-amber-500/50 text-xs font-semibold theme-text flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>تم نسخ رابط التطبيق</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 theme-gold" />
                    <span>نسخ رابط التطبيق الحالي</span>
                  </>
                )}
              </button>
              <p className="text-[11px] theme-text-muted">
                كما تم تجهيز ملف <span className="font-mono">capacitor.config.json</span> داخل المشروع للمطورين لبناء تطبيق أندرويد وآيفون أصلي مباشرة.
              </p>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-amber-900/90 text-amber-50 px-4 py-1.5 text-xs font-medium shadow-lg backdrop-blur-md">
      <WifiOff className="w-3.5 h-3.5" />
      <span>وضع عدم الاتصال — القرآن والأدعية والصلوات والمواقيت تعمل بالكامل محلياً</span>
    </div>
  );
};
