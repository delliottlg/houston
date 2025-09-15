module.exports = {
  houston: {
    center: { lat: 29.7604, lng: -95.3698 },
    coastalDistance: 50,
    galvestonDistance: 60,
    hurricaneZones: [
      'Houston', 'Galveston', 'Pearland', 'League City', 'Texas City',
      'Baytown', 'Pasadena', 'Clear Lake', 'Webster', 'Friendswood',
      'Kemah', 'Seabrook', 'La Porte', 'Deer Park', 'Dickinson'
    ]
  },

  targetBusinessTypes: [
    { type: 'glass_suppliers', keywords: ['glass supplier', 'glass company', 'glass distributor', 'glazier'] },
    { type: 'contractors', keywords: ['general contractor', 'construction company', 'commercial contractor'] },
    { type: 'developers', keywords: ['real estate developer', 'property developer', 'home builder'] },
    { type: 'architects', keywords: ['architect', 'architectural firm', 'design firm'] },
    { type: 'window_installers', keywords: ['window installer', 'window replacement', 'fenestration'] },
    { type: 'insurance_adjusters', keywords: ['insurance adjuster', 'public adjuster', 'claims adjuster'] },
    { type: 'building_inspectors', keywords: ['building inspector', 'code inspector', 'permit office'] },
    { type: 'property_managers', keywords: ['property management', 'facility management', 'building management'] },
    { type: 'roofing_contractors', keywords: ['roofing contractor', 'roof repair', 'storm damage repair'] },
    { type: 'restoration_companies', keywords: ['restoration company', 'storm restoration', 'disaster recovery'] }
  ],

  highValueSectors: [
    { sector: 'hotels', keywords: ['hotel construction', 'hospitality development'], minValue: 1000000 },
    { sector: 'hospitals', keywords: ['hospital expansion', 'medical facility'], minValue: 5000000 },
    { sector: 'schools', keywords: ['school construction', 'educational facility'], minValue: 2000000 },
    { sector: 'office_buildings', keywords: ['office tower', 'commercial building'], minValue: 3000000 },
    { sector: 'high_rise_residential', keywords: ['condo tower', 'apartment complex'], minValue: 2000000 },
    { sector: 'retail_centers', keywords: ['shopping center', 'retail development'], minValue: 1500000 },
    { sector: 'government_buildings', keywords: ['municipal building', 'courthouse'], minValue: 2000000 }
  ],

  complianceTriggers: [
    'new construction permit',
    'renovation permit over $500k',
    'storm damage claim',
    'hurricane damage',
    'window replacement project',
    'facade renovation',
    'building code violation',
    'insurance requirement',
    'FEMA compliance',
    'windstorm certification'
  ],

  emailPersonalization: {
    urgencyFactors: [
      'Hurricane season approaching (June-November)',
      'New Texas Windstorm Insurance Association requirements',
      'Updated Houston building codes as of 2024',
      'Insurance premium reductions with certified glass',
      'FEMA grant eligibility with proper certification'
    ],
    painPoints: [
      'Project delays from non-compliant materials',
      'Failed inspections costing time and money',
      'Insurance claim denials',
      'Liability exposure from inadequate protection',
      'Competitive disadvantage without certification knowledge'
    ]
  },

  leadScoring: {
    high: {
      criteria: ['coastal proximity < 10 miles', 'project value > $1M', 'new construction', 'recent storm damage'],
      score: 90
    },
    medium: {
      criteria: ['coastal proximity < 30 miles', 'project value > $500k', 'renovation permit', 'commercial property'],
      score: 60
    },
    low: {
      criteria: ['coastal proximity < 50 miles', 'any construction activity', 'residential property'],
      score: 30
    }
  }
};