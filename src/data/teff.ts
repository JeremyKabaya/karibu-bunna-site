// Teff nutrition, per 100 g of uncooked teff grain.
// Source: USDA FoodData Central, "Teff, uncooked" (SR Legacy), as listed by MyFoodData.
// Cross-checked against Matvaretabellen (Norwegian Food Composition Table), teff flour.
// % Daily Value uses the adult Daily Values from US food labels (FDA, 2016 rule).
export interface Nutrient {
  sym: string;
  name: string;
  amount: string;
  dv: number; // percent of Daily Value per 100 g
  role: string;
  color: string;
}

export const nutrients: Nutrient[] = [
  { sym: 'Mn', name: 'Manganese', amount: '9.2 mg', dv: 402, role: 'Helps the enzymes that build bone and turn food into energy.', color: '#6B2147' },
  { sym: 'Cu', name: 'Copper', amount: '0.8 mg', dv: 90, role: 'Helps your body use iron and make red blood cells.', color: '#B8470F' },
  { sym: 'Mg', name: 'Magnesium', amount: '184 mg', dv: 44, role: 'For muscles, nerves and steady energy.', color: '#1E5C54' },
  { sym: 'Fe', name: 'Iron', amount: '7.6 mg', dv: 42, role: 'Part of haemoglobin, which carries oxygen in the blood.', color: '#A3242B' },
  { sym: 'P', name: 'Phosphorus', amount: '429 mg', dv: 34, role: 'Works with calcium to build bones and teeth.', color: '#8F5A0B' },
  { sym: 'Zn', name: 'Zinc', amount: '3.6 mg', dv: 33, role: 'Supports the immune system and wound healing.', color: '#2F3063' },
  { sym: 'Ca', name: 'Calcium', amount: '180 mg', dv: 14, role: 'For bones and teeth. Far more than wheat or rice.', color: '#4A0F2E' },
  { sym: 'Fb', name: 'Fibre', amount: '8 g', dv: 29, role: 'For digestion and slow, steady energy.', color: '#14402F' },
];

export const table = [
  ['Energy', '367 kcal', '—'],
  ['Protein', '13.3 g', '27%'],
  ['Carbohydrate', '73.1 g', '27%'],
  ['Fibre', '8.0 g', '29%'],
  ['Fat', '2.4 g', '3%'],
  ['Manganese', '9.24 mg', '402%'],
  ['Copper', '0.81 mg', '90%'],
  ['Magnesium', '184 mg', '44%'],
  ['Iron', '7.63 mg', '42%'],
  ['Phosphorus', '429 mg', '34%'],
  ['Zinc', '3.63 mg', '33%'],
  ['Thiamin (B1)', '0.39 mg', '33%'],
  ['Vitamin B6', '0.48 mg', '28%'],
  ['Calcium', '180 mg', '14%'],
  ['Potassium', '427 mg', '9%'],
];

export const sources = [
  { label: 'USDA FoodData Central: Teff, uncooked (via MyFoodData)', href: 'https://tools.myfooddata.com/nutrition-facts/169747/wt1' },
  { label: 'Matvaretabellen (Norwegian Food Composition Table): teff flour', href: 'https://www.matvaretabellen.no/en/teff-flour/' },
  { label: 'Study of phytic acid and iron in traditional teff injera fermentation (PubMed 29052470)', href: 'https://pubmed.ncbi.nlm.nih.gov/29052470/' },
];
