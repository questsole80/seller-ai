// E-Commerce Competitor Price Intelligence & Price-Drop Alert Engine

export function analyzePriceIntelligence(product, alertRules = { priceDropThresholdPct: 5, undercutAlertEnabled: true, minMarginPct: 18 }) {
  const { yourPrice, costPrice, competitors = [] } = product;
  const alerts = [];
  const competitorSummaries = [];

  let lowestCompetitorPrice = Infinity;
  let maxDropPct = 0;

  for (const comp of competitors) {
    const history = comp.priceHistory || [];
    if (!history.length) continue;

    const latestPrice = history[history.length - 1].price;
    const prev7dIdx = Math.max(0, history.length - 8);
    const price7dAgo = history[prev7dIdx].price;
    const prev1dPrice = history.length >= 2 ? history[history.length - 2].price : latestPrice;

    const prices = history.map((h) => h.price);
    const min30d = Math.min(...prices);
    const max30d = Math.max(...prices);
    const avg30d = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);

    const drop7dPct = Number((((latestPrice - price7dAgo) / price7dAgo) * 100).toFixed(1));
    const drop24hPct = Number((((latestPrice - prev1dPrice) / prev1dPrice) * 100).toFixed(1));
    const vsYourPricePct = Number((((latestPrice - yourPrice) / yourPrice) * 100).toFixed(1));

    if (latestPrice < lowestCompetitorPrice) lowestCompetitorPrice = latestPrice;
    if (drop7dPct < maxDropPct) maxDropPct = drop7dPct;

    // Trigger Price Drop Alert if drop exceeds threshold
    if (Math.abs(drop7dPct) >= alertRules.priceDropThresholdPct && drop7dPct < 0) {
      const matchPrice = Math.max(costPrice * (1 + alertRules.minMarginPct / 100), latestPrice);
      const marginAtMatch = Number((((matchPrice - costPrice) / matchPrice) * 100).toFixed(1));

      alerts.push({
        id: `alert-${product.id}-${comp.id}`,
        sku: product.sku,
        productId: product.id,
        productTitle: product.title,
        competitorName: comp.name,
        marketplace: comp.marketplace,
        type: 'PRICE_DROP',
        severity: Math.abs(drop7dPct) >= 12 || latestPrice < yourPrice ? 'HIGH' : 'MEDIUM',
        message: `${comp.name} (${comp.marketplace}) dropped price by ${Math.abs(drop7dPct)}% in 7d (₹${price7dAgo} → ₹${latestPrice}).`,
        oldPrice: price7dAgo,
        newPrice: latestPrice,
        dropPct: drop7dPct,
        undercuttingYou: latestPrice < yourPrice,
        recommendedAction:
          latestPrice < yourPrice
            ? `Match at ₹${Math.round(matchPrice)} (keeps ${marginAtMatch}% margin) or launch a 5% clip-on coupon to protect Buy Box.`
            : `Hold price at ₹${yourPrice}; competitor is still above/near your price.`,
      });
    } else if (alertRules.undercutAlertEnabled && latestPrice < yourPrice) {
      alerts.push({
        id: `alert-undercut-${product.id}-${comp.id}`,
        sku: product.sku,
        productId: product.id,
        productTitle: product.title,
        competitorName: comp.name,
        marketplace: comp.marketplace,
        type: 'UNDERCUT',
        severity: 'MEDIUM',
        message: `${comp.name} is priced ${Math.abs(vsYourPricePct)}% below your listing (₹${latestPrice} vs ₹${yourPrice}).`,
        oldPrice: yourPrice,
        newPrice: latestPrice,
        dropPct: vsYourPricePct,
        undercuttingYou: true,
        recommendedAction: `Consider bundle value-add or targeted ${Math.min(8, Math.abs(Math.round(vsYourPricePct)))}% promo.`,
      });
    }

    competitorSummaries.push({
      id: comp.id,
      name: comp.name,
      marketplace: comp.marketplace,
      rating: comp.rating,
      reviewCount: comp.reviewCount,
      mainWeakness: comp.mainWeakness || 'None reported',
      listingScore: comp.listingScore || 80,
      currentPrice: latestPrice,
      price7dAgo,
      drop7dPct,
      drop24hPct,
      vsYourPricePct,
      min30d,
      max30d,
      avg30d,
      priceHistory: history,
    });
  }

  const yourMarginPct = Number((((yourPrice - costPrice) / yourPrice) * 100).toFixed(1));
  const floorPrice = Math.ceil(costPrice / (1 - alertRules.minMarginPct / 100));

  return {
    yourPrice,
    costPrice,
    yourMarginPct,
    floorPrice,
    lowestCompetitorPrice: lowestCompetitorPrice === Infinity ? yourPrice : lowestCompetitorPrice,
    maxCompetitorDrop7dPct: maxDropPct,
    pricePosition:
      lowestCompetitorPrice < yourPrice * 0.96
        ? 'Undercut Risk'
        : lowestCompetitorPrice > yourPrice * 1.04
          ? 'Price Leader'
          : 'Competitive',
    competitors: competitorSummaries,
    alerts,
  };
}
