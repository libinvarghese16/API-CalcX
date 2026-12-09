import type { DamageGuidance } from "./tank-damage-guidance.ts";
import { processGuidanceA } from "./process-damage-guidance-a.ts";
import { processGuidanceB } from "./process-damage-guidance-b.ts";

export type ProcessMechanism = { id: string; name: string; api571: string | null; screening: string };

export const processDamageGuidance: Record<string, DamageGuidance> = { ...processGuidanceA, ...processGuidanceB };

const m = (id: string, name: string, api571: string | null): ProcessMechanism => ({ id, name, api571, screening: '' });

/** Damage conditions offered for piping and pressure-vessel parts, in display order. */
export const processMechanisms: ProcessMechanism[] = [
 m('metal-loss', 'General / localized corrosion and pitting', null),
 m('atmospheric', 'Atmospheric corrosion', '3.8'),
 m('cui', 'Corrosion under insulation (CUI)', '3.22'),
 m('soil', 'Soil corrosion', '3.57'),
 m('mic', 'Microbiologically influenced corrosion (MIC)', '3.45'),
 m('concentration', 'Concentration-cell / crevice / under-deposit corrosion', '3.19'),
 m('galvanic', 'Galvanic corrosion', '3.31'),
 m('erosion', 'Erosion / erosion-corrosion', '3.27'),
 m('cavitation', 'Cavitation', '3.16'),
 m('cooling-water', 'Cooling water corrosion', '3.20'),
 m('boiler-water', 'Boiler water and steam condensate corrosion (incl. FAC)', '3.9'),
 m('co2', 'CO2 corrosion', '3.18'),
 m('sour-water', 'Sour water corrosion (acidic)', '3.58'),
 m('ammonium-bisulfide', 'Ammonium bisulfide corrosion (alkaline sour water)', '3.5'),
 m('ammonium-chloride', 'Ammonium chloride / amine hydrochloride corrosion', '3.6'),
 m('acid', 'Acid corrosion (HCl, H2SO4, HF, phosphoric, organic)', '3.37 / 3.62 / 3.38 / 3.51 / 3.7'),
 m('caustic', 'Caustic corrosion / caustic SCC', '3.14 / 3.15'),
 m('amine', 'Amine corrosion / amine SCC', '3.2 / 3.3'),
 m('carbonate', 'Carbonate stress corrosion cracking', '3.12'),
 m('ethanol', 'Ethanol stress corrosion cracking', '3.28'),
 m('chloride', 'Chloride stress corrosion cracking', '3.17'),
 m('polythionic', 'Polythionic acid stress corrosion cracking', '3.52'),
 m('wet-h2s', 'Wet H2S damage: blistering / HIC / SOHIC / SSC', '3.67'),
 m('hydrogen-embrittlement', 'Hydrogen embrittlement', '3.40'),
 m('sulfidation', 'Sulfidation', '3.61'),
 m('h2h2s', 'High-temperature H2/H2S corrosion', '3.35'),
 m('naphthenic', 'Naphthenic acid corrosion', '3.46'),
 m('htha', 'High-temperature hydrogen attack (HTHA)', '3.36'),
 m('creep', 'Creep and stress rupture', '3.23'),
 m('temper', 'Temper embrittlement', '3.63'),
 m('dmw', 'Dissimilar metal weld cracking', '3.26'),
 m('dealloying', 'Dealloying (dezincification / denickelification)', '3.24'),
 m('fatigue', 'Mechanical fatigue / vibration', '3.43'),
 m('corrosion-fatigue', 'Corrosion fatigue', '3.21'),
 m('thermal', 'Thermal fatigue', '3.64'),
 m('brittle', 'Brittle fracture', '3.11'),
 m('refractory', 'Refractory degradation', '3.53'),
 m('coating', 'Coating / lining / cladding breakdown', null),
 m('distortion', 'Sagging / misalignment / dents / bulging', null),
 m('wear', 'Wear / fretting / mechanical damage', null),
 m('freeze', 'Freeze damage', null),
 m('joint-leak', 'Flanged joint leakage / bolting deterioration', null),
 m('blockage', 'Fouling / blockage / malfunction', null),
 m('fire', 'Fire / overheating damage', null),
 m('cracks', 'Cracks / defective welds / leaks', null),
];
