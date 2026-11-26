export type EraId =
  | 'cretaceous'
  | 'egypt'
  | 'rome'
  | 'renaissance'
  | 'industrial'
  | 'orbital';

export type CameraPreset = 'overview' | 'chronosphere' | 'artifacts';

export interface ArtifactSpec {
  id: string;
  eraId: EraId;
  accessionNumber: string;
  title: string;
  subtitle: string;
  date: string;
  material: string;
  dimensions: string;
  provenance: string;
  summary: string;
  historicalImpact: string;
  position: [number, number]; // [x, z] world coords; y is grounded dynamically
  markerHeight: number;
  cameraOffset: [number, number, number];
  lookOffset: [number, number, number];
}

export interface EraAtmosphere {
  skyZenith: string;
  skyHorizon: string;
  skyGround: string;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fogColor: string;
  fogDensity: number;
  starVisibility: number; // 0 to 1
  sunDiscSize: number;
  sunDiscColor: string;
  accentColor: string;
  particleColor: string;
  particleCount: number;
  particleMode: 'ash' | 'sand' | 'embers' | 'pollen' | 'steam' | 'stars';
  groundBaseColor: string;
  groundSecondaryColor: string;
  ambientToneHz: number;
}

export interface EraSpec {
  id: EraId;
  index: string;
  title: string;
  shortTitle: string;
  dateLabel: string;
  shortYear: string;
  location: string;
  curatorialSummary: string;
  atmosphere: EraAtmosphere;
  overviewCamera: [number, number, number];
  overviewTarget: [number, number, number];
  artifacts: ArtifactSpec[];
}

export const CHRONOSPHERE_ARTIFACT: ArtifactSpec = {
  id: 'chronosphere-core',
  eraId: 'egypt',
  accessionNumber: 'CHR.000.01',
  title: 'The Chronosphere Astrolabe',
  subtitle: 'Tri-Axial Chronometric Observatory',
  date: 'Timeless Instrument',
  material: 'Anisotropic brushed brass, blued steel, optical sapphire crystal',
  dimensions: '6.4 m × 4.8 m × 4.8 m',
  provenance: 'Central Temporal Anchor — Present in all historical strata',
  summary:
    'Inspired by ancient Ptolemaic armillary spheres and seventeenth-century marine chronometers, the Chronosphere stabilizes a localized temporal field inside three orthogonal gimbal rings driven by precision involute gear trains.',
  historicalImpact:
    'By synchronizing mechanical escapement ratios with electromagnetic containment, the observatory anchors visitors safely within shifting atmospheric epochs without disturbing the surrounding historical record.',
  position: [0, 0],
  markerHeight: 5.4,
  cameraOffset: [5.8, 3.8, 7.6],
  lookOffset: [0, 2.8, 0],
};

export const ERAS: EraSpec[] = [
  {
    id: 'cretaceous',
    index: '01',
    title: 'Late Cretaceous Dawn',
    shortTitle: 'Cretaceous',
    dateLabel: 'c. 66,000,000 BCE',
    shortYear: '66M BCE',
    location: 'Western Interior Volcanic Basin',
    curatorialSummary:
      'A humid fern-carpeted caldera at the twilight of the Mesozoic era. Steaming basalt vents warm the primeval canopy while pterosaurs ride thermal updrafts beneath an amber volcanic sky.',
    atmosphere: {
      skyZenith: '#2b1824',
      skyHorizon: '#b95c34',
      skyGround: '#241410',
      sunColor: '#ff9654',
      sunIntensity: 2.3,
      sunPosition: [-22, 16, -28],
      hemiSky: '#c76846',
      hemiGround: '#2e2218',
      hemiIntensity: 0.95,
      rimColor: '#ff5d2e',
      rimIntensity: 1.4,
      fogColor: '#7a3f2a',
      fogDensity: 0.017,
      starVisibility: 0.12,
      sunDiscSize: 0.095,
      sunDiscColor: '#ffbd7a',
      accentColor: '#f97316',
      particleColor: '#ffad5c',
      particleCount: 380,
      particleMode: 'ash',
      groundBaseColor: '#2d2820',
      groundSecondaryColor: '#3f3b22',
      ambientToneHz: 65.4,
    },
    overviewCamera: [12.5, 6.2, 14.5],
    overviewTarget: [0, 2.2, 0],
    artifacts: [
      {
        id: 'cretaceous-amber',
        eraId: 'cretaceous',
        accessionNumber: 'PAL.066.01',
        title: 'Conifer Amber Inclusion',
        subtitle: 'Fossilized Araucariaceae Resin',
        date: 'c. 68–66 Million Years Ago',
        material: 'Polymerized tree resin enclosing a Mesozoic dipteran',
        dimensions: '18.4 cm × 12.1 cm × 9.6 cm',
        provenance: 'Primeval conifer canopy, Western Interior Basin',
        summary:
          'Secreted by ancient conifers to seal bark wounds, golden resin rapidly entombed insects, pollen grains, and fern spores in an anaerobic time capsule before fossilizing into translucent amber.',
        historicalImpact:
          'Amber inclusions preserve soft cellular structures and prehistoric ecosystems in three-dimensional fidelity impossible in sedimentary rock.',
        position: [-7.2, 4.6],
        markerHeight: 2.4,
        cameraOffset: [2.8, 2.1, 3.6],
        lookOffset: [0, 1.35, 0],
      },
      {
        id: 'cretaceous-skull',
        eraId: 'cretaceous',
        accessionNumber: 'PAL.066.02',
        title: 'Theropod Cranial Fossil',
        subtitle: 'Tyrannosaurid Partial Skull Matrix',
        date: 'Maastrichtian Stage · 66 Ma',
        material: 'Permineralized bone embedded in volcanic siltstone',
        dimensions: '1.52 m × 0.88 m × 0.94 m',
        provenance: 'Hell Creek Floodplain Horizon',
        summary:
          'Deep fenestrae lightened the massive fused nasal bones of Late Cretaceous apex predators, allowing immense jaw-closing muscle attachment capable of crushing bone.',
        historicalImpact:
          'Comparative osteology of late Maastrichtian theropods revealed rapid evolutionary diversification immediately prior to the Chicxulub impact boundary.',
        position: [7.6, 3.8],
        markerHeight: 2.3,
        cameraOffset: [-2.9, 2.2, 3.9],
        lookOffset: [0, 1.1, 0],
      },
      {
        id: 'cretaceous-caldera',
        eraId: 'cretaceous',
        accessionNumber: 'GEO.066.03',
        title: 'Basalt Geode & Magma Vent',
        subtitle: 'Deccan-Period Volcanic Mineralization',
        date: 'c. 66,000,000 BCE',
        material: 'Columnar basalt, olivine crystal matrix, molten silicate fissure',
        dimensions: '2.4 m outcrop formation',
        provenance: 'Active rift terrace east of the central basin',
        summary:
          'Flood volcanism released vast plumes of sulfur aerosols and carbon dioxide, reshaping Mesozoic climates even before the end-Cretaceous bolide event.',
        historicalImpact:
          'Geochemical iridium and basalt isotopes recorded in these strata allow Earth scientists to disentangle volcanic stress from asteroid impact extinction.',
        position: [-4.4, -7.8],
        markerHeight: 2.6,
        cameraOffset: [3.2, 2.4, 4.2],
        lookOffset: [0, 1.2, 0],
      },
    ],
  },
  {
    id: 'egypt',
    index: '02',
    title: 'Ancient Egypt',
    shortTitle: 'Ancient Egypt',
    dateLabel: 'c. 2560 BCE · Old Kingdom',
    shortYear: '2560 BCE',
    location: 'Giza Necropolis & Nile Floodplain',
    curatorialSummary:
      'Golden desert sunlight sweeps across limestone pyramids and wind-carved dunes. Along the fertile Nile channel, date palms sway beside blazing ceremonial braziers.',
    atmosphere: {
      skyZenith: '#1d4f8a',
      skyHorizon: '#e9b775',
      skyGround: '#c48d50',
      sunColor: '#ffd998',
      sunIntensity: 2.9,
      sunPosition: [26, 22, -20],
      hemiSky: '#87b8e6',
      hemiGround: '#c78c4e',
      hemiIntensity: 1.05,
      rimColor: '#ffb85c',
      rimIntensity: 0.9,
      fogColor: '#dfc08e',
      fogDensity: 0.011,
      starVisibility: 0.0,
      sunDiscSize: 0.075,
      sunDiscColor: '#fff0c4',
      accentColor: '#eab308',
      particleColor: '#f6d48f',
      particleCount: 340,
      particleMode: 'sand',
      groundBaseColor: '#d4a668',
      groundSecondaryColor: '#b88547',
      ambientToneHz: 73.4,
    },
    overviewCamera: [13.5, 6.0, 15.0],
    overviewTarget: [0, 2.3, 0],
    artifacts: [
      {
        id: 'egypt-scarab',
        eraId: 'egypt',
        accessionNumber: 'EGY.2560.01',
        title: 'Solar Khepri Scarab Plinth',
        subtitle: 'Gilded Electrum & Lapis Lazuli Emblem',
        date: 'Fourth Dynasty · c. 2560 BCE',
        material: 'Hammered electrum gold, carved lapis lazuli, sandstone plinth',
        dimensions: '1.15 m × 0.92 m × 0.92 m',
        provenance: 'Eastern Solar Causeway, Giza Plateau',
        summary:
          'Sacred to Khepri, the deity of the rising morning sun, the winged scarab symbolized eternal cosmic renewal as the solar disk rolled across the desert horizon each dawn.',
        historicalImpact:
          'Royal heart scarabs and solar emblems unified Egyptian astronomy, funerary theology, and goldsmithing mastery across three millennia.',
        position: [-6.8, 5.2],
        markerHeight: 2.6,
        cameraOffset: [2.8, 2.2, 3.6],
        lookOffset: [0, 1.5, 0],
      },
      {
        id: 'egypt-stele',
        eraId: 'egypt',
        accessionNumber: 'EGY.2560.02',
        title: 'Granodiorite Royal Decree Stele',
        subtitle: 'Incised Hieroglyphic Boundary Tablet',
        date: 'Old Kingdom · Fourth Dynasty',
        material: 'Dark Aswan granodiorite with mineral ochre pigment traces',
        dimensions: '2.10 m × 1.05 m × 0.34 m',
        provenance: 'Valley Temple Precinct, Memphis-Giza',
        summary:
          'Carved in crisp sunken relief to catch raking desert sunlight, monumental stelae recorded royal titulary, Nile inundation measurements, and temple grain endowments.',
        historicalImpact:
          'Durable stone inscriptions preserved the administrative language, calendrical calculations, and architectural logistics behind the Great Pyramid.',
        position: [7.4, 4.4],
        markerHeight: 2.8,
        cameraOffset: [-3.1, 2.2, 3.8],
        lookOffset: [0, 1.4, 0],
      },
      {
        id: 'egypt-canopic',
        eraId: 'egypt',
        accessionNumber: 'EGY.2560.03',
        title: 'Alabaster Canopic Sanctuary',
        subtitle: 'Calcite Vessels & Ceremonial Brazier',
        date: 'c. 2550 BCE',
        material: 'Banded Egyptian travertine alabaster, cedarwood, bronze',
        dimensions: '1.35 m altar · 42 cm vessel height',
        provenance: 'Giza Mastaba Tomb Complex',
        summary:
          'Turned on bow-driven stone lathes with remarkable wall symmetry, translucent calcite jars safeguarded the vital organs for rebirth in the Field of Reeds.',
        historicalImpact:
          'Demonstrates early Egyptian proficiency in precision stone-drilling, preservative natron chemistry, and ritual mortuary architecture.',
        position: [4.8, -7.4],
        markerHeight: 2.4,
        cameraOffset: [-2.8, 2.2, 3.8],
        lookOffset: [0, 1.25, 0],
      },
    ],
  },
  {
    id: 'rome',
    index: '03',
    title: 'Classical Mediterranean',
    shortTitle: 'Classical Era',
    dateLabel: 'c. 120 CE · High Empire',
    shortYear: '120 CE',
    location: 'Imperial Forum & Astronomical Portico',
    curatorialSummary:
      'Late afternoon Mediterranean twilight warms fluted travertine colonnades and marble arches while bronze oil braziers illuminate astronomical instruments of the classical world.',
    atmosphere: {
      skyZenith: '#1e2c54',
      skyHorizon: '#d98a5f',
      skyGround: '#3e2d25',
      sunColor: '#ffc285',
      sunIntensity: 2.4,
      sunPosition: [-26, 14, -18],
      hemiSky: '#7d8fc4',
      hemiGround: '#6b4e3c',
      hemiIntensity: 0.95,
      rimColor: '#ffa959',
      rimIntensity: 1.1,
      fogColor: '#8d6c5d',
      fogDensity: 0.013,
      starVisibility: 0.28,
      sunDiscSize: 0.068,
      sunDiscColor: '#ffd49e',
      accentColor: '#d97706',
      particleColor: '#ffe0a8',
      particleCount: 280,
      particleMode: 'embers',
      groundBaseColor: '#c9bfae',
      groundSecondaryColor: '#8e8474',
      ambientToneHz: 82.4,
    },
    overviewCamera: [13.0, 5.8, 15.0],
    overviewTarget: [0, 2.4, 0],
    artifacts: [
      {
        id: 'rome-antikythera',
        eraId: 'rome',
        accessionNumber: 'CLS.120.01',
        title: 'Antikythera Orrery Replica',
        subtitle: 'Hellenistic-Roman Epicyclic Gear Computer',
        date: 'c. 100 BCE – 120 CE Tradition',
        material: 'Cast leaded bronze, incised Greek dial plates, marble plinth',
        dimensions: '34 cm × 18 cm × 9 cm mechanism',
        provenance: 'Mediterranean Maritime Observatory',
        summary:
          'An intricate train of thirty interlocking bronze gears modeled lunar anomalies, eclipse Saros cycles, and the four-year Olympiad calendar with astonishing mathematical accuracy.',
        historicalImpact:
          'Proved that classical Mediterranean engineers mastered differential epicyclic gearing fourteen centuries before medieval European cathedral clocks.',
        position: [-7.0, 4.8],
        markerHeight: 2.7,
        cameraOffset: [2.7, 2.1, 3.5],
        lookOffset: [0, 1.5, 0],
      },
      {
        id: 'rome-arch-scroll',
        eraId: 'rome',
        accessionNumber: 'CLS.120.02',
        title: 'Philosopher Bust & Civic Scroll',
        subtitle: 'Carrara Marble Portrait on Corinthian Pedestal',
        date: 'Hadrianic Period · c. 120 CE',
        material: 'Carrara white marble, papyrus scroll cylinder, bronze stylus',
        dimensions: '1.85 m total elevation',
        provenance: 'Athenian-Roman Stoa Library',
        summary:
          'Public forums paired architectural grandeur with open philosophical inquiry, preserving treatises by Archimedes, Vitruvius, and Stoic thinkers on rolled papyrus volumen.',
        historicalImpact:
          'Roman synthesis of Greek geometry, civil engineering, and codified law laid the intellectual scaffolding of European architecture and governance.',
        position: [7.2, 4.6],
        markerHeight: 2.7,
        cameraOffset: [-2.8, 2.2, 3.6],
        lookOffset: [0, 1.45, 0],
      },
      {
        id: 'rome-aquila',
        eraId: 'rome',
        accessionNumber: 'CLS.120.03',
        title: 'Gilded Aquila & Survey Groma',
        subtitle: 'Roman Surveying & Civic Standard',
        date: 'Early 2nd Century CE',
        material: 'Gilded bronze, seasoned ashwood, plumb weights',
        dimensions: '2.25 m standard height',
        provenance: 'Via Appia Engineering Corps',
        summary:
          'Beyond military standards, Roman agrimensores used precision plumb-line gromae to lay out perpendicular roads, aqueduct gradients, and gridded urban fora across three continents.',
        historicalImpact:
          'Standardized road networks and hydraulic concrete harbors connected the Mediterranean basin into a single durable economic and cultural sphere.',
        position: [-5.6, -7.0],
        markerHeight: 2.8,
        cameraOffset: [2.9, 2.2, 3.8],
        lookOffset: [0, 1.45, 0],
      },
    ],
  },
  {
    id: 'renaissance',
    index: '04',
    title: 'Renaissance Florence',
    shortTitle: 'Renaissance',
    dateLabel: 'c. 1504 CE · High Renaissance',
    shortYear: '1504 CE',
    location: 'Florentine Observatory Courtyard',
    curatorialSummary:
      'Golden Tuscan light filters across terracotta paving and Brunelleschi’s distant cupola. Inside an inventor’s open-air atelier, wooden ornithopter wings and brass optics test the laws of nature.',
    atmosphere: {
      skyZenith: '#27466e',
      skyHorizon: '#ebb88a',
      skyGround: '#593b2a',
      sunColor: '#ffd49c',
      sunIntensity: 2.5,
      sunPosition: [20, 18, -22],
      hemiSky: '#8fb4dc',
      hemiGround: '#7a543c',
      hemiIntensity: 1.0,
      rimColor: '#ffb570',
      rimIntensity: 0.95,
      fogColor: '#c99f7e',
      fogDensity: 0.012,
      starVisibility: 0.05,
      sunDiscSize: 0.065,
      sunDiscColor: '#ffe7bd',
      accentColor: '#ea580c',
      particleColor: '#ffe8b8',
      particleCount: 240,
      particleMode: 'pollen',
      groundBaseColor: '#9b644b',
      groundSecondaryColor: '#754938',
      ambientToneHz: 98.0,
    },
    overviewCamera: [12.8, 6.2, 14.5],
    overviewTarget: [0, 2.3, 0],
    artifacts: [
      {
        id: 'ren-ornithopter',
        eraId: 'renaissance',
        accessionNumber: 'REN.1504.01',
        title: 'Articulated Ornithopter Wing',
        subtitle: 'Da Vinci Mechanical Flight Rig',
        date: 'c. 1490–1505 CE',
        material: 'Bent spruce ribs, taut linen membrane, forged iron hinges',
        dimensions: '3.20 m wingspan rig',
        provenance: 'Atelier near Piazza della Signoria, Florence',
        summary:
          'Modeled directly on bat and raptor wing anatomy, this articulated spar assembly tested lift torsion and cable-pulley feathering decades before aerodynamics existed as a discipline.',
        historicalImpact:
          'Unified empirical observation of living anatomy with mechanical drafting, pioneering modern engineering methodology.',
        position: [-6.8, 4.8],
        markerHeight: 2.9,
        cameraOffset: [3.2, 2.3, 4.0],
        lookOffset: [0, 1.5, 0],
      },
      {
        id: 'ren-folio',
        eraId: 'renaissance',
        accessionNumber: 'REN.1504.02',
        title: 'Illuminated Codex & Drafting Desk',
        subtitle: 'Mirror-Script Mechanics Notebook',
        date: 'c. 1504 CE',
        material: 'Walnut lectern, laid rag paper, iron-gall ink, brass dividers',
        dimensions: '1.22 m desk · 42 cm × 30 cm folio',
        provenance: 'Medici Studio Archive, Tuscany',
        summary:
          'Opened beside proportional brass compasses, illustrated folios cross-referenced perspective geometry, gear ratios, and hydrological currents on a single page.',
        historicalImpact:
          'Visual exploded-view diagrams invented in Renaissance notebooks remain the universal blueprint language of engineering today.',
        position: [7.0, 4.8],
        markerHeight: 2.4,
        cameraOffset: [-2.8, 2.3, 3.6],
        lookOffset: [0, 1.25, 0],
      },
      {
        id: 'ren-telescope',
        eraId: 'renaissance',
        accessionNumber: 'REN.1504.03',
        title: 'Brass Refracting Spyglass & Globe',
        subtitle: 'Early Italian Optical Instrument',
        date: '16th-Century Optical Tradition',
        material: 'Tooled leather tube, Venetian crown-glass lenses, oak tripod',
        dimensions: '1.30 m tube · 1.65 m tripod height',
        provenance: 'Florentine-Venetian Glassmakers Guild',
        summary:
          'Ground Venetian crystal lenses paired inside telescoping brass tubes transformed celestial observation from naked-eye geometry into empirical discovery.',
        historicalImpact:
          'Optical instruments shattered geocentric cosmology by revealing lunar craters, Jovian moons, and the phases of Venus.',
        position: [5.4, -7.0],
        markerHeight: 2.6,
        cameraOffset: [-2.8, 2.2, 3.6],
        lookOffset: [0, 1.4, 0],
      },
    ],
  },
  {
    id: 'industrial',
    index: '05',
    title: 'Industrial Revolution',
    shortTitle: 'Industrial Age',
    dateLabel: 'c. 1889 CE · Victorian Foundry',
    shortYear: '1889 CE',
    location: 'Ironworks & Steam Exhibition Yard',
    curatorialSummary:
      'Coal smoke and rhythmic steam plumes drift above riveted iron viaducts and glowing furnace brickworks. Cast-iron flywheels turn steadily beneath amber gas lamps.',
    atmosphere: {
      skyZenith: '#18212b',
      skyHorizon: '#6f5c4e',
      skyGround: '#1e1c1b',
      sunColor: '#ffba7a',
      sunIntensity: 1.85,
      sunPosition: [-18, 15, -24],
      hemiSky: '#68798a',
      hemiGround: '#3d2c22',
      hemiIntensity: 0.9,
      rimColor: '#f59e0b',
      rimIntensity: 1.3,
      fogColor: '#4a433e',
      fogDensity: 0.018,
      starVisibility: 0.15,
      sunDiscSize: 0.055,
      sunDiscColor: '#ffc98d',
      accentColor: '#f59e0b',
      particleColor: '#cbd5e1',
      particleCount: 360,
      particleMode: 'steam',
      groundBaseColor: '#363537',
      groundSecondaryColor: '#272423',
      ambientToneHz: 55.0,
    },
    overviewCamera: [13.2, 6.2, 14.8],
    overviewTarget: [0, 2.4, 0],
    artifacts: [
      {
        id: 'ind-governor',
        eraId: 'industrial',
        accessionNumber: 'IND.1889.01',
        title: 'Watt Centrifugal Steam Governor',
        subtitle: 'Proportional Feedback Speed Regulator',
        date: '19th-Century Foundry Standard',
        material: 'Turned brass flyballs, cast-iron frame, steel pressure gauge',
        dimensions: '1.95 m assembled boiler column',
        provenance: 'Midlands & London Steam Works',
        summary:
          'As engine RPM rises, centrifugal force swings the twin brass flyballs outward, throttling the steam intake valve automatically to maintain steady rotational torque.',
        historicalImpact:
          'Recognized as the first widely deployed automatic closed-loop control system—inspiring both cybernetics and modern feedback engineering.',
        position: [-7.0, 4.6],
        markerHeight: 2.8,
        cameraOffset: [2.9, 2.2, 3.7],
        lookOffset: [0, 1.45, 0],
      },
      {
        id: 'ind-babbage',
        eraId: 'industrial',
        accessionNumber: 'IND.1889.02',
        title: 'Difference Engine Register Column',
        subtitle: 'Mechanical Polynomial Calculator',
        date: 'c. 1848–1889 CE',
        material: 'Precision-milled gunmetal, hardened steel cam shafts',
        dimensions: '1.45 m × 0.85 m × 0.78 m',
        provenance: 'London Precision Instrument Workshop',
        summary:
          'Stacked coaxial figure wheels compute polynomial tables through pure mechanical carry-propagation, eliminating human transcription errors in navigation and astronomy.',
        historicalImpact:
          'Established the conceptual divide between stored instruction logic and mechanical memory that culminated in electronic computing.',
        position: [7.2, 4.4],
        markerHeight: 2.6,
        cameraOffset: [-2.8, 2.1, 3.5],
        lookOffset: [0, 1.35, 0],
      },
      {
        id: 'ind-dynamo',
        eraId: 'industrial',
        accessionNumber: 'IND.1889.03',
        title: 'Copper-Wound Arc Dynamo',
        subtitle: 'Early Electromagnetic Power Generator',
        date: 'c. 1885 CE',
        material: 'Spun copper armature coils, cast-iron stator, glass arc bulb',
        dimensions: '1.60 m × 1.10 m × 1.05 m',
        provenance: 'Deptford Power Station Prototype',
        summary:
          'Steam-driven copper windings sweeping past massive iron field magnets converted fossil-fuel kinetic energy into continuous incandescent illumination.',
        historicalImpact:
          'Electrification transformed cities from gaslit twilight into 24-hour centers of telecommunications, transit, and scientific research.',
        position: [-5.2, -7.2],
        markerHeight: 2.5,
        cameraOffset: [3.0, 2.2, 3.8],
        lookOffset: [0, 1.3, 0],
      },
    ],
  },
  {
    id: 'orbital',
    index: '06',
    title: 'Orbital Horizon',
    shortTitle: '2145 CE',
    dateLabel: 'c. 2145 CE · Cis-Lunar Era',
    shortYear: '2145 CE',
    location: 'Mare Tranquillitatis Chronometric Array',
    curatorialSummary:
      'On an obsidian lunar terrace illuminated by Earthrise and a rotating orbital ring habitat, humanity’s deep-space beacons calibrate time across interplanetary distances.',
    atmosphere: {
      skyZenith: '#03050a',
      skyHorizon: '#0b1930',
      skyGround: '#07090f',
      sunColor: '#e2eeff',
      sunIntensity: 2.6,
      sunPosition: [25, 22, -24],
      hemiSky: '#5084c4',
      hemiGround: '#1a2030',
      hemiIntensity: 0.75,
      rimColor: '#38bdf8',
      rimIntensity: 1.5,
      fogColor: '#091224',
      fogDensity: 0.008,
      starVisibility: 1.0,
      sunDiscSize: 0.042,
      sunDiscColor: '#ffffff',
      accentColor: '#38bdf8',
      particleColor: '#7dd3fc',
      particleCount: 320,
      particleMode: 'stars',
      groundBaseColor: '#252932',
      groundSecondaryColor: '#161920',
      ambientToneHz: 110.0,
    },
    overviewCamera: [13.5, 6.4, 15.2],
    overviewTarget: [0, 2.5, 0],
    artifacts: [
      {
        id: 'orb-fusion',
        eraId: 'orbital',
        accessionNumber: 'FUT.2145.01',
        title: 'Helium-3 Magnetic Containment Cell',
        subtitle: 'Lunar Regolith Fusion Core',
        date: 'c. 2145 CE',
        material: 'Superconducting niobium-titanium coils, sapphire plasma torus',
        dimensions: '2.10 m containment pedestal',
        provenance: 'Shackleton Crater Energy Grid',
        summary:
          'Harvested from solar-wind-implanted lunar regolith, Helium-3 undergoes aneutronic fusion inside nested toroidal magnetic fields to power deep-space propulsion.',
        historicalImpact:
          'Clean aneutronic fusion unlocked continuous cis-lunar manufacturing and rapid transit across the outer solar system.',
        position: [-7.0, 4.8],
        markerHeight: 2.8,
        cameraOffset: [2.9, 2.2, 3.8],
        lookOffset: [0, 1.45, 0],
      },
      {
        id: 'orb-record',
        eraId: 'orbital',
        accessionNumber: 'FUT.2145.02',
        title: 'Interstellar Golden Archive Monolith',
        subtitle: 'Diamond-Plated Cultural Time Capsule',
        date: '20th–22nd Century Continuity',
        material: 'Synthetic diamond-coated gold alloy, basalt memorial plinth',
        dimensions: '1.80 m monolith · 30 cm etched disc',
        provenance: 'Lunar Heritage Sanctuary',
        summary:
          'Modeled after the 1977 Voyager Golden Record, this diamond-sealed cultural archive encodes human music, mathematics, and genomic libraries to outlast planetary epochs.',
        historicalImpact:
          'Serves as an enduring bridge linking humanity’s earliest stone carvings to interstellar civilization.',
        position: [7.2, 4.6],
        markerHeight: 2.7,
        cameraOffset: [-2.8, 2.2, 3.7],
        lookOffset: [0, 1.4, 0],
      },
      {
        id: 'orb-beacon',
        eraId: 'orbital',
        accessionNumber: 'FUT.2145.03',
        title: 'Quantum Pulsar Timing Relay',
        subtitle: 'Relativistic Interplanetary Clock',
        date: 'c. 2145 CE',
        material: 'Carbon-aerogel lattice, optical strontium-lattice resonator',
        dimensions: '2.50 m phased array spire',
        provenance: 'Deep Space Navigation Network',
        summary:
          'Synchronizes optical atomic clocks against millisecond pulsars to compensate for gravitational time dilation between Earth, lunar bases, and Martian orbits.',
        historicalImpact:
          'Extended precision navigation beyond Earth’s gravity well, turning the solar system into a unified chronometric network.',
        position: [5.0, -7.2],
        markerHeight: 2.9,
        cameraOffset: [-2.9, 2.3, 3.8],
        lookOffset: [0, 1.5, 0],
      },
    ],
  },
];

export function getEraById(id: EraId): EraSpec {
  return ERAS.find((e) => e.id === id) ?? ERAS[1];
}
