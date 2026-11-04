export const BUNDLE_TIERS = [
  {
    id: 'duo',
    minJerseys: 2,
    discount: 100,
    badge: 'DUO COMBO',
    title: 'Duo Kit Pack (2 Jerseys)',
    tagline: 'Buy 2 Jerseys → Get ₹100 OFF',
    description: 'Equip any 2 jerseys in your cart and save ₹100 on your checkout total.',
    savingsLabel: 'Save ₹100',
  },
  {
    id: 'trio',
    minJerseys: 3,
    discount: 200,
    badge: 'TRIO SQUAD',
    title: 'Trio Squad Pack (3 Jerseys)',
    tagline: 'Buy 3 Jerseys → Get ₹200 OFF',
    description: 'Grab 3 jerseys for yourself or squad and save ₹200 instantly.',
    savingsLabel: 'Save ₹200',
  },
  {
    id: 'squad',
    minJerseys: 4,
    discount: 300,
    badge: 'TEAM PACK',
    title: 'Team Pack (4+ Jerseys)',
    tagline: 'Buy 4+ Jerseys → Get ₹300 OFF',
    description: 'Order 4 or more jerseys and get ₹300 off your entire order.',
    savingsLabel: 'Save ₹300',
  },
];

export const calculateBundleDiscount = (totalJerseys = 0) => {
  const count = Math.max(0, Number(totalJerseys) || 0);

  if (count >= 4) {
    return {
      discount: 300,
      tier: BUNDLE_TIERS[2],
      tierName: 'Team Pack (4+ Kits)',
      nextTier: null,
      neededForNext: 0,
      progress: 100,
    };
  } else if (count === 3) {
    return {
      discount: 200,
      tier: BUNDLE_TIERS[1],
      tierName: 'Trio Squad Pack (3 Kits)',
      nextTier: BUNDLE_TIERS[2],
      neededForNext: 1,
      progress: 75,
    };
  } else if (count === 2) {
    return {
      discount: 100,
      tier: BUNDLE_TIERS[0],
      tierName: 'Duo Kit Pack (2 Kits)',
      nextTier: BUNDLE_TIERS[1],
      neededForNext: 1,
      progress: 50,
    };
  } else if (count === 1) {
    return {
      discount: 0,
      tier: null,
      tierName: '',
      nextTier: BUNDLE_TIERS[0],
      neededForNext: 1,
      progress: 25,
    };
  }

  return {
    discount: 0,
    tier: null,
    tierName: '',
    nextTier: BUNDLE_TIERS[0],
    neededForNext: 2,
    progress: 0,
  };
};
