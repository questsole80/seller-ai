// Realistic seed data for SellerSphere AI (Amazon & Flipkart Seller Intelligence)

function generateSalesSeries(baseDaily, trendPerDay, seedOffset, stockoutDays = []) {
  const series = [];
  const today = new Date('2026-11-26T00:00:00Z');
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const dayOfWeek = d.getUTCDay();
    const seasonalMultipliers = [1.18, 0.92, 0.88, 0.95, 1.02, 1.12, 1.24];
    const seasonal = seasonalMultipliers[dayOfWeek];
    const wave = Math.sin((90 - i + seedOffset) * 0.35) * 0.08;
    const promoSpike = (i === 42 || i === 41 || i === 15 || i === 14) ? 1.42 : 1.0;
    const raw = (baseDaily + (90 - i) * trendPerDay) * seasonal * (1 + wave) * promoSpike;
    const isStockout = stockoutDays.includes(i);
    const units = isStockout ? 0 : Math.max(1, Math.round(raw));
    series.push({
      date: d.toISOString().slice(0, 10),
      units,
      inStock: !isStockout,
    });
  }
  return series;
}

function generatePriceSeries(startPrice, drops, seedOffset) {
  const series = [];
  const today = new Date('2026-11-26T00:00:00Z');
  let current = startPrice;
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    if (drops[i] !== undefined) {
      current = drops[i];
    } else if (i % 7 === (seedOffset % 7) && i > 5) {
      current = Math.round(current * (1 + ((i % 2 === 0 ? 1 : -1) * 0.01)));
    }
    series.push({ date: dateStr, price: current });
  }
  return series;
}

export const SEED_PRODUCTS = [
  {
    id: 'sku-steel-bottle',
    sku: 'SB-100',
    title: 'ThermoCore 1L Stainless Steel Water Bottle (Double-Wall Insulated, Office & Gym)',
    marketplace: 'Amazon',
    alsoOn: ['Flipkart'],
    asinOrFsn: 'B0C7M4FLSK',
    category: 'Home & Kitchen',
    yourPrice: 549,
    costPrice: 210,
    marketplaceFee: 78,
    shippingFee: 42,
    packagingCost: 14,
    adSpendPerUnit: 32,
    returnRatePct: 5.4,
    currency: 'INR',
    currentStock: 165,
    reservedStock: 18,
    incomingPoQty: 0,
    leadTimeDays: 15,
    moq: 100,
    serviceLevel: 0.95,
    listingImagesCount: 4,
    listingBullets: [
      '304 Food-Grade Double Wall Vacuum Stainless Steel',
      'Keeps Drinks Ice Cold 24 Hours & Piping Hot 18 Hours',
      'Reusable Bottle for Office, Travel and Gym',
    ],
    listingVersions: [
      {
        version: 'v1.0 (Original)',
        date: '2026-10-05',
        title: 'ThermoCore 1L Stainless Steel Water Bottle',
        conversionRate: 3.1,
        status: 'Archived',
      },
      {
        version: 'v1.1 (Current)',
        date: '2026-11-02',
        title: 'ThermoCore 1L Stainless Steel Water Bottle (Double-Wall Insulated, Office & Gym)',
        conversionRate: 3.6,
        status: 'Published',
      },
    ],
    salesHistory: generateSalesSeries(24, -0.09, 11, [24, 23]),
    competitors: [
      {
        id: 'comp-milton-1',
        name: 'Competitor A (Milton Thermosteel)',
        marketplace: 'Amazon',
        rating: 4.4,
        reviewCount: 41200,
        mainWeakness: 'Expensive',
        listingScore: 85,
        priceHistory: generatePriceSeries(599, { 14: 549, 6: 499, 1: 499 }, 6),
      },
      {
        id: 'comp-cello-1',
        name: 'Competitor B (Cello Swift 1L)',
        marketplace: 'Flipkart',
        rating: 4.2,
        reviewCount: 16800,
        mainWeakness: 'Poor insulation',
        listingScore: 82,
        priceHistory: generatePriceSeries(529, { 10: 499, 3: 449, 1: 449 }, 2),
      },
      {
        id: 'comp-solimo-1',
        name: 'Competitor C (Solimo Insulated)',
        marketplace: 'Amazon',
        rating: 4.5,
        reviewCount: 12400,
        mainWeakness: 'Heavy weight',
        listingScore: 84,
        priceHistory: generatePriceSeries(579, { 8: 559 }, 4),
      },
    ],
    reviews: [
      { id: 'sb1', source: 'ThermoCore (Yours)', rating: 2, date: '2026-11-24', verified: true, title: 'Lid leaks inside backpack', text: 'Attractive design and good insulation, but the lid leaks after a few days when kept horizontal in a bag.' },
      { id: 'sb2', source: 'ThermoCore (Yours)', rating: 2, date: '2026-11-21', verified: true, title: 'Cap became loose after repeated use', text: 'Lightweight and portable, steel material feels premium, but the closing mechanism stopped working tightly.' },
      { id: 'sb3', source: 'ThermoCore (Yours)', rating: 5, date: '2026-11-19', verified: true, title: 'Great design and keeps water ice cold', text: 'Sleek matte design, keeps water cold for 20+ hours during gym and office commute.' },
      { id: 'sb4', source: 'ThermoCore (Yours)', rating: 3, date: '2026-11-16', verified: true, title: 'Difficult to clean inner cap', text: 'Good material and insulation, however the inner cap ring is hard to clean and needs a removable silicone seal.' },
      { id: 'sb5', source: 'Competitor A (Milton Thermosteel)', rating: 3, date: '2026-11-18', verified: true, title: 'Good lid but expensive', text: 'Zero leakage and strong lid quality, though slightly expensive compared to alternatives.' },
      { id: 'sb6', source: 'Competitor B (Cello Swift 1L)', rating: 2, date: '2026-11-15', verified: true, title: 'Poor insulation after 4 hours', text: 'Affordable price at 449, but water turns lukewarm within 4 hours.' },
      { id: 'sb7', source: 'Competitor C (Solimo Insulated)', rating: 4, date: '2026-11-12', verified: true, title: 'Solid build but heavy weight', text: 'Very durable and leakproof, but feels too heavy for daily travel.' },
    ],
  },
  {
    id: 'sku-anc-earbuds',
    sku: 'SP-ANC-402',
    title: 'SonicPulse Pro ANC Wireless Earbuds (45h Playtime, Quad Mic ENC)',
    marketplace: 'Amazon',
    alsoOn: ['Flipkart'],
    asinOrFsn: 'B0D8X9K2LM',
    category: 'Audio & Wearables',
    yourPrice: 1799,
    costPrice: 890,
    marketplaceFee: 215,
    shippingFee: 55,
    packagingCost: 22,
    adSpendPerUnit: 85,
    returnRatePct: 4.1,
    currency: 'INR',
    currentStock: 210,
    reservedStock: 12,
    incomingPoQty: 0,
    leadTimeDays: 14,
    moq: 150,
    serviceLevel: 0.95,
    listingImagesCount: 6,
    listingBullets: [
      '45 Hours Total Playtime with Fast USB-C Charging',
      'Active Noise Cancellation up to 32dB for Clear Calls',
      'Bluetooth 5.3 Instant Pairing with 13mm Dynamic Drivers',
      'IPX5 Sweat & Splash Resistant for Workouts',
    ],
    listingVersions: [
      {
        version: 'v1.0 (Current)',
        date: '2026-10-18',
        title: 'SonicPulse Pro ANC Wireless Earbuds (45h Playtime, Quad Mic ENC)',
        conversionRate: 4.3,
        status: 'Published',
      },
    ],
    salesHistory: generateSalesSeries(26, 0.14, 2),
    competitors: [
      {
        id: 'comp-boat-1',
        name: 'boAt Airdopes 141 ANC',
        marketplace: 'Amazon',
        rating: 4.1,
        reviewCount: 18420,
        mainWeakness: 'Loose case hinge',
        listingScore: 81,
        priceHistory: generatePriceSeries(1899, { 12: 1799, 3: 1599, 1: 1499 }, 1),
      },
      {
        id: 'comp-noise-1',
        name: 'Noise Buds VS104 Pro',
        marketplace: 'Flipkart',
        rating: 4.2,
        reviewCount: 9310,
        mainWeakness: 'Bluetooth drops',
        listingScore: 79,
        priceHistory: generatePriceSeries(1749, { 10: 1699, 2: 1649 }, 3),
      },
      {
        id: 'comp-realme-1',
        name: 'realme Buds T300',
        marketplace: 'Amazon',
        rating: 4.3,
        reviewCount: 12150,
        mainWeakness: 'Scratches easily',
        listingScore: 86,
        priceHistory: generatePriceSeries(2199, { 14: 1999, 4: 1899 }, 5),
      },
    ],
    reviews: [
      { id: 'r1', source: 'boAt Airdopes 141 ANC', rating: 2, date: '2026-11-22', verified: true, title: 'Charging case hinge feels loose', text: 'Sound quality is decent, but the charging case lid wobbles and battery drains. Also no multipoint pairing.' },
      { id: 'r2', source: 'boAt Airdopes 141 ANC', rating: 1, date: '2026-11-20', verified: true, title: 'Right earbud stopped charging', text: 'After 10 days right earbud stopped charging. Packaging box was crushed on delivery.' },
      { id: 'r3', source: 'Noise Buds VS104 Pro', rating: 3, date: '2026-11-19', verified: true, title: 'Good battery but ear tips hurt', text: 'Battery backup is amazing and price is great value for money. However ear tips are too hard and hurt.' },
      { id: 'r4', source: 'boAt Airdopes 141 ANC', rating: 2, date: '2026-11-18', verified: true, title: 'Mic useless in traffic', text: 'ANC is average and call mic picks up wind noise. Wish it had dual-device multipoint connection.' },
      { id: 'r5', source: 'realme Buds T300', rating: 5, date: '2026-11-17', verified: true, title: 'Great sound and snug fit', text: 'Very comfortable fit, crisp vocals and strong bass.' },
      { id: 'r6', source: 'SonicPulse Pro (Yours)', rating: 5, date: '2026-11-24', verified: true, title: 'Clear mic and solid build', text: 'Build quality and hinge are sturdy, sound is balanced and battery easily lasts 4 days.' },
    ],
  },
  {
    id: 'sku-laptop-stand',
    sku: 'SP-ERG-118',
    title: 'AeroLift Aluminum Ergonomic Laptop Stand (6-Angle Adjustable, Foldable)',
    marketplace: 'Flipkart',
    alsoOn: ['Amazon'],
    asinOrFsn: 'ACCF9821LAPTOP',
    category: 'Office & Accessories',
    yourPrice: 799,
    costPrice: 310,
    marketplaceFee: 96,
    shippingFee: 45,
    packagingCost: 15,
    adSpendPerUnit: 40,
    returnRatePct: 2.9,
    currency: 'INR',
    currentStock: 480,
    reservedStock: 10,
    incomingPoQty: 0,
    leadTimeDays: 10,
    moq: 100,
    serviceLevel: 0.95,
    listingImagesCount: 5,
    listingBullets: [
      'Aircraft-Grade Aluminum Alloy Supports up to 5kg',
      '6 Adjustable Height Angles for Neck & Posture Relief',
      'Foldable Portable Design with Velvet Carry Pouch',
    ],
    listingVersions: [
      {
        version: 'v1.0 (Current)',
        date: '2026-10-10',
        title: 'AeroLift Aluminum Ergonomic Laptop Stand (6-Angle Adjustable, Foldable)',
        conversionRate: 4.8,
        status: 'Published',
      },
    ],
    salesHistory: generateSalesSeries(19, 0.08, 7),
    competitors: [
      {
        id: 'comp-portronics-1',
        name: 'Portronics My Buddy K',
        marketplace: 'Flipkart',
        rating: 4.3,
        reviewCount: 14200,
        mainWeakness: 'Rubber pads peel',
        listingScore: 80,
        priceHistory: generatePriceSeries(699, { 15: 649, 2: 549 }, 2),
      },
      {
        id: 'comp-dyazo-1',
        name: 'Dyazo Aluminum Stand',
        marketplace: 'Amazon',
        rating: 4.2,
        reviewCount: 22100,
        mainWeakness: 'Sharp front lip',
        listingScore: 76,
        priceHistory: generatePriceSeries(599, { 8: 579 }, 4),
      },
    ],
    reviews: [
      { id: 'l1', source: 'Portronics My Buddy K', rating: 2, date: '2026-11-23', verified: true, title: 'Rubber pads peel off quickly', text: 'The silicone rubber grip pads came off in 3 weeks and now my laptop slides. Hinge also wobbles.' },
      { id: 'l2', source: 'Dyazo Aluminum Stand', rating: 3, date: '2026-11-20', verified: true, title: 'Sharp edges scratch MacBook', text: 'Sturdy aluminum build and good value for money, but front lip edges are sharp.' },
      { id: 'l3', source: 'Portronics My Buddy K', rating: 2, date: '2026-11-18', verified: true, title: 'Wobbles with 15.6 inch laptop', text: 'Cannot hold heavy 15.6 inch laptop without shaking while typing. Needs a locking latch.' },
      { id: 'l4', source: 'AeroLift (Yours)', rating: 5, date: '2026-11-19', verified: true, title: 'Solid grip, wish it had 360 swivel', text: 'Very sturdy and smooth rounded edges. Would love a 360 rotating base option.' },
    ],
  },
  {
    id: 'sku-desk-lamp',
    sku: 'SP-LIT-209',
    title: 'LumiArc Rechargeable LED Study & Desk Lamp (3 Color Modes, Touch Dimmer)',
    marketplace: 'Flipkart',
    alsoOn: ['Amazon'],
    asinOrFsn: 'TLMP8832LUMI',
    category: 'Home & Lighting',
    yourPrice: 1299,
    costPrice: 560,
    marketplaceFee: 155,
    shippingFee: 52,
    packagingCost: 20,
    adSpendPerUnit: 65,
    returnRatePct: 3.6,
    currency: 'INR',
    currentStock: 620,
    reservedStock: 8,
    incomingPoQty: 0,
    leadTimeDays: 12,
    moq: 100,
    serviceLevel: 0.95,
    listingImagesCount: 5,
    listingBullets: [
      'Eye-Care Flicker-Free LED with 3 Color Temperatures',
      'Stepless Touch Dimming & Flexible Gooseneck Arm',
      'Built-in 2000mAh Rechargeable Battery with USB-C',
    ],
    listingVersions: [
      {
        version: 'v1.0 (Current)',
        date: '2026-09-28',
        title: 'LumiArc Rechargeable LED Study & Desk Lamp (3 Color Modes, Touch Dimmer)',
        conversionRate: 3.9,
        status: 'Published',
      },
    ],
    salesHistory: generateSalesSeries(14, -0.04, 15),
    competitors: [
      {
        id: 'comp-wipro-1',
        name: 'Wipro Garnet 6W LED Lamp',
        marketplace: 'Amazon',
        rating: 4.3,
        reviewCount: 8900,
        mainWeakness: 'Short battery backup',
        listingScore: 82,
        priceHistory: generatePriceSeries(1349, { 10: 1299, 5: 1249 }, 3),
      },
      {
        id: 'comp-philips-1',
        name: 'Philips Air 5W Desk Light',
        marketplace: 'Flipkart',
        rating: 4.4,
        reviewCount: 11200,
        mainWeakness: 'Over-sensitive touch',
        listingScore: 84,
        priceHistory: generatePriceSeries(1499, { 3: 1199 }, 1),
      },
    ],
    reviews: [
      { id: 'd1', source: 'Wipro Garnet 6W LED Lamp', rating: 2, date: '2026-11-23', verified: true, title: 'Battery lasts only 2 hours on high', text: 'Brightness is good on AC power, but on battery it dies in 2 hours. Charging cable is very short.' },
      { id: 'd2', source: 'Philips Air 5W Desk Light', rating: 3, date: '2026-11-19', verified: true, title: 'Touch button too sensitive', text: 'Great eye comfort, but touch sensor turns on accidentally and lacks a memory function.' },
      { id: 'd3', source: 'Wipro Garnet 6W LED Lamp', rating: 2, date: '2026-11-16', verified: true, title: 'Base is too light, tips over', text: 'Lamp head is heavy so lightweight plastic base tips forward when angled.' },
      { id: 'd4', source: 'Philips Air 5W Desk Light', rating: 5, date: '2026-11-12', verified: true, title: 'No flicker, great for reading', text: 'Zero eye strain during late night study sessions.' },
    ],
  },
];

export const DEFAULT_ALERT_RULES = {
  priceDropThresholdPct: 5,
  undercutAlertEnabled: true,
  minMarginPct: 18,
};
