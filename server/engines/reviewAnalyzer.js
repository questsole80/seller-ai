// AI / NLP Review & Listing Intelligence Engine
// Extracts sentiment distribution, emotional tone, feature-wise breakdown, complaint clusters,
// feature gaps, rule-based listing quality score, and review-driven listing suggestions.

const ASPECT_LEXICONS = [
  {
    aspect: 'Lid Quality & Leakage',
    keywords: ['lid', 'cap', 'leak', 'leaks', 'leakage', 'leakproof', 'seal', 'sealing', 'gasket', 'closing mechanism'],
  },
  {
    aspect: 'Design & Portability',
    keywords: ['design', 'sleek', 'matte', 'lightweight', 'portable', 'compact', 'look', 'attractive', 'ergonomic'],
  },
  {
    aspect: 'Material & Build',
    keywords: ['steel', 'material', 'aluminum', 'build', 'quality', 'hinge', 'plastic', 'sturdy', 'wobble', 'wobbles', 'loose', 'broke', 'broken', 'dent', 'scratches', 'peel', 'sharp', 'base', 'tips'],
  },
  {
    aspect: 'Insulation & Performance',
    keywords: ['insulation', 'cold', 'hot', 'lukewarm', 'heat', 'retention', 'sound', 'anc', 'mic', 'wind', 'bluetooth', 'multipoint', 'pairing', 'brightness', 'dimmer', 'touch'],
  },
  {
    aspect: 'Battery & Charging',
    keywords: ['battery', 'charge', 'charging', 'backup', 'playtime', 'drain', 'drains', 'mah', 'usb-c', 'cable', 'power'],
  },
  {
    aspect: 'Comfort & Fit',
    keywords: ['fit', 'comfort', 'comfortable', 'hurt', 'ear tips', 'neck', 'eye', 'flicker', 'heavy', 'grip', 'slides'],
  },
  {
    aspect: 'Packaging & Delivery',
    keywords: ['packaging', 'box', 'crushed', 'arrived', 'delivery', 'damaged', 'bent', 'flimsy'],
  },
  {
    aspect: 'Value for Money',
    keywords: ['value', 'price', 'worth', 'money', 'cheap', 'expensive', 'affordable', 'under'],
  },
];

const POSITIVE_WORDS = new Set([
  'good', 'great', 'amazing', 'awesome', 'solid', 'sturdy', 'crisp', 'clear', 'comfortable',
  'snug', 'balanced', 'nice', 'love', 'worth', 'best', 'fast', 'smooth', 'zero', 'easy', 'easily',
  'uniform', 'compact', 'lightweight', 'decent', 'attractive', 'sleek', 'premium', 'affordable', 'durable',
]);

const NEGATIVE_WORDS = new Set([
  'loose', 'wobble', 'wobbles', 'drain', 'drains', 'stopped', 'dirty', 'crushed', 'hurt', 'useless',
  'average', 'frustrating', 'disconnects', 'drop', 'scratches', 'missing', 'peel', 'peeling', 'slides',
  'sharp', 'scratched', 'shaking', 'broken', 'broke', 'flimsy', 'bent', 'snapped', 'leaks', 'leak', 'leakage',
  'wears', 'dent', 'dents', 'narrow', 'dies', 'short', 'sensitive', 'accidentally', 'tips', 'heavy', 'poor',
  'bad', 'weak', 'expensive', 'lukewarm', 'difficult', 'hard',
]);

const NEGATIONS = new Set(['no', 'not', 'never', 'hardly', 'without', 'cannot', "can't", 'lack', 'lacks']);

const FEATURE_GAP_PATTERNS = [
  { pattern: /\b(leak|leaks|leakage|closing mechanism|loose.*lid|gasket|silicone seal)\b/i, gap: 'Reinforced leakproof locking lid + removable silicone sealing ring', impact: 'High' },
  { pattern: /\b(clean.*cap|inner cap)\b/i, gap: 'Detachable easy-clean cap assembly + care instructions', impact: 'Medium' },
  { pattern: /\b(multipoint|dual[- ]device|two devices)\b/i, gap: 'Dual-device Bluetooth multipoint pairing', impact: 'High' },
  { pattern: /\b(app|eq|equalizer|ios)\b/i, gap: 'Companion app with custom EQ presets', impact: 'Medium' },
  { pattern: /\b(foam|ear tips|extra tips)\b/i, gap: 'Memory foam / multi-size ergonomic ear tips in box', impact: 'Medium' },
  { pattern: /\b(swivel|rotating|360)\b/i, gap: '360-degree rotating base option', impact: 'Medium' },
  { pattern: /\b(locking latch|wider base|heavy.*laptop|shaking)\b/i, gap: 'Reinforced wide-base hinge lock for 15.6"+ laptops', impact: 'High' },
  { pattern: /\b(memory function|last brightness|touch.*accidentally)\b/i, gap: 'Brightness memory & physical/recessed power toggle', impact: 'Medium' },
  { pattern: /\b(short.*cable|longer cable|2 hours)\b/i, gap: '1.5m braided USB-C cable + higher-capacity cell', impact: 'High' },
];

function scoreSentenceSentiment(sentence) {
  const tokens = sentence.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean);
  let score = 0;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const prevNegated = i > 0 && NEGATIONS.has(tokens[i - 1]);
    if (POSITIVE_WORDS.has(word)) {
      score += prevNegated ? -1 : 1;
    } else if (NEGATIVE_WORDS.has(word)) {
      score += prevNegated ? 0.5 : -1.2;
    }
  }
  return score;
}

function classifyEmotionalTone(review, sentimentLabel) {
  const text = `${review.title || ''} ${review.text || ''}`.toLowerCase();
  if (sentimentLabel === 'Positive') {
    return /\b(love|amazing|awesome|zero|best|great)\b/.test(text) ? 'Excited' : 'Satisfied';
  }
  if (sentimentLabel === 'Mixed') return 'Confused';
  if (/\b(stopped|broke|broken|useless|frustrating|leaks|worst)\b/.test(text)) return 'Frustrated';
  return 'Disappointed';
}

export function analyzeReviewsDeterministic({
  productTitle,
  marketplace = 'Amazon',
  currentBullets = [],
  listingImagesCount = 5,
  reviews = [],
}) {
  const aspectStats = {};
  for (const def of ASPECT_LEXICONS) {
    aspectStats[def.aspect] = { aspect: def.aspect, mentions: 0, positive: 0, negative: 0, neutral: 0, sampleQuotes: [] };
  }

  const complaintBuckets = new Map();
  const gapHits = new Map();
  const sentimentCounts = { Positive: 0, Negative: 0, Neutral: 0, Mixed: 0 };
  const toneCounts = { Satisfied: 0, Frustrated: 0, Disappointed: 0, Confused: 0, Excited: 0 };
  const loves = [];
  const dislikes = [];
  let totalSentiment = 0;

  for (const rev of reviews) {
    const fullText = `${rev.title || ''}. ${rev.text || ''}`;
    const sentences = fullText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
    const baseRatingBias = rev.rating >= 4 ? 0.6 : rev.rating <= 2 ? -0.8 : -0.1;

    let revPos = 0;
    let revNeg = 0;

    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      const sScore = scoreSentenceSentiment(sentence) + baseRatingBias * 0.4;
      totalSentiment += sScore;
      if (sScore > 0.25) revPos += 1;
      else if (sScore < -0.25) revNeg += 1;

      for (const def of ASPECT_LEXICONS) {
        const matched = def.keywords.some((kw) => lower.includes(kw));
        if (matched) {
          const stat = aspectStats[def.aspect];
          stat.mentions += 1;
          if (sScore > 0.25) {
            stat.positive += 1;
            if (loves.length < 4 && sentence.length > 14) loves.push(sentence);
          } else if (sScore < -0.25) {
            stat.negative += 1;
            if (dislikes.length < 4 && sentence.length > 14) dislikes.push(sentence);
          } else {
            stat.neutral += 1;
          }

          if (stat.sampleQuotes.length < 3 && sentence.length > 18) {
            stat.sampleQuotes.push({ text: sentence, rating: rev.rating, source: rev.source || 'Competitor' });
          }

          if (sScore < -0.25 || rev.rating <= 2) {
            const key = def.aspect;
            if (!complaintBuckets.has(key)) {
              complaintBuckets.set(key, { aspect: key, count: 0, quotes: [], sources: new Set() });
            }
            const bucket = complaintBuckets.get(key);
            bucket.count += 1;
            if (bucket.quotes.length < 2 && sentence.length > 15) {
              bucket.quotes.push(sentence);
            }
            if (rev.source) bucket.sources.add(rev.source);
          }
        }
      }
    }

    let revSentiment = 'Neutral';
    if (revPos > 0 && revNeg > 0) revSentiment = 'Mixed';
    else if (revPos > revNeg || rev.rating >= 4) revSentiment = 'Positive';
    else if (revNeg > revPos || rev.rating <= 2) revSentiment = 'Negative';

    sentimentCounts[revSentiment] += 1;
    const tone = classifyEmotionalTone(rev, revSentiment);
    toneCounts[tone] += 1;

    for (const fg of FEATURE_GAP_PATTERNS) {
      if (fg.pattern.test(fullText)) {
        if (!gapHits.has(fg.gap)) {
          gapHits.set(fg.gap, { feature: fg.gap, impact: fg.impact, mentions: 0, evidence: fullText.slice(0, 140) });
        }
        gapHits.get(fg.gap).mentions += 1;
      }
    }
  }

  const featureSentiment = Object.values(aspectStats)
    .filter((a) => a.mentions > 0)
    .map((a) => {
      const totalPosNeg = Math.max(1, a.positive + a.negative);
      const positivePct = Math.round((a.positive / totalPosNeg) * 100);
      const negativePct = 100 - positivePct;
      const sentimentScore = Math.round(((a.positive - a.negative) / a.mentions) * 50 + 50);
      return {
        aspect: a.aspect,
        mentions: a.mentions,
        positive: a.positive,
        negative: a.negative,
        neutral: a.neutral,
        positivePct,
        negativePct,
        sentimentScore: Math.max(0, Math.min(100, sentimentScore)),
        sampleQuotes: a.sampleQuotes,
      };
    })
    .sort((a, b) => b.mentions - a.mentions);

  const complaints = Array.from(complaintBuckets.values())
    .sort((a, b) => b.count - a.count)
    .map((c) => ({
      topic: c.aspect,
      frequency: c.count,
      severity: c.count >= 3 ? 'High' : c.count === 2 ? 'Medium' : 'Low',
      affectedPct: reviews.length ? Math.round((c.count / reviews.length) * 100) : 0,
      sampleComplaints: c.quotes,
      sources: Array.from(c.sources),
    }));

  const featureGaps = Array.from(gapHits.values()).sort((a, b) => b.mentions - a.mentions);

  // Explicit rule-based Listing Quality Score (5 sub-scores)
  const titleQuality = productTitle && productTitle.length >= 55 && productTitle.length <= 150 ? 85 : productTitle && productTitle.length >= 35 ? 74 : 58;
  const keywordCoverage = Math.min(92, 52 + currentBullets.length * 9);
  const imageQuality = Math.min(95, Math.round((listingImagesCount / 7) * 95));
  const featureClarity = Math.min(90, 45 + currentBullets.length * 10);
  const topComplaintTopics = complaints.slice(0, 3).map((c) => c.topic);
  const addressedCount = topComplaintTopics.filter((topic) =>
    currentBullets.some((b) => b.toLowerCase().includes(topic.split(' ')[0].toLowerCase()))
  ).length;
  const concernsAddressed = Math.min(92, 42 + addressedCount * 18);

  const currentScore = Math.round(
    titleQuality * 0.22 +
    keywordCoverage * 0.20 +
    imageQuality * 0.20 +
    featureClarity * 0.18 +
    concernsAddressed * 0.20
  );

  const topGapNames = featureGaps.slice(0, 2).map((g) => g.feature);
  const optimizedTitle = productTitle
    ? `${productTitle.replace(/\s*\(.*?\)\s*$/, '')} — ${topGapNames[0] ? topGapNames[0].split('+')[0].trim() : 'Reinforced Pro Edition'} (${marketplace} Ready)`
    : `Optimized ${marketplace} Product Title`;

  const suggestedBullets = [
    `REINFORCED QUALITY & DURABILITY: Engineered to solve ${topComplaintTopics[0] || 'durability'} complaints reported in customer reviews (only include if verified on your product).`,
    `CONSISTENT DAILY PERFORMANCE: Built to address ${topComplaintTopics[1] || 'performance'} expectations across office, travel, and home use.`,
    ...(topGapNames.length > 0
      ? [`KEY DIFFERENTIATOR — ${topGapNames[0].toUpperCase()}: Highlights the exact feature gap customers look for in competitor listings.`]
      : []),
    `CARE & MAINTENANCE INCLUDED: Clear usage and cleaning instructions in the box to reduce preventable returns.`,
    `1-YEAR REPLACEMENT SUPPORT: Protected packaging and responsive India warranty support.`,
  ];

  const imageRecommendations = [
    listingImagesCount < 6 ? `Upload ${7 - listingImagesCount} more gallery image(s) to reach 7-slot marketplace best practice.` : 'Maintain crisp 7-image gallery coverage.',
    complaints[0] ? `Add a macro close-up infographic explaining "${complaints[0].topic}" protection.` : 'Add a close-up material quality callout.',
    'Include product dimensions + lifestyle usage + care-instructions image.',
  ];

  const backendKeywords = [
    ...new Set(
      [
        marketplace.toLowerCase(),
        ...topComplaintTopics.flatMap((t) => t.toLowerCase().split(/\s+/)),
        ...featureGaps.flatMap((g) => g.feature.toLowerCase().split(/\s+/)),
      ].filter((w) => w.length > 3 && w !== 'with' && w !== 'from')
    ),
  ].slice(0, 14);

  const avgRating = reviews.length
    ? Number((reviews.reduce((sum, r) => sum + (r.rating || 3), 0) / reviews.length).toFixed(2))
    : 0;

  const totalRev = Math.max(1, reviews.length);

  return {
    engine: 'SellerSphere NLP Aspect Engine',
    reviewCount: reviews.length,
    avgRating,
    overallSentimentScore: reviews.length
      ? Math.max(0, Math.min(100, Math.round(55 + (totalSentiment / reviews.length) * 12)))
      : 50,
    sentimentBreakdown: {
      positivePct: Math.round((sentimentCounts.Positive / totalRev) * 100),
      negativePct: Math.round((sentimentCounts.Negative / totalRev) * 100),
      neutralPct: Math.round((sentimentCounts.Neutral / totalRev) * 100),
      mixedPct: Math.round((sentimentCounts.Mixed / totalRev) * 100),
      counts: sentimentCounts,
    },
    emotionalTones: Object.entries(toneCounts)
      .filter(([, count]) => count > 0)
      .map(([tone, count]) => ({ tone, count, pct: Math.round((count / totalRev) * 100) }))
      .sort((a, b) => b.count - a.count),
    aiSummary: {
      whatCustomersLove: loves.length ? loves : ['Attractive design and solid core utility'],
      whatCustomersDislike: dislikes.length ? dislikes : ['Minor durability and packaging concerns'],
      recommendedImprovements: featureGaps.slice(0, 3).map((g) => g.feature),
    },
    complaints,
    featureGaps,
    featureSentiment,
    listingAudit: {
      currentScore,
      projectedScore: Math.min(96, currentScore + 16),
      subScores: {
        titleQuality,
        keywordCoverage,
        imageQuality,
        featureClarity,
        concernsAddressed,
      },
      optimizedTitle,
      suggestedBullets,
      suggestedDescription: `Designed for everyday reliability on ${marketplace}, this listing addresses the top customer concerns (${topComplaintTopics.join(', ') || 'quality & usability'}) with clear specifications, care instructions, and verified durability.`,
      backendKeywords,
      imageRecommendations,
      recommendations: [
        complaints[0]
          ? `Add a clear image & bullet explaining how your product prevents "${complaints[0].topic}" (${complaints[0].frequency} complaints detected).`
          : 'Add lifestyle + dimension infographic images in slot 2 and 3.',
        featureGaps[0]
          ? `Highlight "${featureGaps[0].feature}" in your title & gallery callout (only if the product genuinely includes it).`
          : 'Include a comparison chart in A+ content.',
        `Add a "What's in the Box" & care-instructions image to reduce avoidable returns.`,
      ],
    },
  };
}

export async function analyzeReviewsAndListing(params) {
  const deterministic = analyzeReviewsDeterministic(params);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !params.useGemini) {
    return deterministic;
  }

  try {
    const prompt = `You are an Amazon/Flipkart e-commerce listing strategist. Given this product "${params.productTitle}" on ${params.marketplace} and ${params.reviews.length} reviews, refine the optimized title and top 3 actionable listing recommendations in JSON with keys: optimizedTitle, recommendations (array of 3 strings). Do not invent product features. Reviews sample: ${JSON.stringify(params.reviews.slice(0, 8))}`;
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!resp.ok) return deterministic;
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return deterministic;
    const parsed = JSON.parse(text);
    return {
      ...deterministic,
      engine: 'Gemini 2.5 Flash + SellerSphere Aspect NLP',
      listingAudit: {
        ...deterministic.listingAudit,
        optimizedTitle: parsed.optimizedTitle || deterministic.listingAudit.optimizedTitle,
        recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length
          ? parsed.recommendations
          : deterministic.listingAudit.recommendations,
      },
    };
  } catch {
    return deterministic;
  }
}
