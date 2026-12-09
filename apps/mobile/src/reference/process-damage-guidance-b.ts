// Original damage guidance for piping and pressure vessels. Part B: water
// systems, high-temperature and metallurgical mechanisms, and observed conditions.
import type { DamageGuidance } from "./tank-damage-guidance.ts";

export const processGuidanceB: Record<string, DamageGuidance> = {
 'cooling-water': {
  kind: "Corrosion — cooling water",
  mechanism: "Corrosion, fouling and pitting in equipment handling cooling water (fresh, brackish or seawater), caused by dissolved salts, oxygen, deposits and microbiological activity. It mainly affects heat exchangers, coolers and cooling water piping.",
  affected: [
   "Carbon steel, stainless steels, copper alloys, aluminium, titanium and nickel alloys in cooling water service.",
   "Exchanger tubes and tubesheets, channels and covers, and cooling water supply and return piping.",
  ],
  criticalFactors: [
   "Water chemistry and treatment: oxygen, chlorides, hardness, pH, inhibitors and biocides.",
   "Velocity: too low allows fouling and under-deposit attack; too high causes erosion.",
   "Process-side temperature: hot tube walls promote scaling and deposits.",
  ],
  appearance: [
   "General thinning, under-deposit pitting and tubercles; MIC pits.",
   "Erosion at tube inlets and under baffles.",
   "Scaling on hot tube surfaces.",
  ],
  mitigation: [
   "Maintain the water treatment programme and keep velocities in the design range.",
   "Select tube materials for the water and clean regularly.",
   "Use sacrificial anodes and coatings in water boxes and channels.",
  ],
  inspection: [
   "Eddy current or IRIS of exchanger tubes; UT of channels and piping.",
   "Monitor water chemistry, coupons and outlet temperatures.",
   "Hydrotest or leak test bundles after cleaning.",
  ],
  api571: ["3.20"],
  references: ["API RP 572 §10.4.2, Annex A", "API 510 §5.12"],
 },
 'boiler-water': {
  kind: "Corrosion — boiler water and condensate",
  mechanism: "Corrosion in boiler feedwater, steam and condensate systems. Dissolved oxygen gives pitting; carbon dioxide in condensate gives grooving; and in feedwater and wet-steam lines with low-oxygen, high-velocity flow, flow-accelerated corrosion (FAC) thins carbon steel. Relevant to steam systems, deaerators, economisers and HRSG piping.",
  affected: [
   "Carbon steel and low-alloy steel piping, deaerators, feedwater heaters, low-pressure economisers, feedwater lines and condensate return lines in steam systems and HRSGs.",
  ],
  criticalFactors: [
   "Dissolved oxygen and CO2; feedwater pH and treatment (oxygen scavenger, amines).",
   "For FAC: water temperature, pH, low oxygen, velocity, geometry and low chromium content of the steel.",
   "Start-up and layup practice.",
  ],
  appearance: [
   "Oxygen pitting with rust tubercles; smooth grooving along the bottom of condensate lines.",
   "FAC: wall thinning with a scalloped or orange-peel surface at bends, reducers and downstream of valves.",
   "Black magnetite layers removed at FAC sites.",
  ],
  mitigation: [
   "Deaeration and chemical treatment; proper layup.",
   "Condensate amine treatment.",
   "For FAC, adjust water chemistry and use chromium-bearing steels at susceptible locations.",
  ],
  inspection: [
   "UT scanning of susceptible bends, tees and reducers; radiography.",
   "Trend thickness readings at FAC-susceptible locations.",
   "Monitor water chemistry: oxygen, pH and iron transport.",
  ],
  api571: ["3.9"],
  references: ["API RP 574 §7.4.4", "API RP 572 §10.3.2"],
 },
 sulfidation: {
  kind: "Corrosion — high temperature",
  mechanism: "Corrosion of carbon steel and other alloys by sulfur compounds at high temperature, usually without free water. Carbon steel becomes susceptible from about 260 °C (500 °F). Carbon steel with very low silicon content can corrode much faster than higher-silicon steel in the same circuit, which is why API 570 calls for material verification.",
  affected: [
   "Carbon steel, low-alloy steels, 400- and 300-series stainless steels (resistance increases with chromium).",
   "Hot hydrocarbon piping and vessels in crude, vacuum, coker, FCC and hydroprocessing units.",
  ],
  criticalFactors: [
   "Temperature, sulfur content and the type of sulfur compounds.",
   "Chromium content of the alloy, and silicon content of carbon steel.",
   "Absence of hydrogen (with hydrogen present, see high-temperature H2/H2S corrosion).",
  ],
  appearance: [
   "Uniform thinning or localized attack covered by an iron sulfide scale.",
   "Individual low-silicon components thinning faster than adjacent pipe.",
   "Thicker iron sulfide scale on low-silicon components.",
  ],
  mitigation: [
   "Upgrade to chromium-bearing alloys.",
   "Specify minimum silicon content for carbon steel in hot sulfur service.",
   "Control temperature within IOWs.",
  ],
  inspection: [
   "UT thickness at CMLs with extra coverage on each component; radiography.",
   "Material verification of carbon steel components in sulfidation service (API 570 §5.12.2; API RP 939-C).",
   "Material verification by silicon analysis where required (API 570 §5.12.2).",
  ],
  api571: ["3.61"],
  references: ["API 570 §5.12.2", "API RP 939-C", "API RP 578"],
 },
 h2h2s: {
  kind: "Corrosion — high temperature with hydrogen",
  mechanism: "Corrosion by H2S in the presence of hydrogen at high temperature, typically above about 260 °C (500 °F), in hydroprocessing units. Hydrogen changes the protective behaviour of the sulfide scale, so rates can be higher than for sulfidation without hydrogen.",
  affected: [
   "Carbon and low-alloy steels; 300-series stainless steels resist better.",
   "Reactor feed and effluent piping, reactors, exchangers and heater outlets in hydrotreaters and hydrocrackers.",
  ],
  criticalFactors: [
   "Temperature, which increases the rate sharply.",
   "H2S concentration and hydrogen partial pressure.",
   "Chromium content of the alloy.",
  ],
  appearance: [
   "Uniform thinning with a thin, adherent iron sulfide scale.",
   "Scale that may spall in thick layers on low-alloy steel.",
   "Faster thinning at hotter locations in the circuit.",
  ],
  mitigation: [
   "Upgrade to stainless steels or high-chromium alloys.",
   "Keep temperatures within IOWs.",
   "Verify materials to avoid low-alloy mix-ups.",
  ],
  inspection: [
   "UT thickness and radiography.",
   "Material verification of alloy components.",
   "Monitor process temperatures against IOWs.",
  ],
  api571: ["3.35"],
  references: ["API RP 572 §10.3.2", "API RP 574 §7.4.4"],
 },
 naphthenic: {
  kind: "Corrosion — high temperature",
  mechanism: "Corrosion by naphthenic acids in crude oil and its fractions, mainly between about 177 °C and 400 °C (350 °F and 750 °F). It is driven by acid content and velocity and often appears as sharp-edged local attack in high-velocity areas.",
  affected: [
   "Carbon steel and low-alloy steels; molybdenum-bearing stainless steels such as 316 and 317 resist better.",
   "Crude and vacuum unit heater outlets, transfer lines, side-cut piping and column internals.",
  ],
  criticalFactors: [
   "Total acid number of the crude or cut.",
   "Temperature, velocity and turbulence, including two-phase flow.",
   "Vaporisation and condensation zones.",
   "Sulfur content, which can be partly protective.",
  ],
  appearance: [
   "Sharp-edged pits, grooves and gouges in high-velocity zones.",
   "Clean surfaces, free of scale, in the attacked area.",
  ],
  mitigation: [
   "Blend crudes to limit acid number.",
   "Upgrade to molybdenum-bearing alloys.",
   "Reduce velocity in hot circuits and use naphthenic acid inhibitors.",
  ],
  inspection: [
   "UT scanning and radiography of high-velocity areas.",
   "Electrical resistance probes in hot circuits.",
   "Monitor crude acid number and temperatures.",
  ],
  api571: ["3.46"],
  references: ["API RP 574 §7.4.4"],
 },
 htha: {
  kind: "Metallurgical — hydrogen attack",
  mechanism: "Damage to steel at high temperature in hydrogen service: hydrogen diffuses in and reacts with carbides to form methane, causing decarburization and internal fissures that link into cracks. Susceptibility is assessed against API RP 941 operating limit curves.",
  affected: [
   "Carbon steel and C-0.5Mo steel especially; Cr-Mo steels are more resistant within their limits.",
   "Hydroprocessing reactors, exchangers, separators and piping, and hydrogen plants.",
  ],
  criticalFactors: [
   "Temperature, hydrogen partial pressure and time, and position relative to the API RP 941 curves.",
   "Non-PWHT carbon steel welds, which are more susceptible.",
   "Higher stress and cold-worked areas.",
   "Process upsets that raise temperature or hydrogen pressure.",
  ],
  appearance: [
   "Not visible from the surface early on: internal fissures and decarburization.",
   "Fissures near welds, especially non-PWHT welds.",
   "Surface decarburization, blistering or cracking in later stages.",
  ],
  mitigation: [
   "Select materials to API RP 941 and stay within its operating limits.",
   "Replace susceptible components or upgrade material.",
  ],
  inspection: [
   "Specialist advanced UT (for example phased array and TOFD with techniques qualified for HTHA).",
   "Field metallography by replicas or samples.",
   "Monitor operating temperatures and hydrogen partial pressure.",
  ],
  api571: ["3.36"],
  references: ["API RP 941", "API RP 572 §10.4.4"],
 },
 creep: {
  kind: "Metallurgical — creep",
  mechanism: "Slow, time-dependent deformation of metal at high temperature under stress, ending in stress rupture. It starts above a threshold temperature for each material, for example about 370 °C (700 °F) for carbon steel, and accelerates with temperature.",
  affected: [
   "Carbon steel, Cr-Mo steels and stainless steels operating in the creep range.",
   "Heater outlets, transfer lines, hot reactor and FCC piping, high-temperature steam piping and dissimilar welds.",
  ],
  criticalFactors: [
   "Metal temperature: small increases shorten life greatly.",
   "Stress level and time at temperature.",
   "Material grade and condition.",
   "Local hot spots and refractory failures.",
  ],
  appearance: [
   "Bulging, sagging or measurable diameter growth; cracking at welds and stress concentrations.",
   "Internal voids that link into fissures, seen by metallography.",
  ],
  mitigation: [
   "Control metal temperature within design limits.",
   "Repair refractory and fix the cause of hot spots.",
   "Use materials rated for the temperature.",
  ],
  inspection: [
   "Strain or diameter measurements; infrared surveys for hot spots; metallographic replicas; UT for cracks.",
   "Remaining-life assessment from temperature history.",
   "Thermocouples on hot spots and temperature records.",
  ],
  api571: ["3.23"],
  references: ["API RP 574 §7.5.6, §10.1.7", "API RP 572 §10.4.4"],
 },
 temper: {
  kind: "Metallurgical — embrittlement",
  mechanism: "Loss of toughness in some low-alloy steels (notably 2.25Cr-1Mo and older 1.25Cr-0.5Mo) after long service between about 343 °C and 577 °C (650 °F and 1070 °F). The steel behaves normally at operating temperature but is brittle when cold, so start-up and shut-down are the risk.",
  affected: [
   "2.25Cr-1Mo and other Cr-Mo steels, particularly older heats with high impurity levels.",
   "Hydroprocessing reactors and separators, piping and exchangers in hot service.",
  ],
  criticalFactors: [
   "Alloy composition and impurities such as phosphorus, tin, antimony and arsenic.",
   "Time in the embrittling range.",
   "Thick sections.",
   "Pressurization at low temperature during start-up.",
  ],
  appearance: [
   "No visible thinning or distortion; revealed only by toughness testing or by a brittle fracture.",
   "A brittle fracture starting at a flaw.",
  ],
  mitigation: [
   "Set and follow a minimum pressurization temperature.",
   "Hold equipment at temperature before full pressurization.",
   "Use controlled-composition steels for new and replacement parts.",
  ],
  inspection: [
   "Material records and toughness test coupons.",
   "NDE to find flaws before start-up after repairs.",
  ],
  api571: ["3.63"],
  references: ["API 510 §5.8.7", "API RP 572 §10.4.4"],
 },
 polythionic: {
  kind: "Cracking — stress corrosion",
  mechanism: "Intergranular stress corrosion cracking of sensitized austenitic stainless steels and nickel alloys. Sulfide scale formed in service reacts with moisture and oxygen during shut-down to form polythionic acids, so the damage happens when equipment is opened, not while it runs.",
  affected: [
   "Sensitized 300-series stainless steels and some nickel alloys.",
   "Hydroprocessing, FCC, heater and other sulfur-bearing hot-service components.",
  ],
  criticalFactors: [
   "Sensitization from service temperature or welding.",
   "Sulfide scale combined with air and moisture during shut-down.",
   "Residual and applied tensile stress.",
  ],
  appearance: [
   "Fine intergranular cracks near welds and in thin sections.",
   "Leaks found after start-up following an outage.",
  ],
  mitigation: [
   "Shut-down protection: nitrogen purge, alkaline wash or keeping metal above the dew point (NACE SP0170).",
   "Use low-carbon or stabilized grades with thermal stabilization.",
  ],
  inspection: [
   "PT of welds and thin parts.",
   "Phased array UT of welds.",
   "Check that shut-down protection was applied before opening.",
  ],
  api571: ["3.52"],
  references: ["NACE SP0170", "API RP 572 §10.3.2"],
 },
 'hydrogen-embrittlement': {
  kind: "Cracking — hydrogen",
  mechanism: "Loss of ductility and cracking when atomic hydrogen enters high-strength or hard steel under tensile stress. Hydrogen may come from wet H2S corrosion, cathodic protection, electroplating or welding. Cracking is most likely near ambient temperature.",
  affected: [
   "High-strength steels and bolting, hard welds and heat-affected zones, and components under cathodic protection.",
  ],
  criticalFactors: [
   "Material strength and hardness.",
   "A hydrogen source: wet H2S corrosion, cathodic protection, electroplating or welding.",
   "Tensile stress.",
   "Temperature near ambient, where cracking is most likely.",
  ],
  appearance: [
   "Surface or subsurface cracks, often intergranular, at hard zones and bolt threads.",
   "Delayed cracking hours or days after welding.",
  ],
  mitigation: [
   "Control hardness and strength of welds and bolting.",
   "Use low-hydrogen welding with preheat and post-heat.",
   "Bake out hydrogen before repairs where required.",
  ],
  inspection: [
   "Wet fluorescent MT of welds.",
   "UT to size cracks.",
   "Hardness testing of welds and bolting.",
  ],
  api571: ["3.40"],
  references: ["API RP 577", "API RP 572 §10.3.2"],
 },
 dmw: {
  kind: "Cracking — dissimilar welds",
  mechanism: "Cracking of welds joining ferritic steel to austenitic stainless steel, mainly at elevated temperature. The difference in thermal expansion and carbon migration across the fusion line create high stresses and a weakened zone, so cracks form on the ferritic side, especially with thermal cycling.",
  affected: [
   "Ferritic-to-austenitic welds in hot piping, heater outlets, transfer lines and vessel nozzles.",
  ],
  criticalFactors: [
   "Operating temperature and thermal cycling, including start-up and shut-down rate.",
   "Filler metal type: nickel-base fillers perform better than stainless fillers.",
   "Joint design and external loads.",
  ],
  appearance: [
   "Cracks at the toe or along the fusion line on the ferritic side.",
   "Oxide notching along the fusion line.",
  ],
  mitigation: [
   "Use nickel-base filler metals.",
   "Locate the joint at a lower temperature.",
   "Reduce thermal cycling and external loads.",
  ],
  inspection: [
   "PT or MT of the surface.",
   "UT, phased array or radiography of the fusion line.",
  ],
  api571: ["3.26"],
  references: ["API RP 577", "API RP 574 §10.3.1"],
 },
 refractory: {
  kind: "Protection system — refractory",
  mechanism: "Deterioration of internal refractory linings through cracking, spalling, erosion, thermal shock, anchor failure and chemical attack. Once the lining fails, the steel shell overheats and can bulge, crack or corrode.",
  affected: [
   "Refractory-lined vessels and piping: FCC reactors, regenerators and cyclones, sulfur recovery units and transfer lines.",
  ],
  criticalFactors: [
   "Refractory type, installation quality, anchors and dry-out.",
   "Thermal cycling and rapid heat-up or cool-down.",
   "Erosion by catalyst flow.",
  ],
  appearance: [
   "Cracked, spalled, missing or eroded lining.",
   "External hot spots and discoloured paint on the shell.",
  ],
  mitigation: [
   "Select suitable materials and control installation and dry-out.",
   "Control heat-up and cool-down rates.",
   "Repair refractory at turnarounds.",
  ],
  inspection: [
   "Infrared thermography and temperature-indicating paint for hot spots in service.",
   "Visual inspection and hammer testing when opened.",
  ],
  api571: ["3.53"],
  references: ["API RP 572 §5.3.2, §10.3.5", "API RP 574 §10.1.7"],
 },
 dealloying: {
  kind: "Corrosion — selective leaching",
  mechanism: "Selective removal of one element from an alloy, leaving a weak, porous residue of the original shape. Examples are dezincification of brass and admiralty, and denickelification of copper-nickel alloys, mainly in exchanger tubes and cooling water service.",
  affected: [
   "Brass, admiralty brass, aluminium bronze and copper-nickel alloys, and some cast irons.",
   "Exchanger tubes, tubesheets and valve trim in water service.",
  ],
  criticalFactors: [
   "Alloy composition without inhibiting additions.",
   "Water chemistry and temperature.",
   "Stagnant or low-flow conditions.",
  ],
  appearance: [
   "Colour change to copper-red with little change in dimensions.",
   "Plug-type or layer-type attack.",
  ],
  mitigation: [
   "Use inhibited alloys or alternative materials.",
   "Control water chemistry.",
  ],
  inspection: [
   "Eddy current of tubes.",
   "Tube sampling with metallography.",
   "Visual check for colour change.",
  ],
  api571: ["3.24"],
  references: ["API RP 572 §10.4.2, Annex A"],
 },
 distortion: {
  kind: "Structural — deformation",
  mechanism: "Permanent deformation from loads beyond capacity: piping sag and misalignment, dents and buckles from impact, vacuum collapse, thermal bowing, overheating bulges, failed or bottomed-out supports, and settlement of foundations.",
  affected: [
   "Piping runs and supports, expansion joints, vessel shells and heads, nozzles and skirts.",
  ],
  criticalFactors: [
   "Support design and condition, including failed or wrongly set springs.",
   "Thermal growth with restraint.",
   "Vacuum, steam-out and impact loads.",
   "Overheating and foundation settlement.",
  ],
  appearance: [
   "Sagging, bowed or misaligned lines.",
   "Lifted shoes and bottomed-out or topped-out springs.",
   "Dents and bulges on shells and pipes.",
  ],
  mitigation: [
   "Maintain supports and spring settings and correct misalignment.",
   "Protect equipment against vacuum.",
   "Carry out a stress analysis where needed (API 570 §7.8).",
  ],
  inspection: [
   "External visual inspection of alignment and supports.",
   "Dimensional and laser surveys.",
   "Check deformed areas for cracks.",
  ],
  api571: [],
  references: ["API 570 §5.5.5, §7.8", "API RP 574 §10.1.3, §10.1.4", "API RP 572 §10.2.2, §10.4.3"],
 },
 cracks: {
  kind: "Observed condition — cracks and leaks",
  mechanism: "A crack, weld defect or leak is a finding, not a cause. Identify the mechanism behind it before repair, because the cause decides the repair and the follow-up inspection. Common causes are fatigue, stress corrosion cracking, hydrogen damage, creep, brittle fracture and original fabrication flaws.",
  affected: [
   "Welds and heat-affected zones, socket and branch welds on small-bore piping, nozzles, flanges, bends and attachments.",
  ],
  criticalFactors: [
   "Weld quality, residual stress, hardness and PWHT status.",
   "Loads and vibration.",
   "Service environment and temperature.",
  ],
  appearance: [
   "Linear indications at welds and weld toes.",
   "Leaks, staining or weeps.",
   "Branched cracks suggest stress corrosion; straight cracks suggest fatigue or brittle fracture.",
  ],
  mitigation: [
   "Find the cause before repairing.",
   "Repair under API 570 Section 8 or API 510 Section 8 with qualified procedures.",
   "Remove the load or environment causing the cracking.",
  ],
  inspection: [
   "MT, PT, eddy current or ACFM for surface cracks.",
   "UT, phased array or TOFD for sizing; radiography for butt welds.",
   "In-service weld inspection per API 570 §5.14 and API 510 §5.10; NDE of repairs per API 510 §8.7 and API 570 §8.2.7.",
  ],
  api571: [],
  references: ["API 570 §5.14, Section 8", "API 510 §5.10, Section 8", "API RP 577"],
 },
 coating: {
  kind: "Protection system — coatings, linings and cladding",
  mechanism: "Loss of the protection given by external coatings, internal linings, cladding or weld overlay through ageing, permeation, disbondment, cracking, mechanical damage or heat. Once it fails, the base metal beneath corrodes, often faster at small defects than on bare metal.",
  affected: [
   "External coatings and coatings under insulation.",
   "Internal organic and metallic linings, alloy cladding and weld overlay.",
  ],
  criticalFactors: [
   "Compatibility with the process and temperature.",
   "Application quality.",
   "Thermal cycling and mechanical damage.",
  ],
  appearance: [
   "Blistering, cracking, disbondment and rust spotting.",
   "Bulged or cracked liners.",
   "Cracked or disbonded cladding or overlay.",
  ],
  mitigation: [
   "Select suitable systems and control surface preparation and application.",
   "Repair defects promptly.",
   "Follow API 510 §8.3.4 for overlay and cladding repairs.",
  ],
  inspection: [
   "Visual inspection, holiday and adhesion testing.",
   "UT or PT of cladding and overlay.",
   "Check the base metal behind every defect.",
  ],
  api571: [],
  references: ["API 510 §8.3.4", "API RP 572 §5.3.2, §10.3.5, §10.3.6", "API RP 574 §5.3.2, §7.5.4"],
 },
 wear: {
  kind: "Mechanical — wear and fretting",
  mechanism: "Loss of material from rubbing, fretting, impact or abrasion between parts: piping sliding on supports, tubes rubbing at baffles, valve and internal parts in contact, and impact damage during maintenance.",
  affected: [
   "Pipe at supports and guides, exchanger tubes at baffles, tray and internal parts, valve trims and bolting.",
  ],
  criticalFactors: [
   "Relative movement and vibration.",
   "Contact pressure and missing wear pads.",
   "Corrosion acting together with wear.",
  ],
  appearance: [
   "Flat worn spots and grooves.",
   "Polished surfaces and local thinning at contact points.",
  ],
  mitigation: [
   "Fit wear pads and correct supports.",
   "Reduce vibration.",
   "Check baffle clearances and tube support.",
  ],
  inspection: [
   "Visual inspection at contact points.",
   "Lift or UT at supports.",
   "Eddy current of tubes at baffles.",
  ],
  api571: [],
  references: ["API RP 574 §7.4.5, §7.4.6", "API RP 572 §10.4.3"],
 },
 blockage: {
  kind: "Functional — fouling and blockage",
  mechanism: "Loss of function from fouling, plugging or seizure: blocked pressure-relief inlets or outlets, plugged drains, vents and instrument connections, fouled exchanger tubes, and damaged or displaced internals. The consequence may be overpressure, loss of heat transfer, or under-deposit corrosion.",
  affected: [
   "Pressure-relief devices and their piping, small-bore connections, exchanger tubes, trays, distributors and demisters.",
  ],
  criticalFactors: [
   "Fouling or polymerizing services.",
   "Coke, salts and corrosion products.",
   "Debris left after maintenance.",
  ],
  appearance: [
   "Plugged connections and deposits.",
   "Damaged or missing internals.",
   "Poor performance, such as high pressure drop or low heat transfer.",
  ],
  mitigation: [
   "Cleaning programmes and filtration.",
   "Design for access.",
   "Inspect and test relief devices at set intervals.",
  ],
  inspection: [
   "Visual inspection when opened.",
   "PRD inspection and testing (API 570 §6.7; API 510 §6.6).",
   "Performance monitoring.",
  ],
  api571: [],
  references: ["API 570 §6.7", "API 510 §6.6", "API RP 576", "API RP 572 Annex B"],
 },
 fire: {
  kind: "Damage from fire or overheating",
  mechanism: "Exposure to fire or excessive temperature reduces strength, distorts components, can change the microstructure and properties, and damages coatings, gaskets and bolting. Quenching by firewater can add cracking.",
  affected: [
   "Piping, vessels, supports, flanged joints, gaskets and bolting, insulation and fireproofing.",
  ],
  criticalFactors: [
   "Peak temperature and duration of exposure.",
   "Load carried during exposure.",
   "Material, heat treatment and cooling rate.",
  ],
  appearance: [
   "Distortion and sagging.",
   "Heat tint, scaling and burnt coatings.",
   "Leaking flanges and relaxed bolting.",
  ],
  mitigation: [
   "Fireproofing, fire protection and adequate layout.",
   "Assess before return to service.",
  ],
  inspection: [
   "Map heat-exposure zones and assess each in a fitness-for-service evaluation.",
   "Hardness testing and metallographic replicas.",
   "Dimensional checks and NDE of welds and flanges.",
  ],
  api571: [],
  references: ["API 570 §7.7", "API 510 §7.5", "API RP 574 §10.6.2", "API RP 572 §10.4.4"],
 },
 freeze: {
  kind: "Mechanical — freezing",
  mechanism: "Rupture or bulging when water trapped in a line or vessel freezes and expands. Typical locations are deadlegs, low points, drains, instrument connections, idle lines and equipment not drained after hydrotest.",
  affected: [
   "Piping, valves, instrument connections and drains holding water in cold weather.",
  ],
  criticalFactors: [
   "Trapped water in deadlegs, low points and idle lines.",
   "Ambient temperature.",
   "Missing or failed tracing and insulation.",
  ],
  appearance: [
   "Longitudinal splits and bulges.",
   "Cracked valve bodies.",
   "Leaks found during thaw.",
  ],
  mitigation: [
   "Drain and blow down idle lines.",
   "Heat trace and insulate.",
   "Avoid low points that collect water.",
  ],
  inspection: [
   "Check tracing before winter.",
   "Visual and leak checks after cold spells, focusing on deadlegs, drains and low points.",
  ],
  api571: [],
  references: ["API RP 574 §7.5.8"],
 },
 'joint-leak': {
  kind: "Functional — flanged joint integrity",
  mechanism: "Leakage at flanged joints from loss of bolt load, gasket damage, flange face damage, misalignment or external loads. Bolting may also corrode or crack. Leaks can lead to fire, external corrosion and further damage.",
  affected: [
   "Flanges, gaskets, studs and nuts of piping, vessel nozzles, manways and exchanger channels.",
  ],
  criticalFactors: [
   "Assembly practice and bolt load.",
   "Gasket type.",
   "Thermal cycling and external piping loads.",
   "Corrosion of bolting.",
  ],
  appearance: [
   "Weeps, stains and deposits at the joint.",
   "Corroded or necked studs.",
   "Damaged flange faces when opened.",
  ],
  mitigation: [
   "Controlled bolting per ASME PCC-1.",
   "Correct gaskets.",
   "Fix misalignment and excessive loads; replace corroded bolting.",
  ],
  inspection: [
   "Visual inspection of joints and bolting (API 570 §5.15; API 510 §5.11).",
   "Check gasket faces when opened.",
   "Check bolt engagement and stud condition.",
  ],
  api571: [],
  references: ["API 570 §5.15", "API 510 §5.11", "ASME PCC-1", "API RP 574 §10.2.3"],
 },
};
