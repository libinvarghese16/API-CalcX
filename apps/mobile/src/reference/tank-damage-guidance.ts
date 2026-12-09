// Original tank-focused damage guidance written for ApicalCX. It summarises
// engineering practice drawn from API RP 571 (3rd ed., 2020), API RP 575,
// API 653, API RP 651/652 and published industry experience. It does not
// reproduce those documents; the full API RP 571 articles are linked through
// the app's own API 571 dataset (see `api571`).

export type DamageGuidance = {
  /** Kind of damage: corrosion, cracking, structural, protection system or functional. */
  kind: string;
  /** What the mechanism is and how it acts on a storage tank. */
  mechanism: string;
  /** Materials and tank components it affects. */
  affected: string[];
  criticalFactors: string[];
  appearance: string[];
  mitigation: string[];
  inspection: string[];
  /** Article ids in the app's API RP 571 dataset (public/data/api571-damage-mechanisms.json). */
  api571: string[];
  /** Further references for the tank evaluation. */
  references: string[];
};

export const damageGuidance: Record<string, DamageGuidance> = {
 'metal-loss': {
  kind: "Corrosion — metal loss",
  mechanism: "Loss of wall thickness by corrosion, either spread over a surface (general or uniform corrosion) or concentrated in pits, grooves and patches (localized corrosion). In tanks it is the most common reason for repair. It describes the result, not the cause: identify the controlling mechanism (water bottom, soil side, MIC, atmospheric, under-deposit, chemical) so the rate can be projected and the right mitigation chosen.",
  affected: [
   "Carbon steel plates, sections and welds throughout the tank: bottom, annular ring, shell, roof, floating roof, nozzles and structural members.",
   "Product side wherever free water, sludge or condensate collects: water bottom, low spots, sumps, water line and vapour space.",
   "External side at water traps, crevices, failed coatings and grade-level contact.",
   "Stainless steel and aluminium components, locally, by pitting where chlorides or deposits are present.",
  ],
  criticalFactors: [
   "Free water or condensate must be present: steel corrodes only where an electrolyte contacts it. Water bottoms, vapour-space condensation and rain at interfaces drive most loss.",
   "Water chemistry: dissolved oxygen, chlorides, sulfates, H2S, CO2, organic acids, low pH and high conductivity all raise the rate; deposits and sludge set up local cells.",
   "Temperature: rates generally rise with temperature in the range seen by heated tanks; heating coils and hot product inlets create local hot spots.",
   "Condition of linings, coatings and cathodic protection: a small holiday in a lining concentrates attack on a small anode and can pit faster than bare steel.",
   "Local flow: turbulence at inlets and drains removes protective scale, while stagnant low points and sumps let water and sludge settle.",
   "Service history: changes of product, water draw-off practice, heating, and periods out of service or partly full.",
  ],
  appearance: [
   "General: even thinning with a roughened surface under adherent or loose rust and scale; plate edges and laps may thin to a knife edge.",
   "Localized: discrete pits (round, cup-shaped or elongated), pit clusters, grooves along weld toes or at the water line, and broad shallow patches.",
   "Pits are often hidden under scale, sludge or tubercles and show only after cleaning or blasting.",
   "Through-wall perforation may first appear as product weeps, staining, wet foundation or a failed leak test.",
  ],
  mitigation: [
   "Draw off water regularly and keep sumps and low points drained; avoid standing water bottoms.",
   "Apply and maintain internal linings on the bottom and lower shell (API RP 652) and a suitable external coating system.",
   "Protect the soil side with cathodic protection (API RP 651) and consider sacrificial anodes in water bottoms.",
   "Add corrosion allowance to replacement plates, or upgrade material (stainless, lined or FRP) for aggressive services.",
   "Control product quality (water, salts, sediment) and use compatible inhibitors where the product allows.",
  ],
  inspection: [
   "Out of service: visual inspection after cleaning, bottom scanning (MFL or similar) with UT prove-up, UT thickness grids on shell, roof and nozzles, and pit-depth gauging.",
   "In service: UT thickness at condition monitoring locations on shell and nozzles, automated UT crawler scans of shell courses, and corrosion coupons or probes in the water bottom.",
   "Record minimum readings and their locations, not just averages, for localized attack; keep product-side and soil-side loss separate.",
   "Use measured short- and long-term rates to set inspection intervals (API 653 Section 6) and remaining thickness projections (API 653 Section 4).",
  ],
  api571: [],
  references: ["API 653 §4.3 (shell), §4.4 (bottom), §4.2 (roof), Section 6", "API RP 575", "API RP 651", "API RP 652"],
 },
 atmospheric: {
  kind: "Corrosion — external",
  mechanism: "External corrosion of steel exposed to the weather. Moisture from rain, dew and fog combines with oxygen and airborne contaminants to form an electrolyte on the surface. Severity depends strongly on local climate: coastal, marine, industrial and hot humid desert sites, with salt, sulfur compounds and dust, are the most aggressive.",
  affected: [
   "Carbon and low-alloy steel; galvanized steel corrodes more slowly until the zinc is consumed.",
   "External shell (especially the bottom course at grade), roof plates, wind girders, stairs, platforms, handrails, nozzles, flanges and bolting, anchor chairs and the bottom projection.",
  ],
  criticalFactors: [
   "Time of wetness: areas that stay damp (crevices, horizontal ledges, water traps, the shell base at grade) corrode many times faster than freely draining surfaces.",
   "Airborne chlorides near the sea or salt flats, sulfur compounds near process stacks, and dust deposits that hold moisture.",
   "Temperature: rates rise with warmth while the surface stays wet; hot metal that stays dry corrodes little, but cycling through the dew point is aggressive.",
   "Coating type, thickness and condition, especially at edges, welds, bolts and damaged areas.",
   "Details that trap water: stiffener rings without drain holes, lapped plates, back-to-back angles, insulation terminations, debris on chairs and platforms.",
   "Local sources of wetting: cooling-tower drift, firewater and deluge testing, steam leaks and vent plumes.",
  ],
  appearance: [
   "General or patchy thinning under rust; in salty environments, pitting under rust nodules.",
   "Coating breakdown: blistering, chalking, cracking and rust bleeding at edges, welds and bolts.",
   "Crevice attack and pack rust between plates; growing rust layers can force laps apart and bend thin members.",
   "Heaviest loss at the shell base and chime, along rain run-off paths, at roof low spots that pond water, and under platforms and clips.",
  ],
  mitigation: [
   "Maintain a coating system suited to the environment, for example a zinc-rich primer with epoxy and polyurethane top coats at coastal and marine sites.",
   "Design out water traps: drain holes in girders and stiffeners, seal-welded crevices, sloped surfaces and no ponding on the roof.",
   "Keep the shell base and bottom projection clear of soil and debris, and seal the chime-to-foundation gap.",
   "Use galvanized or corrosion-resistant fasteners and gratings, and replace corroded bolting before it loses capacity.",
  ],
  inspection: [
   "Routine monthly visual walk-round by operations (API 653 §6.3.1) for coating damage, rust staining and leaks.",
   "Formal external inspection by an authorized inspector (API 653 §6.3.2) with UT thickness and pit-depth measurement where loss is found.",
   "Look closely at crevices, under clips and platforms, at roof low points, nozzle necks, flange bolts and the chime.",
   "Grade and photograph coating condition (for example to ISO 4628 rust grades) to plan maintenance painting.",
  ],
  api571: ["3.8"],
  references: ["API 653 §6.3", "API RP 575"],
 },
 soil: {
  kind: "Corrosion — soil side",
  mechanism: "Corrosion of steel in contact with soil, sand or foundation fill. On an aboveground tank this is the underside of the bottom and annular plates, plus any buried connections, anchor bolts and earthing. Moisture, dissolved salts and differences in oxygen across the bottom set up corrosion cells. The attack is usually localized and is the leading cause of bottom replacement.",
  affected: [
   "Carbon steel bottom and annular plates, sumps, buried pipe connections, anchor bolts and earthing conductors.",
   "Tanks without effective cathodic protection, and new bottoms where the old floor or a liner shields CP current.",
  ],
  criticalFactors: [
   "Moisture in the pad: high water table, poor drainage, rain entering at the chime, leaking product or hydrotest water.",
   "Soil chemistry and resistivity: low resistivity, chlorides, sulfates, acidity, organic matter and contaminated fill (clay lumps, cinders, debris).",
   "Differential aeration: the poorly aerated centre of the bottom, or clay lumps in sand, become anodes against better-aerated areas.",
   "Effectiveness of cathodic protection, and shielding by liners, release-prevention barriers or an old bottom left in place.",
   "Bottom support: voids and settlement depressions hold water against the plate.",
   "Temperature: a heated tank speeds corrosion wherever the pad stays damp.",
  ],
  appearance: [
   "Localized pitting and thinning on the underside, often worst near the perimeter where water enters, or near the centre where CP current is weakest.",
   "Isolated deep pits that perforate, leaving product in the pad or under the edge.",
   "Clusters of underside indications in floor-scan data, confirmed by UT or coupons.",
   "Rough, scaled underside visible only on removed coupons or lifted plates.",
  ],
  mitigation: [
   "Build a good foundation: clean, specified sand or fill with a crowned profile and drainage away from the tank.",
   "Seal the bottom projection to the foundation (API TR 654) and keep grade below the chime.",
   "Install and maintain cathodic protection (API RP 651); design the anodes before a new bottom is laid over an old one.",
   "Coat the underside of new bottom plates and use a release-prevention barrier with leak detection where required.",
  ],
  inspection: [
   "Out of service: floor scanning (MFL or similar) for underside indications with UT prove-up, plus coupons where underside data are needed.",
   "In service: CP surveys (tank-to-soil potentials against the API RP 651 criteria), permanent reference electrodes under the bottom, and rectifier checks.",
   "Robotic in-service floor inspection or acoustic emission screening where an out-of-service inspection is not yet due.",
   "Project the soil-side rate (UPr) separately from the product-side rate (StPr) in the minimum remaining thickness calculation (API 653 §4.4.5).",
  ],
  api571: ["3.57"],
  references: ["API 653 §4.4, §6.4", "API RP 651", "API TR 654", "API RP 575"],
 },
 mic: {
  kind: "Corrosion — biological",
  mechanism: "Corrosion caused or accelerated by living organisms, mainly bacteria (sulfate-reducing, acid-producing and iron-related bacteria), algae and fungi. They form biofilms and deposits and create aggressive chemistry beneath them. In tanks it is found in water bottoms and sludge, in wet soil under the bottom, and where hydrotest or firewater is left standing.",
  affected: [
   "Carbon and low-alloy steel, stainless steels (under deposits and at welds), aluminium and copper alloys.",
   "Bottom plates and sumps, the lower shell course, column bases, internal piping and water draw-off lines, pontoons holding water, and the underside of bottoms in wet pads.",
  ],
  criticalFactors: [
   "Water is essential; stagnant or intermittent conditions allow biofilms to settle.",
   "Moderate temperatures favour growth, although organisms survive a wide range of temperature and pH.",
   "Nutrients: hydrocarbons, sulfates, nitrogen and phosphorus from contaminated product, untreated test water or soil.",
   "Sludge and deposits that create oxygen-free zones; tanks that are rarely cleaned or drained.",
   "Untreated hydrotest water left in the tank or piping for days or weeks.",
  ],
  appearance: [
   "Localized pits, often cup-shaped or hemispherical with terraced walls, under nodules, tubercles or slime.",
   "Black iron sulfide deposits and a rotten-egg odour when sludge is disturbed.",
   "On stainless steel, small openings at the surface over larger cavities beneath, typically at or beside welds.",
   "Local rates far higher than the surrounding plate, giving isolated perforations in otherwise sound bottoms.",
  ],
  mitigation: [
   "Draw off water bottoms regularly and remove sludge; avoid long periods of stagnant water.",
   "Treat water bottoms with biocides compatible with the product and discharge permits.",
   "Use treated test water and drain and dry the tank promptly after hydrotesting.",
   "Line the bottom and lower shell; keep soil-side cathodic protection effective.",
   "Clean mechanically to remove biofilm before relining; biocide alone does not remove established deposits.",
  ],
  inspection: [
   "Sample water bottoms and deposits for bacteria (culture, ATP or DNA-based counts), sulfide and pH, and trend the results.",
   "During internal inspection: clean, then map pits by visual, floor scan and UT; record pit depth and density.",
   "Use corrosion coupons or probes in the water bottom between outages.",
   "Confirm MIC with laboratory analysis of deposits rather than by appearance alone.",
  ],
  api571: ["3.45"],
  references: ["API 653 §4.4", "API RP 575", "API RP 652"],
 },
 concentration: {
  kind: "Corrosion — localized",
  mechanism: "Localized corrosion where two parts of the same metal see different environments, most often different oxygen levels. The oxygen-starved area, under a deposit, inside a crevice or below a lap, becomes the anode and corrodes while the surrounding surface is protected. It includes crevice corrosion, under-deposit corrosion and water-line attack.",
  affected: [
   "Carbon and low-alloy steel, stainless steel (crevices) and copper alloys.",
   "Lap joints, crevices under striker, bearing and doubler plates, column bases, gaskets and nuts, seal-to-rim contacts, sludge-covered floors, and the oil-water interface.",
  ],
  criticalFactors: [
   "Stagnant water, sludge, scale, debris or mill scale in contact with the metal.",
   "Crevices from lap joints, intermittent welds, bolted connections and plates resting on plates.",
   "A difference in oxygen or ion concentration between the shielded and exposed surface.",
   "Chlorides and wet-dry cycling increase severity.",
   "Non-uniform foundation material (clay lumps in sand) on the underside of the bottom.",
  ],
  appearance: [
   "Pits or troughs under deposits and at the edges of crevices, often with rings of corrosion around the deposit footprint.",
   "Tubercles of rust over deep pits.",
   "A band of attack at the water line or oil-water interface.",
   "Grooving along lap edges and under bearing plates found only when they are removed or scanned.",
  ],
  mitigation: [
   "Keep surfaces clean: remove sludge and deposits during cleaning, and drain water.",
   "Seal-weld crevices and weld bearing and striker plates all round, or set them on a lined surface.",
   "Coat or line surfaces where deposits will collect.",
   "Use uniform, specified foundation fill to avoid differential aeration under the bottom.",
  ],
  inspection: [
   "Visual inspection after full cleaning, including under deposits.",
   "Scan or UT around and under striker plates, column bases and laps; lift plates where indications suggest hidden loss.",
   "Pit-depth gauging and UT mapping of affected areas.",
   "Check the water-line band on the shell with UT.",
  ],
  api571: ["3.19"],
  references: ["API 653 §4.3, §4.4", "API RP 575"],
 },
 cui: {
  kind: "Corrosion — under insulation",
  mechanism: "External corrosion of steel beneath thermal insulation, fireproofing or a weather barrier, caused by water that gets in and is held against the metal. Hot tanks drive moisture in and out with every temperature swing. On tanks it affects heated and insulated services such as asphalt, fuel oil, sulfur, waxes and molasses, together with their nozzles and attached piping.",
  affected: [
   "Carbon and low-alloy steel, most active from about −12 °C to 175 °C (10 °F to 350 °F), with the worst attack between about 100 °C and 121 °C (212 °F and 250 °F).",
   "Austenitic and duplex stainless steels, which can suffer pitting and external chloride stress corrosion cracking under wet insulation at about 60 °C to 205 °C (140 °F to 400 °F).",
   "Insulated shell courses (worst at the bottom termination), roofs, nozzles, manways, stiffening rings and support clips.",
  ],
  criticalFactors: [
   "Operating temperature within the ranges above, or cycling and intermittent service that passes through them.",
   "Water entry through damaged cladding, unsealed seams, penetrations, insulation supports and the bottom termination.",
   "Absorbent or chloride-bearing insulation; wet insulation can stay wet for a long time.",
   "Absence or failure of a coating under the insulation.",
   "Marine or humid climate, cooling-tower drift, deluge and firewater testing.",
  ],
  appearance: [
   "Severe localized loss with loose, flaky rust scale once the insulation is removed.",
   "Outside signs: rust staining, bulged or dented cladding, missing sealant, wet insulation, vegetation or deposits at the base.",
   "On stainless steel: pitting and fine branched cracks.",
   "Damage often concentrated in a band just above the bottom insulation termination and around nozzles and stiffeners.",
  ],
  mitigation: [
   "Apply a high-performance coating under the insulation (for example an immersion-grade epoxy or thermally sprayed aluminium).",
   "Maintain weatherproof cladding with sealed penetrations, correct overlaps and drainage at low points.",
   "Use low-chloride insulation and keep insulation clear of the foundation, with a stand-off at the shell base.",
   "Remove insulation that is not needed for process or personnel protection.",
  ],
  inspection: [
   "Build a CUI inspection plan that ranks locations by temperature, environment and cladding condition (API RP 583).",
   "Visual survey of cladding; strip insulation at suspect spots such as penetrations, terminations and stiffening rings.",
   "Screen with pulsed eddy current, profile radiography, infrared thermography or neutron backscatter (wet insulation), then UT after removal.",
   "Inspect the coating and the steel at every location where insulation is removed, and reinstate the cladding properly.",
  ],
  api571: ["3.22"],
  references: ["API 653 §6.3", "API RP 583", "API RP 575"],
 },
 galvanic: {
  kind: "Corrosion — dissimilar metals",
  mechanism: "Corrosion of the less noble metal when two different metals are in electrical contact and share an electrolyte. The more noble metal is protected while the less noble one corrodes faster than it would alone. In tanks it arises from mixed-metal fittings and fasteners, copper earthing, aluminium floating roofs on steel, and a new steel bottom laid over an old one.",
  affected: [
   "Carbon steel coupled to stainless steel, copper or brass; aluminium coupled to steel or stainless; zinc coatings sacrificing to steel.",
   "Bottoms, nozzles and flanges with stainless bolting or fittings, earthing lugs, internal floating roof hardware, seal shunts, and replacement bottoms over old floors.",
  ],
  criticalFactors: [
   "An electrolyte must bridge the two metals: water, a wet foundation, condensate or a water bottom.",
   "The potential difference between the metals.",
   "Area ratio: a small anode coupled to a large cathode corrodes rapidly; a large anode with a small cathode is far less severe.",
   "Electrical continuity, and whether the joint is isolated.",
   "New bright steel against old rusted or mill-scaled steel behaves as a couple in soil.",
  ],
  appearance: [
   "Localized thinning, grooving or pitting of the less noble metal right next to the junction.",
   "Corroded bolt holes and thinned plate under washers; white corrosion product on aluminium.",
   "Attack fading with distance from the joint.",
  ],
  mitigation: [
   "Avoid mixed-metal couples, or isolate them with insulating gaskets, sleeves and washers.",
   "Coat the more noble (cathodic) metal as well, or instead, so a coating defect does not create a small anode.",
   "Choose compatible fasteners and earthing hardware.",
   "Design cathodic protection for a new bottom placed over an old one, so the new floor is not the anode.",
  ],
  inspection: [
   "Visual and UT at the interfaces of dissimilar metals.",
   "Check insulating kits and electrical isolation resistance.",
   "Use CP potential surveys to identify unwanted couples under the bottom.",
  ],
  api571: ["3.31"],
  references: ["API RP 651", "API RP 575"],
 },
 erosion: {
  kind: "Corrosion — flow assisted",
  mechanism: "Accelerated loss of metal by the movement of liquid, entrained solids or droplets over the surface. With erosion-corrosion, the flow strips the protective scale and fresh metal keeps corroding. In tanks it is local: inlet jets striking the shell or floor, diffuser and mixer zones, water draw-off and drain flows, and sumps.",
  affected: [
   "Carbon steel and most alloys; softer metals and alloys that depend on a protective film are most affected.",
   "Floor and shell opposite inlet nozzles, internal diffusers, mixer areas, sumps, drain and water draw-off connections, and internal piping elbows.",
  ],
  criticalFactors: [
   "Fluid velocity and impingement angle.",
   "Solids in the product (sand, scale, catalyst fines) and two-phase or flashing flow.",
   "Corrosivity of the fluid, which adds to the mechanical wear.",
   "Hardness and corrosion resistance of the material.",
   "Fill rate and changes in operation, such as higher pumping rates.",
  ],
  appearance: [
   "Smooth, clean, localized grooves, gullies, waves or horseshoe-shaped pits aligned with the flow.",
   "Surfaces free of deposits in the eroded zone.",
   "Thinning concentrated in a footprint opposite an inlet or around a mixer jet.",
  ],
  mitigation: [
   "Reduce velocity with larger nozzles, diffusers or spreaders.",
   "Fit striker or wear plates where impingement cannot be avoided.",
   "Upgrade to harder or more resistant materials, or use erosion-resistant coatings.",
   "Remove solids upstream and redirect inlets away from the shell and floor.",
  ],
  inspection: [
   "UT thickness at the predicted impingement footprint and around diffusers and sumps.",
   "Visual inspection of the floor, striker plates and internal piping during outages.",
   "UT or radiography of inlet nozzles and drain connections.",
   "Track product solids and changes in pumping rate.",
  ],
  api571: ["3.27"],
  references: ["API 653 §4.4", "API RP 575"],
 },
 fatigue: {
  kind: "Cracking — mechanical",
  mechanism: "Cracking caused by repeated (cyclic) stress well below the yield strength. Cracks start at stress raisers such as weld toes, notches and sharp corners and grow a little with each cycle. In tanks the main sources are fill and empty cycles (rotation at the shell-to-bottom joint), piping loads at nozzles, mixer and pump vibration, wind, and moving floating-roof parts.",
  affected: [
   "Carbon steel and all structural alloys.",
   "Inside shell-to-bottom fillet weld, annular ring, nozzle and repad welds, anchor chairs, roof leg sleeves, rolling ladder, mixer supports, and attachment clips.",
  ],
  criticalFactors: [
   "Stress range and number of cycles; high fill frequency and large level changes matter most.",
   "Stress concentrations: weld toe profile, undercut, incomplete penetration, poor fit-up, abrupt thickness changes and stitch welds.",
   "Vibration from mixers, pumps and wind, including resonance.",
   "Extra loads: settlement, piping misalignment and restrained thermal growth.",
   "Mean stress and residual welding stress.",
  ],
  appearance: [
   "Usually a single, straight crack running perpendicular to the main stress, starting at a weld toe or notch.",
   "Flat fracture surface with beach marks; little deformation or corrosion.",
   "Often found first as a leak or a linear indication by MT or PT.",
  ],
  mitigation: [
   "Use good detail design: smooth transitions, full-penetration welds where needed, and no stitch welds on stressed parts.",
   "Dress or grind weld toes at high-stress details.",
   "Reduce vibration: correct mixer alignment, add supports and dampers, and avoid resonance.",
   "Give piping enough flexibility to accommodate settlement and shell bulging at nozzles.",
   "Limit unnecessary fill cycles and very fast level changes.",
  ],
  inspection: [
   "MT or PT of weld toes at high-stress details: inside shell-to-bottom weld, nozzle welds, anchor chairs and leg sleeves.",
   "UT shear wave or phased array to size crack depth.",
   "ACFM or eddy current for in-service surface crack screening through coatings.",
   "Vibration monitoring of mixers and attached piping.",
  ],
  api571: ["3.43"],
  references: ["API 653 §4.3, §9", "API RP 575"],
 },
 'corrosion-fatigue': {
  kind: "Cracking — environment assisted",
  mechanism: "Cracking from cyclic stress acting together with a corrosive environment. Corrosion removes the endurance limit that steel has in air, so cracks can grow at low stress ranges and often start from pits. In tanks it is seen at water-wetted welds that also see cyclic loads, such as the shell-to-bottom joint and nozzles in water service.",
  affected: [
   "Carbon steel and all alloys exposed to water or another corrosive fluid under cyclic stress.",
   "Inside shell-to-bottom weld, lower course welds, water draw-off and drain nozzles, and mixer and internal piping supports.",
  ],
  criticalFactors: [
   "Cyclic stress from filling, vibration or thermal change.",
   "A corrosive environment: water bottoms, chlorides, oxygen or sour water.",
   "Pits and grooves that act as starting points.",
   "Low cycle frequency gives the environment more time to act on each cycle.",
  ],
  appearance: [
   "Multiple parallel cracks, often starting from pits at weld toes.",
   "Cracks typically unbranched and filled with oxide, with blunt tips.",
   "Corrosion products on the fracture surface.",
  ],
  mitigation: [
   "Reduce the cyclic stress (design, supports, flexible piping).",
   "Separate the steel from the environment with linings and coatings.",
   "Remove water and use inhibitors where compatible.",
   "Grind out pits at stressed welds during repairs.",
  ],
  inspection: [
   "MT or wet fluorescent MT of water-wetted welds after cleaning.",
   "UT or phased array to size cracks found.",
   "Check pits at weld toes in high-stress areas, not just pit depth.",
  ],
  api571: ["3.21"],
  references: ["API 653 §4.3", "API RP 575"],
 },
 brittle: {
  kind: "Fracture — metallurgical",
  mechanism: "Sudden, rapid fracture with little or no plastic deformation, when steel below its ductile-to-brittle transition temperature carries a tensile stress and contains a flaw. For tanks the risk is greatest in older tanks built from plate without toughness requirements, thick lower shell courses, cold climates, and the first fill or hydrotest after a repair, alteration or change to colder service.",
  affected: [
   "Carbon and low-alloy steels, particularly older plate of unknown toughness.",
   "Thick lower shell courses, insert plates, reinforcing plates, low-type cleanout fittings and repaired areas.",
  ],
  criticalFactors: [
   "Metal temperature relative to the toughness of the steel.",
   "Plate thickness: thicker plate has lower effective toughness.",
   "Flaw size: cracks, lack of fusion and sharp corrosion notches at welds.",
   "Stress level: hydrotest, first fill after repair, and residual welding stress.",
   "API 653 Section 5 and its decision tree set out the cases with negligible risk, such as thin shells of 12.7 mm (0.5 in.) or less, metal temperature of 16 °C (60 °F) or higher, or a previous hydrotest under comparable conditions. Work through the full tree for the actual tank.",
  ],
  appearance: [
   "Straight, non-branching cracks with little deformation.",
   "Bright, crystalline fracture surface with chevron marks pointing back to the origin.",
   "Can be catastrophic: a vertical split running up the shell.",
  ],
  mitigation: [
   "Specify toughness-tested plate for new and replacement shell material.",
   "Avoid hydrotesting or filling when metal temperature is low; follow API 653 Section 5 before hydrotest or after major repair or alteration.",
   "Remove flaws by repair and apply PWHT where required.",
   "Restrict service to temperatures covered by the toughness assessment.",
  ],
  inspection: [
   "Brittle fracture is not progressive; inspection aims to find the flaws that could start it.",
   "MT and UT of welds in thick lower courses, repairs and insert plates.",
   "Verify material identity and toughness from records or by testing coupons where unknown.",
  ],
  api571: ["3.11"],
  references: ["API 653 Section 5", "API 650 §4.2", "API RP 575"],
 },
 thermal: {
  kind: "Cracking — thermal",
  mechanism: "Cracking from repeated stress caused by temperature changes where the metal cannot expand and contract freely. In tanks it occurs in heated services: around heating coils and their supports, at hot product inlets into a cooler tank, at mixing points of hot and cold streams, during steam-out, and at the shell-to-bottom joint of heated tanks.",
  affected: [
   "Carbon steel and all alloys.",
   "Shell-to-bottom joint and annular ring of heated tanks, heating coil supports and connections, hot inlet nozzles, and internal piping.",
  ],
  criticalFactors: [
   "Size and frequency of the temperature swing.",
   "Restraint against free expansion.",
   "Thick sections and stress concentrations at welds.",
   "Quenching: cold liquid or water on hot steel, or steam coils switched on and off.",
  ],
  appearance: [
   "Cracks at weld toes and notches, often dagger-shaped, transgranular and oxide-filled.",
   "Networks of fine parallel cracks (crazing) where the surface is repeatedly quenched.",
   "Cracks often follow the direction of the thermal gradient.",
  ],
  mitigation: [
   "Control heating and cooling rates; avoid sudden quenching.",
   "Design for flexibility: sliding supports on heating coils and expansion loops.",
   "Use spargers or mixers to blend hot and cold streams away from the shell and floor.",
   "Provide smooth weld profiles and transitions.",
  ],
  inspection: [
   "MT or PT of weld toes near heating coils, hot inlets and the shell-to-bottom joint of heated tanks.",
   "UT or phased array to size cracks.",
   "Record operating temperatures and heating cycles.",
  ],
  api571: ["3.64"],
  references: ["API 653 §4.3", "API RP 575"],
 },
 chloride: {
  kind: "Cracking — stress corrosion",
  mechanism: "Surface-initiated cracking of austenitic (300-series) stainless steels and some nickel alloys under the combined action of tensile stress, temperature and an aqueous chloride environment. Carbon steel tanks do not suffer this mechanism; it applies to stainless tanks, stainless roof and floating-roof hardware, stainless nozzles and heating coils, and stainless steel under insulation.",
  affected: [
   "Austenitic stainless steels (most susceptible with roughly 8 % to 12 % nickel); duplex steels are more resistant and high-nickel alloys highly resistant.",
   "Stainless shells and nozzles, heating coils, internal floating roof hardware and shunts, and insulated stainless equipment.",
  ],
  criticalFactors: [
   "Chloride content, which concentrates by evaporation at wet-dry surfaces and under insulation.",
   "Temperature: cracking is usually seen above about 60 °C (140 °F).",
   "Tensile stress, especially residual stress from welding and cold forming.",
   "Oxygen and pH of the water.",
  ],
  appearance: [
   "Fine, highly branched cracks, often in a crazed network, with little visible corrosion.",
   "Leaks or staining at welds and heat-affected zones.",
   "Cracks under insulation found when the insulation is removed.",
  ],
  mitigation: [
   "Select resistant alloys (duplex or higher nickel) for hot chloride service.",
   "Use low-chloride insulation and water; coat stainless steel under insulation.",
   "Avoid wet-dry cycling and stagnant zones where chlorides concentrate.",
   "Hydrotest with low-chloride water, then drain and dry.",
  ],
  inspection: [
   "PT of welds and heat-affected zones; eddy current for surface cracks.",
   "UT or phased array to size cracks.",
   "Strip insulation at suspect hot, wet locations.",
  ],
  api571: ["3.17"],
  references: ["API RP 583", "API RP 575"],
 },
 'wet-h2s': {
  kind: "Cracking — sour service",
  mechanism: "Hydrogen damage of carbon and low-alloy steel in free water containing H2S. Atomic hydrogen from the corrosion reaction enters the steel and causes blistering, hydrogen-induced cracking (HIC), stress-oriented HIC (SOHIC) and sulfide stress cracking (SSC). In tanks it affects sour water tanks, slop tanks and crude or product tanks with sour water bottoms.",
  affected: [
   "Carbon and low-alloy steels, especially plate with inclusions (blistering, HIC) and hard welds or heat-affected zones (SSC).",
   "Bottom and sump plates, lower shell course, vapour-space plates in contact with sour condensate, nozzles and repair welds.",
  ],
  criticalFactors: [
   "H2S dissolved in free water; damage becomes likely as H2S concentration rises.",
   "pH: both acidic water and alkaline water containing cyanides increase hydrogen charging.",
   "Temperature: from ambient up to around 150 °C.",
   "Steel cleanliness: sulfur content and inclusions for blistering and HIC.",
   "Weld and heat-affected zone hardness for SSC, and residual stress for SOHIC; PWHT reduces both.",
  ],
  appearance: [
   "Surface blisters (bulges) on the wetted side.",
   "HIC: stepwise internal cracks parallel to the surface, linking laminations.",
   "SOHIC: stacked arrays of small cracks through the thickness near welds.",
   "SSC: surface-breaking cracks at hard welds and heat-affected zones.",
  ],
  mitigation: [
   "Use linings or coatings as a barrier, and HIC-resistant plate for replacements.",
   "Control weld hardness and apply PWHT to repairs in sour service.",
   "Draw off sour water, and use inhibitors or process changes to reduce H2S and cyanide.",
  ],
  inspection: [
   "Visual inspection for blisters, then straight-beam UT or automated UT to map blisters and HIC.",
   "Wet fluorescent MT for surface cracks after cleaning.",
   "Angle-beam UT, phased array or TOFD for SOHIC near welds.",
   "Hardness testing of repair welds; hydrogen flux monitoring where useful.",
  ],
  api571: ["3.67"],
  references: ["API 653 §4.3, §4.4", "API RP 575"],
 },
 caustic: {
  kind: "Corrosion and cracking — alkaline",
  mechanism: "Two related forms of damage in sodium hydroxide (caustic) service. Caustic corrosion is localized loss where caustic concentrates, for example at hot surfaces or by evaporation. Caustic stress corrosion cracking (caustic embrittlement) is cracking of stressed carbon steel, mainly at welds that have not been stress relieved. In tanks it affects caustic and spent-caustic storage, particularly where steam coils heat the contents.",
  affected: [
   "Carbon and low-alloy steels (cracking at non-PWHT welds and cold-worked areas; local corrosion where caustic concentrates).",
   "Shell and bottom welds, attachment and heating-coil support welds, nozzles, sumps and heating coils.",
  ],
  criticalFactors: [
   "Caustic concentration and metal temperature together; the safe limit for non-stress-relieved carbon steel falls as concentration rises (use the NACE SP0403 concentration–temperature chart).",
   "Local concentration by evaporation at heating coils, steam tracing, the liquid surface and under deposits.",
   "Residual welding stress and cold work.",
   "Steam-out of caustic-wetted steel before it is washed.",
  ],
  appearance: [
   "Caustic corrosion: local gouging or grooves, often at the liquid line, at hot spots or under deposits.",
   "Caustic SCC: fine, branched, mostly intergranular cracks near non-PWHT welds, often oxide-filled.",
   "Salt deposits or weeps at welds where cracks have gone through.",
  ],
  mitigation: [
   "Stress relieve (PWHT) welds, repairs and attachments in caustic service where NACE SP0403 recommends it for the concentration and temperature.",
   "Limit metal temperature: design heating coils to avoid hot spots, and wash out caustic before steam-out.",
   "Use nickel alloys or suitable linings where temperatures and concentrations are high.",
   "Prevent caustic from concentrating by evaporation.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds; angle-beam UT or phased array to size cracks.",
   "Visual checks for salt deposits and weeps at welds.",
   "Monitor heating coil and metal temperatures.",
   "Keep a record of which welds have been stress relieved.",
  ],
  api571: ["3.14", "3.15"],
  references: ["NACE SP0403", "API RP 575"],
 },
 ethanol: {
  kind: "Cracking — stress corrosion",
  mechanism: "Stress corrosion cracking of carbon steel in fuel-grade ethanol and its blends, found mainly at storage and blending terminals. Dissolved oxygen in the ethanol is the main environmental driver, and residual welding stress and fit-up stress provide the tensile stress. Floor plate lap welds, the shell-to-bottom weld and first-course butt welds are frequent crack locations.",
  affected: [
   "Carbon steel tanks, piping and fittings in fuel-grade ethanol and high-ethanol blends.",
   "Bottom lap welds, shell-to-bottom welds, first-course butt welds, floating roof seams, nozzles and repairs.",
  ],
  criticalFactors: [
   "Dissolved oxygen in the ethanol, the most important factor.",
   "Chlorides, methanol, acidity and water content in the product.",
   "Tensile stress from welding residual stress, fit-up, cold work and repairs.",
   "Galvanic coupling to more noble metals.",
  ],
  appearance: [
   "Surface-breaking cracks in or next to welds, either parallel or transverse to the weld.",
   "Often branched; intergranular or mixed paths.",
   "Leaks at floor seams or at the shell-to-bottom weld.",
  ],
  mitigation: [
   "Apply an ethanol-resistant immersion lining to the bottom and lower shell.",
   "Minimise residual stress in repairs; PWHT of piping welds where practical.",
   "Reduce oxygen pick-up (nitrogen blanketing, deaeration) and use inhibitors.",
   "Control chloride and methanol content in the product.",
  ],
  inspection: [
   "Wet fluorescent MT or MT of bottom, shell-to-bottom and first-course welds after cleaning.",
   "ACFM through coatings; UT or phased array to size cracks.",
   "Leak detection and vacuum box testing of floor welds.",
   "Follow the API Bulletin 939-E guidance on identification and repair.",
  ],
  api571: ["3.28"],
  references: ["API Bulletin 939-E", "API RP 575"],
 },
 amine: {
  kind: "Corrosion and cracking — amine",
  mechanism: "Two related forms of damage in alkanolamine service. Amine corrosion is general or local loss, mainly in rich amine loaded with CO2 or H2S and at hot, turbulent spots. Amine stress corrosion cracking is alkaline cracking of carbon steel at welds that have not been stress relieved, most often in lean amine. In tanks it affects amine storage, surge and make-up tanks.",
  affected: [
   "Carbon and low-alloy steels.",
   "Shell and bottom welds, attachment welds, nozzles and internal piping in amine storage and surge tanks.",
  ],
  criticalFactors: [
   "Amine type and condition: degraded amine and heat-stable salts are more corrosive; MEA and DEA give a higher cracking risk than MDEA.",
   "Acid gas loading, temperature and velocity for corrosion.",
   "Residual stress at non-PWHT welds for cracking; cracking has been reported even at ambient temperature.",
   "Oxygen ingress, which degrades amine in storage tanks.",
  ],
  appearance: [
   "Corrosion: general thinning or localized loss at hot or turbulent areas and under deposits.",
   "Cracking: surface-breaking, mainly intergranular, oxide-filled cracks parallel to or across welds in the heat-affected zone.",
  ],
  mitigation: [
   "Stress relieve welds in amine service in line with API RP 945.",
   "Keep amine quality under control (heat-stable salts, filtration, loading).",
   "Blanket storage tanks with nitrogen to exclude oxygen.",
   "Use stainless steel where velocities and temperatures are high.",
  ],
  inspection: [
   "Wet fluorescent MT or ACFM of welds; phased array or TOFD for crack sizing.",
   "UT thickness for corrosion.",
   "Trend amine analysis results.",
  ],
  api571: ["3.2", "3.3"],
  references: ["API RP 945", "API RP 575"],
 },
 'sour-water': {
  kind: "Corrosion — sour water",
  mechanism: "Corrosion of steel by acidic water containing H2S, typically between pH 4.5 and 7, sometimes with CO2. In tanks it affects sour water tanks and the water bottoms and vapour-space condensate of tanks storing sour crude, slops and intermediates.",
  affected: [
   "Carbon steel; stainless and nickel alloys are more resistant.",
   "Bottom and sump plates in sour water bottoms, the lower shell, and the vapour-space shell, roof and rafters wetted by sour condensate.",
  ],
  criticalFactors: [
   "H2S concentration and pH; lower pH is more corrosive.",
   "Oxygen ingress, which sharply increases the rate.",
   "Temperature, chlorides and deposits.",
  ],
  appearance: [
   "General thinning, or localized loss under black iron sulfide deposits.",
   "Pitting where oxygen enters.",
   "Iron sulfide scale that can be pyrophoric when exposed to air during cleaning.",
  ],
  mitigation: [
   "Line or coat the bottom, lower shell and vapour space.",
   "Exclude oxygen with gas blanketing.",
   "Draw off sour water and use inhibitors.",
   "Upgrade material where rates are high.",
  ],
  inspection: [
   "UT thickness of the bottom, lower shell, vapour space and roof; floor scanning.",
   "Inspect under deposits after cleaning.",
   "Monitor water pH and H2S and use corrosion probes.",
  ],
  api571: ["3.58"],
  references: ["API RP 575"],
 },
 brine: {
  kind: "Corrosion — saline water",
  mechanism: "Corrosion of steel by salt-laden water such as produced water, brine and salt-water bottoms. Dissolved oxygen is the main driver, with salt concentration, temperature and any H2S or CO2 adding to the rate. In tanks it is concentrated in the water bottom and at the oil-water interface.",
  affected: [
   "Carbon steel; some stainless steels pit in brine.",
   "Bottom and sump plates, the lower shell in contact with water, water draw-off and drain connections.",
  ],
  criticalFactors: [
   "Dissolved oxygen, the most important factor.",
   "Salt concentration and chloride content.",
   "Temperature and pH; any H2S or CO2 present.",
   "Deposits and stagnant zones.",
  ],
  appearance: [
   "General loss with pitting across the water-wetted area.",
   "Worst attack at the oil-water interface and under deposits; tubercles over pits.",
  ],
  mitigation: [
   "Line or coat the water-wetted surfaces.",
   "Fit sacrificial anodes in the water bottom.",
   "Exclude oxygen with gas blanketing.",
   "Draw off water and use inhibitors; consider FRP or lined construction.",
  ],
  inspection: [
   "UT and floor scanning; visual inspection after cleaning.",
   "Monitor anode consumption and water chemistry.",
  ],
  api571: ["3.10"],
  references: ["API RP 575"],
 },
 co2: {
  kind: "Corrosion — carbonic acid",
  mechanism: "Corrosion of carbon steel by carbonic acid formed when CO2 dissolves in free water. In tanks it affects water bottoms of crude, condensate and production tanks and any water-wetted area where CO2-bearing fluids settle.",
  affected: [
   "Carbon and low-alloy steels; chromium content improves resistance.",
   "Bottom and sump plates, the lower shell, water draw-off nozzles and internal piping.",
  ],
  criticalFactors: [
   "Partial pressure of CO2 and the resulting pH of the water.",
   "Presence of free water.",
   "Temperature and flow; at higher temperatures an iron carbonate scale can slow attack.",
  ],
  appearance: [
   "Localized thinning and pitting; flat-bottomed areas with steep sides (mesa attack) where flow occurs.",
   "Smooth grooving along flow paths.",
  ],
  mitigation: [
   "Remove water and use corrosion inhibitors.",
   "Raise pH where practical.",
   "Line or coat wetted areas, or upgrade material.",
  ],
  inspection: [
   "UT thickness and floor scanning of water-wetted areas.",
   "Corrosion probes and water chemistry monitoring.",
  ],
  api571: ["3.18"],
  references: ["API RP 575"],
 },
 acid: {
  kind: "Corrosion — chemical",
  mechanism: "Corrosion of tank materials by stored acids or acidic chemicals. The behaviour is specific to each chemical. For example, carbon steel storing concentrated sulfuric acid relies on an iron sulfate film, and water entering through vents dilutes the acid and causes severe attack. Hydrochloric acid needs linings or non-metallic tanks. Match the material to the chemical, concentration and temperature, and check the specific API 571 article.",
  affected: [
   "Carbon steel and alloys in acid or chemical service; rubber, FRP and polymer linings.",
   "Vapour space and roof underside (acid condensate), shell below inlets, nozzles, the bottom and sump where heavier or diluted acid settles.",
  ],
  criticalFactors: [
   "Acid type, concentration and temperature.",
   "Dilution by moisture entering through vents, or by water in the tank.",
   "Velocity: flow disturbing the protective film, such as hydrogen grooving in sulfuric acid tanks.",
   "Contaminants such as oxidizers and chlorides.",
   "Compatibility of linings, gaskets and fittings with the chemical.",
  ],
  appearance: [
   "General thinning, or severe local attack at dilution points.",
   "Vertical grooves on the upper shell and nozzles of sulfuric acid tanks (hydrogen grooving).",
   "Corrosion of the roof underside and vents from acid condensate.",
  ],
  mitigation: [
   "Select material or lining for the specific chemical, concentration and temperature.",
   "Fit desiccant breathers or gas blanketing to keep moisture out.",
   "Keep inlet velocities low and direct inlets away from the shell.",
   "Use anodic protection for sulfuric acid tanks where appropriate.",
  ],
  inspection: [
   "UT thickness mapping of the vapour space, shell below inlets, nozzles and bottom.",
   "Visual inspection for grooving and lining damage.",
   "Check vent desiccant and seals.",
  ],
  api571: ["3.62", "3.37", "3.51", "3.7"],
  references: ["API RP 575"],
 },
 settlement: {
  kind: "Structural — foundation",
  mechanism: "Movement of the tank as its foundation consolidates, washes out, loses bearing or heaves. API 653 distinguishes uniform settlement, planar tilt, out-of-plane (differential) shell settlement, edge settlement and local bottom depressions or bulges. Each one puts different stresses on the shell, bottom, welds, nozzles, piping and roof supports.",
  affected: [
   "Shell (out-of-roundness and local overstress), bottom plates and welds, the shell-to-bottom junction, nozzles and connected piping, roof columns, and floating roof clearance.",
   "Concrete ringwalls, slabs, earth and sand pads, and column piers.",
  ],
  criticalFactors: [
   "Soil type, bearing capacity and compaction; soft clays and fill consolidate over years.",
   "Water table and drainage; washout of fill by rain or leaks.",
   "Foundation type, tank diameter and fill height.",
   "Heated product drying or softening the subgrade.",
   "Earthquakes and nearby excavation.",
  ],
  appearance: [
   "Shell tilt, out-of-plumb and out-of-round; floating roof binding or seal gaps.",
   "Gap under the bottom projection at the perimeter (edge settlement).",
   "Dishing, depressions, ridges and buckles in the floor.",
   "Cracks at the shell-to-bottom weld and bottom lap welds; strained piping and supports; water ponding at the base.",
  ],
  mitigation: [
   "Design and compact the foundation properly, with drainage away from the tank.",
   "Keep the chime sealed and the grade sloping away.",
   "Re-level by jacking and fill voids by grouting where the evaluation calls for it.",
   "Make piping flexible enough to follow settlement, and reduce fill height until the tank is assessed.",
  ],
  inspection: [
   "Shell elevation surveys at equally spaced points around the circumference (at least eight, at the spacing set by API 653 Annex B), repeated over time.",
   "Internal bottom elevation survey during outages.",
   "Shell plumbness and roundness checks, and floating roof clearance checks.",
   "Evaluate per API 653 Annex B (planar tilt, differential settlement, edge settlement, bottom depressions) and survey after any event.",
  ],
  api571: [],
  references: ["API 653 §4.5, Annex B", "API 650 Annex B", "API RP 575"],
 },
 distortion: {
  kind: "Structural — deformation",
  mechanism: "Permanent deformation from loads beyond the capacity of a part: vacuum from blocked vents during pump-out or steam-out cooling, wind on an empty tank, settlement, impact, internal overpressure, rainwater or snow load, earthquake (elephant-foot buckling at the base), and fire.",
  affected: [
   "Thin upper shell courses, roof plates and rafters, floating roof decks and pontoons, wind girders and stiffeners, nozzles, legs and ladders.",
  ],
  criticalFactors: [
   "Venting capacity and maintenance; operations such as steam-out with closed vents.",
   "Wind on an empty or low-level tank; stiffener adequacy.",
   "Corrosion loss that reduces stiffness.",
   "Settlement, seismic loads and anchorage.",
   "Blocked floating roof drains leading to overload.",
  ],
  appearance: [
   "Inward dents and buckles of the upper shell (vacuum or wind), peaking or banding at vertical welds.",
   "Elephant-foot bulge at the shell base after an earthquake.",
   "Out-of-plumb shell, depressed roof plates and distorted rafters.",
   "Buckled floating roof decks, bent legs and jammed roofs.",
  ],
  mitigation: [
   "Maintain vents and flame arrestors and size them correctly (API 2000).",
   "Set procedures for steam-out, pump-out and low levels in high wind.",
   "Add wind girders or stiffeners where needed; keep floating roof drains clear.",
   "Anchor tanks in seismic regions where required.",
  ],
  inspection: [
   "Visual inspection and measurement of plumbness, roundness, peaking and banding.",
   "3D laser scanning for complex deformation.",
   "Assess against API 653 §4.3 and API 650 tolerances; check deformed areas for cracks with MT or UT.",
  ],
  api571: [],
  references: ["API 653 §4.3", "API 650 §7.5", "API 2000", "API RP 575"],
 },
 cracks: {
  kind: "Observed condition — cracks and leaks",
  mechanism: "A crack, defective weld or leak is a finding, not a cause. Identify the mechanism behind it before repair, because the cause decides the fix. Common causes in tanks are mechanical or thermal fatigue, brittle fracture, stress corrosion cracking (caustic, amine, ethanol, chloride, wet H2S), overstress from settlement or piping loads, original weld defects and hydrogen cracking in repairs.",
  affected: [
   "All welds and plates: shell vertical and horizontal welds, the shell-to-bottom weld, bottom laps and patches, nozzle and repad welds, attachment welds and roof welds.",
  ],
  criticalFactors: [
   "Weld quality and procedure: lack of fusion, porosity, slag, undercut and incomplete penetration.",
   "Residual stress, stress concentrations and external loads (settlement, piping, wind).",
   "Service environment that supports stress corrosion cracking.",
   "Metal temperature relative to toughness.",
   "Weld hardness and hydrogen control in repairs.",
  ],
  appearance: [
   "Linear indications at welds, heat-affected zones and weld toes.",
   "Leak stains, wet areas, product weeps under the bottom edge, or failed vacuum box tests.",
   "Branched cracks suggest stress corrosion cracking; straight single cracks suggest fatigue or brittle fracture.",
  ],
  mitigation: [
   "Find the cause first, then repair under API 653 Section 9 with a qualified WPS and welders.",
   "Remove cracks completely, confirmed by MT or PT, before welding.",
   "Apply PWHT where the service needs it, and remove the load or environment causing the crack.",
  ],
  inspection: [
   "VT, MT or PT for surface cracks; vacuum box testing of bottom welds; tracer gas for leaks.",
   "UT, phased array or TOFD to size depth; RT of butt welds.",
   "Examination and testing after repair per API 653 Section 12.",
  ],
  api571: [],
  references: ["API 653 §4.3, Section 9, Section 12", "API 650 Section 8", "API RP 577", "API RP 575"],
 },
 concrete: {
  kind: "Civil — concrete deterioration",
  mechanism: "Deterioration of concrete ringwalls, slabs, piers and grout. Reinforcement corrodes when chlorides or carbonation reach it, and the rust expands and spalls the cover. Concrete is also damaged by sulfate attack from soil, freeze-thaw, alkali-silica reaction, heat from heated tanks, chemical leaks and overload from settlement.",
  affected: [
   "Concrete ringwalls, slabs, column piers, anchor bolt pockets and grout under bearing plates.",
  ],
  criticalFactors: [
   "Concrete quality and cover over the reinforcement.",
   "Water entry through cracks and poor drainage.",
   "Chloride- and sulfate-rich soils and groundwater (common in coastal and salt-flat sites).",
   "Temperature, product or chemical leaks, and overload or settlement.",
  ],
  appearance: [
   "Cracks (map, radial or along reinforcement), rust staining and spalls exposing rebar.",
   "Surface scaling and erosion; voids under the tank edge.",
   "Crushed or missing grout under bearing points.",
  ],
  mitigation: [
   "Seal cracks (for example by epoxy injection) and repair spalls with a suitable repair mortar.",
   "Waterproof and coat exposed concrete; improve drainage.",
   "Apply cathodic protection to reinforcement where corrosion is widespread.",
   "Replace damaged grout and fix the source of any leak.",
  ],
  inspection: [
   "Visual inspection with crack mapping and hammer sounding.",
   "Cover meter, half-cell potential, and chloride and carbonation testing of cores.",
   "Settlement surveys alongside the concrete assessment (API 653 §4.5).",
  ],
  api571: [],
  references: ["API 653 §4.5", "ACI 562 / ACI 201.1R", "API RP 575"],
 },
 coating: {
  kind: "Protection system — coatings and linings",
  mechanism: "Loss of the barrier provided by an internal lining or external coating through ageing, chemical attack, permeation, loss of adhesion, mechanical damage, cathodic disbondment or heat. Once the barrier fails the steel beneath corrodes, often faster at small defects than on bare steel. Coatings do not add structural thickness.",
  affected: [
   "Internal bottom and shell linings, floating roof coatings, and external coating systems on shell, roof and structures.",
  ],
  criticalFactors: [
   "Compatibility of the lining with the product, water bottom and temperature.",
   "Surface preparation, film thickness and cure at application.",
   "Immersion service, thermal cycling and steam-out temperature.",
   "Abrasion from roof legs, sweepers and cleaning, and the age of the system.",
  ],
  appearance: [
   "Blistering, cracking, checking, peeling and delamination.",
   "Discoloration, softening, chalking, pinholes and holidays.",
   "Rust spots and undercutting at edges, welds and damage.",
  ],
  mitigation: [
   "Select linings per API RP 652 for the product and temperature.",
   "Prepare the surface properly and control film thickness and cure.",
   "Repair local defects; replace the whole lining when adhesion is lost.",
   "Keep steam-out and cleaning within the lining limits.",
  ],
  inspection: [
   "Visual inspection, adhesion tests and film thickness measurement.",
   "Holiday testing (high-voltage spark or wet sponge) of linings.",
   "Hardness testing for FRP linings; check the steel beneath blisters for loss.",
  ],
  api571: [],
  references: ["API RP 652", "API 653 §4.4", "API RP 575"],
 },
 wear: {
  kind: "Mechanical — wear and impact",
  mechanism: "Loss of material or damage from sliding, rolling, fretting, abrasion or impact between parts. In tanks it affects moving floating-roof parts, guide and gauge poles, rolling ladders, seals against the shell, and anything struck during operation or maintenance.",
  affected: [
   "Rolling ladder wheels and track, anti-rotation and guide rollers, gauge and guide poles, roof legs and pins, seal shoes and fabric, hatches and walkways.",
  ],
  criticalFactors: [
   "Relative movement, contact pressure and lack of lubrication.",
   "Misalignment and an off-centre roof.",
   "Weld protrusions and roughness on the shell.",
   "Corrosion acting together with wear.",
  ],
  appearance: [
   "Polished or scored surfaces, flats on wheels and grooves on rails and poles.",
   "Gouges, dents, elongated holes and loose or missing fixings.",
   "Torn seal fabric and worn shoe faces.",
  ],
  mitigation: [
   "Correct alignment and roof centring; lubricate moving parts.",
   "Fit replaceable wear pads and liners.",
   "Grind protrusions on the shell and remove interference points.",
   "Protect exposed parts from impact.",
  ],
  inspection: [
   "Visual inspection and dimensional checks of wearing parts.",
   "UT thickness of worn sections.",
   "Check roof travel through the full operating range.",
  ],
  api571: [],
  references: ["API 653 Annex C", "API RP 575"],
 },
 blockage: {
  kind: "Functional — blockage or malfunction",
  mechanism: "Loss of function of a device rather than loss of metal: vents, drains, flame arrestors, leak detection, CP and similar systems stop working because of debris, polymer, wax, ice, corrosion products, nests or seizure. The consequences can be severe: vacuum collapse, overpressure, a sunk floating roof, or undetected leaks.",
  affected: [
   "Pressure-vacuum vents, emergency vents, flame arrestors, floating roof drains and bleeders, leak detection ports, CP rectifiers and anodes, and drain lines.",
  ],
  criticalFactors: [
   "Products that wax, polymerize or crystallize.",
   "Weather: freezing, sand and dust.",
   "Insects, birds and debris.",
   "Maintenance frequency and the testing regime.",
  ],
  appearance: [
   "Stuck vent pallets or blocked screens; clogged flame arrestor elements.",
   "Water standing on a floating roof deck; plugged drains.",
   "A rectifier that is off or out of range; dry or plugged leak detection ports.",
  ],
  mitigation: [
   "Plan preventive maintenance and functional tests.",
   "Fit screens, heat tracing or weather hoods where needed.",
   "Provide redundancy (for example emergency drains and vents).",
  ],
  inspection: [
   "Functional testing of vents and set-pressure checks.",
   "Flow test of floating roof drains; check the drain valve is open.",
   "Monthly rectifier readings and annual CP surveys; check leak detection ports.",
  ],
  api571: [],
  references: ["API 2000", "API 653 §6.3, Annex C", "API RP 651", "API RP 575"],
 },
 'seal-aging': {
  kind: "Functional — floating roof seals",
  mechanism: "Deterioration of floating roof seal fabric and elastomers through chemical attack and permeation by the product, UV and ozone, abrasion on the shell and temperature. It also covers mechanical damage when the rim gap varies more than the seal can accommodate.",
  affected: [
   "Primary and secondary seals, seal fabric, wiper tips, foam logs, metallic shoes, hangers and springs.",
  ],
  criticalFactors: [
   "Compatibility of the fabric with the product (aromatics and additives attack many elastomers).",
   "Temperature and UV exposure.",
   "Shell roughness, weld protrusions and out-of-roundness.",
   "Rim gap variation and an off-centre roof.",
  ],
  appearance: [
   "Hardened, cracked, torn or holed fabric; delamination.",
   "Gaps between seal and shell; stained shell above the seal.",
   "Product on the rim or deck.",
  ],
  mitigation: [
   "Choose fabric compatible with the product and climate.",
   "Size the seal correctly; grind shell protrusions and keep the roof centred.",
   "Replace seals at the end of their service life.",
  ],
  inspection: [
   "Visual inspection from the roof.",
   "Seal gap measurements for primary and secondary seals at several liquid levels, against the applicable limits.",
   "Check the roof moves freely through its full range.",
  ],
  api571: [],
  references: ["API 650 Annex C and H", "API 653 Annex C", "API RP 575"],
 },
 fire: {
  kind: "Damage from fire or overheating",
  mechanism: "Exposure to fire or excessive temperature reduces steel strength, distorts parts, can change the microstructure (loss of strength or toughness), burns off coatings and linings, and leaves residual stress. Rapid quenching by firewater can add cracking. Concrete foundations can spall and lose strength.",
  affected: [
   "Shell, roof, rafters and columns, floating roofs and seals, nozzles and attachments, coatings and linings, and concrete foundations.",
  ],
  criticalFactors: [
   "Peak temperature and duration of exposure.",
   "Load carried during the fire.",
   "Material and its heat treatment.",
   "Cooling rate, including quenching by firewater.",
  ],
  appearance: [
   "Distortion, sagging and buckling.",
   "Heat tint, scaling and burnt or blistered coatings.",
   "Cracked welds and spalled concrete.",
  ],
  mitigation: [
   "Provide fire protection (foam systems, cooling rings) and adequate spacing.",
   "Assess fitness before any return to service.",
   "Repair or replace damaged parts.",
  ],
  inspection: [
   "Map heat-exposure zones from the fire pattern and residues, and assess each zone in a fitness-for-service evaluation before reuse.",
   "Hardness testing and field metallography (replicas).",
   "Dimensional checks and MT of welds.",
   "Concrete testing where the foundation was exposed.",
  ],
  api571: [],
  references: ["API 653 Section 4", "API RP 575"],
 },
};
