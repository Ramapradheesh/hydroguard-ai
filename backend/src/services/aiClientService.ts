import axios from 'axios';
import { ENV } from '../config/env.js';

export interface TelemetryPayload {
  zone_id: string;
  zone_name: string;
  rainfall_1h_mm: number;
  rainfall_3h_mm: number;
  rainfall_6h_mm?: number;
  river_water_level_m?: number;
  river_danger_level_m?: number;
  soil_moisture_pct?: number;
  elevation_m?: number;
  slope_deg?: number;
  impervious_ratio?: number;
  drainage_capacity?: number;
  crowd_reports_count?: number;
  avg_reported_depth_cm?: number;
}

export interface PredictionResult {
  zone_id: string;
  zone_name: string;
  risk_score: number;
  risk_level: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  flood_probability: number;
  predicted_water_depth_cm: number;
  contributing_factors: Array<{
    factor: string;
    impact_pct: number;
    description: string;
  }>;
  recommendation: string;
  source: 'PYTHON_AI_SERVICE' | 'HEURISTIC_FFGI_FALLBACK';
}

export interface AIPredictInput {
  rainfall_intensity: number;
  cumulative_rainfall: number;
  rainfall_duration_hrs?: number;
  temperature?: number;
  humidity?: number;
  river_water_level?: number;
  elevation?: number;
  historical_flood_frequency?: number;
  latitude: number;
  longitude: number;
  zone_id?: string;
  zone_name?: string;
}

export interface AIPredictOutput {
  risk_level: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  probability: number;
  confidence: number;
  latitude: number;
  longitude: number;
  risk_score: number;
  predicted_water_depth_cm: number;
  timestamp: string;
  is_baseline_model: boolean;
  model_version: string;
  recommendation?: string;
  contributing_factors?: Array<{
    factor: string;
    impact_pct: number;
    description: string;
  }>;
  disclaimer: string;
  source: 'FASTAPI_AI_SERVICE' | 'HEURISTIC_FFGI_FALLBACK';
}

export class AIClientService {
  private aiBaseUrl: string;

  constructor() {
    this.aiBaseUrl = ENV.AI_SERVICE_URL;
  }

  /**
   * Primary Stage 7 prediction call to FastAPI POST /predict.
   * Seamlessly falls back to heuristic if FastAPI is offline or times out.
   */
  async predictFlood(input: AIPredictInput): Promise<AIPredictOutput> {
    try {
      const response = await axios.post(
        `${this.aiBaseUrl}/predict`,
        input,
        { timeout: 3500 }
      );
      return {
        ...response.data,
        source: 'FASTAPI_AI_SERVICE',
      };
    } catch (err: any) {
      console.warn(
        `[AI Client Warning] FastAPI /predict unavailable (${err?.message || 'timeout'}). Using Flash Flood Guidance Index (FFGI) heuristic fallback.`
      );
      return this.calculateHeuristicFeatureRisk(input);
    }
  }

  async predictRisk(telemetry: TelemetryPayload): Promise<PredictionResult> {
    try {
      const response = await axios.post(
        `${this.aiBaseUrl}/api/v1/predict/risk-assessment`,
        telemetry,
        { timeout: 3000 }
      );
      return {
        ...response.data,
        source: 'PYTHON_AI_SERVICE',
      };
    } catch (err: any) {
      console.warn(`[AI Client Warning] FastAPI service unavailable (${err.message}). Using Flash Flood Guidance Index (FFGI) heuristic fallback.`);
      return this.calculateHeuristicRisk(telemetry);
    }
  }

  async predictBatch(zones: TelemetryPayload[]): Promise<PredictionResult[]> {
    try {
      const response = await axios.post(
        `${this.aiBaseUrl}/api/v1/predict/batch-zones`,
        { zones },
        { timeout: 4000 }
      );
      return response.data.predictions.map((p: any) => ({
        ...p,
        source: 'PYTHON_AI_SERVICE',
      }));
    } catch (err: any) {
      console.warn(`[AI Client Warning] Batch FastAPI failed. Computing heuristic predictions for ${zones.length} zones.`);
      return zones.map((z) => this.calculateHeuristicRisk(z));
    }
  }

  private calculateHeuristicFeatureRisk(input: AIPredictInput): AIPredictOutput {
    const rInt = input.rainfall_intensity || 0;
    const rCum = input.cumulative_rainfall || rInt;
    const river = input.river_water_level || 1.0;
    const elev = input.elevation || 5.0;

    const rawScore = Math.min(
      100,
      Math.max(0, (rInt * 0.55) + (rCum * 0.22) + (river * 10.0) - (elev * 1.2))
    );
    const riskScore = Math.round(rawScore * 10) / 10;
    const predictedDepth = Math.max(0, Math.round((rInt - 15.0) * 0.85 * 10) / 10);

    let riskLevel: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
    let prob: number;

    if (riskScore > 75) {
      riskLevel = 'CRITICAL';
      prob = 0.94;
    } else if (riskScore > 50) {
      riskLevel = 'HIGH';
      prob = 0.82;
    } else if (riskScore > 25) {
      riskLevel = 'MODERATE';
      prob = 0.58;
    } else if (riskScore > 10) {
      riskLevel = 'LOW';
      prob = 0.32;
    } else {
      riskLevel = 'SAFE';
      prob = 0.12;
    }

    return {
      risk_level: riskLevel,
      probability: prob,
      confidence: 0.72,
      latitude: input.latitude,
      longitude: input.longitude,
      risk_score: riskScore,
      predicted_water_depth_cm: predictedDepth,
      timestamp: new Date().toISOString(),
      is_baseline_model: true,
      model_version: 'v1.0.0-heuristic-ffgi-fallback',
      recommendation:
        riskLevel === 'CRITICAL' || riskLevel === 'HIGH'
          ? 'Severe Inundation Advisory: Move vehicles to high ground; avoid low-lying subways.'
          : 'Normal conditions: Monitor regional meteorological updates.',
      contributing_factors: [
        {
          factor: 'Precipitation Volume Surcharge',
          impact_pct: 40.0,
          description: `Rainfall rate of ${rInt.toFixed(1)} mm/hr and cumulative ${rCum.toFixed(1)} mm.`,
        },
        {
          factor: 'River Gauge & Runoff Gradient',
          impact_pct: 35.0,
          description: `River level ${river.toFixed(1)} m at ${elev.toFixed(1)} m ground elevation.`,
        },
      ],
      disclaimer: 'Fallback hydrologic index active during AI service downtime. Baseline demonstration estimates only.',
      source: 'HEURISTIC_FFGI_FALLBACK',
    };
  }

  private calculateHeuristicRisk(t: TelemetryPayload): PredictionResult {
    const r1h = t.rainfall_1h_mm || 0;
    const r3h = t.rainfall_3h_mm || r1h;
    const river = t.river_water_level_m || 1.0;
    const riverDanger = t.river_danger_level_m || 3.5;
    const soil = t.soil_moisture_pct || 50.0;
    const elev = t.elevation_m || 5.0;
    const drainage = t.drainage_capacity ?? 0.4;
    const crowd = t.crowd_reports_count || 0;
    const reportedDepth = t.avg_reported_depth_cm || 0;

    const rainScore = Math.min(1.0, (r1h / 65.0) * 0.7 + (r3h / 140.0) * 0.3) * 45.0;
    const riverScore = Math.min(1.0, river / riverDanger) * 25.0;
    const soilScore = (soil / 100.0) * 10.0;
    const geoScore = (Math.max(0, 15.0 - elev) / 15.0) * 10.0 + (1.0 - drainage) * 10.0;
    const crowdScore = Math.min(15.0, crowd * 3.0 + reportedDepth * 0.1);

    const totalScore = Math.min(100.0, Math.round((rainScore + riverScore + soilScore + geoScore + crowdScore) * 10) / 10);
    const predictedDepth = Math.max(0, Math.round((totalScore > 40 ? (totalScore - 30) * 0.9 : 0) * 10) / 10);

    let riskLevel: 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
    if (totalScore >= 75) riskLevel = 'CRITICAL';
    else if (totalScore >= 50) riskLevel = 'HIGH';
    else if (totalScore >= 25) riskLevel = 'MODERATE';
    else if (totalScore >= 10) riskLevel = 'LOW';
    else riskLevel = 'SAFE';

    const probability = Math.min(1.0, Math.round((totalScore / 100.0) * 100) / 100);

    const factors = [
      {
        factor: 'Rainfall Influx Surcharge',
        impact_pct: Math.round((rainScore / totalScore) * 100) || 40,
        description: `1h Rainfall: ${r1h.toFixed(1)} mm, 3h Rainfall: ${r3h.toFixed(1)} mm.`,
      },
      {
        factor: 'River Level & Runoff Constraint',
        impact_pct: Math.round((riverScore / totalScore) * 100) || 30,
        description: `River Gauge: ${river.toFixed(2)} m (Danger Mark: ${riverDanger.toFixed(2)} m).`,
      },
    ];

    let recommendation = 'Normal conditions. Maintain clear drainage inlets.';
    if (riskLevel === 'CRITICAL') {
      recommendation = 'EMERGENCY EVACUATION ORDER: Severe flash flooding. Evacuate immediately.';
    } else if (riskLevel === 'HIGH') {
      recommendation = 'High Flood Warning: Water accumulation in underpasses and low streets. Move vehicles.';
    } else if (riskLevel === 'MODERATE') {
      recommendation = 'Flood Advisory: Moderate ponding anticipated. Transit delays expected.';
    }

    return {
      zone_id: t.zone_id,
      zone_name: t.zone_name,
      risk_score: totalScore,
      risk_level: riskLevel,
      flood_probability: probability,
      predicted_water_depth_cm: predictedDepth,
      contributing_factors: factors,
      recommendation,
      source: 'HEURISTIC_FFGI_FALLBACK',
    };
  }
}

export const aiClientService = new AIClientService();
export const aiClient = aiClientService;

