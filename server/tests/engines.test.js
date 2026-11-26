import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PRODUCTS } from '../data/seedData.js';
import { analyzeReviewsDeterministic } from '../engines/reviewAnalyzer.js';
import { forecastDemand, parseSalesCsv } from '../engines/demandForecaster.js';
import { analyzePriceIntelligence } from '../engines/priceIntelligence.js';
import { answerCopilotQuery } from '../engines/copilotEngine.js';

test('reviewAnalyzer extracts sentiment, emotional tones, and 5-part listing score', () => {
  const sku = SEED_PRODUCTS[0];
  const result = analyzeReviewsDeterministic({
    productTitle: sku.title,
    marketplace: sku.marketplace,
    currentBullets: sku.listingBullets,
    listingImagesCount: sku.listingImagesCount,
    reviews: sku.reviews,
  });

  assert.equal(result.reviewCount, sku.reviews.length);
  assert.ok(result.sentimentBreakdown.positivePct + result.sentimentBreakdown.negativePct + result.sentimentBreakdown.neutralPct + result.sentimentBreakdown.mixedPct >= 98);
  assert.ok(result.emotionalTones.length > 0);
  assert.ok(result.listingAudit.subScores.titleQuality > 0);
  assert.ok(result.complaints.length > 0);
});

test('demandForecaster compares models and adjusts stockout days', () => {
  const sku = SEED_PRODUCTS[0];
  const result = forecastDemand({
    salesHistory: sku.salesHistory,
    currentStock: sku.currentStock,
    reservedStock: sku.reservedStock,
    leadTimeDays: sku.leadTimeDays,
    moq: sku.moq,
    serviceLevel: sku.serviceLevel,
    horizonDays: 30,
  });

  assert.equal(result.forecastSeries.length, 30);
  assert.equal(result.modelComparison.length, 3);
  assert.equal(result.stockoutDaysAdjusted, 2);
  assert.ok(['High', 'Medium', 'Low'].includes(result.confidence));
  assert.ok(result.inventory.suggestedReorderQty >= sku.moq || result.inventory.suggestedReorderQty === 0);
});

test('parseSalesCsv parses valid YYYY-MM-DD,units rows', () => {
  const csv = 'date,units\n2026-11-01,12\n2026-11-02,15\n2026-11-03,18\nbad-row,x\n2026-11-04,20';
  const rows = parseSalesCsv(csv);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].units, 12);
});

test('priceIntelligence detects price drops on SB-100', () => {
  const sku = SEED_PRODUCTS[0];
  const intel = analyzePriceIntelligence(sku, {
    priceDropThresholdPct: 5,
    undercutAlertEnabled: true,
    minMarginPct: 18,
  });

  assert.ok(intel.competitors.length === 3);
  assert.ok(intel.alerts.length >= 1);
  assert.equal(intel.pricePosition, 'Undercut Risk');
});

test('copilotEngine answers grounded queries without hallucinating', () => {
  const sku = SEED_PRODUCTS[0];
  const mockProduct = {
    id: sku.id,
    sku: sku.sku,
    title: sku.title,
    yourPrice: sku.yourPrice,
    profitPerUnit: 173,
    netMarginPct: 31.5,
    aiProductInsight: 'Sales are declining and lid leakage is reported.',
    priceIntel: analyzePriceIntelligence(sku),
    demandForecast: forecastDemand({
      salesHistory: sku.salesHistory,
      currentStock: sku.currentStock,
      leadTimeDays: sku.leadTimeDays,
    }),
    reviewIntel: analyzeReviewsDeterministic({
      productTitle: sku.title,
      reviews: sku.reviews,
    }),
  };

  const res = answerCopilotQuery('Which product should I reorder?', [mockProduct], sku.id);
  assert.ok(res.answer.includes('SKU') || res.answer.includes('healthy'));
  assert.ok(Array.isArray(res.bullets) && res.bullets.length > 0);
});
