export interface FluidPreset {
  id: string;
  name: string;
  temperatureC: number;
  density: number; // kg/m^3
  dynamicViscosity: number; // Pa·s
  kinematicViscosity: number; // m^2/s
  vaporPressurePa: number; // Pa
  category: 'liquide' | 'gaz';
  notes: string;
}

export const FLUID_PRESETS: FluidPreset[] = [
  {
    id: 'water_20',
    name: 'Eau pure (20 °C)',
    temperatureC: 20,
    density: 998.2,
    dynamicViscosity: 1.002e-3,
    kinematicViscosity: 1.004e-6,
    vaporPressurePa: 2339,
    category: 'liquide',
    notes: 'Fluide newtonien de référence à pression atmosphérique standard (101,325 kPa).',
  },
  {
    id: 'water_10',
    name: 'Eau pure (10 °C)',
    temperatureC: 10,
    density: 999.7,
    dynamicViscosity: 1.307e-3,
    kinematicViscosity: 1.307e-6,
    vaporPressurePa: 1228,
    category: 'liquide',
    notes: 'Eau froide ; viscosité sensiblement plus élevée qu’à 20 °C.',
  },
  {
    id: 'water_50',
    name: 'Eau pure (50 °C)',
    temperatureC: 50,
    density: 988.0,
    dynamicViscosity: 5.47e-4,
    kinematicViscosity: 5.54e-7,
    vaporPressurePa: 12350,
    category: 'liquide',
    notes: 'Eau tiède ; baisse notable de la viscosité favorisant un nombre de Reynolds plus élevé.',
  },
  {
    id: 'water_80',
    name: 'Eau pure (80 °C)',
    temperatureC: 80,
    density: 971.8,
    dynamicViscosity: 3.54e-4,
    kinematicViscosity: 3.64e-7,
    vaporPressurePa: 47390,
    category: 'liquide',
    notes: 'Eau chaude ; pression de vapeur élevée (attention au risque de cavitation).',
  },
  {
    id: 'air_20',
    name: 'Air sec (20 °C, 1 atm)',
    temperatureC: 20,
    density: 1.204,
    dynamicViscosity: 1.825e-5,
    kinematicViscosity: 1.516e-5,
    vaporPressurePa: 0,
    category: 'gaz',
    notes: 'Hypothèse incompressible acceptable tant que le nombre de Mach reste inférieur à 0,3 (v < 100 m/s).',
  },
  {
    id: 'glycerin_20',
    name: 'Glycérine (20 °C)',
    temperatureC: 20,
    density: 1261,
    dynamicViscosity: 1.41,
    kinematicViscosity: 1.118e-3,
    vaporPressurePa: 0.01,
    category: 'liquide',
    notes: 'Fluide très visqueux, typique des essais en régime laminaire.',
  },
  {
    id: 'oil_sae30',
    name: 'Huile moteur SAE 30 (20 °C)',
    temperatureC: 20,
    density: 891,
    dynamicViscosity: 0.29,
    kinematicViscosity: 3.25e-4,
    vaporPressurePa: 10,
    category: 'liquide',
    notes: 'Huile minérale newtonienne à viscosité modérée à élevée.',
  },
  {
    id: 'ethanol_20',
    name: 'Éthanol (20 °C)',
    temperatureC: 20,
    density: 789,
    dynamicViscosity: 1.2e-3,
    kinematicViscosity: 1.52e-6,
    vaporPressurePa: 5950,
    category: 'liquide',
    notes: 'Solvant organique newtonien à faible masse volumique.',
  },
  {
    id: 'mercury_20',
    name: 'Mercure (20 °C)',
    temperatureC: 20,
    density: 13546,
    dynamicViscosity: 1.55e-3,
    kinematicViscosity: 1.14e-7,
    vaporPressurePa: 0.16,
    category: 'liquide',
    notes: 'Métal liquide utilisé historiquement dans les manomètres différentiels.',
  },
];

export interface RoughnessPreset {
  id: string;
  material: string;
  roughnessMeters: number;
  notes: string;
}

export const ROUGHNESS_PRESETS: RoughnessPreset[] = [
  { id: 'smooth', material: 'Verre, cuivre étiré, PVC lisse', roughnessMeters: 1.5e-6, notes: 'Conduite hydrauliquement lisse.' },
  { id: 'steel_new', material: 'Acier commercial neuf', roughnessMeters: 4.5e-5, notes: 'Valeur classique pour canalisations industrielles neuves.' },
  { id: 'galvanized', material: 'Acier galvanisé', roughnessMeters: 1.5e-4, notes: 'Rugosité intermédiaire.' },
  { id: 'cast_iron', material: 'Fonte neuve', roughnessMeters: 2.6e-4, notes: 'Conduites de distribution hydraulique.' },
  { id: 'concrete_smooth', material: 'Béton lisse', roughnessMeters: 3.0e-4, notes: 'Ouvrages hydrauliques moulés.' },
  { id: 'steel_corroded', material: 'Acier corrodé / ancien', roughnessMeters: 1.0e-3, notes: 'Conduite vieillie présentant des dépôts internes.' },
];
