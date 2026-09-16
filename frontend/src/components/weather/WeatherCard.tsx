import React from 'react';
import {
  CloudRain,
  Sun,
  Cloud,
  CloudLightning,
  Wind,
  Droplets,
  Thermometer,
  AlertTriangle,
  Radio,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import { WeatherData, IMDRainfallCategory } from '../../types';

interface WeatherCardProps {
  weather: WeatherData | null;
  loading?: boolean;
  onToggleDemo?: () => void;
  isDemoMode?: boolean;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  loading = false,
  onToggleDemo,
  isDemoMode = false,
}) => {
  if (loading || !weather) {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl animate-pulse">
        <div className="h-4 bg-slate-800 rounded w-1/3 mb-4"></div>
        <div className="h-10 bg-slate-800 rounded w-2/3 mb-4"></div>
        <div className="grid grid-cols-3 gap-3">
          <div className="h-16 bg-slate-800 rounded"></div>
          <div className="h-16 bg-slate-800 rounded"></div>
          <div className="h-16 bg-slate-800 rounded"></div>
        </div>
      </div>
    );
  }

  const getWeatherIcon = (condition: string, code: number) => {
    if (code >= 95) return <CloudLightning className="w-8 h-8 text-amber-400 animate-bounce" />;
    if (code >= 51 || condition.toLowerCase().includes('rain')) {
      return <CloudRain className="w-8 h-8 text-cyan-400" />;
    }
    if (code <= 1 || condition.toLowerCase().includes('clear')) {
      return <Sun className="w-8 h-8 text-amber-300" />;
    }
    return <Cloud className="w-8 h-8 text-slate-300" />;
  };

  const getImdBadge = (cat: IMDRainfallCategory) => {
    switch (cat) {
      case 'VERY_HEAVY':
        return 'bg-red-950/80 text-red-300 border-red-700';
      case 'HEAVY':
        return 'bg-orange-950/80 text-orange-300 border-orange-700';
      case 'MODERATE':
        return 'bg-amber-950/80 text-amber-300 border-amber-700';
      case 'LIGHT':
        return 'bg-cyan-950/80 text-cyan-300 border-cyan-700';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5 relative overflow-hidden">
      {/* Demo Mode Notice Banner */}
      {weather.isDemo && (
        <div className="bg-amber-950/40 border border-amber-700/60 rounded-xl p-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold text-amber-300 uppercase tracking-wider block">
              DEMO DATA: Simulated for SIH Evaluation
            </span>
            <span className="text-amber-200/80 text-[11px] leading-relaxed">
              {weather.demoNotice || 'Realistic monsoon simulation active. Not live sensor readings.'}
            </span>
          </div>
        </div>
      )}

      {/* Header with City & Feed Provider Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-extrabold text-white tracking-tight">
              {weather.location.city}
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              ({weather.location.latitude.toFixed(2)}°N, {weather.location.longitude.toFixed(2)}°E)
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {weather.location.region || 'Coastal Metropolitan Region'}
          </p>
        </div>

        {/* Live vs Demo Toggle Switch */}
        <div className="flex items-center gap-2">
          {weather.isDemo ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
              SIMULATED MONSOON
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
              <CheckCircle className="w-3 h-3 text-emerald-400" />
              LIVE METEOROLOGY
            </span>
          )}

          {onToggleDemo && (
            <button
              onClick={onToggleDemo}
              className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
              title="Toggle between real-time Open-Meteo feed and SIH demonstration test data"
            >
              {isDemoMode ? 'Use Live Feed' : 'Test Demo Mode'}
            </button>
          )}
        </div>
      </div>

      {/* Temperature & Weather Condition Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 shrink-0">
            {getWeatherIcon(weather.weatherCondition, weather.weatherCode)}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono">
                {Math.round(weather.temperatureC * 10) / 10}°C
              </span>
              <span className="text-xs text-slate-400">
                Feels like {Math.round(weather.feelsLikeC * 10) / 10}°C
              </span>
            </div>
            <div className="text-sm font-semibold text-cyan-300">
              {weather.weatherCondition}
            </div>
          </div>
        </div>

        {/* IMD Rainfall Intensity Pill */}
        <div className="flex flex-col sm:items-end gap-1">
          <span className="text-[10px] uppercase font-mono text-slate-400">IMD Classification</span>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border uppercase ${getImdBadge(
              weather.rainfallIntensity.category
            )}`}
          >
            {weather.rainfallIntensity.label}
          </span>
          <span className="text-[11px] font-mono text-cyan-400">
            {weather.rainfallIntensity.rateMmPerHour.toFixed(1)} mm/hr
          </span>
        </div>
      </div>

      {/* Weather Attributes Grid */}
      <div className="grid grid-cols-3 gap-3 pt-2">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-center space-y-1">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
            <Droplets className="w-3.5 h-3.5 text-cyan-400" />
            <span>Humidity</span>
          </div>
          <div className="text-base font-mono font-bold text-white">
            {weather.humidityPct}%
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-center space-y-1">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
            <Wind className="w-3.5 h-3.5 text-teal-400" />
            <span>Wind Speed</span>
          </div>
          <div className="text-base font-mono font-bold text-white">
            {weather.windSpeedKmh} km/h
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-center space-y-1">
          <div className="flex items-center justify-center gap-1 text-slate-400 text-xs">
            <Thermometer className="w-3.5 h-3.5 text-amber-400" />
            <span>Temperature</span>
          </div>
          <div className="text-base font-mono font-bold text-white">
            {weather.temperatureC}°C
          </div>
        </div>
      </div>

      {/* Advisory & Provider Attribution Footer */}
      <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-400 gap-2">
        <div>
          <strong className="text-slate-300">Safety Advisory: </strong>
          <span>{weather.rainfallIntensity.advisory}</span>
        </div>
        <div className="shrink-0 font-mono text-[10px] text-slate-500">
          Source: {weather.provider}
        </div>
      </div>
    </div>
  );
};
