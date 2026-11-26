// AI Seller Copilot & Cross-Pillar Action Engine
// Answers seller questions strictly from grounded backend analytics (never invents metrics).

export function buildUnifiedActions(productsIntelligence) {
  const actions = [];

  for (const p of productsIntelligence) {
    const { inventory, metrics } = p.demandForecast;
    const { alerts, yourPrice, lowestCompetitorPrice } = p.priceIntel;
    const { complaints, listingAudit } = p.reviewIntel;

    if (inventory.urgency === 'CRITICAL' || inventory.urgency === 'WARNING') {
      actions.push({
        id: `act-stock-${p.id}`,
        priority: inventory.urgency === 'CRITICAL' ? 'High' : 'Medium',
        category: 'Inventory',
        title: inventory.urgency === 'CRITICAL' ? 'Prevent an imminent stockout' : 'Schedule replenishment order',
        productTitle: p.title,
        sku: p.sku,
        productId: p.id,
        whyItMatters: `Available stock (${inventory.availableInventory} units) covers ${inventory.daysOfCover} days, while supplier lead time is ${inventory.leadTimeDays} days.`,
        recommendedAction: `Place a replenishment order of ~${inventory.suggestedReorderQty} units (ROP: ${inventory.reorderPoint} units).`,
        confidence: p.demandForecast.confidence,
      });
    }

    if (alerts.length > 0) {
      const topAlert = alerts[0];
      actions.push({
        id: `act-price-${p.id}`,
        priority: topAlert.severity === 'HIGH' ? 'High' : 'Medium',
        category: 'Pricing',
        title: `Respond to ${topAlert.competitorName} price drop`,
        productTitle: p.title,
        sku: p.sku,
        productId: p.id,
        whyItMatters: topAlert.message,
        recommendedAction: topAlert.recommendedAction,
        confidence: 'High',
      });
    }

    if (complaints.length > 0 && listingAudit.currentScore < 85) {
      const topC = complaints[0];
      actions.push({
        id: `act-listing-${p.id}`,
        priority: topC.severity === 'High' ? 'High' : 'Medium',
        category: 'Listing & Quality',
        title: `Address "${topC.topic}" in listing & QC`,
        productTitle: p.title,
        sku: p.sku,
        productId: p.id,
        whyItMatters: `${topC.affectedPct}% of analyzed reviews mention ${topC.topic}, while your listing score is ${listingAudit.currentScore}/100.`,
        recommendedAction: listingAudit.recommendations[0] || 'Update bullet points and add close-up feature images.',
        confidence: 'High',
      });
    }

    // Unified cross-pillar synthesis when price, sales, inventory, and reviews intersect
    if (metrics.trendDirection === 'Declining' && lowestCompetitorPrice < yourPrice && complaints.length > 0) {
      p.aiProductInsight = `Your product is losing sales (${metrics.trendPct30d}% trend) while inventory covers ${inventory.daysOfCover} days. Customers are reporting "${complaints[0].topic}", and competitors are priced lower (₹${lowestCompetitorPrice} vs ₹${yourPrice}). Consider resolving the quality/listing gap, reviewing your pricing above ₹${p.priceIntel.floorPrice}, and placing a replenishment order of ${inventory.suggestedReorderQty} units.`;
    } else if (inventory.urgency === 'CRITICAL') {
      p.aiProductInsight = `Demand is ${metrics.trendDirection.toLowerCase()} (${metrics.avgDailyDemand}/day) and stock will run out in ${inventory.daysOfCover} days—before your ${inventory.leadTimeDays}-day supplier lead time. Prioritize reordering ${inventory.suggestedReorderQty} units.`;
    } else {
      p.aiProductInsight = `Performance is ${metrics.trendDirection.toLowerCase()} at ${metrics.avgDailyDemand} units/day with ${inventory.daysOfCover} days of stock cover. Top opportunity: ${p.reviewIntel.featureGaps[0]?.feature || 'highlight verified quality in A+ images'}.`;
    }
  }

  return actions.sort((a, b) => (a.priority === 'High' ? -1 : 1) - (b.priority === 'High' ? -1 : 1));
}

export function answerCopilotQuery(query, productsIntelligence, selectedSkuId) {
  const q = String(query || '').toLowerCase();
  const focusProduct =
    productsIntelligence.find((p) => q.includes(p.sku.toLowerCase()) || q.includes(p.title.toLowerCase().split(' ')[0])) ||
    productsIntelligence.find((p) => p.id === selectedSkuId) ||
    productsIntelligence[0];

  if (q.includes('reorder') || q.includes('stock') || q.includes('inventory')) {
    const urgent = productsIntelligence
      .filter((p) => p.demandForecast.inventory.suggestedReorderQty > 0)
      .sort((a, b) => a.demandForecast.inventory.daysOfCover - b.demandForecast.inventory.daysOfCover);

    if (!urgent.length) {
      return {
        answer: 'All tracked SKUs currently have healthy inventory above their Reorder Points.',
        bullets: productsIntelligence.map((p) => `${p.sku}: ${p.demandForecast.inventory.daysOfCover} days of cover`),
        recommendedActions: ['Monitor weekly demand velocity for seasonal shifts.'],
      };
    }

    return {
      answer: `${urgent.length} SKU(s) need replenishment based on Holt-Winters demand forecasts and supplier lead times.`,
      bullets: urgent.map(
        (p) =>
          `${p.sku} (${p.title.split(' ').slice(0, 4).join(' ')}): ${p.demandForecast.inventory.daysOfCover}d cover vs ${p.demandForecast.inventory.leadTimeDays}d lead time → Order ${p.demandForecast.inventory.suggestedReorderQty} units (${p.demandForecast.inventory.urgency}).`
      ),
      recommendedActions: [
        `Place purchase order for ${urgent[0].sku} (+${urgent[0].demandForecast.inventory.suggestedReorderQty} units) first to avoid stockout by ${urgent[0].demandForecast.inventory.projectedStockoutDate}.`,
      ],
    };
  }

  if (q.includes('price') || q.includes('competitor') || q.includes('compare')) {
    const comps = focusProduct.priceIntel.competitors;
    return {
      answer: `${focusProduct.sku} is currently priced at ₹${focusProduct.yourPrice} (gross margin ${focusProduct.priceIntel.yourMarginPct}%, floor ₹${focusProduct.priceIntel.floorPrice}). Lowest competitor is ₹${focusProduct.priceIntel.lowestCompetitorPrice}.`,
      bullets: comps.map(
        (c) =>
          `${c.name} (${c.marketplace}): ₹${c.currentPrice} (${c.drop7dPct}% 7d change, ${c.rating}★, weakness: ${c.mainWeakness || 'N/A'})`
      ),
      recommendedActions: focusProduct.priceIntel.alerts.length
        ? [focusProduct.priceIntel.alerts[0].recommendedAction]
        : ['Hold current price and emphasize quality differentiators in your listing.'],
    };
  }

  if (q.includes('profit') || q.includes('margin')) {
    const ranked = [...productsIntelligence].sort((a, b) => b.profitPerUnit - a.profitPerUnit);
    return {
      answer: `Here is your unit contribution profit ranking across all ${ranked.length} SKUs (after COGS, marketplace fees, shipping, packaging, and ad spend):`,
      bullets: ranked.map(
        (p) => `${p.sku}: ₹${p.profitPerUnit}/unit net contribution (${p.netMarginPct}% net margin) at ₹${p.yourPrice} selling price.`
      ),
      recommendedActions: [`Focus ad spend on ${ranked[0].sku} which delivers the highest contribution per unit (₹${ranked[0].profitPerUnit}).`],
    };
  }

  if (q.includes('complaint') || q.includes('review') || q.includes('listing')) {
    return {
      answer: `Review intelligence for ${focusProduct.sku} (${focusProduct.reviewIntel.reviewCount} reviews, ${focusProduct.reviewIntel.avgRating}★):`,
      bullets: [
        ...focusProduct.reviewIntel.complaints.slice(0, 3).map(
          (c) => `Complaint: ${c.topic} — ${c.affectedPct}% affected (${c.severity} severity)`
        ),
        ...focusProduct.reviewIntel.featureGaps.slice(0, 2).map((g) => `Opportunity Gap: ${g.feature}`),
      ],
      recommendedActions: focusProduct.reviewIntel.listingAudit.recommendations,
    };
  }

  // Default: full cross-pillar diagnosis (e.g. "Why did my sales drop?" or general brief)
  return {
    answer: focusProduct.aiProductInsight,
    bullets: [
      `30d Forecast: ${focusProduct.demandForecast.metrics.forecastedTotalDemand} units (Likely range: ${focusProduct.demandForecast.metrics.likelyRange}, Confidence: ${focusProduct.demandForecast.confidence})`,
      `Inventory: ${focusProduct.demandForecast.inventory.availableInventory} available units (${focusProduct.demandForecast.inventory.daysOfCover} days cover, Lead time: ${focusProduct.demandForecast.inventory.leadTimeDays}d)`,
      `Pricing: Your price ₹${focusProduct.yourPrice} vs lowest competitor ₹${focusProduct.priceIntel.lowestCompetitorPrice} (${focusProduct.priceIntel.pricePosition})`,
      `Top Review Issue: ${focusProduct.reviewIntel.complaints[0]?.topic || 'None'} (${focusProduct.reviewIntel.complaints[0]?.affectedPct || 0}% of reviews)`,
    ],
    recommendedActions: focusProduct.reviewIntel.listingAudit.recommendations.slice(0, 2),
  };
}
