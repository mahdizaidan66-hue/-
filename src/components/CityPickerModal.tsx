import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search, X, Check } from 'lucide-react';
import { AppSettings, CITY_PRESETS } from '../types';
import { calculateQibla } from '../utils/prayerTimes';
import { matchesArabicQuery } from '../utils/arabicSearch';

interface GeoResult {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  tzOffsetMinutes?: number;
  isPreset?: boolean;
  presetId?: string;
}

interface CityPickerModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSelectLocation: (payload: {
    locationMode: 'auto' | 'manual';
    cityId?: string;
    customLat: number;
    customLng: number;
    customCityName: string;
    customTzOffsetMinutes?: number;
  }) => void;
}

function estimateTimezoneMinutes(lng: number): number {
  return Math.round(lng / 15) * 60;
}

async function fetchWithTimeout(url: string, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export const CityPickerModal: React.FC<CityPickerModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSelectLocation,
}) => {
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITY_PRESETS;
    return CITY_PRESETS.filter(
      (c) => matchesArabicQuery(c.name, q) || matchesArabicQuery(c.country, q) || c.id.toLowerCase().includes(q)
    );
  }, [query]);

  // Live world city search via OpenStreetMap Nominatim (debounced)
  useEffect(() => {
    if (!isOpen) return;
    const q = query.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setSearchError('');
      setSearching(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&accept-language=ar&addressdetails=1&limit=6&q=${encodeURIComponent(
          q
        )}`;
        const res = await fetchWithTimeout(url, 4000);
        if (!res.ok) throw new Error('search-failed');
        const data = (await res.json()) as Array<{
          place_id: number;
          display_name: string;
          name?: string;
          lat: string;
          lon: string;
          address?: {
            city?: string;
            town?: string;
            village?: string;
            state?: string;
            country?: string;
          };
        }>;

        const mapped: GeoResult[] = data.map((item) => {
          const lat = Number(parseFloat(item.lat).toFixed(4));
          const lng = Number(parseFloat(item.lon).toFixed(4));
          const shortName =
            item.name ||
            item.address?.city ||
            item.address?.town ||
            item.address?.village ||
            item.display_name.split(',')[0].trim();
          const subtitle = [item.address?.state, item.address?.country]
            .filter(Boolean)
            .join(' · ') || item.display_name;
          return {
            id: `osm_${item.place_id}`,
            name: shortName,
            subtitle,
            lat,
            lng,
            tzOffsetMinutes: estimateTimezoneMinutes(lng),
          };
        });
        setRemoteResults(mapped);
      } catch {
        setSearchError('تعذر البحث عبر الإنترنت الآن — يمكنك الاختيار من قائمة المدن الجاهزة بالأسفل.');
        setRemoteResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleGPS = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('جهازك لا يدعم تحديد الموقع الجغرافي.');
      return;
    }
    setGpsLoading(true);
    setGpsStatus('جارٍ تحديد موقعك عبر GPS...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        let cityName = `موقعي (${lat}, ${lng})`;
        try {
          const res = await fetchWithTimeout(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=ar`,
            3000
          );
          if (res.ok) {
            const data = (await res.json()) as {
              city?: string;
              locality?: string;
              principalSubdivision?: string;
              countryName?: string;
            };
            const name = data.city || data.locality || data.principalSubdivision;
            if (name) cityName = name;
          }
        } catch {
          // keep coordinates label
        }
        setGpsLoading(false);
        onSelectLocation({
          locationMode: 'auto',
          customLat: lat,
          customLng: lng,
          customCityName: cityName,
          customTzOffsetMinutes: -new Date().getTimezoneOffset(),
        });
        onClose();
      },
      () => {
        setGpsLoading(false);
        setGpsStatus('تعذر الوصول للموقع — تأكد من منح الإذن أو ابحث عن مدينتك يدوياً.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const selectPreset = (city: (typeof CITY_PRESETS)[number]) => {
    onSelectLocation({
      locationMode: 'manual',
      cityId: city.id,
      customLat: city.lat,
      customLng: city.lng,
      customCityName: city.name,
      customTzOffsetMinutes: city.tzOffsetMinutes,
    });
    onClose();
  };

  const selectRemote = async (item: GeoResult) => {
    // Try fetching exact timezone offset for the selected city from timeapi/open-meteo fallback
    let tzMin = item.tzOffsetMinutes ?? estimateTimezoneMinutes(item.lng);
    try {
      const res = await fetchWithTimeout(
        `https://api.open-meteo.com/v1/forecast?latitude=${item.lat}&longitude=${item.lng}&current_weather=false&timezone=auto`,
        3000
      );
      if (res.ok) {
        const d = (await res.json()) as { utc_offset_seconds?: number };
        if (typeof d.utc_offset_seconds === 'number') {
          tzMin = Math.round(d.utc_offset_seconds / 60);
        }
      }
    } catch {
      // keep longitude estimate
    }

    onSelectLocation({
      locationMode: 'auto',
      customLat: item.lat,
      customLng: item.lng,
      customCityName: item.name,
      customTzOffsetMinutes: tzMin,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl border theme-card-strong shadow-2xl overflow-hidden animate-soft-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b theme-divider shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold theme-text">اختيار المدينة والموقع</h2>
            <p className="text-xs theme-text-muted mt-0.5">
              ابحث عن أي مدينة في العالم ليُحدد البرنامج إحداثياتها وتوقيتها والقبلة تلقائياً
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full theme-subtle flex items-center justify-center theme-text cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & GPS */}
        <div className="p-4 border-b theme-divider space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-5 h-5 theme-text-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب اسم مدينتك (مثال: النجف، طهران، ديربورن، باريس)..."
              className="w-full min-h-[46px] pr-11 pl-4 rounded-xl border theme-divider theme-subtle theme-text placeholder:theme-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          <button
            onClick={handleGPS}
            disabled={gpsLoading}
            className="w-full min-h-[44px] px-4 rounded-xl border theme-divider theme-gold-bg theme-gold text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer disabled:opacity-60"
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>تحديد موقعي الحالي تلقائياً (GPS)</span>
          </button>

          {gpsStatus && <p className="text-xs theme-text-secondary text-center">{gpsStatus}</p>}
        </div>

        {/* Scrollable Results */}
        <div className="overflow-y-auto p-4 space-y-4">
          {/* Online Search Results */}
          {query.trim().length >= 2 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold theme-text-secondary">
                <span>نتائج البحث العالمي عن المدن</span>
                {searching && <Loader2 className="w-3.5 h-3.5 animate-spin theme-gold" />}
              </div>

              {searchError && (
                <p className="text-xs text-amber-600 dark:text-amber-300">{searchError}</p>
              )}

              {!searching && remoteResults.length > 0 && (
                <div className="divide-y theme-divider rounded-2xl border theme-divider overflow-hidden">
                  {remoteResults.map((item) => {
                    const qibla = calculateQibla(item.lat, item.lng);
                    return (
                      <button
                        key={item.id}
                        onClick={() => selectRemote(item)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right hover:theme-subtle transition cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <MapPin className="w-4 h-4 theme-gold shrink-0 mt-1" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold theme-text truncate">{item.name}</p>
                            <p className="text-[11px] theme-text-muted truncate">{item.subtitle}</p>
                            <p className="text-[11px] theme-text-muted tabular-nums mt-0.5">
                              {item.lat}° , {item.lng}° · القبلة {Math.round(qibla.bearing)}°
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold theme-gold shrink-0">اختيار</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Built-in Offline Cities */}
          <div className="space-y-2">
            <p className="text-xs font-bold theme-text-secondary">
              {query.trim() ? 'المدن المطابقة من القائمة المحفوظة' : 'المدن الشائعة (تعمل بدون إنترنت)'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredPresets.map((city) => {
                const isSelected =
                  settings.locationMode === 'manual' && settings.cityId === city.id;
                const qibla = calculateQibla(city.lat, city.lng);
                return (
                  <button
                    key={city.id}
                    onClick={() => selectPreset(city)}
                    className={`px-3.5 py-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'border-amber-500/60 theme-gold-bg'
                        : 'theme-divider theme-subtle hover:border-amber-500/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold theme-text truncate">{city.name}</p>
                      <p className="text-[11px] theme-text-muted tabular-nums truncate">
                        {city.country} · القبلة {Math.round(qibla.bearing)}°
                      </p>
                    </div>
                    {isSelected && <Check className="w-4 h-4 theme-gold shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
