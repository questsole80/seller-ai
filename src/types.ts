export interface AlertRules {
  priceDropThresholdPct: number;
  undercutAlertEnabled: boolean;
  minMarginPct: number;
}

export interface PriceAlert {
  id: string;
  sku: string;
  productId: string;
  productTitle: string;
  competitorName: string;
  marketplace: string;
  type: 'PRICE_DROP' | 'UNDERCUT';
  severity: 'HIGH' | 'MEDIUM';
  message: string;
  oldPrice: number;
  newPrice: number;
  dropPct: number;
  undercuttingYou: boolean;
  recommendedAction: string;
}

export interface BriefingItem {
  title: string;
  detail: string;
  tone: 'positive' | 'warning' | 'danger' | 'info';
}

export interface ActionItem {
  id: string;
  priority: 'High' | 'Medium';
  category: string;
  title: string;
  productTitle: string;
  sku: string;
  productId: string;
  whyItMatters: string;
  recommendedAction: string;
  confidence: string;
}

export interface OverviewKpis {
  trackedSkus: number;
  totalRevenue30d: number;
  totalUnits30d: number;
  totalNetProfit30d: number;
  avgReturnRatePct: number;
  activePriceAlerts: number;
  reorderActionNeeded: number;
  total30dForecastUnits: number;
  total30dForecastRevenue: number;
  avgListingHealth: number;
}

export interface OverviewSkuRow {
  id: string;
  sku: string;
  title: string;
  marketplace: 'Amazon' | 'Flipkart';
  alsoOn: string[];
  asinOrFsn: string;
  category: string;
  yourPrice: number;
  revenue30d: number;
  units30d: number;
  netProfit30d: number;
  lowestCompetitorPrice: number;
  pricePosition: string;
  alertCount: number;
  currentStock: number;
  daysOfCover: number;
  suggestedReorderQty: number;
  urgency: 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'OVERSTOCK';
  avgDailyDemand: number;
  forecastedTotalDemand: number;
  listingScore: number;
  topComplaint: string;
  topFeatureGap: string;
  aiProductInsight: string;
}

export interface OverviewData {
  kpis: OverviewKpis;
  dailyBriefing: BriefingItem[];
  actionCentre: ActionItem[];
  alertRules: AlertRules;
  alerts: PriceAlert[];
  skus: OverviewSkuRow[];
}

export interface Complaint {
  topic: string;
  frequency: number;
  severity: 'High' | 'Medium' | 'Low';
  affectedPct: number;
  sampleComplaints: string[];
  sources: string[];
}

export interface FeatureGap {
  feature: string;
  impact: string;
  mentions: number;
  evidence: string;
}

export interface FeatureSentiment {
  aspect: string;
  mentions: number;
  positive: number;
  negative: number;
  neutral: number;
  positivePct: number;
  negativePct: number;
  sentimentScore: number;
  sampleQuotes: { text: string; rating: number; source: string }[];
}

export interface ListingAudit {
  currentScore: number;
  projectedScore: number;
  subScores: {
    titleQuality: number;
    keywordCoverage: number;
    imageQuality: number;
    featureClarity: number;
    concernsAddressed: number;
  };
  optimizedTitle: string;
  suggestedBullets: string[];
  suggestedDescription: string;
  backendKeywords: string[];
  imageRecommendations: string[];
  recommendations: string[];
}

export interface ReviewIntel {
  engine: string;
  reviewCount: number;
  avgRating: number;
  overallSentimentScore: number;
  sentimentBreakdown: {
    positivePct: number;
    negativePct: number;
    neutralPct: number;
    mixedPct: number;
    counts: Record<string, number>;
  };
  emotionalTones: { tone: string; count: number; pct: number }[];
  aiSummary: {
    whatCustomersLove: string[];
    whatCustomersDislike: string[];
    recommendedImprovements: string[];
  };
  complaints: Complaint[];
  featureGaps: FeatureGap[];
  featureSentiment: FeatureSentiment[];
  listingAudit: ListingAudit;
}

export interface DemandForecast {
  model: string;
  modelComparison: { name: string; mape: number; rmse: number }[];
  confidence: 'High' | 'Medium' | 'Low';
  stockoutDaysAdjusted: number;
  horizonDays: number;
  metrics: {
    avgDailyDemand: number;
    historicalAvgDaily: number;
    forecastedTotalDemand: number;
    likelyRange: string;
    trendDirection: string;
    trendPct30d: number;
    mape: number;
    rmse: number;
    elasticityAppliedPct: number;
  };
  inventory: {
    currentStock: number;
    reservedStock: number;
    incomingPoQty: number;
    availableInventory: number;
    leadTimeDays: number;
    moq: number;
    serviceLevel: number;
    safetyStock: number;
    reorderPoint: number;
    daysOfCover: number;
    projectedStockoutDate: string;
    suggestedReorderQty: number;
    urgency: 'CRITICAL' | 'WARNING' | 'HEALTHY' | 'OVERSTOCK';
  };
  historyWithFit: { date: string; actualUnits: number; fittedUnits: number; wasImputed?: boolean }[];
  forecastSeries: { date: string; predictedUnits: number; lowerBound: number; upperBound: number }[];
}

export interface CompetitorSummary {
  id: string;
  name: string;
  marketplace: string;
  rating: number;
  reviewCount: number;
  mainWeakness: string;
  listingScore: number;
  currentPrice: number;
  price7dAgo: number;
  drop7dPct: number;
  drop24hPct: number;
  vsYourPricePct: number;
  min30d: number;
  max30d: number;
  avg30d: number;
  priceHistory: { date: string; price: number }[];
}

export interface PriceIntel {
  yourPrice: number;
  costPrice: number;
  yourMarginPct: number;
  floorPrice: number;
  lowestCompetitorPrice: number;
  maxCompetitorDrop7dPct: number;
  pricePosition: string;
  competitors: CompetitorSummary[];
  alerts: PriceAlert[];
}

export interface ProductIntelligence {
  id: string;
  sku: string;
  title: string;
  marketplace: 'Amazon' | 'Flipkart';
  alsoOn: string[];
  asinOrFsn: string;
  category: string;
  yourPrice: number;
  costPrice: number;
  marketplaceFee: number;
  shippingFee: number;
  packagingCost: number;
  adSpendPerUnit: number;
  profitPerUnit: number;
  netMarginPct: number;
  currency: string;
  listingBullets: string[];
  listingImagesCount: number;
  listingVersions: { version: string; date: string; title: string; conversionRate: number; status: string }[];
  salesMetrics: {
    units30d: number;
    revenue30d: number;
    profitPerUnit: number;
    netProfit30d: number;
    netMarginPct: number;
    revenueGrowthPct: number;
    unitsGrowthPct: number;
    returnRatePct: number;
  };
  priceIntel: PriceIntel;
  demandForecast: DemandForecast;
  reviewIntel: ReviewIntel;
  aiProductInsight: string;
}
