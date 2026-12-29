export const BEADS_PER_MALA = 108;

export const PRESET_GOALS = [
  { label: '1 Mala', malas: 1, reps: 108, note: 'Steady daily anchor' },
  { label: '3 Malas', malas: 3, reps: 324, note: 'Focused daily practice' },
  { label: '6 Malas', malas: 6, reps: 648, note: 'Balanced commitment' },
  { label: '12 Malas', malas: 12, reps: 1296, note: 'Deepened discipline' },
  { label: '16 Malas', malas: 16, reps: 1728, note: 'Traditional full vow' },
  { label: '18 Malas', malas: 18, reps: 1944, note: 'Extended sadhana' },
];

export const MANTRAS = [
  {
    id: 'radhe-naam',
    name: 'Radhe Naam (Radhe Radhe)',
    script: 'राधे राधे',
    meaning: 'Sacred remembrance of divine love and grace',
  },
  {
    id: 'om-namah-shivaya',
    name: 'Om Namah Shivaya',
    script: 'ॐ नमः शिवाय',
    meaning: 'I bow to the auspicious inner self',
  },
  {
    id: 'hare-krishna',
    name: 'Hare Krishna Maha Mantra',
    script: 'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे',
    meaning: 'Call to devotion, grace, and inner peace',
  },
  {
    id: 'om-mani-padme-hum',
    name: 'Om Mani Padme Hum',
    script: 'ॐ मणि पद्मे हूँ',
    meaning: 'The jewel of compassion rests in the lotus',
  },
  {
    id: 'gayatri',
    name: 'Gayatri Mantra',
    script: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यम्',
    meaning: 'Meditation on sacred radiant wisdom',
  },
  {
    id: 'so-ham',
    name: 'So Ham',
    script: 'सोऽहम्',
    meaning: 'Breath meditation — I am that',
  },
  {
    id: 'om',
    name: 'Om (Pranava)',
    script: 'ॐ',
    meaning: 'Primordial stillness and resonance',
  },
  {
    id: 'custom',
    name: 'Custom Mantra',
    script: '',
    meaning: 'Your personal sacred repetition',
  },
];

export const ANALYTICS_FILTERS = [
  { id: '7d', label: '7 Days', days: 7 },
  { id: '30d', label: '30 Days', days: 30 },
  { id: '90d', label: '90 Days', days: 90 },
  { id: '6m', label: '6 Months', days: 180 },
  { id: '1y', label: '1 Year', days: 365 },
  { id: 'all', label: 'All Time', days: null },
];
