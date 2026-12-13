import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { REGIONAL_HUB_MAP } from './data/regionalSales.ts';
import {
  runBundleArchitect,
  runCxTriage,
  runDataPipelineServer,
  runHybridSearchServer,
  runRegionalCampaign,
  runStorefrontRecommendation,
  runVisionDiagnostic,
  type AnalysisMode,
} from './lib/llmService.ts';
import type { WeatherSnapshot } from './lib/ruleEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODES = new Set<AnalysisMode>([
  'cx_triage',
  'bundle_architect',
  'storefront_recommend',
  'regional_campaign',
  'vision_diagnostic',
  'hybrid_search',
  'run_etl',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function parseWeatherPayload(raw: unknown): WeatherSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const tempC = Number(obj.tempC);
  const humidityPct = Number(obj.humidityPct);
  const uvIndex = Number(obj.uvIndex);
  const lat = Number(obj.lat);
  const lon = Number(obj.lon);
  if (!Number.isFinite(tempC) || !Number.isFinite(humidityPct) || !Number.isFinite(uvIndex)) {
    return undefined;
  }
  const sourceRaw = typeof obj.source === 'string' ? obj.source : 'Deterministic Baseline';
  const source: WeatherSnapshot['source'] =
    sourceRaw === 'Open-Meteo Live' || sourceRaw === 'Simulated Extreme'
      ? sourceRaw
      : 'Deterministic Baseline';

  return {
    locationName:
      typeof obj.locationName === 'string' ? obj.locationName.trim().slice(0, 100) : 'India Hub',
    lat: Number.isFinite(lat) ? Math.max(-90, Math.min(90, lat)) : 19.076,
    lon: Number.isFinite(lon) ? Math.max(-180, Math.min(180, lon)) : 72.8777,
    tempC: Math.max(-10, Math.min(55, tempC)),
    humidityPct: Math.max(0, Math.min(100, humidityPct)),
    uvIndex: Math.max(0, Math.min(15, uvIndex)),
    conditionLabel:
      typeof obj.conditionLabel === 'string'
        ? obj.conditionLabel.trim().slice(0, 80)
        : 'Current Weather',
    source,
    observedAt: typeof obj.observedAt === 'string' ? obj.observedAt.trim().slice(0, 40) : 'Live',
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Bounded 5MB limit for base64 skin/scalp photo uploads
  app.use(express.json({ limit: '5mb' }));

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const mode = typeof body?.mode === 'string' ? (body.mode as AnalysisMode) : null;

      if (!mode || !ALLOWED_MODES.has(mode)) {
        res.status(400).json({
          error: 'Invalid analysis mode requested.',
        });
        return;
      }

      if (mode === 'cx_triage') {
        const ticketText = typeof body.ticketText === 'string' ? body.ticketText.trim() : '';
        if (!ticketText || ticketText.length > 2000) {
          res
            .status(400)
            .json({ error: 'Please provide a customer ticket between 1 and 2000 characters.' });
          return;
        }
        const selectedSkuIds = Array.isArray(body.selectedSkuIds)
          ? body.selectedSkuIds.filter((x): x is string => typeof x === 'string').slice(0, 16)
          : undefined;

        const result = await runCxTriage({ ticketText, selectedSkuIds });
        res.json(result);
        return;
      }

      if (mode === 'bundle_architect') {
        const concern =
          typeof body.concern === 'string'
            ? body.concern.trim().slice(0, 120)
            : 'Dullness & Dark Spots';
        const climate =
          typeof body.climate === 'string'
            ? body.climate.trim().slice(0, 120)
            : 'Mumbai - High Humidity';
        const rawMargin =
          typeof body.marginGoal === 'string' ? body.marginGoal : 'High Margin (65%+)';
        const validMargins = new Set([
          'High Margin (65%+)',
          'Balanced AOV Lift',
          'First-Time Acquisition',
        ]);
        const marginGoal = (validMargins.has(rawMargin) ? rawMargin : 'High Margin (65%+)') as
          | 'High Margin (65%+)'
          | 'Balanced AOV Lift'
          | 'First-Time Acquisition';

        const result = await runBundleArchitect({ concern, climate, marginGoal });
        res.json(result);
        return;
      }

      if (mode === 'regional_campaign') {
        const rawHubId = typeof body.hubId === 'string' ? body.hubId.trim().toLowerCase() : 'mumbai';
        const hubId = REGIONAL_HUB_MAP[rawHubId] ? rawHubId : 'mumbai';
        const result = await runRegionalCampaign({ hubId });
        res.json(result);
        return;
      }

      if (mode === 'storefront_recommend') {
        const concern =
          typeof body.concern === 'string'
            ? body.concern.trim().slice(0, 120)
            : 'Dullness & Dark Spots';
        const climate =
          typeof body.climate === 'string'
            ? body.climate.trim().slice(0, 120)
            : 'Mumbai - High Humidity';
        const includeConflictDemo = Boolean(body.includeConflictDemo);
        const weather = parseWeatherPayload(body.weather);

        const result = await runStorefrontRecommendation({
          concern,
          climate,
          includeConflictDemo,
          weather,
        });
        res.json(result);
        return;
      }

      if (mode === 'vision_diagnostic') {
        const presetId =
          typeof body.presetId === 'string' && body.presetId.trim().length > 0
            ? body.presetId.trim().slice(0, 64)
            : undefined;
        const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim() : undefined;
        const mimeType =
          rawMime && ALLOWED_IMAGE_MIMES.has(rawMime)
            ? (rawMime as 'image/jpeg' | 'image/png' | 'image/webp')
            : undefined;
        const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : undefined;

        if (!presetId && (!rawBase64 || !mimeType)) {
          res.status(400).json({
            error: 'Provide either a clinical presetId or a valid JPEG/PNG/WebP image upload.',
          });
          return;
        }
        if (rawBase64 && rawBase64.length > 4_500_000) {
          res.status(400).json({ error: 'Uploaded image exceeds maximum supported size (3.2 MB).' });
          return;
        }

        const weather = parseWeatherPayload(body.weather);
        const result = await runVisionDiagnostic({
          presetId,
          imageBase64: rawBase64,
          mimeType,
          weather,
        });
        res.json(result);
        return;
      }

      if (mode === 'hybrid_search') {
        const query =
          typeof body.query === 'string' && body.query.trim().length > 0
            ? body.query.trim().slice(0, 500)
            : 'niacinamide oily pores humid Mumbai';
        const topK = Number.isFinite(Number(body.topK))
          ? Math.max(1, Math.min(16, Math.round(Number(body.topK))))
          : 5;

        const result = await runHybridSearchServer(query, topK);
        res.json(result);
        return;
      }

      if (mode === 'run_etl') {
        const result = runDataPipelineServer();
        res.json(result);
        return;
      }
    } catch (error) {
      console.error('Analysis route error:', error);
      res.status(500).json({ error: 'Unable to complete formulation analysis. Please try again.' });
    }
  });

  app.get('/api/health', (_req, res) => {
    const rawKey = process.env.GEMINI_API_KEY?.trim();
    const geminiKeyConfigured = Boolean(rawKey && rawKey !== 'MY_GEMINI_API_KEY');
    res.json({ status: 'ok', geminiKeyConfigured });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pilgrim AI Formulation Copilot server listening on http://localhost:${PORT}`);
  });
}

startServer();
