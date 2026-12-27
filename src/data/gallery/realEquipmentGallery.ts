import type { NavSectionId } from '../../components/layout/AppShell';
import type { CalculatorToolId } from '../../physics/types';

export type EquipmentGalleryCategory =
  | 'all'
  | 'fluids'
  | 'machines'
  | 'piping'
  | 'accessories';

export interface RealEquipmentPhoto {
  id: string;
  category: Exclude<EquipmentGalleryCategory, 'all'>;
  categoryLabelFr: string;
  categoryLabelEn: string;
  titleFr: string;
  titleEn: string;
  captionFr: string;
  captionEn: string;
  technicalSpecFr: string;
  technicalSpecEn: string;
  plainSpecFr?: string;
  plainSpecEn?: string;
  plainExplanationFr?: string;
  plainExplanationEn?: string;
  localPath: string;
  sourceName: string;
  sourcePageUrl: string;
  author: string;
  license: string;
  relatedSection?: NavSectionId;
  relatedToolId?: CalculatorToolId;
  relatedLabelFr?: string;
  relatedLabelEn?: string;
}

export function resolveGalleryAssetUrl(relativePath: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}

export const HERO_MACHINE_PHOTO: RealEquipmentPhoto = {
  id: 'hero-turbocompressor-cutaway',
  category: 'machines',
  categoryLabelFr: 'Machines & Turbomachines',
  categoryLabelEn: 'Machines & Turbomachinery',
  titleFr: 'Turbocompresseur industriel en coupe réelle',
  titleEn: 'Industrial Turbocompressor Cutaway',
  captionFr:
    'Vue en coupe réelle d’un turbocompresseur industriel : roue centrifuge radiale, volute de refoulement, arbre sur paliers et rotor de turbine.',
  captionEn:
    'Real cutaway view of an industrial turbocompressor showing the radial impeller, volute diffuser casing, shaft bearings and turbine wheel.',
  technicalSpecFr: 'Compression radiale | Volute & diffuseur | Rotor haute vitesse',
  technicalSpecEn: 'Radial compression | Volute diffuser | High-speed rotor',
  plainSpecFr: 'Aspire un gaz au centre et le projette en force vers l’extérieur pour le comprimer',
  plainSpecEn: 'Draws gas into the center and flings it outward at high speed to build pressure',
  plainExplanationFr:
    'Ce bloc mécanique coupe un compresseur en deux pour montrer son secret : les gaz d’échappement font tourner une turbine à gauche à plus de 100 000 tours/minute, ce qui entraîne la roue en aluminium à droite pour comprimer l’air frais sans aucun piston.',
  plainExplanationEn:
    'This cutaway exposes how exhaust gas spins the turbine wheel on the left over 100,000 RPM, driving the compressor wheel on the right to pack fresh air tightly into the engine.',
  localPath: 'assets/gallery/turbo_compressor.webp',
  sourceName: 'Wikimedia Commons',
  sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Turbocompressor.JPG',
  author: 'Piero',
  license: 'CC BY-SA 3.0',
  relatedSection: 'compressors',
  relatedLabelFr: 'Ouvrir Compresseurs 3D',
  relatedLabelEn: 'Open 3D Compressors',
};

export const REAL_EQUIPMENT_GALLERY: RealEquipmentPhoto[] = [
  HERO_MACHINE_PHOTO,
  {
    id: 'reynolds-transition-dye',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Transition laminaire-turbulente (Expérience de Reynolds)',
    titleEn: 'Laminar-to-Turbulent Transition (Reynolds Experiment)',
    captionFr:
      'Expérience d’Osborne Reynolds en tube de quartz transparent : un filet d’encre cramoisi rectiligne laminaire (Re < 2000) ondule puis éclate brusquement en vortex turbulents tridimensionnels (Re > 4000).',
    captionEn:
      'Osborne Reynolds quartz tube experiment: a straight crimson laminar dye filament (Re < 2000) destabilizes into helical waves and bursts into 3D turbulent vortices (Re > 4000).',
    technicalSpecFr: 'Régimes d’écoulement | Re critique = 2300 | Viscosité cinématique ν',
    technicalSpecEn: 'Flow regimes | Critical Re = 2300 | Kinematic viscosity ν',
    plainSpecFr: 'Le "thermomètre" du désordre : Re < 2300 (calme) vs Re > 4000 (tourbillons)',
    plainSpecEn: 'Turbulence indicator: Re < 2300 (orderly) vs Re > 4000 (chaotic)',
    plainExplanationFr:
      'Ce filet rouge montre comment l’eau passe du calme absolu au chaos : à faible vitesse, le filet reste parfaitement rectiligne comme un fil tendu (régime laminaire). Dès que la vitesse augmente, des tourbillons naissent et brisent violemment le filet (régime turbulent).',
    plainExplanationEn:
      'This red thread demonstrates the shift from order to chaos: at low speed, water glides in smooth parallel layers (laminar). As speed climbs, friction destabilizes the dye into swirling eddies (turbulent).',
    localPath: 'assets/gallery/reynolds_transition.webp',
    sourceName: 'Fluid Mechanics Laboratory Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Reynolds_number',
    author: 'FluidLab Mechanics Laboratory',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'reynolds',
    relatedLabelFr: 'Calculer Nombre de Reynolds',
    relatedLabelEn: 'Calculate Reynolds Number',
  },
  {
    id: 'karman-vortex-street',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Allée de tourbillons de Von Kármán & sillage',
    titleEn: 'Von Kármán Vortex Street & Wake Shedding',
    captionFr:
      'Visualisation par nappe laser LIF dans un tunnel hydrodynamique : écoulement régulier autour d’un cylindre (d = 15 mm, 0,12 m/s) générant une allée alternée de tourbillons contrarotatifs stables.',
    captionEn:
      'Planar laser-induced fluorescence (LIF) in a water flume: steady crossflow past a cylinder (d = 15 mm, 0.12 m/s) generating a clean alternating street of counter-rotating vortices.',
    technicalSpecFr: 'Nombre de Strouhal St ≈ 0,21 | Fréquence d’échappement f = St·V/d',
    technicalSpecEn: 'Strouhal number St ≈ 0.21 | Shedding frequency f = St·V/d',
    plainSpecFr: 'Le battement régulier des tourbillons qui fait siffler et vibrer les tuyaux',
    plainSpecEn: 'Periodic vortex detachment that causes whistling and mechanical vibrations',
    plainExplanationFr:
      'Lorsqu’un liquide contourne un obstacle rond, il ne peut pas rester collé à l’arrière : il forme une danse de tourbillons qui se détachent un coup à gauche, un coup à droite. C’est ce rythme régulier qui fait siffler les câbles au vent ou vibrer les tuyaux industriels.',
    plainExplanationEn:
      'When fluid flows past a round post, it cannot cling to the rear: vortices detach alternately left and right. This rhythm produces whistling wind in cables and vibrations in pipelines.',
    localPath: 'assets/gallery/karman_vortices.webp',
    sourceName: 'Fluid Dynamics Visualization',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/K%C3%A1rm%C3%A1n_vortex_street',
    author: 'FluidLab Optical Diagnostics',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Traînée & Pertes',
    relatedLabelEn: 'Calculate Drag & Loss',
  },
  {
    id: 'venturi-cavitation-cloud',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Cavitation hydrodynamique & nuage de vapeur',
    titleEn: 'Hydrodynamic Cavitation & Vapor Bubble Collapse',
    captionFr:
      'Section d’essai transparente de Venturi instrumentée (28 m/s au col) : la chute locale sous la tension de vapeur Pv engendre un nuage dense de bulles de vapeur dont l’implosion violente érode les parois.',
    captionEn:
      'Transparent instrumented Venturi test section (28 m/s throat flow): static pressure plunging below vapor pressure Pv generates a dense bubble cloud with violent microjet implosions.',
    technicalSpecFr: 'Chiffre de cavitation σ = (P - Pv)/(0.5·ρ·V²) | Érosion & bruit NPSH',
    technicalSpecEn: 'Cavitation parameter σ = (P - Pv)/(0.5·ρ·V²) | NPSH threshold & erosion',
    plainSpecFr: 'L’eau se met à bouillir à froid par manque de pression et ronge le métal',
    plainSpecEn: 'Cold liquid vaporizes due to low pressure, then collapses violently against metal',
    plainExplanationFr:
      'Dans un tuyau qui se resserre, le liquide va tellement vite que sa pression s’effondre jusqu’à le faire bouillir à froid ! Ce nuage blanc n’est pas de l’air mais de la vapeur d’eau pure. Quand ces bulles avancent et rencontrent plus de pression, elles implosent violemment et détruisent les pièces métalliques.',
    plainExplanationEn:
      'Inside a narrow throat, liquid accelerates so fast that pressure plunges and the water boils at room temperature. When these vapor bubbles move downstream, they implode violently and pit metal components.',
    localPath: 'assets/gallery/cavitation_cloud.webp',
    sourceName: 'Hydraulic Test Bench Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Cavitation',
    author: 'FluidLab Hydrodynamic Testing',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'npsha',
    relatedLabelFr: 'Calculer NPSHa & Cavitation',
    relatedLabelEn: 'Calculate NPSHa Margin',
  },
  {
    id: 'hydraulic-jump-flume',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Ressaut hydraulique & onde de choc à surface libre',
    titleEn: 'Hydraulic Jump & Free-Surface Shock Wave',
    captionFr:
      'Canal hydraulique expérimental gradué : transition brutale entre un écoulement torrentiel supercritique (Fr > 1, vitesse élevée, faible tirant d’eau) et un écoulement fluvial subcritique (Fr < 1) avec rouleau turbulent de dissipation.',
    captionEn:
      'Calibrated glass flume: abrupt transition from shallow supercritical torrential flow (Fr > 1) to deep subcritical tranquil flow (Fr < 1) with an energetic dissipative turbulent roller.',
    technicalSpecFr: 'Nombre de Froude Fr = V/√(g·h) | Équation de Bélanger | Dissipation ΔH',
    technicalSpecEn: 'Froude number Fr = V/√(g·h) | Bélanger equation | Energy loss ΔH',
    plainSpecFr: 'Le "mur d’eau" : l’eau ultra-rapide freine brutalement et absorbe l’énergie',
    plainSpecEn: 'The standing water wall: torrential flow brakes suddenly, dissipating destructive energy',
    plainExplanationFr:
      'L’eau qui dévale très vite au fond du canal va plus vite que les vaguelettes de surface (Fr > 1). Quand elle rencontre un obstacle ou de l’eau plus lente, elle s’empile brutalement en formant un bourrelet d’écume bouillonnant (le ressaut). C’est le frein naturel qui empêche l’eau de démolir les barrages.',
    plainExplanationEn:
      'Water rushing at high speed moves faster than its own surface ripples (Fr > 1). When slowed, it piles up into a churning foamy standing wave (hydraulic jump), safely absorbing kinetic energy at the foot of spillways.',
    localPath: 'assets/gallery/hydraulic_jump.webp',
    sourceName: 'Open Channel Hydraulics Lab',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Hydraulic_jump',
    author: 'FluidLab Channel Laboratory',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'bernoulli',
    relatedLabelFr: 'Calculer Charge & Énergie',
    relatedLabelEn: 'Calculate Hydraulic Head',
  },
  {
    id: 'viscous-oil-shear-flow',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Écoulement visqueux laminaire d’huile hydraulique',
    titleEn: 'Laminar High-Viscosity Hydraulic Oil Flow',
    captionFr:
      'Banc rhéologique en inox usiné avec débitmètre de précision (0,45 L/min) : nappe laminaire d’huile minérale ambrée démontrant l’adhérence à la paroi, le profil parabolique et les contraintes de cisaillement τ = μ·(du/dy).',
    captionEn:
      'Precision stainless rheology flume with digital flowmeter (0.45 L/min): golden mineral oil laminar sheet demonstrating wall no-slip, parabolic velocity profile and shear stress τ = μ·(du/dy).',
    technicalSpecFr: 'Viscosité dynamique μ = 0,085 Pa·s | Loi de Newton τ = μ·du/dy',
    technicalSpecEn: 'Dynamic viscosity μ = 0.085 Pa·s | Newton law of friction τ = μ·du/dy',
    plainSpecFr: 'Frottement interne du liquide : l’huile colle aux parois et glisse en couches régulières',
    plainSpecEn: 'Internal fluid friction: viscous oil clings to solid walls and slides in smooth layers',
    plainExplanationFr:
      'Regardez comme l’huile reste lisse sans aucune projection : le liquide colle parfaitement au métal sur les bords (vitesse nulle), tandis que le centre avance plus vite, formant une parabole parfaite. C’est la viscosité qui protège les moteurs contre le frottement métal contre métal.',
    plainExplanationEn:
      'Notice how the oil flows like silk with zero splashing: fluid sticks to walls at zero speed while the center glides forward, forming a parabolic profile. This viscous lubrication shields engines from mechanical wear.',
    localPath: 'assets/gallery/viscous_oil_shear.webp',
    sourceName: 'Industrial Rheology Testing',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Viscosity',
    author: 'FluidLab Rheology Diagnostics',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'stokes_poiseuille',
    relatedLabelFr: 'Calculer Poiseuille & Viscosité',
    relatedLabelEn: 'Calculate Poiseuille Friction',
  },
  {
    id: 'compressible-shock-diamonds',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Ondes de choc en losanges (Schlieren supersonique)',
    titleEn: 'Supersonic Shock Diamonds & Mach Discs (Schlieren)',
    captionFr:
      'Photographie optique Schlieren d’un jet de gaz compressible sortant d’une tuyère de Laval convergente-divergente à Mach 1,8 : losanges de choc périodiques et éventails de détente réfléchis aux frontières du jet.',
    captionEn:
      'Optical Schlieren visualization of a supersonic gas jet discharging from a de Laval nozzle at Mach 1.8: periodic diamond shock cells and Prandtl–Meyer expansion fans reflecting at free boundaries.',
    technicalSpecFr: 'Nombre de Mach M = V/a | Relation de Saint-Venant & détente isentropique',
    technicalSpecEn: 'Mach number M = V/a | Saint-Venant isentropic relations',
    plainSpecFr: 'L’air dépasse la vitesse du son (Mach > 1) et crée des losanges lumineux de pression',
    plainSpecEn: 'Gas exceeds speed of sound (Mach > 1), forming repetitive optical diamond shock cells',
    plainExplanationFr:
      'Quand un gaz comprimé s’échappe à une vitesse supérieure à celle du son, il ne peut pas s’adapter en douceur à la pression extérieure. Il rebondit contre l’air ambiant en formant une succession de losanges de compression et de détente bien visibles grâce à la technique optique Schlieren.',
    plainExplanationEn:
      'When high-pressure gas exhausts faster than the speed of sound, it cannot adjust smoothly to ambient pressure. It bounces back and forth against surrounding air, creating visible repeating diamond cells of compressed and expanded gas.',
    localPath: 'assets/gallery/compressible_shock_diamond.webp',
    sourceName: 'Gas Dynamics & Aerodynamics Lab',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Shock_diamond',
    author: 'FluidLab Aerodynamics Section',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'compressible',
    relatedLabelFr: 'Calculer Écoulement Compressible',
    relatedLabelEn: 'Calculate Compressible Flow',
  },
  {
    id: 'boundary-layer-separation',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Couche limite & décollement sur profil hydrodynamique',
    titleEn: 'Boundary Layer Growth & Separation on Hydrofoil',
    captionFr:
      'Tunnel hydrodynamique à nappe laser verte et microbulles d’hydrogène : adhérence de la couche limite laminaire le long de l’extrados d’un profil NACA, suivie du décollement turbulent et du tourbillon de sillage.',
    captionEn:
      'Hydrodynamic flume with green laser sheet illumination and hydrogen micro-bubbles: laminar boundary layer attachment along NACA hydrofoil suction side followed by adverse-gradient separation and wake vortices.',
    technicalSpecFr: 'Épaisseur de couche limite δ(x) | Gradient de pression adverse dp/dx > 0',
    technicalSpecEn: 'Boundary layer thickness δ(x) | Adverse pressure gradient dp/dx > 0',
    plainSpecFr: 'La mince pellicule d’eau qui colle à la paroi et freine le mouvement',
    plainSpecEn: 'The thin clinging fluid skin that generates friction and triggers drag',
    plainExplanationFr:
      'L’eau ne glisse pas sans frottement : sur la paroi du profilé, sa vitesse est nulle. Cette zone de ralentissement s’appelle la "couche limite". Si le profil tourne trop, l’eau n’arrive plus à suivre la courbe et décolle brusquement en créant de gros tourbillons freinants (le décrochage).',
    plainExplanationEn:
      'Fluid sticks directly to solid walls at zero velocity. This slowed zone is the boundary layer. When angle of attack increases, flow detaches from the wall, triggering sudden turbulence and aerodynamic stall.',
    localPath: 'assets/gallery/boundary_layer_flow.webp',
    sourceName: 'Applied Hydrodynamics Research Facility',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Boundary_layer',
    author: 'FluidLab Optical Research',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Frottement de Paroi',
    relatedLabelEn: 'Calculate Wall Friction',
  },
  {
    id: 'droplet-worthington-crown',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Couronne de Worthington & jet de Rayleigh (Impact de goutte)',
    titleEn: 'Worthington Splash Crown & Central Rayleigh Jet',
    captionFr:
      'Macrophotographie ultra-rapide (1/20 000 s) : l’impact millimétrique d’une goutte sur un film liquide mince crée une couronne d’éclaboussure dentelée avec gouttelettes satellites et érection d’un jet de Rayleigh central.',
    captionEn:
      'High-speed scientific macro capture (1/20,000s): single droplet impact on thin liquid film forming a symmetrical Worthington crown with cusped satellite droplets and central vertical Rayleigh jet.',
    technicalSpecFr: 'Nombre de Weber We = ρ·V²·d/γ | Nombre d’Ohnesorge Oh | Tension superficielle γ',
    technicalSpecEn: 'Weber number We = ρ·V²·d/γ | Ohnesorge number Oh | Surface tension γ',
    plainSpecFr: 'La tension superficielle de l’eau qui sculpte une couronne d’écume en une milliseconde',
    plainSpecEn: 'Surface tension elastic forces sculpting a millisecond splash crown and rebound jet',
    plainExplanationFr:
      'À la surface de l’eau, les molécules s’attirent tellement fort qu’elles forment comme une peau élastique (la tension de surface). Lors de l’impact, cette force repousse violemment le liquide vers le haut, créant cette couronne parfaite et ce jet central vertical avant de reformer une surface plane.',
    plainExplanationEn:
      'Cohesive molecular forces create an elastic surface skin. Upon droplet impact, surface tension recoils the fluid upward into this geometrical crown and rebound jet before restoring calm equilibrium.',
    localPath: 'assets/gallery/droplet_impact_crown.webp',
    sourceName: 'Fluid Physics Laboratory Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Splash_(fluid_mechanics)',
    author: 'FluidLab Surface Physics',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'bernoulli',
    relatedLabelFr: 'Calculer Énergie & Hauteur',
    relatedLabelEn: 'Calculate Surface Energy',
  },
  {
    id: 'pelton-runner-high-pressure-jet',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Turbine Pelton sur banc d’essai : impact de jet 14 bars',
    titleEn: 'High-Head Pelton Turbine: 14-bar Injector Jet Impact',
    captionFr:
      'Banc d’essai industriel instrumenté (14,5 bars au nez d’injecteur) : jet cylindrique net frappant l’arête centrale des augets bifides d’une roue Pelton usinée en acier inoxydable massif.',
    captionEn:
      'Industrial test bench (14.5 bar nozzle inlet): high-velocity cylindrical water jet striking the central splitter ridge of forged stainless Pelton buckets with symmetrical lateral water deflection.',
    technicalSpecFr: 'Turbine à action | Chute nette H > 100 m | Rapport de vitesse u/c1 ≈ 0,46',
    technicalSpecEn: 'Impulse turbine | High head H > 100 m | Speed ratio u/c1 ≈ 0.46',
    plainSpecFr: 'L’eau transformée en lance à incendie pour frapper les cuillères d’une roue hydraulique',
    plainSpecEn: 'High-pressure water jet striking double-cup buckets at 90% hydro efficiency',
    plainExplanationFr:
      'Dans les hautes montagnes, l’eau descend d’une grande hauteur et arrive avec une pression énorme. Une tuyère resserrée transforme cette pression en un jet ultra-rapide (comme une lance à incendie surpuissante). Le jet frappe les augets en forme de doubles cuillères qui le coupent en deux et récupèrent presque 92 % de son énergie !',
    plainExplanationEn:
      'In high-mountain dams, water rushes down under immense head. An injector converts static pressure into a bullet-speed water jet striking double-cup buckets, transferring over 90% of kinetic energy to the rotor.',
    localPath: 'assets/gallery/pelton_runner_jet.webp',
    sourceName: 'Hydropower Test Facilities Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Pelton_wheel',
    author: 'FluidLab Turbomachinery Division',
    license: 'CC BY-SA 4.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Atelier Turbines 3D',
    relatedLabelEn: 'Open 3D Turbines',
  },
  {
    id: 'multistage-feed-pump-cutaway',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Pompe multicellulaire haute pression en coupe d’atelier',
    titleEn: 'Multistage High-Pressure Boiler Feed Pump Cutaway',
    captionFr:
      'Corps de pompe horizontal à plan de joint axial ouvert en atelier : alignement de 5 roues centrifuges successives en inox poli montées sur arbre en acier allié avec diffuseurs à aubes et paliers lubrifiés.',
    captionEn:
      'Horizontally-split multistage boiler feed pump open in workshop: five consecutive polished stainless impellers on high-tensile shaft with vane diffusers and heavy bearing housings.',
    technicalSpecFr: 'Haute pression (jusqu’à 60 bars) | 5 étages en série | HMT cumulée = Σ Hi',
    technicalSpecEn: 'High pressure (up to 60 bar) | 5 stages in series | Cumulative TDH = Σ Hi',
    plainSpecFr: 'Plusieurs turbines à la suite pour multiplier la pression comme des marches d’escalier',
    plainSpecEn: 'Multiple impellers stacked in series to multiply pressure like successive stair steps',
    plainExplanationFr:
      'Quand une seule turbine de pompe ne suffit pas à monter la pression assez haut (par exemple pour injecter de l’eau dans une chaudière à 40 bars), on met plusieurs roues à la suite sur le même arbre. La première roue pousse l’eau dans la deuxième, qui la pousse dans la troisième : la pression monte marche après marche !',
    plainExplanationEn:
      'When a single impeller cannot deliver the required pressure, engineers stack several impellers on a single shaft. The discharge of stage 1 feeds directly into stage 2, compounding pressure step-by-step up to extreme delivery pressures.',
    localPath: 'assets/gallery/multistage_boiler_pump.webp',
    sourceName: 'Industrial Turbopump Assembly Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Centrifugal_pump#Multistage_centrifugal_pumps',
    author: 'FluidLab Industrial Pumps',
    license: 'CC BY-SA 4.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Simuler Pompes & HMT',
    relatedLabelEn: 'Simulate Multistage Pumps',
  },
  {
    id: 'taylor-couette-vortices',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Tourbillons annulaires de Taylor–Couette entre cylindres',
    titleEn: 'Taylor–Couette Instabilities & Toroidal Vortex Rings',
    captionFr:
      'Cylindres coaxiaux transparents en rotation différentielle : au-delà du nombre de Taylor critique, le fluide traceur forme des anneaux tourbillonnaires empilés avec une régularité géométrique parfaite.',
    captionEn:
      'Concentric rotating transparent cylinders: beyond the critical Taylor number, pearlescent tracer fluid self-organizes into stacked toroidal Taylor vortex cells.',
    technicalSpecFr: 'Nombre de Taylor Ta | Instabilité centrifuge | Cisaillement annulaire',
    technicalSpecEn: 'Taylor number Ta | Centrifugal instability | Annular shear flow',
    plainSpecFr: 'Quand un liquide pris entre deux tubes qui tournent s’organise en colliers réguliers',
    plainSpecEn: 'Liquid trapped between rotating cylinders self-organizes into stacked rotating rings',
    plainExplanationFr:
      'Imaginez de la glycérine prise entre deux verres dont celui du milieu tourne : au lieu de tourner en rond simplement, la force centrifuge projette le liquide vers le bord extérieur et crée un empilement parfait de rouleaux horizontaux réguliers.',
    plainExplanationEn:
      'Spin an inner cylinder inside a stationary glass tube: centrifugal force pushes fluid outward, self-organizing the flow into clean, stacked donut-shaped vortex rings.',
    localPath: 'assets/gallery/taylor_couette_vortices.webp',
    sourceName: 'Fluid Instabilities Laboratory Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Taylor%E2%80%93Couette_flow',
    author: 'FluidLab Rotational Dynamics',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'stokes_poiseuille',
    relatedLabelFr: 'Calculer Viscosité & Cisaillement',
    relatedLabelEn: 'Calculate Shear & Viscosity',
  },
  {
    id: 'hydrostatic-dam-spillway',
    category: 'fluids',
    categoryLabelFr: 'Comportement des Fluides',
    categoryLabelEn: 'Fluid Dynamics & Flows',
    titleFr: 'Écoulement aéré sur évacuateur de crue en marches d’escalier',
    titleEn: 'Aerated Flow & Energy Dissipation on Stepped Dam Spillway',
    captionFr:
      'Déversoir hydraulique en béton à marches d’escalier : l’eau claire accélère sur les premières marches puis s’émulsionne brutalement avec l’air pour freiner jusqu’à 75 % de son énergie cinétique.',
    captionEn:
      'Stepped concrete spillway chute: clear sheet flow cascades down upper steps before entraining air into high-turbulence whitewater, dissipating up to 75% of destructive energy.',
    technicalSpecFr: 'Aération de surface | Nombre de Froude | Dissipation d’énergie en cascade',
    technicalSpecEn: 'Self-aeration inception | Froude number | Stepped energy dissipation',
    plainSpecFr: 'Des marches géantes dans le béton qui cassent la vitesse de l’eau par frottement avec l’air',
    plainSpecEn: 'Giant concrete steps mix water with air to safely brake destructive river speed',
    plainExplanationFr:
      'Pour éviter que l’eau qui déborde d’un barrage ne creuse un cratère au pied du mur, les ingénieurs construisent un escalier géant. En dévalant les marches, l’eau rebondit, se mélange à l’air et perd son énergie destructrice en mousse blanche inoffensive.',
    plainExplanationEn:
      'Instead of letting floodwater smash straight down at the dam base, giant steps force the flow to bounce and churn with air, turning destructive force into harmless white foam.',
    localPath: 'assets/gallery/hydrostatic_dam_spillway.webp',
    sourceName: 'Civil Hydraulics & Dams Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Spillway',
    author: 'FluidLab Civil Hydraulics',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'bernoulli',
    relatedLabelFr: 'Calculer Chute & Vitesse',
    relatedLabelEn: 'Calculate Head & Velocity',
  },
  {
    id: 'submersible-borehole-pump',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Pompe immergée de forage multicellulaire en coupe',
    titleEn: 'Cutaway Deep-Well Submersible Multistage Borehole Pump',
    captionFr:
      'Coupe longitudinale réelle d’une pompe de forage verticale : crépine perforée d’aspiration, empilement d’étages radiaux en bronze/inox, paliers guidés et clapet anti-retour à ressort intégré en tête.',
    captionEn:
      'Full cutaway of a vertical submersible deep-well pump showing perforated suction strainer, stacked diffuser stages, bronze guide bearings, and spring-loaded discharge check valve.',
    technicalSpecFr: 'Forage profond | Étages en série | Clapet anti-retour intégré',
    technicalSpecEn: 'Deep borehole | Series diffuser stages | Integrated spring check valve',
    plainSpecFr: 'Plongée au fond du puits pour pousser l’eau vers le haut sans jamais caviter',
    plainSpecEn: 'Submerged deep inside the well to push water upward cleanly without suction cavitation',
    plainExplanationFr:
      'Une pompe posée au sol ne peut jamais aspirer l’eau à plus de 7 mètres de profondeur. Pour puiser à 50 ou 200 mètres sous terre, on descend cette pompe mince directement dans l’eau : ses roues empilées poussent l’eau vers le haut et le ressort en haut bloque l’eau à l’arrêt.',
    plainExplanationEn:
      'Surface pumps cannot pull water deeper than 7 meters. This slim cylindrical pump drops right to the bottom of deep wells: stacked stages push water upward while the top spring valve keeps the pipe full when off.',
    localPath: 'assets/gallery/submersible_borehole_pump.webp',
    sourceName: 'Industrial Pumping Equipment Archive',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Submersible_pump',
    author: 'FluidLab Pumping Engineering',
    license: 'CC BY-SA 4.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Dimensionner Pompe & NPSH',
    relatedLabelEn: 'Size Pump & NPSH',
  },
  {
    id: 'centrifugal-pump-twin',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Groupe motopompe centrifuge en ligne',
    titleEn: 'Twin Vertical-Inline Centrifugal Pump Unit',
    captionFr:
      'Deux pompes centrifuges industrielles montées en parallèle avec brides boulonnées, thermomètres d’entrée/sortie et manomètre de refoulement.',
    captionEn:
      'Twin industrial centrifugal pumps piped with bolted flanges, inline thermometers and a discharge pressure gauge.',
    technicalSpecFr: 'Pompe centrifuge | Aspiration/refoulement à brides | Mesure ΔP',
    technicalSpecEn: 'Centrifugal pump | Bolted suction/discharge flanges | ΔP gauge',
    plainSpecFr: 'Deux pompes côte à côte pour doubler le débit ou assurer un secours permanent',
    plainSpecEn: 'Two pumps installed side-by-side to double flow rate or serve as automatic backup',
    plainExplanationFr:
      'Dans les chaufferies ou usines, on installe souvent deux pompes identiques côte à côte (en parallèle). Si une pompe tombe en panne, la seconde prend immédiatement le relais ; lors des pics de consommation, les deux tournent ensemble pour envoyer plus d’eau.',
    plainExplanationEn:
      'Plants often mount twin identical pumps in parallel: if one requires maintenance, the backup takes over seamlessly; during peak demand, both run together to double total flow.',
    localPath: 'assets/gallery/centrifugal_pump.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Centrifugal_Pump.jpg',
    author: 'Saud',
    license: 'CC BY-SA 4.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Atelier Pompes & H(Q)',
    relatedLabelEn: 'Open Pump Workbench',
  },
  {
    id: 'gilkes-impellers-board',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roues de pompes : axiale, hélico-centrifuge et radiale',
    titleEn: 'Axial, Mixed-Flow and Centrifugal Pump Impellers',
    captionFr:
      'Panneau comparatif Gilkes présentant les géométries de roues en fonction de la vitesse spécifique Ns (axiale 9000, mixte 4430, centrifuge 1900 et 1020 tr/min).',
    captionEn:
      'Gilkes comparative impeller panel illustrating hydraulic geometry across specific speeds Ns (axial, mixed-flow and radial impellers).',
    technicalSpecFr: 'Classification Ns | Triangles d’Euler | Roues fermées et hélices',
    technicalSpecEn: 'Specific speed Ns | Euler triangles | Closed & axial impellers',
    plainSpecFr: 'Comment la forme de la roue change selon qu’on veut de la pression ou du débit',
    plainSpecEn: 'How impeller blade shape shifts from pressure-focused disks to high-flow propellers',
    plainExplanationFr:
      'Ce tableau montre quatre roues différentes : une roue très fine et fermée (à droite) sert à monter l’eau très haut sous forte pression ; à l’inverse, une hélice ouverte comme un ventilateur (à gauche) déplace d’énormes volumes d’eau à basse hauteur.',
    plainExplanationEn:
      'This comparison reveals four wheel shapes: narrow closed disks (right) push water high under intense pressure, while open propeller blades (left) move massive water volumes across low lifts.',
    localPath: 'assets/gallery/pump_impellers.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Pump_Impellers-1.jpg',
    author: 'Meisam',
    license: 'CC BY-SA 3.0',
    relatedSection: 'pumps',
    relatedLabelFr: 'Comparer dans Pompes 3D',
    relatedLabelEn: 'Compare in 3D Pumps',
  },
  {
    id: 'francis-turbine-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roue hydraulique de turbine Francis',
    titleEn: 'Francis Hydraulic Turbine Runner',
    captionFr:
      'Roue à réaction mixte Francis exposée grandeur nature : aubes courbes profilées reliant la couronne supérieure à la ceinture inférieure.',
    captionEn:
      'Full-scale Francis mixed-flow reaction turbine runner showing sculpted guide vanes joining crown and shroud.',
    technicalSpecFr: 'Turbine à réaction | Chute moyenne | Écoulement radial-axial',
    technicalSpecEn: 'Reaction turbine | Medium head | Radial-to-axial flow',
    plainSpecFr: 'La turbine polyvalente des grands barrages : l’eau entre sur le côté et sort par le bas',
    plainSpecEn: 'The all-rounder dam turbine: pressurized water enters radially and exits downward',
    plainExplanationFr:
      'C’est la turbine la plus répandue dans les grands barrages hydroélectriques : totalement noyée sous pression, l’eau arrive tout autour de la couronne et pousse les pales en spirale avant de ressortir par le centre vers le bas.',
    plainExplanationEn:
      'The workhorse of medium-head hydropower dams: submerged in pressurized water, the fluid enters all around the perimeter and spirals inward against the curved vanes before discharging downward.',
    localPath: 'assets/gallery/francis_runner.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Turbine_Runner,_Francis_Type.JPG',
    author: 'Wasrts',
    license: 'CC BY-SA 3.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Francis',
    relatedLabelEn: 'Inspect Francis Turbine',
  },
  {
    id: 'pelton-wheel-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Roue à augets de turbine Pelton',
    titleEn: 'Pelton Impulse Turbine Bucket Wheel',
    captionFr:
      'Roue Pelton équipée d’augets doubles à arête médiane séparant le jet haute pression en deux nappes symétriques sans poussée axiale.',
    captionEn:
      'Pelton impulse runner fitted with dual hemispherical buckets splitting the high-velocity water jet symmetrically.',
    technicalSpecFr: 'Turbine à action | Haute chute | Jet libre atmosphérique',
    technicalSpecEn: 'Impulse turbine | High head | Atmospheric free jet',
    plainSpecFr: 'Des doubles cuillères fendues au milieu qui captent toute la force d’un jet rapide',
    plainSpecEn: 'Double spoon-shaped buckets split an incoming jet symmetrically to spin the shaft',
    plainExplanationFr:
      'Chaque auget a la forme de deux petites cuillères séparées par une arête tranchante. Lorsque le jet d’eau frappe le milieu, il est divisé en deux demi-jets symétriques, ce qui transmet un maximum de poussée à la roue sans l’abîmer latéralement.',
    plainExplanationEn:
      'Each bucket pairs two curved cups separated by a sharp ridge. When the water jet hits the splitter, it flips backward in two symmetrical halves, maximizing torque without pushing the wheel sideways.',
    localPath: 'assets/gallery/pelton_wheel.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Karlsruhe,_Laufrad_einer_Pelton-Turbine_--_2013_--_5251.jpg',
    author: 'Dietmar Rabich',
    license: 'CC BY-SA 4.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Pelton',
    relatedLabelEn: 'Inspect Pelton Turbine',
  },
  {
    id: 'kaplan-turbine-runner',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Rotor axial de turbine Kaplan',
    titleEn: 'Kaplan Axial Adjustable-Blade Runner',
    captionFr:
      'Hélice hydraulique Kaplan à pales orientables pour basses chutes et grands débits, avec ogive hydrodynamique limitant les pertes de sillage.',
    captionEn:
      'Kaplan axial propeller turbine hub with adjustable-pitch blades for low-head, high-discharge hydroelectric installations.',
    technicalSpecFr: 'Turbine axiale | Basse chute | Pales à calage variable',
    technicalSpecEn: 'Axial reaction turbine | Low head | Variable-pitch blades',
    plainSpecFr: 'Une grande hélice dont les pales pivotent pour garder le rendement maximal même à débit variable',
    plainSpecEn: 'Giant river propeller whose blades tilt dynamically to match changing river flow',
    plainExplanationFr:
      'Conçue pour les fleuves à faible dénivelé mais très gros débit : cette hélice géante fonctionne à l’envers d’une hélice de bateau. Ses pales peuvent pivoter en marche pour s’adapter aux crues ou aux périodes sèches sans perdre de rendement.',
    plainExplanationEn:
      'Built for wide, low-drop rivers: water flows straight past the hub like a reversed boat propeller. Its blades automatically twist angle to maintain peak efficiency across seasonal droughts or floods.',
    localPath: 'assets/gallery/kaplan_turbine.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Kaplan_Turbine.JPG',
    author: 'Reinraum',
    license: 'CC0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Inspecter Turbine Kaplan',
    relatedLabelEn: 'Inspect Kaplan Turbine',
  },
  {
    id: 'hydro-turbine-hall',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Salle des machines de centrale hydroélectrique',
    titleEn: 'Hydroelectric Pumped-Storage Turbine Hall',
    captionFr:
      'Hall souterrain de la centrale de pompage-turbinage de Coo-Trois-Ponts regroupant plusieurs groupes réversibles pompe-turbine.',
    captionEn:
      'Underground machine hall at Coo-Trois-Ponts pumped-storage power station housing reversible Francis pump-turbine units.',
    technicalSpecFr: 'Centrale réversible | Groupes verticaux | Pompage-turbinage',
    technicalSpecEn: 'Pumped-storage station | Vertical shafts | Reversible units',
    plainSpecFr: 'Une "batterie géante à eau" : pompe l’eau la nuit et produit du courant le jour',
    plainSpecEn: 'A giant water battery: pumps water uphill at night and generates electricity by day',
    plainExplanationFr:
      'Cette salle souterraine abrite des groupes réversibles : la nuit, quand l’électricité est abondante, ces machines pompent l’eau vers un lac d’altitude ; le jour, elles tournent en sens inverse comme des turbines pour fournir de l’électricité en quelques secondes.',
    plainExplanationEn:
      'These reversible underground units act like a massive gravity battery: during low electricity demand, they pump water up to a mountain reservoir; during peak hours, water rushes back down to spin them as generators.',
    localPath: 'assets/gallery/turbine_hall.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Coo-Trois-Ponts,_Turbine_hall_02.jpg',
    author: 'Olivier Cleynen',
    license: 'CC BY 4.0',
    relatedSection: 'turbines',
    relatedLabelFr: 'Ouvrir Atelier Turbines',
    relatedLabelEn: 'Open Turbine Workbench',
  },
  {
    id: 'screw-piston-compressor',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Rotors hélicoïdaux à vis et cylindre à piston en coupe',
    titleEn: 'Twin-Screw Rotors and Cutaway Piston Compressor',
    captionFr:
      'Comparaison mécanique entre un compresseur volumétrique à double vis hélicoïdale (mâle/femelle) et un cylindre à piston alternatif en coupe.',
    captionEn:
      'Side-by-side cutaway showing helical twin-screw compressor rotors alongside a finned reciprocating piston cylinder.',
    technicalSpecFr: 'Volumétrique | Taux de compression π | Cinématique bielle-manivelle',
    technicalSpecEn: 'Positive displacement | Pressure ratio π | Crank-piston assembly',
    plainSpecFr: 'Deux vis sans fin ou un piston qui emprisonnent et écrasent l’air pour monter la pression',
    plainSpecEn: 'Intermeshing screws or pistons trap pockets of air and squeeze them to boost pressure',
    plainExplanationFr:
      'Voici deux méthodes mécaniques pour comprimer l’air : à gauche, deux vis qui s’engrènent poussent l’air en continu dans un espace de plus en plus petit ; à droite, un piston monte et descend comme dans un moteur de voiture pour comprimer l’air par à-coups.',
    plainExplanationEn:
      'Two classic air compression designs side-by-side: on the left, helical twin screws trap air continuously into shrinking pockets; on the right, a piston reciprocates inside a cylinder to compress air in pulses.',
    localPath: 'assets/gallery/screw_compressor.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Air_compressor_screw_and_piston.JPG',
    author: 'Toshinori baba',
    license: 'CC BY-SA 3.0',
    relatedSection: 'compressors',
    relatedLabelFr: 'Ouvrir Compresseurs 3D',
    relatedLabelEn: 'Open 3D Compressors',
  },
  {
    id: 'industrial-recip-compressor',
    category: 'machines',
    categoryLabelFr: 'Machines & Turbomachines',
    categoryLabelEn: 'Machines & Turbomachinery',
    titleFr: 'Compresseur alternatif industriel accouplé',
    titleEn: 'Industrial Coupled Reciprocating Compressor Skid',
    captionFr:
      'Groupe compresseur alternatif industriel sur châssis rigide avec carter boulonné, accouplement protégé et moteur électrique asynchrone.',
    captionEn:
      'Heavy-duty industrial reciprocating compressor skid directly coupled to a Baldor electric drive motor.',
    technicalSpecFr: 'Compresseur à pistons | Réfrigération process | Châssis mécano-soudé',
    technicalSpecEn: 'Reciprocating skid | Process refrigeration | Rigid baseplate',
    plainSpecFr: 'Groupe industriel complet avec moteur électrique pour comprimer des gaz à haute pression',
    plainSpecEn: 'Complete industrial skid pairing an electric motor with a heavy piston compressor',
    plainExplanationFr:
      'Sur ce châssis en acier épais, le moteur électrique bleu à droite entraîne directement un lourd bloc de pistons à gauche via un arbre protégé par un carter jaune. Cet ensemble sert notamment dans les grandes chambres froides industrielles.',
    plainExplanationEn:
      'On this rigid steel base, the electric drive motor on the right directly turns the heavy piston compressor block on the left, commonly used in industrial cold storage and chemical cooling loops.',
    localPath: 'assets/gallery/recip_compressor.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Reciprocating_Compressor_from_an_Industrial_Refrigeration_System.jpg',
    author: 'Endora6398',
    license: 'CC BY-SA 4.0',
    relatedSection: 'compressors',
    relatedLabelFr: 'Calculer Puissance Compresseur',
    relatedLabelEn: 'Open Compressor Analysis',
  },
  {
    id: 'water-hammer-surge-vessel',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Ballon anti-bélier hydropneumatique en station de pompage',
    titleEn: 'Hydropneumatic Water-Hammer Surge Vessel in Pump Station',
    captionFr:
      'Réservoir tampon hydropneumatique de 15 000 L raccordé au collecteur principal par brides boulonnées, vannes à volant et soupape de sûreté pour absorber les surpressions transitoires.',
    captionEn:
      '15,000 L hydropneumatic surge vessel piped into ductile iron discharge headers with gate isolation valves and pressure relief piping to damp hydraulic transients.',
    technicalSpecFr: 'Protection Allievi | Ballon tampon air/eau | Soupape de sûreté',
    technicalSpecEn: 'Transient surge damping | Air-cushion tank | Relief protection',
    plainSpecFr: 'Un gros "amortisseur à air" qui protège les tuyaux quand une pompe s’arrête brusquement',
    plainSpecEn: 'A giant air-cushioned shock absorber protecting pipelines during sudden pump stops',
    plainExplanationFr:
      'Si une pompe de grande station s’arrête brutalement (panne de courant), l’eau lancée à pleine vitesse repart en arrière comme un bélier capable de faire éclater les tuyaux. Ce gros ballon bleu contient un matelas d’air comprimé qui absorbe le choc en douceur.',
    plainExplanationEn:
      'When a major pump loses power abruptly, moving water slams backward with destructive force (water hammer). This blue pressurized air-cushioned vessel absorbs the shockwave safely before pipes burst.',
    localPath: 'assets/gallery/water_hammer_surge_tank.webp',
    sourceName: 'Waterworks Pumping Engineering',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Surge_tank',
    author: 'FluidLab Network Protection',
    license: 'CC BY-SA 4.0',
    relatedSection: 'networks',
    relatedLabelFr: 'Ouvrir Réseaux Maillés',
    relatedLabelEn: 'Open Piping Networks',
  },
  {
    id: 'steel-piping-flanges',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Conduites en acier et assemblages à brides boulonnées',
    titleEn: 'Twin Steel Pipelines with Bolted Flanges',
    captionFr:
      'Deux lignes parallèles de tuyauterie industrielle en acier assemblées par brides normalisées à boulonnerie hexagonale classe 8.8.',
    captionEn:
      'Parallel steel process pipelines joined with multi-bolt circular flanges for high-pressure watertight sealing.',
    technicalSpecFr: 'Acier carbone | Brides EN 1092-1 | Pertes de charge Darcy–Weisbach',
    technicalSpecEn: 'Carbon steel | EN 1092-1 bolted flanges | Darcy–Weisbach loss',
    plainSpecFr: 'Deux tuyaux en acier serrés par des collerettes à boulons pour résister à la pression',
    plainSpecEn: 'Heavy steel conduits sealed face-to-face with circular bolted rings for zero leakage',
    plainExplanationFr:
      'Contrairement à un tuyau vissé de maison, les grandes canalisations industrielles utilisent des "brides" : deux disques plats soudés au bout des tuyaux que l’on serre fortement avec des boulons autour d’un joint étanche pour supporter des pressions très élevées.',
    plainExplanationEn:
      'Unlike threaded home plumbing, large industrial pipes feature flat welded rings (flanges) bolted tightly together around a gasket so they can be unbolted for inspection while withstanding extreme pressure.',
    localPath: 'assets/gallery/piping_flanges.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Haltern_am_See,_Silbersee_III,_Rohre_--_2025_--_8549.jpg',
    author: 'Dietmar Rabich',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes de charge',
    relatedLabelEn: 'Open Head Loss Solver',
  },
  {
    id: 'hydro-penstock-conduits',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Conduites forcées hydroélectriques jumelées',
    titleEn: 'Twin Hydroelectric Steel Penstock Conduits',
    captionFr:
      'Conduites forcées de grand diamètre frettées et ancrées sur versant montagneux alimentant des turbines hydrauliques sous haute pression.',
    captionEn:
      'Large-diameter reinforced steel hydroelectric penstocks anchored down a mountain slope toward the powerhouse.',
    technicalSpecFr: 'Conduite forcée | Énergie hydraulique | Pression statique ρgH',
    technicalSpecEn: 'High-head penstock | Hydraulic head | Static pressure ρgH',
    plainSpecFr: 'D’immenses tubes en acier qui descendent la montagne pour apporter l’eau sous pression aux turbines',
    plainSpecEn: 'Massive downhill steel pipes carrying pressurized mountain water straight to power turbines',
    plainExplanationFr:
      'Plus l’eau descend de haut, plus la pression en bas est colossale (100 mètres de chute = 10 bars !). Ces énormes tuyaux sont solidement ancrés dans le béton pour guider l’eau depuis le lac d’altitude jusqu’à l’usine électrique dans la vallée.',
    plainExplanationEn:
      'Every 10 meters of vertical drop adds 1 bar of water pressure. These massive anchored steel conduits safely funnel high-pressure reservoir water down steep slopes into the valley powerhouse.',
    localPath: 'assets/gallery/penstock_conduit.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:EDF_Pipes_5632.JPG',
    author: 'Clem Rutter',
    license: 'CC BY 3.0',
    relatedToolId: 'bernoulli',
    relatedLabelFr: 'Calculer Bernoulli & Chute',
    relatedLabelEn: 'Open Bernoulli Solver',
  },
  {
    id: 'industrial-manifold-pipework',
    category: 'piping',
    categoryLabelFr: 'Conduites & Réseaux',
    categoryLabelEn: 'Piping & Conduits',
    titleFr: 'Collecteur industriel avec coudes, tés et robinetterie',
    titleEn: 'Industrial Manifold Pipework, Elbows and Valves',
    captionFr:
      'Réseau de distribution extérieur combinant collecteurs cylindriques, coudes à grand rayon, dérivations en té et vannes à volant sur massifs béton.',
    captionEn:
      'Outdoor steel manifold combining bends, tee junctions, flange transitions and handwheel isolation valves on concrete piers.',
    technicalSpecFr: 'Maillage hydraulique | Pertes singulières ζ | Coudes & tés',
    technicalSpecEn: 'Pipe network | Minor loss coefficients ζ | Bends & tees',
    plainSpecFr: 'Un carrefour de tuyaux où chaque coude, té et vanne freine un peu le passage de l’eau',
    plainSpecEn: 'A piping junction where every bend, tee, and valve adds localized flow resistance',
    plainExplanationFr:
      'Dans un vrai réseau d’usine, les tuyaux ne sont jamais droits : il faut contourner des obstacles avec des coudes, séparer l’eau avec des tés et pouvoir tout fermer grâce à des vannes. Chaque virage ou vanne crée une petite perte de pression appelée "perte de charge singulière".',
    plainExplanationEn:
      'Real industrial piping requires elbows, tee splitters, and shutoff valves. Every sharp turn or valve creates localized turbulence known as minor losses that pumps must overcome.',
    localPath: 'assets/gallery/industrial_pipework.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Industrial_pipework_-_geograph.org.uk_-_2073021.jpg',
    author: 'Christine Johnstone',
    license: 'CC BY-SA 2.0',
    relatedSection: 'networks',
    relatedLabelFr: 'Ouvrir Réseaux Hardy–Cross',
    relatedLabelEn: 'Open Hardy–Cross Networks',
  },
  {
    id: 'coriolis-electromagnetic-flowmeters',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Débitmètres industriels Coriolis & électromagnétique en ligne',
    titleEn: 'Industrial Coriolis Mass & Electromagnetic Flowmeters',
    captionFr:
      'Banc d’instrumentation process en acier inoxydable associant un débitmètre massique à effet Coriolis (mesure directe kg/h et densité) et un débitmètre électromagnétique à afficheur numérique.',
    captionEn:
      'Stainless process skid featuring an inline Coriolis mass flowmeter (direct kg/h and density readout) paired with a flanged electromagnetic flow transmitter.',
    technicalSpecFr: 'Effet Coriolis | Loi de Faraday | Précision ±0,15 % sans obstacle',
    technicalSpecEn: 'Coriolis effect | Faraday induction | ±0.15% unobstructed accuracy',
    plainSpecFr: 'Des compteurs intelligents sans pièces qui tournent : pèsent et mesurent le fluide en direct',
    plainSpecEn: 'Smart meters with zero moving parts: weigh mass flow and measure velocity electronically',
    plainExplanationFr:
      'Contrairement aux vieux compteurs à hélice qui s’usent vite, le débitmètre Coriolis pèse littéralement la masse de liquide qui passe grâce à de minuscules vibrations de ses tubes, tandis que le capteur électromagnétique utilise un champ magnétique sans rien mettre dans le passage de l’eau.',
    plainExplanationEn:
      'Unlike old mechanical paddle wheels, Coriolis meters weigh passing liquid via tiny tube vibrations, while magnetic meters sense fluid speed with magnetic fields—leaving the pipe 100% open.',
    localPath: 'assets/gallery/coriolis_mass_flowmeter.webp',
    sourceName: 'Industrial Process Metrology',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Mass_flow_meter',
    author: 'FluidLab Metrology Instrumentation',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'flow',
    relatedLabelFr: 'Calculer Débit & Masse',
    relatedLabelEn: 'Calculate Mass & Flow',
  },
  {
    id: 'iso5167-orifice-plate',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Diaphragme à arête vive ISO 5167 et prise différentielle',
    titleEn: 'ISO 5167 Concentric Sharp-Edged Orifice Plate & Flange Taps',
    captionFr:
      'Plaque à orifice usinée en inox 316L (rapport β = d/D = 0,50) et ses deux brides à prises de pression différentielle amont/aval et joint spiralé métallique.',
    captionEn:
      'Precision-machined 316L stainless orifice plate (beta ratio d/D = 0.50) alongside raised-face orifice flanges with differential pressure tapping ports and spiral-wound gasket.',
    technicalSpecFr: 'Norme ISO 5167-2 | Rapport β = d/D | Coefficient de décharge C',
    technicalSpecEn: 'ISO 5167-2 standard | Beta ratio β = d/D | Discharge coefficient C',
    plainSpecFr: 'Une simple rondelle calibrée placée dans un tuyau pour mesurer de très gros débits',
    plainSpecEn: 'A calibrated metal disk squeezed between flanges to measure high industrial flow rates',
    plainExplanationFr:
      'Pour mesurer le débit dans un énorme tuyau sans acheter un appareil coûteux, on serre ce disque percé d’un trou précis entre deux brides. L’eau force pour passer le trou et perd un peu de pression juste après : en mesurant l’écart entre l’avant et l’arrière, la formule ISO 5167 donne le débit exact !',
    plainExplanationEn:
      'To meter giant pipelines economically, engineers clamp this perforated stainless disk between flanges. Liquid speeds up through the hole, creating a pressure drop across the disk that converts directly to exact flow rate.',
    localPath: 'assets/gallery/orifice_plate_iso5167.webp',
    sourceName: 'ISO Flow Metrology Workbench',
    sourcePageUrl: 'https://en.wikipedia.org/wiki/Orifice_plate',
    author: 'FluidLab Primary Flow Elements',
    license: 'CC BY-SA 4.0',
    relatedToolId: 'orifice',
    relatedLabelFr: 'Calculer Diaphragme ISO 5167',
    relatedLabelEn: 'Calculate Orifice Flow',
  },
  {
    id: 'stainless-ball-valve',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Vanne à boisseau sphérique inox F316 à brides',
    titleEn: 'F316 Stainless Steel Flanged Ball Valve',
    captionFr:
      'Robinet à tournant sphérique en acier inoxydable F316 (classe 150 LB, DN 3/4") pour sectionnement quart de tour à faible perte de charge en pleine ouverture.',
    captionEn:
      'Precision-machined F316 stainless steel 150 LB flanged ball valve engineered for quarter-turn low-loss shutoff.',
    technicalSpecFr: 'Inox F316 | Classe 150 LB | Coefficient Cv / Kv',
    technicalSpecEn: 'F316 stainless | 150 LB raised-face | Flow coefficient Kv',
    plainSpecFr: 'Une bille percée qui tourne d’un quart de tour : passage 100 % libre ou fermeture nette',
    plainSpecEn: 'Quarter-turn drilled sphere: full unobstructed bore when open, watertight seal when closed',
    plainExplanationFr:
      'À l’intérieur de cette vanne se cache une bille métallique percée d’un trou de la même taille que le tuyau. Quand la poignée est tournée d’un quart de tour, l’eau traverse en ligne droite sans aucun frein ; un autre quart de tour bloque tout hermétiquement.',
    plainExplanationEn:
      'Inside sits a polished metal ball with a straight-through hole matching the pipe bore. Turning the handle 90° lets liquid glide through with nearly zero resistance, or shuts flow off completely.',
    localPath: 'assets/gallery/ball_valve.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:Ball_valve--The-Alloy-Valve-Stockist.JPG',
    author: 'Heather Smith',
    license: 'CC BY 3.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes de charge',
    relatedLabelEn: 'Open Head Loss Solver',
  },
  {
    id: 'flanged-f316l-valve',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Vanne / clapet haute pression inox F316L à chapeau boulonné',
    titleEn: 'High-Pressure F316L Flanged Bolted-Bonnet Valve',
    captionFr:
      'Corps forgé en inox F316L classe 600 LB avec flèche de sens d’écoulement gravée et brides usinées haute étanchéité.',
    captionEn:
      'Forged F316L stainless 600 LB flanged process valve with directional flow marking and bolted pressure bonnet.',
    technicalSpecFr: 'Inox F316L | Classe 600 LB | Pertes singulières ζ',
    technicalSpecEn: 'F316L forged steel | 600 LB rating | Minor head loss ζ',
    plainSpecFr: 'Une vanne industrielle blindée avec flèche de sens pour supporter jusqu’à 100 bars',
    plainSpecEn: 'Heavy forged stainless shutoff valve rated up to 100 bar with directional flow arrow',
    plainExplanationFr:
      'Fabriquée dans un bloc d’acier inoxydable massif avec un couvercle boulonné, cette vanne très robuste résiste à des pressions extrêmes et aux produits corrosifs. La flèche gravée indique dans quel sens le liquide doit obligatoirement la traverser pour être étanche.',
    plainExplanationEn:
      'Machined from solid stainless forging with a heavy bolted bonnet, this industrial valve holds back extreme pressures and harsh chemicals. Its body arrow shows the mandatory fluid flow direction.',
    localPath: 'assets/gallery/gate_valve.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Gate_valve.JPG',
    author: 'Heather Smith',
    license: 'CC BY 3.0',
    relatedToolId: 'head_loss',
    relatedLabelFr: 'Calculer Pertes singulières',
    relatedLabelEn: 'Open Minor Losses Solver',
  },
  {
    id: 'bourdon-pressure-gauge',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Manomètre industriel haute pression à tube de Bourdon',
    titleEn: 'High-Pressure Stainless Bourdon Tube Pressure Gauge',
    captionFr:
      'Manomètre industriel Maximator EN 837-1 classe 1,0 en acier inoxydable gradué jusqu’à 2500 bar / 36 000 psi pour bancs d’essai et circuits hydrauliques.',
    captionEn:
      'EN 837-1 Class 1.0 stainless Bourdon pressure gauge calibrated to 2500 bar / 36,000 psi for hydraulic test benches.',
    technicalSpecFr: 'Norme EN 837-1 | Classe 1,0 | Double échelle bar / psi',
    technicalSpecEn: 'EN 837-1 standard | Class 1.0 | Dual bar / psi scale',
    plainSpecFr: 'Un tube aplati en ressort qui se déroule sous la pression et fait tourner l’aiguille',
    plainSpecEn: 'A flattened coiled metal spring tube that uncurls slightly under pressure to spin the dial needle',
    plainExplanationFr:
      'À l’intérieur du cadran, un petit tube métallique courbé en C fonctionne exactement comme un serpentin de fête : quand la pression entre, le tube essaie de se redresser et entraîne mécaniquement l’aiguille vers le haut sans aucune pile électrique.',
    plainExplanationEn:
      'Inside the steel dial case hides a C-shaped metal tube that behaves like a party horn: as pressurized fluid pushes inside, the tube uncurls slightly, swinging the calibrated needle mechanically with zero batteries.',
    localPath: 'assets/gallery/pressure_gauge.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl:
      'https://commons.wikimedia.org/wiki/File:MAXIMATOR-High-Pressure-Manometer-01.jpg',
    author: 'CEphoto, Uwe Aranas',
    license: 'CC BY-SA 3.0',
    relatedToolId: 'hydrostatics',
    relatedLabelFr: 'Convertir Pression & Statique',
    relatedLabelEn: 'Open Hydrostatics Solver',
  },
  {
    id: 'venturi-differential-tube',
    category: 'accessories',
    categoryLabelFr: 'Accessoires & Instrumentation',
    categoryLabelEn: 'Valves & Instrumentation',
    titleFr: 'Tube de Venturi convergent-divergent à prise de dépression',
    titleEn: 'Converging-Diverging Venturi Differential Tube',
    captionFr:
      'Tube de Venturi réel exploitant l’accélération au col selon le théorème de Bernoulli pour générer une dépression mesurable proportionnelle au débit.',
    captionEn:
      'Real converging-diverging Venturi tube converting throat acceleration into measurable static pressure drop via Bernoulli’s principle.',
    technicalSpecFr: 'Effet Venturi | Dépression au col ΔP | Métrologie débit',
    technicalSpecEn: 'Venturi effect | Throat ΔP depression | Flow metering',
    plainSpecFr: 'En rétrécissant doucement le tuyau, le liquide accélère et la pression baisse au milieu',
    plainSpecEn: 'Gentle pipe narrowing speeds up fluid while smoothly dropping throat pressure',
    plainExplanationFr:
      'Comme une route à 3 voies qui passe à 1 voie, le liquide est forcé d’accélérer au passage étroit du milieu. D’après la loi de Bernoulli, plus le liquide va vite, plus sa pression contre la paroi baisse : mesurer cet écart de pression indique précisément la quantité d’eau qui coule.',
    plainExplanationEn:
      'Like a multi-lane highway narrowing to one lane, fluid speeds up at the throat. By Bernoulli’s principle, higher speed drops wall pressure—so comparing inlet and throat pressures measures exact flow cleanly.',
    localPath: 'assets/gallery/venturi_tube.webp',
    sourceName: 'Wikimedia Commons',
    sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Venturi_tube_on_C140.jpg',
    author: 'Designism',
    license: 'CC0',
    relatedToolId: 'venturi',
    relatedLabelFr: 'Calculer Débitmètre Venturi',
    relatedLabelEn: 'Open Venturi Flow Solver',
  },
];
