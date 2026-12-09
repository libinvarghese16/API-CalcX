// Original damage guidance for piping (API 570 / API RP 574) and pressure vessels
// (API 510 / API RP 572), drawn from API RP 571 (3rd ed., 2020) and industry
// practice. Part A: corrosion and environmental cracking common to both.
import type { DamageGuidance } from "./tank-damage-guidance.ts";

export const processGuidanceA: Record<string, DamageGuidance> = {
 'metal-loss': {
  kind: "Corrosion — metal loss",
  mechanism: "Loss of wall thickness by corrosion, either spread over the surface (general) or concentrated in pits, grooves and patches (localized). It is the most common finding in piping and vessels and the basis of corrosion rates, remaining life and inspection intervals. It describes the result, not the cause: name the controlling mechanism so the rate can be trusted and the right mitigation chosen.",
  affected: [
   "All metallic piping and vessel components, internal and external surfaces.",
   "Locations where the environment changes: injection and mixing points, deadlegs, liquid-vapour interfaces, low points, changes in direction and areas downstream of control valves.",
  ],
  criticalFactors: [
   "Process chemistry: water, acids, chlorides, sulfur compounds, oxygen, pH and contaminants.",
   "Temperature and its effect on both the corrosion rate and where water condenses.",
   "Flow regime: stagnant zones collect water and deposits; turbulent zones strip protective scale.",
   "Material selection, corrosion allowance and the condition of linings, cladding and coatings.",
   "Operating outside integrity operating windows (IOWs), including start-up and upset conditions.",
  ],
  appearance: [
   "General: even thinning with a roughened surface under scale or deposits.",
   "Localized: pits, grooves along the bottom of horizontal lines, wall loss at the outer radius of bends, and patches under deposits.",
   "Corrosion product colour and texture often hint at the mechanism (black sulfide, red-brown oxide, white or green salts).",
  ],
  mitigation: [
   "Select materials and corrosion allowance for the actual service, and upgrade where rates are high.",
   "Control process chemistry within IOWs: water removal, neutralizers, inhibitors and wash water.",
   "Use internal linings, cladding or coatings where appropriate.",
   "Redesign deadlegs, low points and injection points that concentrate corrosion.",
  ],
  inspection: [
   "UT thickness at condition monitoring locations (CMLs) chosen for the expected mechanism; radiography for small-bore and insulated lines.",
   "Scanning (automated UT, phased array, profile radiography) where loss is localized and spot readings can miss it.",
   "Calculate short- and long-term corrosion rates and remaining life, and set intervals from them (API 570 §7.1–7.2; API 510 §7.1–7.2).",
   "Corrosion probes, coupons and process monitoring between inspections.",
  ],
  api571: [],
  references: ["API 570 §5.4, §5.6, §7.1", "API 510 §5.4, §5.6, §7.1, §7.4", "API RP 574 §7.3", "API RP 572 §10.4.1"],
 },
 atmospheric: {
  kind: "Corrosion — external",
  mechanism: "External corrosion of uninsulated steel exposed to the weather. Moisture from rain, dew or fog forms an electrolyte with oxygen and airborne contaminants. Coastal, marine, industrial and hot humid sites are the most aggressive, especially where surfaces stay wet.",
  affected: [
   "Carbon and low-alloy steel piping, vessels, supports, bolting and structural steel; galvanized steel once the zinc is consumed.",
  ],
  criticalFactors: [
   "Time of wetness, with crevices and surfaces that hold water corroding fastest.",
   "Airborne chlorides, sulfur compounds and dust; cooling-tower drift and steam leaks.",
   "Metal temperature: wet surfaces at moderate temperature corrode fastest; equipment cycling through the dew point is vulnerable.",
   "Coating condition and design details that trap water.",
  ],
  appearance: [
   "General or patchy thinning under rust; pitting under rust nodules in salty air.",
   "Coating breakdown at welds, edges, flanges and bolting.",
   "Concentrated loss at pipe supports, under clamps and in crevices.",
  ],
  mitigation: [
   "Maintain a coating system suited to the environment.",
   "Remove water traps; seal or drain crevices; use corrosion-resistant fasteners.",
   "Keep steam and water leaks under control near equipment.",
  ],
  inspection: [
   "External visual inspection at the intervals set by API 570 and API 510, with UT where loss is found.",
   "Lift or inspect at supports and clamps where hidden loss is common.",
   "Record coating condition to plan maintenance painting.",
  ],
  api571: ["3.8"],
  references: ["API 570 §5.5.5, §6.4", "API 510 §5.5.4, §6.4", "API RP 574 §10.1.6", "API RP 572 §10.2.2"],
 },
 soil: {
  kind: "Corrosion — soil side",
  mechanism: "Corrosion of buried or soil-contacting steel, including piping at the soil-to-air interface where it enters or leaves the ground. Moisture, salts and oxygen differences in the soil set up corrosion cells; coatings and cathodic protection are the main defences.",
  affected: [
   "Buried carbon steel and cast iron piping, piping at grade, and vessel supports or skirts in contact with soil.",
  ],
  criticalFactors: [
   "Soil moisture, resistivity, chlorides, sulfates and acidity.",
   "Coating type, age and holidays; effectiveness of cathodic protection and stray currents.",
   "The soil-to-air interface, where moisture and oxygen are both plentiful.",
   "Metal temperature: hot buried lines corrode faster.",
  ],
  appearance: [
   "External thinning with a roughened surface and local deep pits.",
   "Damaged, disbonded or missing coating at the corroded areas.",
   "Severe local loss just below grade at the soil-to-air interface.",
  ],
  mitigation: [
   "Coat buried piping and maintain cathodic protection.",
   "Seal and protect the soil-to-air interface; keep soil from building up against above-grade piping.",
   "Use suitable backfill that does not damage the coating.",
  ],
  inspection: [
   "Above-grade surveillance, pipe-to-soil potential and close-interval surveys, and coating holiday surveys (API 570 §9.2).",
   "Excavate at the soil-to-air interface and at indications; guided-wave UT or in-line inspection where possible.",
   "Pressure or leak testing to the intervals in API 570 §9.2.6.",
  ],
  api571: ["3.57"],
  references: ["API 570 Section 9", "API RP 574 §7.4.3, §7.4.8"],
 },
 mic: {
  kind: "Corrosion — biological",
  mechanism: "Corrosion caused or accelerated by bacteria, algae or fungi living in biofilms and deposits. It needs water and is favoured by stagnant or low-flow conditions, such as deadlegs, firewater, cooling water, hydrotest water left in equipment, and storage or water-handling systems.",
  affected: [
   "Carbon and low-alloy steels, stainless steels (under deposits and at welds), aluminium and copper alloys.",
   "Firewater and cooling water piping, exchangers, deadlegs, low points and equipment left wet after hydrotest.",
  ],
  criticalFactors: [
   "Water with nutrients and stagnant or intermittent flow.",
   "Moderate temperature and deposits that create oxygen-free zones under biofilms.",
   "Untreated or poorly drained hydrotest water.",
  ],
  appearance: [
   "Local pits under tubercles or slime, often cup-shaped with terraced walls.",
   "Black sulfide deposits and a rotten-egg odour when opened.",
   "On stainless steel: small surface openings at welds over larger subsurface cavities.",
  ],
  mitigation: [
   "Keep flow going, eliminate deadlegs and drain systems that are not in use.",
   "Treat water with biocides and keep up mechanical cleaning.",
   "Use treated hydrotest water, then drain and dry promptly.",
  ],
  inspection: [
   "Water sampling for bacteria; deposit analysis to confirm MIC.",
   "UT scanning or radiography of low points, deadlegs and stagnant zones.",
   "Visual inspection of exchanger heads and vessel bottoms when opened.",
  ],
  api571: ["3.45"],
  references: ["API RP 574 §7.4.2", "API RP 572 §10.3.6"],
 },
 concentration: {
  kind: "Corrosion — localized",
  mechanism: "Localized corrosion where part of a surface is shielded by a deposit, crevice or gasket and sees a different environment (usually less oxygen) from the rest. The shielded area becomes the anode and corrodes. It covers crevice corrosion, under-deposit corrosion and attack at liquid levels.",
  affected: [
   "Carbon steel, stainless steel and copper alloys.",
   "Flange faces and gaskets, threaded joints, tube-to-tubesheet crevices, under deposits in vessel bottoms and exchanger tubes, and pipe-to-support contact points.",
  ],
  criticalFactors: [
   "Crevices from gaskets, threads, rolled joints, lap joints and supports.",
   "Deposits, fouling and stagnant liquid.",
   "Chlorides and wet-dry cycling.",
  ],
  appearance: [
   "Pitting or trough-like attack at the edge or inside of crevices and under deposits.",
   "Rings of attack around deposit footprints; grooves at gasket edges.",
   "Attack at the edge of gaskets that shows as a groove in the flange face or pipe bore.",
  ],
  mitigation: [
   "Design out crevices; use seal welds and suitable gaskets.",
   "Keep equipment clean and flowing; remove deposits during turnarounds.",
   "Use materials resistant to crevice attack in chloride service.",
  ],
  inspection: [
   "Visual inspection of flange faces and crevices when opened.",
   "UT or radiography at supports and under known deposit zones.",
   "Radiography or specialist techniques (for example guided-wave or EMAT) at inaccessible contact points.",
   "Check under deposits after cleaning; record pit depth and density.",
  ],
  api571: ["3.19"],
  references: ["API RP 574 §7.4.5, §10.2.3", "API RP 572 §10.3.6, §10.3.7"],
 },
 cui: {
  kind: "Corrosion — under insulation",
  mechanism: "External corrosion beneath insulation or fireproofing caused by water that gets in and stays against the metal. It is one of the leading causes of piping and vessel leaks because the damage is hidden until the insulation is removed.",
  affected: [
   "Carbon and low-alloy steel, most active from about −12 °C to 175 °C (10 °F to 350 °F), worst at about 100 °C to 121 °C (212 °F to 250 °F).",
   "Austenitic and duplex stainless steels, which can pit and suffer external chloride stress corrosion cracking under wet insulation (about 60 °C to 205 °C, 140 °F to 400 °F).",
  ],
  criticalFactors: [
   "Operating temperature in the ranges above, or intermittent and cyclic service.",
   "Water entry at damaged jacketing, penetrations, supports, terminations and low points.",
   "Absorbent or chloride-bearing insulation; absence of a coating under insulation.",
   "Marine climate, cooling-tower drift, deluge and steam tracing leaks.",
  ],
  appearance: [
   "Severe localized loss under loose, flaky scale when the insulation is removed.",
   "Outside signs: rust staining, bulged or damaged jacketing, missing sealant, wet insulation.",
   "Fine branched cracking on stainless steel.",
  ],
  mitigation: [
   "High-performance coating under insulation (for example immersion-grade epoxy or thermally sprayed aluminium).",
   "Maintain jacketing and seals; fit drains at low points; avoid insulating where it is not needed.",
   "Use low-chloride insulation on stainless steel.",
  ],
  inspection: [
   "Prioritise susceptible locations and set extent per API 570 §5.8 and §6.4, API 510 §5.5.6.",
   "Screen with profile radiography, pulsed eddy current, guided-wave UT, infrared or neutron backscatter; confirm with UT after stripping.",
   "Strip at penetrations, supports, terminations, low points and damaged jacketing.",
  ],
  api571: ["3.22"],
  references: ["API 570 §5.8, §6.4", "API 510 §5.5.6", "API RP 574 §7.5.1, §10.1.8", "API RP 583"],
 },
 galvanic: {
  kind: "Corrosion — dissimilar metals",
  mechanism: "Corrosion of the less noble metal where two different metals are electrically connected in a common electrolyte. The more noble metal is protected and the less noble one corrodes faster, most severely when a small anode is coupled to a large cathode.",
  affected: [
   "Carbon steel joined to stainless steel, copper alloys or titanium; aluminium joined to steel.",
   "Exchanger tube-to-tubesheet and baffle contacts, mixed-material flanges and valves, bolting, and piping spool transitions.",
  ],
  criticalFactors: [
   "A conductive liquid bridging the metals (water, condensate, process water, seawater).",
   "Potential difference and the anode-to-cathode area ratio.",
   "Electrical continuity, or the absence of isolation.",
  ],
  appearance: [
   "Local thinning or grooving of the less noble metal right beside the junction.",
   "Attack fading with distance from the joint.",
   "White or green corrosion products on aluminium or copper alloys at the joint.",
  ],
  mitigation: [
   "Avoid dissimilar couples or electrically isolate them.",
   "Coat the more noble metal; keep the anodic part large or easily replaceable.",
   "Use sacrificial anodes in exchanger channels where appropriate.",
  ],
  inspection: [
   "Visual and UT next to dissimilar-metal joints.",
   "Check isolation kits and anode condition at turnarounds.",
   "Monitor sacrificial anode consumption in exchanger channels.",
   "Include dissimilar-metal joints as CMLs where the anodic part carries pressure.",
  ],
  api571: ["3.31"],
  references: ["API RP 574 §7.4.4", "API RP 572 §10.3.2"],
 },
 erosion: {
  kind: "Corrosion — flow assisted",
  mechanism: "Accelerated metal loss from the relative movement of a fluid, entrained solids or droplets over the surface. With erosion-corrosion, the flow removes the protective film so the metal keeps corroding. Damage concentrates where flow changes direction or speed.",
  affected: [
   "All metals; softer alloys and those relying on a protective film are most affected.",
   "Elbows, tees, reducers, downstream of control valves and orifices, pump discharges, nozzles and impingement areas in vessels and exchanger inlets.",
  ],
  criticalFactors: [
   "Velocity, impingement angle and turbulence.",
   "Solids, droplets or two-phase and flashing flow.",
   "Corrosivity of the fluid and hardness of the material.",
  ],
  appearance: [
   "Smooth, clean grooves, gullies, waves or horseshoe-shaped pits aligned with the flow.",
   "Thinning at the outer radius of bends and just downstream of restrictions.",
   "Clean, polished metal where the flow strikes, with no protective scale.",
  ],
  mitigation: [
   "Reduce velocity; use larger radius bends and better geometry.",
   "Fit impingement plates or wear-resistant liners; upgrade to harder or more resistant alloys.",
   "Remove solids upstream.",
  ],
  inspection: [
   "UT scanning of bends, tees and areas downstream of restrictions; profile radiography.",
   "Visual inspection of internals and inlet areas when opened.",
   "Monitor velocity, solids loading and flow changes that move the wear zone.",
   "Inspect impingement plates and wear liners when opened.",
  ],
  api571: ["3.27"],
  references: ["API 570 §5.4.2", "API RP 574 §7.5.2", "API RP 572 §10.3.2"],
 },
 cavitation: {
  kind: "Mechanical — cavitation",
  mechanism: "Damage from vapour bubbles that form where local pressure drops below the vapour pressure of the liquid and then collapse violently against the metal. It is a form of erosion found in pumps, control valves, orifices and sharp restrictions.",
  affected: [
   "Most materials; harder alloys resist better.",
   "Control valve bodies and trim, piping just downstream of valves and orifices, pump casings and impellers.",
  ],
  criticalFactors: [
   "Large pressure drop across a restriction; operating close to the liquid vapour pressure.",
   "Liquid temperature (higher vapour pressure) and flow velocity.",
   "Flashing service or operation far from the valve or pump design point.",
  ],
  appearance: [
   "Sharp-edged, deep, rough pits clustered in a local zone.",
   "Damage just downstream of the restriction on the pipe wall.",
   "Damage that follows the flow path of the collapsing bubbles, often on one side of the pipe.",
  ],
  mitigation: [
   "Reduce the pressure drop per stage (multi-stage trim, anti-cavitation valves).",
   "Raise downstream pressure or relocate the restriction.",
   "Use harder or cavitation-resistant materials.",
  ],
  inspection: [
   "UT scanning or radiography downstream of valves and orifices.",
   "Inspect valve internals and pump parts when opened; listen for noise and monitor vibration in service.",
   "Review valve sizing and pressure drop where damage is found.",
  ],
  api571: ["3.16"],
  references: ["API RP 574 §4.3, §10.2.4"],
 },
 fatigue: {
  kind: "Cracking — mechanical and vibration",
  mechanism: "Cracking from repeated stress well below yield. In piping, vibration is the most common source (pumps, compressors, flow-induced pulsation, two-phase flow), especially at small-bore connections. In vessels, pressure and temperature cycling and nozzle loads drive it.",
  affected: [
   "All metals.",
   "Small-bore branches and their socket or fillet welds, threaded connections, branch connections, support attachments, nozzle welds and cyclic-service vessels.",
  ],
  criticalFactors: [
   "Stress range and number of cycles; resonance and pulsation.",
   "Stress concentrations: socket welds, fillet welds, weld toes, threads and sharp transitions.",
   "Unsupported or heavy cantilevered branches (valves on small-bore lines).",
  ],
  appearance: [
   "A single straight crack from a weld toe or root, usually transverse to the main stress.",
   "Flat fracture surface with beach marks; often found first as a leak.",
   "Cracks at the toe of socket welds and at the first thread of threaded joints on small-bore branches.",
  ],
  mitigation: [
   "Brace or gusset small-bore connections; add supports and dampers.",
   "Remove the source: pulsation dampers, pump and compressor alignment, change of flow regime.",
   "Use full-penetration welds or improved weld profiles; avoid threaded joints in vibrating service.",
  ],
  inspection: [
   "Vibration surveillance and monitoring of piping and small-bore connections (API 570 §5.5.6).",
   "MT, PT or eddy current of socket welds and weld toes; UT or phased array for depth.",
   "Visual check for movement, loose supports, worn shoes and fretting marks.",
   "Assess vibration against screening criteria and follow up with strain or vibration measurement.",
  ],
  api571: ["3.43"],
  references: ["API 570 §5.5.6, §6.6.1", "API RP 574 §7.5.5, §10.1.5", "API 510 §5.4"],
 },
 'corrosion-fatigue': {
  kind: "Cracking — environment assisted",
  mechanism: "Cracking from cyclic stress in a corrosive environment. The environment removes the fatigue endurance limit, so cracks grow at low stress ranges, often starting from pits. Common in cycling water and steam systems, deaerators, and equipment with rotating or vibrating parts in wet service.",
  affected: [
   "Carbon steel and most alloys in water, steam condensate or other corrosive liquids under cyclic load.",
   "Deaerators, boiler feedwater and condensate piping, cycling steam lines, and welds in cyclic wet service.",
  ],
  criticalFactors: [
   "Cyclic stress from pressure, temperature, vibration or start-up and shut-down.",
   "A corrosive environment, with pits and grooves acting as crack starters.",
   "Low cycle frequency, which gives the environment more time to act on each cycle.",
   "Water chemistry excursions such as oxygen ingress or low pH.",
  ],
  appearance: [
   "Multiple parallel cracks starting from pits or corrosion grooves.",
   "Transgranular, oxide-filled cracks, usually unbranched, with blunt tips and wider at the surface.",
  ],
  mitigation: [
   "Reduce cyclic stress through design, supports and operating practice.",
   "Control water chemistry and use coatings or more resistant alloys.",
   "Grind out pits at stressed welds and smooth weld profiles during repairs.",
  ],
  inspection: [
   "MT or wet fluorescent MT of welds and pitted areas in cyclic wet service.",
   "UT or phased array to size cracks found.",
   "Track cycles and water chemistry to target inspection.",
  ],
  api571: ["3.21"],
  references: ["API RP 574 §7.5.5", "API RP 572 §10.3.2"],
 },
 thermal: {
  kind: "Cracking — thermal",
  mechanism: "Cracking from repeated stress caused by temperature changes where expansion is restrained. In piping and vessels it occurs at mixing points of hot and cold streams, desuperheaters and attemperators, quench points, steam traps and drains, and at thick-to-thin transitions in cycling equipment.",
  affected: [
   "All metals.",
   "Mixing tees, desuperheater and attemperator outlets, injection quills, nozzle welds, skirt-to-shell junctions and exchanger tubesheets.",
  ],
  criticalFactors: [
   "Size and frequency of temperature swings; quenching by cold liquid or condensate.",
   "Restraint and stress concentration at welds and geometry changes.",
   "Steam or condensate slugging and poorly drained steam lines.",
   "Thick sections and abrupt geometry changes.",
  ],
  appearance: [
   "Dagger-shaped, oxide-filled cracks at weld toes; crazed networks on quenched surfaces.",
   "Cracks running across the weld at mixing points, often in a band around the circumference.",
  ],
  mitigation: [
   "Control temperature swings; use thermal sleeves and better mixing designs.",
   "Provide flexibility and smooth transitions; keep condensate drained from steam lines.",
   "Fit liners or thermal sleeves at injection and mixing points.",
  ],
  inspection: [
   "MT or PT at mixing points and transitions; UT or phased array for sizing.",
   "Thermocouples and process records to identify cycling.",
   "Thermocouples at mixing points to measure temperature fluctuations.",
  ],
  api571: ["3.64"],
  references: ["API 570 §5.9", "API RP 574 §7.4.1", "API 510 §5.4"],
 },
 brittle: {
  kind: "Fracture — metallurgical",
  mechanism: "Sudden fracture with little deformation when steel below its ductile-to-brittle transition carries stress and contains a flaw. For piping and vessels the risk is greatest during pressure testing, start-up at low temperature, auto-refrigeration during depressurization, and in older or thick equipment with unknown toughness.",
  affected: [
   "Carbon and low-alloy steels, especially older and thicker equipment without impact testing.",
   "Thick-wall vessels and piping, older equipment without impact testing, light-hydrocarbon systems that can auto-refrigerate, and equipment repaired without impact-tested procedures.",
  ],
  criticalFactors: [
   "Metal temperature compared with the material toughness; auto-refrigeration of light hydrocarbons.",
   "Thickness, flaw size and stress level (including pressure test stress).",
   "Embrittling mechanisms that raise the transition temperature (for example temper embrittlement).",
  ],
  appearance: [
   "Straight, non-branching cracks with little or no deformation or thinning.",
   "Bright, crystalline fracture surface with chevron marks pointing back to the origin.",
   "The origin is usually a weld flaw, notch or existing crack.",
  ],
  mitigation: [
   "Set minimum pressurization temperatures and test temperatures (API 570 §5.11.4; API 510 §5.8.7).",
   "Use impact-tested materials for low-temperature service; remove flaws; apply PWHT where required.",
   "Use impact-tested welding procedures for repairs in low-temperature service.",
   "Review the brittle fracture risk after any change to lower-temperature service.",
  ],
  inspection: [
   "Not progressive: inspect to find flaws, especially after repairs and before pressure tests.",
   "Verify materials and toughness records; consider the weld inspection requirements of API 510 §8.8.",
   "Verify impact test records for new and repair materials.",
  ],
  api571: ["3.11"],
  references: ["API 570 §5.11.4", "API 510 §5.8.7, §8.8", "API RP 574 §7.5.7"],
 },
 chloride: {
  kind: "Cracking — stress corrosion",
  mechanism: "Surface-initiated cracking of austenitic stainless steels and some nickel alloys under tensile stress, temperature and aqueous chlorides. It occurs on process surfaces where chlorides are present and externally under wet insulation or where chloride-laden water evaporates.",
  affected: [
   "300-series stainless steels (most susceptible); duplex steels are more resistant and high-nickel alloys highly resistant.",
   "Stainless piping, tubing, vessel shells, exchanger tubes and bellows.",
  ],
  criticalFactors: [
   "Chloride content, concentration by evaporation, and temperature (usually above about 60 °C, 140 °F).",
   "Tensile stress, especially residual welding and forming stress; oxygen and pH.",
   "Wet-dry cycling and evaporation that concentrate chlorides.",
   "Stagnant zones, crevices and deposits.",
  ],
  appearance: [
   "Fine, highly branched cracks, often in a crazed network, with little visible corrosion.",
   "Cracks can start on the process side or the outside (under insulation).",
   "Leaks with no measurable thinning nearby.",
  ],
  mitigation: [
   "Use resistant alloys; coat stainless steel under insulation; use low-chloride insulation and test water.",
   "Avoid designs that let chlorides concentrate; drain and dry after hydrotest.",
   "Stress relieve where practical; avoid cold work.",
  ],
  inspection: [
   "PT of welds and stressed areas; eddy current for tubes; UT or phased array for sizing.",
   "Strip insulation at hot, wet locations.",
   "Visual check for staining, salt deposits and wet insulation on stainless equipment.",
  ],
  api571: ["3.17"],
  references: ["API RP 574 §7.4.7, §7.5.3", "API RP 572 §10.3.2"],
 },
 'wet-h2s': {
  kind: "Cracking — sour service",
  mechanism: "Hydrogen damage of carbon and low-alloy steel in free water containing H2S: blistering, hydrogen-induced cracking (HIC), stress-oriented HIC (SOHIC) and sulfide stress cracking (SSC). Common in sour water systems, overhead systems, amine units, hydroprocessing effluent and sour gas handling.",
  affected: [
   "Carbon and low-alloy steels: plate with inclusions (blistering, HIC) and hard welds or heat-affected zones (SSC).",
  ],
  criticalFactors: [
   "H2S in free water.",
   "pH: acidic water, or alkaline water containing cyanides.",
   "Temperature from ambient up to around 150 °C.",
   "Steel cleanliness (sulfur and inclusions) for blistering and HIC.",
   "Weld hardness (SSC) and residual stress (SOHIC).",
  ],
  appearance: [
   "Blisters on the wetted surface, which can crack at their edges and link up.",
   "HIC: stepwise internal cracks parallel to the surface.",
   "SOHIC: stacked crack arrays through the thickness near welds.",
   "SSC: surface cracks at hard welds.",
  ],
  mitigation: [
   "HIC-resistant steel for replacements, PWHT and weld hardness control.",
   "Linings, cladding or alloy where severe.",
   "Process changes and inhibitors to reduce H2S and cyanide; water wash.",
  ],
  inspection: [
   "Wet fluorescent MT of welds.",
   "Straight-beam and automated UT grids to map blisters and HIC, monitored over time.",
   "Phased array or TOFD for SOHIC.",
   "Hardness testing of repair welds; hydrogen flux monitoring.",
  ],
  api571: ["3.67"],
  references: ["API 510 §5.4", "API RP 572 §10.3.2", "API RP 574 §7.5.3"],
 },
 caustic: {
  kind: "Corrosion and cracking — alkaline",
  mechanism: "Caustic corrosion is localized loss where sodium or potassium hydroxide concentrates, for example at heated surfaces or by evaporation. Caustic stress corrosion cracking is cracking of stressed carbon steel, mainly at welds that have not been stress relieved. Common in caustic treating, neutralizer injection and boiler water systems.",
  affected: [
   "Carbon and low-alloy steels; 300-series stainless steel at higher temperatures.",
   "Caustic piping and vessels, injection points, steam-traced lines and boiler components.",
  ],
  criticalFactors: [
   "Caustic concentration with metal temperature (see the NACE SP0403 chart for carbon steel).",
   "Concentration at hot spots, steam tracing and steam-out; residual welding stress.",
   "Steam-out or steam tracing of caustic-wetted steel.",
   "Caustic carry-over into steam or boiler systems.",
  ],
  appearance: [
   "Local gouging or grooving where caustic concentrates.",
   "Fine branched intergranular cracks near non-PWHT welds, often oxide-filled.",
   "Cracks parallel to welds in the heat-affected zone or across them.",
   "Salt deposits or weeps at welds where cracks have gone through.",
  ],
  mitigation: [
   "PWHT of carbon steel welds where NACE SP0403 recommends it; nickel alloys for severe service.",
   "Avoid steam tracing and steam-out of caustic-wetted steel; design injection points to disperse caustic.",
   "Wash out caustic before steam-out or hot work.",
   "Design injection to mix caustic quickly away from the pipe wall.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds; UT or phased array for sizing.",
   "Check for salt deposits and weeps at welds; track PWHT status.",
   "Keep a register of PWHT status for welds in caustic service.",
   "Inspect welds downstream of caustic injection points.",
  ],
  api571: ["3.14", "3.15"],
  references: ["NACE SP0403", "API 570 §5.10", "API RP 574 §7.5.3"],
 },
 amine: {
  kind: "Corrosion and cracking — amine",
  mechanism: "Amine corrosion is general or local loss mainly in rich amine loaded with CO2 or H2S, worst at hot, turbulent spots such as regenerator reboilers, lean-rich exchangers and pressure let-down valves. Amine stress corrosion cracking is alkaline cracking at non-PWHT carbon steel welds, mostly in lean amine.",
  affected: [
   "Carbon and low-alloy steels in amine treating: absorbers, regenerators, reboilers, lean-rich exchangers, let-down valve outlets, piping and amine storage.",
  ],
  criticalFactors: [
   "Acid gas loading, heat-stable salts and amine degradation (corrosion).",
   "Temperature and velocity, especially where gas flashes from rich amine.",
   "Residual stress at non-PWHT welds and amine type (cracking); cracking has occurred near ambient temperature.",
   "Oxygen ingress in storage and surge systems.",
  ],
  appearance: [
   "Corrosion: localized loss at hot, turbulent or flashing areas.",
   "Cracking: intergranular, oxide-filled cracks parallel to or across welds in the heat-affected zone, including attachment and repair welds.",
  ],
  mitigation: [
   "Stress relieve welds in line with API RP 945.",
   "Control loading and heat-stable salts with filtration and reclaiming.",
   "Blanket storage tanks with nitrogen.",
   "Use stainless steel at high-velocity and flashing locations.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds, including non-PWHT attachment and repair welds.",
   "Phased array or TOFD for crack sizing; UT for corrosion.",
   "Trend amine analysis (loading, heat-stable salts, iron).",
  ],
  api571: ["3.2", "3.3"],
  references: ["API RP 945", "API RP 572 §10.3.2", "API RP 574 §7.5.3"],
 },
 carbonate: {
  kind: "Cracking — alkaline carbonate",
  mechanism: "Stress corrosion cracking of carbon steel welds that have not been stress relieved, in alkaline sour water containing carbonate. Found in fluid catalytic cracking main fractionator overhead and gas plant systems and in sour water strippers.",
  affected: [
   "Carbon steel piping and vessels with non-PWHT welds in alkaline carbonate-bearing water.",
   "FCC main fractionator overhead and gas plant systems, sour water strippers and some amine regenerator overheads.",
  ],
  criticalFactors: [
   "Alkaline pH and carbonate concentration in the water.",
   "Residual stress at non-PWHT welds, including attachment and repair welds.",
   "Free water at moderate temperature.",
  ],
  appearance: [
   "Fine, branched, mostly intergranular cracks a short distance from the weld, running parallel to it.",
   "Spider-web crack patterns, especially near weld repairs.",
  ],
  mitigation: [
   "PWHT of welds.",
   "Barrier coatings or alloy cladding where PWHT is not practical.",
   "Water wash and inhibitors to control water chemistry.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds.",
   "Phased array or TOFD to size cracks.",
   "Monitor water pH and carbonate.",
  ],
  api571: ["3.12"],
  references: ["API RP 572 §10.3.2", "API RP 574 §7.5.3"],
 },
 ethanol: {
  kind: "Cracking — stress corrosion",
  mechanism: "Stress corrosion cracking of carbon steel in fuel-grade ethanol and its blends. Dissolved oxygen is the main environmental driver and residual welding or fit-up stress provides the tensile stress. Facility piping and fittings at terminals are among the most frequent failure locations.",
  affected: [
   "Carbon steel piping, fittings and welds in fuel-grade ethanol and high-ethanol blends: loading racks, blending lines, terminal piping and tank connections.",
  ],
  criticalFactors: [
   "Dissolved oxygen in the ethanol, the most important factor.",
   "Chlorides, methanol and acidity.",
   "Residual welding stress, fit-up stress and cold work, especially at flanges and branch connections.",
   "Galvanic coupling to more noble metals.",
  ],
  appearance: [
   "Branched, surface-breaking cracks in or next to welds, often found as leaks.",
   "Cracks at both longitudinal and circumferential welds.",
   "Intergranular or mixed crack paths when examined by metallography.",
  ],
  mitigation: [
   "PWHT of piping welds where practical.",
   "Minimise fit-up stress and residual stress in repairs.",
   "Reduce oxygen pick-up and use inhibitors.",
   "Control chloride and methanol in the product.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds.",
   "Phased array or UT to size cracks found.",
   "Leak detection and visual checks at welds; follow API Bulletin 939-E.",
  ],
  api571: ["3.28"],
  references: ["API Bulletin 939-E", "API RP 574 §7.5.3"],
 },
 'sour-water': {
  kind: "Corrosion — acidic sour water",
  mechanism: "Corrosion of carbon steel by acidic water containing H2S, typically at pH 4.5 to 7, sometimes with CO2. Found in overhead systems of crude, coker and fluid catalytic cracking units and in sour water handling where ammonia is low.",
  affected: [
   "Carbon steel overhead piping, condensers, drums, sour water piping and stripper feed systems.",
  ],
  criticalFactors: [
   "H2S concentration and pH; lower pH is more corrosive.",
   "Oxygen ingress, which sharply increases the rate.",
   "Temperature and velocity.",
   "Chlorides and other contaminants.",
  ],
  appearance: [
   "General thinning or local loss under iron sulfide deposits.",
   "Pitting where oxygen enters and under deposits in low-flow zones.",
   "Iron sulfide scale that can be pyrophoric when exposed to air during cleaning.",
  ],
  mitigation: [
   "Exclude oxygen with gas blanketing and tight systems.",
   "Use inhibitors and control water pH.",
   "Keep velocities within design limits; upgrade to stainless or nickel alloys where rates are high.",
  ],
  inspection: [
   "UT scanning and radiography of overhead piping and drums.",
   "Inspect under deposits after cleaning.",
   "Corrosion probes, coupons and monitoring of water pH and composition.",
  ],
  api571: ["3.58"],
  references: ["API 570 §5.4.2", "API RP 574 §7.4.4"],
 },
 'ammonium-bisulfide': {
  kind: "Corrosion — alkaline sour water",
  mechanism: "Highly localized corrosion by water containing ammonium bisulfide (NH4HS), formed when ammonia and H2S dissolve together. Severity rises steeply with NH4HS concentration and velocity. Typical in hydroprocessing reactor effluent air coolers and piping, sour water strippers and FCC gas plants.",
  affected: [
   "Carbon steel; resistance improves with duplex stainless, alloy 825 and higher alloys.",
   "Reactor effluent air cooler tubes, headers and outlet piping, sour water piping and condensers.",
  ],
  criticalFactors: [
   "NH4HS concentration (significant from roughly 2 wt % and increasing sharply above that) and velocity or turbulence.",
   "Wash water rate and distribution; flow imbalance between parallel paths.",
   "Uneven flow distribution through air cooler bundles and headers.",
   "Chloride contamination of the wash water.",
  ],
  appearance: [
   "Severe local loss at turbulent spots: tube inlets, bends, downstream of control valves and in low-flow zones under deposits.",
   "Thinning concentrated on one side of bends and at tube inlets.",
   "Deposits of ammonium salts in low-velocity zones.",
  ],
  mitigation: [
   "Control velocity within design limits; keep wash water at the right rate and well distributed.",
   "Symmetrical piping design for air coolers; upgrade materials where needed.",
   "Verify wash water injection rate and quality.",
   "Monitor and control process velocities.",
  ],
  inspection: [
   "UT scanning and radiography of headers, bends and outlet piping.",
   "IRIS or eddy current of air cooler tubes, concentrating on inlet ends.",
   "Track wash water rate, NH4HS concentration and velocity.",
  ],
  api571: ["3.5"],
  references: ["API RP 932-B", "API RP 572 §A.4.2", "API RP 574 §7.4.1"],
 },
 'ammonium-chloride': {
  kind: "Corrosion — salt deposits",
  mechanism: "Corrosion under ammonium chloride (or amine hydrochloride) salts that deposit from the gas phase, often above the water dew point. The salts absorb moisture and become very corrosive, giving severe localized attack. Found in crude overheads, hydroprocessing effluent, reformer and FCC systems.",
  affected: [
   "Carbon steel, low-alloy and stainless steels; nickel alloys and titanium are more resistant.",
   "Overhead piping, exchangers, air coolers, drums and effluent trains.",
  ],
  criticalFactors: [
   "Concentrations of ammonia (or amine) and HCl, and the salt deposition temperature.",
   "Absence of liquid water to wash salts away; water wash effectiveness.",
   "Wet-dry cycling of the salt deposits.",
   "Changes in crude or feed that bring in more chlorides or nitrogen.",
  ],
  appearance: [
   "White, green or brown salt deposits with severe pitting beneath them.",
   "Salt deposits fouling exchangers and trays.",
   "Pitting concentrated where salts gather and then get wet.",
  ],
  mitigation: [
   "Continuous or intermittent water wash.",
   "Limit chloride entry with the feed and adjust temperatures to keep salts from depositing.",
   "Filming inhibitors, or nickel alloys or titanium where washing is not effective.",
  ],
  inspection: [
   "UT scanning and radiography where salts deposit.",
   "Inspect for deposits and pitting when opened.",
   "Thermocouples to confirm metal temperature relative to the salt point, and monitoring of chloride and nitrogen levels.",
  ],
  api571: ["3.6"],
  references: ["API 570 §5.10", "API RP 574 §7.4.1"],
 },
 co2: {
  kind: "Corrosion — carbonic acid",
  mechanism: "Corrosion of carbon steel by carbonic acid formed when CO2 dissolves in free water. Found in steam condensate, hydrogen plant and gas processing piping, and where wet CO2 gas condenses.",
  affected: [
   "Carbon and low-alloy steels; stainless steels resist.",
   "Steam condensate systems, hydrogen plant effluent and gas processing piping.",
  ],
  criticalFactors: [
   "CO2 partial pressure and the resulting pH of the water.",
   "Free water must be present.",
   "Temperature and flow velocity.",
   "Absence of a protective iron carbonate scale.",
  ],
  appearance: [
   "Localized thinning and pitting where water condenses.",
   "Flat-bottomed pits with steep walls (mesa attack) in flowing systems.",
   "Smooth grooving along flow paths.",
  ],
  mitigation: [
   "Corrosion inhibitors and pH control.",
   "Stainless steel where condensation occurs.",
   "Remove water and avoid low points.",
  ],
  inspection: [
   "UT scanning at condensation points and downstream of turbulence.",
   "Radiography of low points.",
   "Corrosion probes and water chemistry monitoring.",
  ],
  api571: ["3.18"],
  references: ["API RP 574 §7.4.4"],
 },
 acid: {
  kind: "Corrosion — acids",
  mechanism: "Corrosion by mineral or organic acids such as hydrochloric, sulfuric, hydrofluoric, phosphoric and organic acids. Each acid behaves differently: for example, HCl attacks most common alloys where water condenses, and sulfuric acid attacks carbon steel where it is diluted or flows fast. Use the specific API 571 article for the acid.",
  affected: [
   "Carbon steel and alloys in acid service: HF and sulfuric acid alkylation units, crude overheads with HCl, water treatment and chemical injection.",
  ],
  criticalFactors: [
   "Acid type, concentration, temperature and velocity.",
   "Dilution or condensation points.",
   "Contaminants such as oxygen or oxidizers.",
   "Alloy mix-ups, which can be critical in acid service.",
  ],
  appearance: [
   "General thinning.",
   "Severe local attack at condensation and dilution points.",
   "Grooving along the top or bottom of pipes in sulfuric acid service.",
  ],
  mitigation: [
   "Select alloys or linings for the acid and conditions.",
   "Control dilution and condensation points.",
   "For HF alkylation, follow API RP 751 and the material controls in API 570 §5.12.3 and §5.16.",
  ],
  inspection: [
   "UT scanning and radiography at dilution, condensation and turbulent points.",
   "Material verification of piping in acid service.",
   "Corrosion probes at critical points.",
  ],
  api571: ["3.37", "3.62", "3.38", "3.51", "3.7"],
  references: ["API 570 §5.12.3, §5.16", "API RP 751", "API RP 574 §7.4.4"],
 },
};
