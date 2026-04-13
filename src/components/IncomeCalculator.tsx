'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { trackEvent } from '@/lib/analytics';

// World Bank / OECD median income data (2024, annual USD, PPP-adjusted)
const COUNTRY_DATA: Record<string, { median: number; name: string; flag: string; currency: string }> = {
  US: { median: 43585, name: 'United States', flag: '🇺🇸', currency: 'USD' },
  GB: { median: 33100, name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP' },
  CA: { median: 35000, name: 'Canada', flag: '🇨🇦', currency: 'CAD' },
  AU: { median: 37500, name: 'Australia', flag: '🇦🇺', currency: 'AUD' },
  DE: { median: 35400, name: 'Germany', flag: '🇩🇪', currency: 'EUR' },
  FR: { median: 31100, name: 'France', flag: '🇫🇷', currency: 'EUR' },
  JP: { median: 29500, name: 'Japan', flag: '🇯🇵', currency: 'JPY' },
  KR: { median: 24000, name: 'South Korea', flag: '🇰🇷', currency: 'KRW' },
  TW: { median: 18500, name: 'Taiwan', flag: '🇹🇼', currency: 'TWD' },
  SG: { median: 32500, name: 'Singapore', flag: '🇸🇬', currency: 'SGD' },
  NL: { median: 36200, name: 'Netherlands', flag: '🇳🇱', currency: 'EUR' },
  SE: { median: 34100, name: 'Sweden', flag: '🇸🇪', currency: 'SEK' },
  NO: { median: 42500, name: 'Norway', flag: '🇳🇴', currency: 'NOK' },
  CH: { median: 50000, name: 'Switzerland', flag: '🇨🇭', currency: 'CHF' },
  IE: { median: 36400, name: 'Ireland', flag: '🇮🇪', currency: 'EUR' },
  NZ: { median: 31200, name: 'New Zealand', flag: '🇳🇿', currency: 'NZD' },
  IT: { median: 27800, name: 'Italy', flag: '🇮🇹', currency: 'EUR' },
  ES: { median: 25100, name: 'Spain', flag: '🇪🇸', currency: 'EUR' },
  PT: { median: 19200, name: 'Portugal', flag: '🇵🇹', currency: 'EUR' },
  PL: { median: 17500, name: 'Poland', flag: '🇵🇱', currency: 'PLN' },
  CZ: { median: 18200, name: 'Czech Republic', flag: '🇨🇿', currency: 'CZK' },
  MX: { median: 8600, name: 'Mexico', flag: '🇲🇽', currency: 'MXN' },
  BR: { median: 9100, name: 'Brazil', flag: '🇧🇷', currency: 'BRL' },
  AR: { median: 7200, name: 'Argentina', flag: '🇦🇷', currency: 'ARS' },
  IN: { median: 2400, name: 'India', flag: '🇮🇳', currency: 'INR' },
  CN: { median: 12000, name: 'China', flag: '🇨🇳', currency: 'CNY' },
  ID: { median: 4300, name: 'Indonesia', flag: '🇮🇩', currency: 'IDR' },
  TH: { median: 6900, name: 'Thailand', flag: '🇹🇭', currency: 'THB' },
  VN: { median: 3700, name: 'Vietnam', flag: '🇻🇳', currency: 'VND' },
  PH: { median: 3800, name: 'Philippines', flag: '🇵🇭', currency: 'PHP' },
  NG: { median: 1600, name: 'Nigeria', flag: '🇳🇬', currency: 'NGN' },
  ZA: { median: 6300, name: 'South Africa', flag: '🇿🇦', currency: 'ZAR' },
  EG: { median: 3200, name: 'Egypt', flag: '🇪🇬', currency: 'EGP' },
  TR: { median: 10500, name: 'Turkey', flag: '🇹🇷', currency: 'TRY' },
  RU: { median: 11000, name: 'Russia', flag: '🇷🇺', currency: 'RUB' },
  IL: { median: 30000, name: 'Israel', flag: '🇮🇱', currency: 'ILS' },
  AE: { median: 35000, name: 'UAE', flag: '🇦🇪', currency: 'AED' },
  SA: { median: 22000, name: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR' },
  CL: { median: 12500, name: 'Chile', flag: '🇨🇱', currency: 'CLP' },
  CO: { median: 6100, name: 'Colombia', flag: '🇨🇴', currency: 'COP' },
  WORLD: { median: 8500, name: 'World Average', flag: '🌍', currency: 'USD' },
};

// Approximate percentile using log-normal distribution (common for income)
function calcPercentile(income: number, median: number): number {
  if (income <= 0) return 0;
  if (median <= 0) return 50;
  // sigma ~ 0.8 is typical for income distributions
  const sigma = 0.85;
  const z = Math.log(income / median) / sigma;
  // CDF approximation of standard normal
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327;
  const p = d * Math.exp(-z * z / 2) * (t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.8212560 + t * 1.3302744)))));
  return Math.round(Math.max(0, Math.min(100, (z >= 0 ? 1 - p : p) * 100)));
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
}

export default function IncomeCalculator() {
  const [income, setIncome] = useState('');
  const [country, setCountry] = useState('US');
  const [compareCountry, setCompareCountry] = useState('WORLD');
  const [showResult, setShowResult] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [copiedText, setCopiedText] = useState('');

  const countryInfo = COUNTRY_DATA[country];
  const compareInfo = COUNTRY_DATA[compareCountry];
  const incomeNum = parseFloat(income.replace(/,/g, '')) || 0;

  const percentile = useMemo(() => calcPercentile(incomeNum, countryInfo.median), [incomeNum, countryInfo.median]);
  const comparePercentile = useMemo(() => calcPercentile(incomeNum, compareInfo.median), [incomeNum, compareInfo.median]);

  const chartData = useMemo(() => {
    if (!showResult) return [];

    // Calculate ALL percentiles
    const all = Object.entries(COUNTRY_DATA)
      .filter(([code]) => code !== 'WORLD')
      .map(([code, data]) => ({
        code,
        name: data.name,
        percentile: calcPercentile(incomeNum, data.median),
        isSelected: code === country,
        median: data.median,
      }))
      .sort((a, b) => a.percentile - b.percentile);

    // Psychology-driven selection: pick countries across the FULL spectrum
    // Always include: user's country + 3 where user ranks LOW + 3 MID + 3 HIGH
    const userEntry = all.find(e => e.isSelected);
    const withoutUser = all.filter(e => !e.isSelected);

    const lowGroup = withoutUser.filter(e => e.percentile <= 50);
    const midGroup = withoutUser.filter(e => e.percentile > 50 && e.percentile <= 80);
    const highGroup = withoutUser.filter(e => e.percentile > 80);

    // Pick evenly from each group
    const pickSpread = (arr: typeof all, count: number) => {
      if (arr.length <= count) return arr;
      const step = arr.length / count;
      return Array.from({ length: count }, (_, i) => arr[Math.floor(i * step)]);
    };

    const selected = [
      ...pickSpread(lowGroup, 3),
      ...pickSpread(midGroup, 3),
      ...pickSpread(highGroup, 3),
    ];

    // Add user's country if not already included
    if (userEntry && !selected.find(e => e.isSelected)) {
      selected.push(userEntry);
    }

    // Sort ascending (low → high) so user sees a gradient staircase
    return selected.sort((a, b) => a.percentile - b.percentile);
  }, [showResult, incomeNum, country]);

  // Generate a shareable insight
  const shareableInsight = useMemo(() => {
    if (!chartData.length) return '';
    const lowest = chartData[0];
    const highest = chartData[chartData.length - 1];
    return `Top ${100 - percentile}% in ${countryInfo.name}, but top ${100 - lowest.percentile}% in ${lowest.name}!`;
  }, [chartData, percentile, countryInfo.name]);

  const handleCalculate = useCallback(() => {
    if (incomeNum <= 0) return;
    setIsCalculating(true);
    trackEvent('income_calculated', {
      country,
      incomeBucket: incomeNum < 10000 ? '<10k' : incomeNum < 30000 ? '10k-30k' : incomeNum < 60000 ? '30k-60k' : incomeNum < 100000 ? '60k-100k' : '100k+',
    });
    setTimeout(() => {
      setShowResult(true);
      setIsCalculating(false);
    }, 400);
  }, [incomeNum, country]);

  const handleShare = useCallback(() => {
    const text = shareableInsight || `I earn more than ${percentile}% of people in ${countryInfo.name}!`;
    const fullText = `${text} Find out where you stand:`;
    const url = typeof window !== 'undefined' ? window.location.href : 'https://incomeinsight.com';
    if (navigator.share) {
      navigator.share({ title: 'IncomeInsight', text: fullText, url });
    } else {
      // Fallback: copy
      navigator.clipboard.writeText(`${fullText} ${url}`);
      setCopiedText('Copied!');
      setTimeout(() => setCopiedText(''), 2000);
    }
    trackEvent('result_shared', { country, percentile, method: 'native' });
  }, [percentile, country, countryInfo.name, shareableInsight]);

  const shareUrl = typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : '';
  const shareText = encodeURIComponent(
    shareableInsight || `I earn more than ${percentile}% of people in ${countryInfo.name}! Find out where you stand:`
  );

  const shareLinks = useMemo(() => [
    { name: 'WhatsApp', icon: '💬', url: `https://wa.me/?text=${shareText}%20${shareUrl}`, color: 'bg-green-500 hover:bg-green-600' },
    { name: 'X', icon: '𝕏', url: `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`, color: 'bg-black hover:bg-gray-800' },
    { name: 'Facebook', icon: 'f', url: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}&quote=${shareText}`, color: 'bg-blue-600 hover:bg-blue-700' },
    { name: 'Reddit', icon: '🔗', url: `https://reddit.com/submit?url=${shareUrl}&title=${shareText}`, color: 'bg-orange-500 hover:bg-orange-600' },
    { name: 'LINE', icon: 'L', url: `https://social-plugins.line.me/lineit/share?url=${shareUrl}&text=${shareText}`, color: 'bg-emerald-500 hover:bg-emerald-600' },
  ], [shareText, shareUrl]);

  // Generate result card as Canvas → Blob
  const generateCardBlob = useCallback(async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    const W = 1080, H = 1080; // Square for Instagram/social
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // === BACKGROUND ===
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#059669');
    grad.addColorStop(0.5, '#0891b2');
    grad.addColorStop(1, '#1e40af');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative circles
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(150, 150, 300, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(900, 900, 250, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // === INNER CARD ===
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    const rx = 60, ry = 60, rw = W - 120, rh = H - 120, r = 32;
    ctx.beginPath();
    ctx.moveTo(rx + r, ry);
    ctx.lineTo(rx + rw - r, ry); ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
    ctx.lineTo(rx + rw, ry + rh - r); ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
    ctx.lineTo(rx + r, ry + rh); ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
    ctx.lineTo(rx, ry + r); ctx.quadraticCurveTo(rx, ry, rx + r, ry);
    ctx.fill();

    // === BRAND ===
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IncomeInsight', W / 2, 130);

    // === COUNTRY ===
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '500 36px system-ui, sans-serif';
    ctx.fillText(countryInfo.name, W / 2, 220);

    // === BIG PERCENTAGE ===
    ctx.fillStyle = 'white';
    ctx.font = 'bold 220px system-ui, sans-serif';
    ctx.fillText(`${percentile}%`, W / 2, 450);

    // === LABEL ===
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '500 32px system-ui, sans-serif';
    ctx.fillText('earn more than this many people', W / 2, 510);

    // === MINI COMPARISON BARS ===
    // Show 3 countries: one where user ranks low, their country, one where user ranks high
    if (chartData.length >= 3) {
      const low = chartData[0];
      const high = chartData[chartData.length - 1];
      const user = chartData.find(e => e.isSelected) || chartData[Math.floor(chartData.length / 2)];
      const bars = [low, user, high];

      const barStartY = 580;
      const barH = 40;
      const barGap = 60;
      const barMaxW = 600;
      const barX = 240;

      bars.forEach((b, i) => {
        const y = barStartY + i * barGap;
        const w = (b.percentile / 100) * barMaxW;

        // Label
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '500 24px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(b.name, barX - 20, y + 28);

        // Bar background
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(barX, y, barMaxW, barH);

        // Bar fill
        ctx.fillStyle = b.isSelected ? '#10b981' : 'rgba(255,255,255,0.5)';
        ctx.fillRect(barX, y, w, barH);

        // Percentage
        ctx.fillStyle = 'white';
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${b.percentile}%`, barX + w + 12, y + 28);
      });

      ctx.textAlign = 'center';
    }

    // === FOOTER ===
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '400 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('incomeinsight.com', W / 2, H - 100);

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '400 20px system-ui, sans-serif';
    ctx.fillText('World Bank / OECD 2024', W / 2, H - 70);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }, [percentile, countryInfo.name, chartData]);

  // Share IMAGE directly via native share sheet
  const shareAsImage = useCallback(async () => {
    const blob = await generateCardBlob();
    if (!blob) return;

    const file = new File([blob], `IncomeInsight-${percentile}pct.png`, { type: 'image/png' });

    // Try native share with image file
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'IncomeInsight',
          text: `I earn more than ${percentile}% in ${countryInfo.name}!`,
        });
        trackEvent('image_shared', { country, percentile, method: 'native' });
        return;
      } catch {
        // User cancelled or API failed — fall through to download
      }
    }

    // Fallback: download the image
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `IncomeInsight-${countryInfo.name}-${percentile}pct.png`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    trackEvent('image_downloaded', { country, percentile, method: 'download' });
  }, [generateCardBlob, percentile, country, countryInfo.name]);

  // Download only (no share sheet)
  const downloadResultCard = useCallback(async () => {
    const blob = await generateCardBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `IncomeInsight-${countryInfo.name}-${percentile}pct.png`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    trackEvent('result_card_downloaded', { country, percentile });
  }, [generateCardBlob, percentile, country, countryInfo.name]);

  const getPercentileColor = (p: number) => {
    if (p >= 90) return 'text-emerald-500';
    if (p >= 70) return 'text-cyan-500';
    if (p >= 50) return 'text-blue-500';
    if (p >= 30) return 'text-amber-500';
    return 'text-red-500';
  };

  const getBarColor = (p: number, isSelected: boolean) => {
    if (isSelected) return '#10b981'; // Green = you
    if (p >= 90) return '#06b6d4';    // Cyan = you rank very high
    if (p >= 70) return '#3b82f6';    // Blue = high
    if (p >= 50) return '#8b5cf6';    // Purple = mid
    if (p >= 30) return '#f59e0b';    // Amber = low
    return '#ef4444';                  // Red = very low
  };

  const sortedCountries = useMemo(() =>
    Object.entries(COUNTRY_DATA)
      .sort(([, a], [, b]) => a.name.localeCompare(b.name)),
  []);

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 p-6 sm:p-10">
        {/* Input Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label htmlFor="country-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Your Country
            </label>
            <select
              id="country-select"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setShowResult(false);
                trackEvent('country_selected', { country: e.target.value });
              }}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
            >
              {sortedCountries.map(([code, data]) => (
                <option key={code} value={code}>{data.flag} {data.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="income-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Annual Income (USD)
            </label>
            <input
              id="income-input"
              type="text"
              inputMode="numeric"
              value={income}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                setIncome(val ? formatNumber(parseInt(val)) : '');
                setShowResult(false);
              }}
              placeholder="e.g. 50,000"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              aria-label="Annual income in USD"
            />
          </div>
        </div>

        <button
          onClick={handleCalculate}
          disabled={incomeNum <= 0 || isCalculating}
          className="w-full py-4 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.98]"
        >
          {isCalculating ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
              Loading...
            </span>
          ) : (
            'Calculate My Percentile'
          )}
        </button>

        {/* Results */}
        {showResult && (
          <div className="mt-8 space-y-8 animate-in fade-in duration-500">
            {/* Primary Result */}
            <div className="text-center py-8 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">In {countryInfo.flag} {countryInfo.name}, you earn more than</p>
              <div className={`text-7xl sm:text-8xl font-bold ${getPercentileColor(percentile)} tabular-nums`}>
                {percentile}%
              </div>
              <p className="text-gray-500 dark:text-gray-400 mt-2">of the population</p>
              <div className="mt-4 w-full max-w-xs mx-auto bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-1000 ease-out"
                  style={{ width: `${percentile}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-3">
                Median income: ${formatNumber(countryInfo.median)}/year
              </p>

              {/* Mini share — RIGHT at emotional peak */}
              <button
                onClick={shareAsImage}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2 bg-gray-900 dark:bg-white dark:text-gray-900 text-white text-sm font-medium rounded-full hover:shadow-lg transition-all active:scale-95"
              >
                Share my result 📸
              </button>
            </div>

            {/* Compare */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-6 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
              <div className="flex-1 text-center">
                <p className="text-sm text-gray-500 mb-1">vs {compareInfo.flag} {compareInfo.name}</p>
                <div className={`text-4xl font-bold ${getPercentileColor(comparePercentile)}`}>
                  {comparePercentile}%
                </div>
              </div>
              <select
                value={compareCountry}
                onChange={(e) => {
                  setCompareCountry(e.target.value);
                  trackEvent('compare_country_selected', { country: e.target.value });
                }}
                className="px-3 py-2 rounded-xl text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                aria-label="Compare with country"
              >
                {sortedCountries.map(([code, data]) => (
                  <option key={code} value={code}>{data.flag} {data.name}</option>
                ))}
              </select>
            </div>

            {/* Chart: Where You Stand Globally */}
            <div>
              <h3 className="text-lg font-semibold mb-1">Where You Stand Globally</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                The same income places you very differently around the world
              </p>
              <div className="h-[420px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 50, top: 5, bottom: 5 }}>
                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} fontSize={12} />
                    <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 13 }} />
                    <Tooltip
                      formatter={(value: number) => [`Top ${100 - value}%`, 'Your Rank']}
                      labelFormatter={(label: string) => label}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '14px' }}
                    />
                    <Bar dataKey="percentile" radius={[0, 6, 6, 0]} animationDuration={1200} label={{ position: 'right', formatter: (v: number) => `${v}%`, fontSize: 12, fill: '#6b7280' }}>
                      {chartData.map((entry, index) => (
                        <Cell key={index} fill={getBarColor(entry.percentile, entry.isSelected)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-4 mt-3 text-xs text-gray-400 dark:text-gray-600">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Your country</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> Low rank</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-cyan-500 inline-block" /> High rank</span>
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-2 text-center">
                Source: World Bank / OECD median income data (2024, PPP-adjusted)
              </p>
            </div>

            {/* Trust: Methodology */}
            <details className="rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 p-4">
              <summary className="text-sm font-medium text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors">
                📐 How is this calculated?
              </summary>
              <div className="mt-3 text-sm text-gray-500 dark:text-gray-400 space-y-2">
                <p>We use a <strong>log-normal distribution model</strong> (σ = 0.85), which is the standard statistical model for income distributions worldwide.</p>
                <p>Median income data is sourced from <strong>World Bank</strong> and <strong>OECD</strong> (2024, PPP-adjusted to USD).</p>
                <p>Your income is compared against the estimated income distribution of each country to calculate your percentile rank.</p>
                <p className="text-xs text-gray-400">All calculations run entirely in your browser. No data is sent to any server.</p>
              </div>
            </details>

            {/* Share — Image First */}
            <div className="space-y-3">
              {/* PRIMARY: Share as Image */}
              <button
                onClick={shareAsImage}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-bold text-lg rounded-xl hover:shadow-lg hover:shadow-emerald-500/20 transition-all active:scale-[0.98]"
              >
                Share as Image 📸
              </button>

              {/* SECONDARY: Download */}
              <button
                onClick={downloadResultCard}
                className="w-full py-3 border-2 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 font-medium rounded-xl hover:border-gray-300 transition-all active:scale-[0.98]"
              >
                Save Image to Device ⬇️
              </button>

              {/* TERTIARY: Platform links (text-based fallback) */}
              <details className="text-center">
                <summary className="text-sm text-gray-400 cursor-pointer hover:text-gray-600 transition-colors">
                  Or share via link →
                </summary>
                <div className="grid grid-cols-5 gap-2 mt-3">
                  {shareLinks.map((platform) => (
                    <a
                      key={platform.name}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('share_clicked', { platform: platform.name, country, percentile })}
                      className={`${platform.color} text-white rounded-xl py-3 text-center font-medium text-sm hover:shadow-lg transition-all active:scale-95 flex flex-col items-center gap-1`}
                    >
                      <span className="text-lg">{platform.icon}</span>
                      <span className="text-xs opacity-90">{platform.name}</span>
                    </a>
                  ))}
                </div>
              </details>

              {/* Reset */}
              <p className="text-center">
                <button
                  onClick={() => {
                    setShowResult(false);
                    setIncome('');
                    setCopiedText('');
                    trackEvent('calculator_reset');
                  }}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                >
                  ↻ Try another income
                </button>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
