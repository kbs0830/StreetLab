/** English. Official names of Taiwanese and Japanese laws stay in the original, with a translation in brackets. */
import type { Dict } from "./zh";

const STANDARD = "《市區道路及附屬工程設計標準》 (Urban Road Design Standards)";
const CODE = "《市區道路及附屬工程設計規範》 (Urban Road Design Code)";
const HCM = "《2022 年臺灣公路容量手冊》 (2022 Taiwan Highway Capacity Manual)";
const MARKING = "《道路交通標誌標線號誌設置規則》 (Road Traffic Sign, Marking and Signal Rules)";
const FIRE = "《劃設消防車輛救災活動空間指導原則》 (Guidelines for Fire Engine Operating Space)";
const UNVERIFIED = "Model assumption (unverified)";
const SCHEMATIC = "schematic, not measured";

export const en: Dict = {
  lang: "en",
  htmlLang: "en",
  locale: "en-US",
  home: "/en",
  languageName: "English",
  languageNav: "Language",

  meta: {
    title: "StreetLab · People-first street cross-section lab",
    description:
      "Interactive street space allocation tool for Taiwanese streets: people per hour (both directions), pedestrian level of service, and Taiwan / Japan / Netherlands comparisons.",
    embedTitle: "StreetLab embedded view",
    ogTitle: (name, rowM) => `${name} (${rowM} m) · StreetLab`,
    ogDescription: (capacity, seniorS, sidewalkM) =>
      `Estimated ${capacity} people per hour (both directions), ${seniorS} s senior crossing time, ${sidewalkM} m of raised sidewalk.`,
  },
  loading: "Loading StreetLab…",
  disclaimer:
    "A simplified estimation model for teaching and early discussion. Real road design must follow drawings approved by the authority and the current regulations.",

  notices: {
    unknownPreset: "The template in the link does not exist. The default template is shown.",
    invalidQuery: "The cross-section in the link is not valid. The default template is shown.",
    invalidBaseline: "The comparison baseline in the link is not valid. The default template is used.",
  },

  app: {
    kicker: "STREETLAB · PEOPLE-FIRST STREET LAB",
    heading: "Street space allocation and people-moving capacity",
    intro:
      "No sign-in; the link is the design. Adjust common Taiwanese street layouts and compare people per hour (both directions), pedestrian level of service and crossing safety.",
    compareOn: "Compare before and after",
    compareOff: "Close comparison",
    undo: "Undo",
    redo: "Redo",
    undone: "Last step undone",
    redone: "Step redone",
    copyLink: "Copy share link",
    linkCopied: "Share link copied",
    clipboardBlocked: "Clipboard unavailable. Copy the address bar instead.",
    exportTheme: "Export colours",
    light: "Light",
    dark: "Dark",
    exportSvg: "Export SVG",
    exportPng: "Export PNG card",
    print: "Print / PDF report",
    toggleTheme: "Switch light or dark mode",
    junctionSvgDone: "Junction plan SVG downloaded",
    svgDone: "Cross-section SVG downloaded",
    pngDone: "PNG share card exported at 2×",
    pngFailed: "PNG export failed. Please try again.",
    mirrored: "Left half mirrored to the right",
    baselineSet: "Current design set as the comparison baseline",
    presetLoaded: (label) => `Template loaded: ${label}`,
    caseLoaded: (title, side) => `Case loaded: ${title} (${side})`,
    caseCompared: (title) => `Comparing case: ${title}`,
    caseReset: (name) => `Reset to case: ${name}`,
    challengeStarted: (title) => `Challenge started: ${title}. Undo returns to your design.`,
    challengeNote: (title, complete, passed, total) =>
      `Challenge "${title}" ${complete ? "passed" : "in progress"} ${passed}/${total} (game rules, not law)`,
    presetsRegion: "Street templates",
    presetsHeading: "Templates · Taiwan / Japan / Netherlands",
    designName: "Design name",
    reset: "Reset to template",
    diagramRegion: "Street cross-section drawing",
    diagramHint: "Select any part to adjust its width below",
    showShade: "Show shade",
    footer: "StreetLab · PINGWEI LI · Formulas and model assumptions are published on",
    openModel: "Sources and model assumptions",
  },

  views: {
    label: "View",
    section: "Cross-section",
    junction: "Junction safety",
    junctionLoading: "Calculating the junction plan",
  },

  segments: {
    sidewalk: {
      name: "Raised sidewalk",
      short: "Sidewalk",
      alt: "",
      note: `Minimum clear width 1.5 m (1.2 m where the road is 12 m or less): ${STANDARD}, Art. 16. Capacity is a model assumption.`,
    },
    "marked-sidewalk": {
      name: "Painted walkway",
      short: "Painted",
      alt: "",
      note: "Model assumption: no physical separation, easily blocked, so capacity is reduced.",
    },
    arcade: {
      name: "Arcade (qilou)",
      short: "Arcade",
      alt: "",
      note: "Model assumption: reduced for uneven levels and goods placed in Taiwanese arcades.",
    },
    buffer: {
      name: "Planting strip",
      short: "Trees",
      alt: "",
      note: "Holds street lights, cabinets and trees, keeping the sidewalk clear.",
    },
    "refuge-island": {
      name: "Refuge island",
      short: "Refuge",
      alt: "",
      note: `1.5 m or wider is advised: ${CODE} 15.2.5.`,
    },
    "bike-lane-protected": {
      name: "Protected bike lane",
      short: "Cycle",
      alt: "",
      note: "Minimum width 1.2 m: Design Standards Art. 11. One-way capacity is a model assumption (no primary source found).",
    },
    "bike-lane-painted": {
      name: "Painted bike lane",
      short: "Bike lane",
      alt: "",
      note: "Model assumption: reduced for illegal parking and opening car doors.",
    },
    "bus-lane": {
      name: "Bus lane",
      short: "Bus",
      alt: "",
      note: "Minimum width 3.0 m: Design Standards Art. 11. Capacity is a model assumption within NACTO's 4,000–8,000 for dedicated transit lanes (secondary source).",
    },
    "lrt-lane": {
      name: "Light rail track",
      short: "Tram",
      alt: "",
      note: "Kaohsiung light rail today: 250 people per full train × 6 trains in the peak hour (Kaohsiung MRT Bureau). This is the current timetable, not the potential of the track.",
    },
    "motor-lane": {
      name: "General traffic lane",
      short: "Lane",
      alt: "",
      note: "Minimum width by road class: 3.0 m major and minor roads, 2.8 m service roads (Design Standards Art. 11). Capacity is a model assumption within NACTO's 600–1,600 (secondary source).",
    },
    "scooter-lane": {
      name: "Motorcycle lane",
      short: "Scooter",
      alt: "",
      note: `Value for 2.0 m, scales with width: saturation flow from equation 18.1 of ${HCM} × green share 0.45 (model assumption) × 1.27 people per vehicle (Ministry of Transportation survey, 2024). An upper bound for a lane full of motorcycles. Minimum width 1.5 m: Design Standards Art. 11.`,
    },
    "left-turn-lane": {
      name: "Left-turn lane",
      short: "Turn",
      alt: "",
      note: "Minimum width 2.7 m: Design Standards Art. 13. Used for queuing at junctions only and not counted in link capacity (model assumption). Whether it is offset cannot be seen in a cross-section.",
    },
    "curb-zone": {
      name: "Parking / loading bay",
      short: "Parking",
      alt: "",
      note: "Combines parking with delivery stops so that lanes are blocked less often.",
    },
    "bus-bay": {
      name: "Bus stop bay",
      short: "Bus bay",
      alt: "",
      note: `Stopping area at least 3.0 m wide: ${CODE} 10.1.1.`,
    },
  },

  diagram: {
    summaryItem: (name, widthM) => `${name} ${widthM} m`,
    summaryJoin: ", ",
    summary: (name, rowM, overflowM, items) =>
      `${name} (right-of-way ${rowM} m${overflowM ? `, over by ${overflowM} m` : ""}), from left to right: ${items}`,
    segmentButton: (index, name, width) => `Part ${index}, ${name}, ${width}: select to adjust width`,
    shadeNote: "Hatching: midday shade sketch. Model assumption (unverified)",
    overflow: (m) => `Over by ${m} m`,
    total: (rowM, usedM) => `Right-of-way ${rowM} m (used ${usedM} m)`,
  },

  editor: {
    region: "Cross-section editor",
    rowWidth: "Right-of-way",
    customRowWidth: "Custom right-of-way width (m)",
    mirror: "Mirror left half",
    paletteClose: "Close parts list",
    paletteOpen: "+ Add street part",
    progress: "Right-of-way used",
    used: (used, row, rest) => `Used ${used} m of ${row} m (${rest})`,
    over: (m) => `over by ${m} m`,
    full: "exactly full",
    remaining: (m) => `${m} m left`,
    progressLabel: "Right-of-way width used",
    groups: { pedestrian: "Walking and buffers", transit: "Cycling and transit", motor: "Motor traffic and kerbside" },
    hintNarrow: "Use − / + to change width; ▾ to move, set direction or delete.",
    hintWide: "Drag to reorder, or use ← / → and − / + with keyboard or touch (left to right matches the drawing).",
    narrower: (name, step) => `Narrow ${name} by ${step} m`,
    wider: (name, step) => `Widen ${name} by ${step} m`,
    more: (index, name) => `More actions for part ${index}, ${name}`,
    moveLeft: (name) => `Move ${name} left`,
    moveRight: (name) => `Move ${name} right`,
    direction: "Direction",
    directionLabel: (index, name) => `Travel direction of part ${index}, ${name}`,
    auto: (arrow) => (arrow ? `Auto (${arrow})` : "Auto"),
    up: "↑ Away",
    down: "↓ Towards",
    bi: "↕ Shared two-way",
    remove: (index, name) => `Delete part ${index}, ${name}`,
  },

  metrics: {
    region: "Transport indicators and safety checks",
    capacity: "People moved (both directions)",
    peoplePerHour: "people per hour",
    peakDirection: (n) => `Peak direction (PPHPD) ${n}`,
    physicalSidewalk: "Raised sidewalk",
    allPedestrian: (m) => `All walking space ${m} m`,
    seniorCrossing: "Senior crossing time",
    adultCrossing: (s, m) => `Adult ${s}s (${m} m)`,
    los: "Pedestrian LOS (worse side)",
    side: (side, los, m) => `${side === "left" ? "Left" : "Right"} ${los} (effective ${m} m)`,
    efficiencyHeading: "Space vs. people",
    efficiencyNote: "How much width each mode takes and how many people per hour it moves (both directions)",
    openFormulas: "Formulas and sources",
    modes: {
      pedestrian: "Walking space",
      bike: "Bike lanes",
      transit: "Transit (bus / light rail)",
      motor: "General traffic",
    },
    modeWidth: (m, pct) => `width ${m} m (${pct}%) →`,
    modeCapacity: (n, pct) => `${n} people/h (${pct}%)`,
    widthShare: "Width",
    capacityShare: "People",
    demandHint: "Peak two-way pedestrian demand (watch the pedestrian LOS)",
    demandValue: (n, los) => `${n} people per hour → LOS ${los}`,
    demandLabel: "Peak two-way pedestrian demand (people per hour)",
    diagnosticsHeading: "Safety and regulation checks",
    diagnosticsNote: "Automatic checks against Taiwanese urban road design principles and crossing exposure",
    maxCrossing: "Longest unbroken crossing",
    fireClear: "Clear carriageway (fire access)",
    refuge: "Central refuge (two-stage crossing)",
    present: "Present",
    none: "None",
    speeds: (adult, senior) => `Adult (${adult} m/s) / senior (${senior} m/s)`,
    cleanTitle: "No common safety problem found",
    cleanDetail:
      "This layout passes the basic checks on space allocation, raised sidewalk clear width and crossing exposure.",
    ruleSource: "Rule source",
    ruleSourceLabel: (title) => `${title}: see the rule source`,
  },

  severity: { error: "Error", warn: "Risk", info: "Advice", pass: "Pass" },

  diagnostics: {
    "row-overflow": (d) => ({
      title: "Parts are wider than the right-of-way",
      detail: `${d.usedM} m is allocated, ${d.overM} m more than the ${d.rowM} m right-of-way.`,
    }),
    "no-physical-sidewalk": () => ({
      title: "No raised sidewalk",
      detail:
        "The section has no raised sidewalk. Painted walkways and arcades are easily blocked by parked vehicles and objects; provide a raised sidewalk on one or both sides.",
    }),
    "narrow-sidewalk": (d) => ({
      title: `Sidewalk clear width below ${d.minM} m`,
      detail: `A ${d.widthM} m sidewalk is below the ${d.minM} m minimum in ${STANDARD}, Art. 16 (the Design Code 6.1 advises 2.5 m or more).`,
    }),
    "missing-refuge-island": (d) => ({
      title: `Crossing of ${d.thresholdM} m or more without a refuge`,
      detail: `Pedestrians cross ${d.crossingM} m in one go (about ${d.seniorS} s for a senior). ${CODE} 15.2.5: a refuge is advised from 15 m and required from 25 m, preferably 1.5 m wide or more.`,
    }),
    "narrow-refuge-island": (d) => ({
      title: d.belowCode ? "Refuge island narrower than 1.5 m" : "Refuge island could be widened to 1.8 m",
      detail: `The refuge is ${d.widthM} m wide. Design Code 15.2.5 advises 1.5 m or more; 1.8 m is more comfortable for wheelchairs, prams or people with bicycles (1.8 m is a model assumption, not a code value).`,
    }),
    "door-zone": (d) => ({
      title: "Bike lane lies in the car door zone",
      detail: `${d.gapM === 0 ? "There is no buffer" : `There is only ${d.gapM} m of buffer`} between the bike lane and the parking bay, so an opening door can hit a rider. Try sidewalk → bike lane → buffer → parking → traffic lane, with at least ${d.minM} m of buffer.`,
    }),
    "marked-sidewalk-exposed": (d) => ({
      title: "Painted walkway next to a wide lane",
      detail: `The walkway sits directly beside a lane of ${d.laneM} m or more with nothing between. Traffic is usually faster in wide lanes; raise the walkway or add a buffer or posts.`,
    }),
    "sidewalk-without-buffer": (d) => ({
      title: "Narrow sidewalk without a planting strip",
      detail: `The ${d.widthM} m sidewalk has no separate furnishing strip. Cabinets, lamp posts or tree pits on it may leave too little clear width. Art. 16 of the Design Standards requires the width that remains after furniture.`,
    }),
    "narrow-lane": (d) => ({
      title: `${en.segments[d.kind].name} is too narrow`,
      detail: `It is ${d.widthM} m, below the ${d.minM} m limit for this type of lane.`,
    }),
    "fire-access": (d) =>
      d.clearM < d.minM
        ? {
            title: `Less than ${d.minM} m of clear carriageway for fire engines`,
            detail: `The widest unbroken carriageway is ${d.clearM} m (parking, bus bays, refuges and protected bike lanes are not counted).`,
          }
        : {
            title: `Carriageway width allows fire access (${d.clearM} m)`,
            detail:
              d.clearM >= d.tallM
                ? `The widest unbroken carriageway is at least ${d.tallM} m. Only the width is checked here; headroom, turning radius and operating space need separate checks.`
                : `At least ${d.minM} m but less than ${d.tallM} m; buildings of six storeys or more need ${d.tallM} m.`,
          },
    "wide-motor-lane": (d) => ({
      title: "Lane of 3.5 m or more (consider narrowing)",
      detail: `There is a ${d.widthM} m lane. Art. 11 of the Design Standards sets minimums of 3.0 m on major and minor roads and 2.8 m on service roads, so 3.0–3.25 m could free space for pedestrians or a refuge (the 3.5 m threshold is a model assumption).`,
    }),
    "missing-curb-zone": () => ({
      title: "No kerbside stopping or loading space",
      detail:
        "On Taiwanese commercial or residential arterials without marked bays, the outer lane is often blocked by delivery vehicles.",
    }),
    "no-shade": (d) => ({
      title: "Walking space has no shade",
      detail: `There is no arcade and no planting strip or refuge of ${d.minPlantingM} m or more for street trees. Walking may be uncomfortable in summer. This is a comfort note, not a legal or safety check.`,
    }),
  },

  rules: {
    "row-overflow": {
      title: "Wider than the right-of-way",
      condition: "The sum of all parts exceeds the right-of-way width",
      basis: "Geometry only; no regulation involved",
    },
    "no-physical-sidewalk": {
      title: "No raised sidewalk",
      condition: "The section has no raised sidewalk at all",
      basis: "Defined by this tool",
    },
    "narrow-sidewalk": {
      title: "Sidewalk too narrow",
      condition: "Raised sidewalk below 1.5 m; below 1.2 m where the right-of-way is 12 m or less",
      basis: `${STANDARD}, Art. 16(1)`,
    },
    "missing-refuge-island": {
      title: "Long crossing without a refuge",
      condition: "Unbroken crossing of 15 m or more (advised) or 25 m or more (required) with no refuge",
      basis: `${CODE} 15.2.5`,
    },
    "narrow-refuge-island": {
      title: "Refuge island width",
      condition: "Warning below 1.5 m; advice from 1.5 m to under 1.8 m",
      basis: `1.5 m is from ${CODE} 15.2.5; 1.8 m is a model assumption`,
    },
    "door-zone": {
      title: "Car door conflict",
      condition: "Less than 0.75 m between a bike lane and a parking or loading bay",
      basis:
        "An open door reaches about 0.76 m (30 in), from a San Francisco study reported in FHWA-HRT-10-041 chapter 2. The 2015 FHWA separated bike lane guide asks for more: at least 0.91 m (3 ft) on the parking side",
    },
    "marked-sidewalk-exposed": {
      title: "Painted walkway beside a wide lane",
      condition: "A painted walkway directly beside a general lane of 3.25 m or more",
      basis: "Defined by this tool",
    },
    "sidewalk-without-buffer": {
      title: "Narrow sidewalk without a planting strip",
      condition: "Raised sidewalk below 2.0 m with no planting strip on either side",
      basis: `${STANDARD}, Art. 16, requires clear width after furniture; the 2.0 m threshold is defined by this tool`,
    },
    "narrow-lane": {
      title: "Lane too narrow",
      condition:
        "General lane below 2.8 m, bus lane below 3.0 m, motorcycle lane below 1.5 m, left-turn lane below 2.7 m, bus bay below 3.0 m, light rail below 3.2 m",
      basis: `${STANDARD}, Arts. 11 and 13; bus bay: ${CODE} 10.1.1; the 3.2 m for light rail is a model assumption`,
    },
    "fire-access": {
      title: "Fire engine clear width",
      condition: "Warning when the unbroken, unobstructed carriageway is below 3.5 m; otherwise marked as passed",
      basis: `${FIRE}, point 1 (amended 2013): 3.5 m clear road width for buildings up to 5 storeys, 4 m for 6 or more, both with 4.5 m headroom. Which parts count as unobstructed is this tool's judgement`,
    },
    "wide-motor-lane": {
      title: "Lane too wide",
      condition: "General lane of 3.5 m or more",
      basis: "Taiwanese rules have no such threshold; defined by this tool",
    },
    "missing-curb-zone": {
      title: "No stopping or loading space",
      condition: "Right-of-way of 20 m or more with 3 or more motor lanes and no parking or loading bay",
      basis: "Defined by this tool",
    },
    "no-shade": {
      title: "Walking space without shade",
      condition: "Walking space exists but there is no arcade, and no planting strip or refuge of 0.75 m or more",
      basis: "A comfort note defined by this tool. Model assumption (unverified)",
    },
  },

  ruleStatus: { verified: "Verified", secondary: "Secondary source", assumption: "Model assumption" },
  unverified: UNVERIFIED,

  model: {
    title: "Formulas, sources and model assumptions",
    intro: 'Every number is marked as either a regulatory reference or a model assumption. The full list is kept in docs/MODEL.md.',
    close: "Close dialog",
    core: "Core geometry and crossing assumptions",
    bullets: [
      `Minimum lane width: expressways 3.25 m, major and minor roads 3.0 m, service roads 2.8 m (${STANDARD}, Art. 11). Lanes of 3.5 m or more are flagged for possible narrowing (model assumption).`,
      `Walking speed: 1.0 m/s in general (${MARKING}, Art. 231); 0.8 m/s for seniors and prams. That article applies 0.8 m/s to places with many schoolchildren, so using it for seniors is a model assumption.`,
      `Pedestrian LOS (A–F): thresholds from Table 19.5 (level walkway, commercial area) of ${HCM}. Each side carries half the demand and is rated separately; the worse side is shown. 0.3 m is deducted on each edge (model assumption). Demand is for a full hour and obstacles are not deducted, so results are more optimistic than the manual's method.`,
      `Refuge islands: advised for crossings of 15 m or more, required from 25 m (${CODE} 15.2.5).`,
    ],
    rulesHeading: "Check rules and sources",
    condition: (text) => `Condition: ${text}`,
    basis: (text) => `Basis: ${text}`,
    openSource: "Open source",
    openSourceLabel: (title) => `${title}: open the source`,
    baseHeading: "One-way capacity (PPHPD) base values and source status",
    thSegment: "Part",
    thBase: "Base capacity",
    thSource: "Source / status",
  },

  compare: {
    region: "Before and after comparison",
    heading: "Before and after",
    intro: "Fix a baseline and measure what the current layout changes",
    baseline: "Baseline (before)",
    custom: (name) => `Custom: ${name}`,
    useCurrent: "Use current design as baseline",
    tabsLabel: "Before and after drawings",
    beforeTab: "Before",
    afterTab: "After",
    beforeBadge: "BEFORE",
    afterBadge: "AFTER (editing)",
    beforeRegion: "Cross-section before",
    afterRegion: "Cross-section after",
    sidewalkNew: (range) => `none before · ${range}`,
    sidewalkNone: "none before or now",
    capacity: "People moved (both directions)",
    crossing: "Senior crossing time",
    sidewalk: "Raised sidewalk",
    warnings: "Safety warnings",
    items: (value) => value,
  },

  cases: {
    region: "Case library",
    toggle: (count) => `Case library (${count} before and after pairs by street width)`,
    schematic: "Schematic section, not measured",
    schematicName: (name) => `${name} (${SCHEMATIC})`,
    intro:
      "All cases are schematic sections, not measurements. Place names only say where the idea came from; widths and layouts were set by this tool and do not describe the real street or any plan for it.",
    filter: "Filter by width",
    all: "All",
    bands: { narrow: "8–12 m lanes", medium: "15–20 m streets", wide: "25–40 m arterials" },
    before: "Before",
    after: "After",
    compare: "Compare",
    loadBefore: (title) => `${title}: load before`,
    loadAfter: (title) => `${title}: load after`,
    compareLabel: (title) => `${title}: compare before and after`,
  },

  presets: {
    "khh-20m-before": {
      label: "Kaohsiung 20 m today (car-first)",
      summary: "Typical four-lane 20 m street with painted walkways, wide lanes and no refuge.",
      name: "Kaohsiung 20 m today (car-first)",
    },
    "khh-20m-after": {
      label: "Kaohsiung 20 m people-first",
      summary: "Two 3.0 m lanes, a refuge, raised sidewalks, protected bike lanes and a lay-by.",
      name: "Kaohsiung 20 m people-first",
    },
    "tw-15m-school": {
      label: "Taiwan 15 m school route",
      summary: "Narrower lanes make room for raised sidewalks and planting, keeping one drop-off bay.",
      name: "Taiwan 15 m school route",
    },
    "khh-30m-lrt": {
      label: "Kaohsiung 30 m light rail street",
      summary: "Central light rail tracks, two-way traffic lanes, wide sidewalks and planting.",
      name: "Kaohsiung 30 m light rail street",
    },
    "jp-fukuoka-20m": {
      label: "Fukuoka, Japan 20 m street (reference)",
      summary: "Common Japanese urban layout: wide raised sidewalks, planting strips, compact 3.0 m lanes and transit priority. Simplified reference; the 3.0 m sidewalk exceeds the general 2.0 m minimum in Art. 11 of 《道路構造令》 (Road Structure Ordinance) but not the 3.5 m for busy roads.",
      name: "Fukuoka, Japan 20 m street",
    },
    "nl-crow-20m": {
      label: "Netherlands 20 m protected street (reference)",
      summary: "Protected layout common in the Netherlands: 2.0 m separate cycle tracks on both sides, wide sidewalks, planting, one lane each way and a refuge. Simplified reference, not checked against the CROW manual.",
      name: "Netherlands 20 m protected street",
    },
  },

  caseText: {
    "lane-12m-calming": {
      title: "12 m neighbourhood lane (idea: Taipei neighbourhood traffic calming)",
      summary: "Before: parking on both sides and no walking space. After: one lane, parking on one side, raised sidewalks.",
      before: "12 m neighbourhood lane, before",
      after: "12 m neighbourhood lane, after",
    },
    "lane-12m-arcade": {
      title: "12 m old-town arcade street (idea: old Tainan)",
      summary: "Before: parked cars line the arcades. After: a narrower carriageway approximating a shared slow street.",
      before: "12 m arcade street, before",
      after: "12 m arcade street, after",
    },
    "road-20m-khh": {
      title: "20 m four-lane street (idea: ordinary Kaohsiung road)",
      summary: "Same pair as the templates: four lanes become one each way with a refuge, sidewalks and bike lanes.",
      before: "Kaohsiung 20 m today (car-first)",
      after: "Kaohsiung 20 m people-first",
    },
    "road-15m-station": {
      title: "15 m station school route (idea: Japanese station street)",
      summary: "A planting strip (standing for railings or trees) separates people from cars; lanes are 3.0 m.",
      before: "15 m station street, before",
      after: "15 m station street, after",
    },
    "boulevard-30m-lrt": {
      title: "30 m light rail boulevard (idea: Dashun Road, Kaohsiung)",
      summary: "After: two central tracks, one lane each side, protected bike lanes and planting.",
      before: "30 m arterial, before",
      after: "30 m light rail boulevard, after",
    },
    "boulevard-30m-nl": {
      title: "30 m arterial with separate cycle tracks (idea: Dutch streets)",
      summary: "Three lanes each way become two, with cycle tracks and a green median. Not checked against the CROW manual.",
      before: "30 m six-lane road, before",
      after: "30 m green arterial, after",
    },
    "boulevard-40m-bus": {
      title: "40 m boulevard with bus lanes (idea: Ren'ai Road, Taipei)",
      summary: "Planting and bike lanes on both sides; central two-way bus lanes divided by a refuge.",
      before: "40 m boulevard, before",
      after: "40 m tree-lined bus boulevard, after",
    },
    "boulevard-40m-separated": {
      title: "40 m divided arterial (idea: Taiwan Boulevard, Taichung)",
      summary: "The outer motorcycle and slow lanes become sidewalks, planting and protected bike lanes.",
      before: "40 m divided arterial, before",
      after: "40 m divided arterial, after",
    },
  },

  customBaseline: "Custom baseline",
  customDesign: "Custom section",

  challenges: {
    region: "Challenges",
    toggle: (count) => `Street redesign challenges (${count})`,
    intro: "The targets are game rules, not law. Starting a challenge loads its starting section; Undo returns to your design.",
    level: (n, title) => `Level ${n}: ${title}`,
    start: "Start",
    startLabel: (title) => `Start challenge: ${title}`,
    complete: "All passed",
    running: "In progress",
    score: (passed, total) => `${passed}/${total}`,
    passed: "Passed: ",
    failed: "Not passed: ",
    current: (value) => `now ${value}`,
    footnote: "Calculated with default model parameters. Shade and permeability are model assumptions (unverified). The targets are game rules, not law.",
    copyLink: "Copy challenge link",
    restart: "Restart level",
    exit: "Leave challenge",
    list: {
      lane12: { title: "12 m school lane", summary: "Let wheelchairs pass on both sides and keep fire access." },
      doorzone20: { title: "Remove the door zone on a 20 m high street", summary: "Keep loading space, keep bikes clear of car doors and shorten the crossing." },
      transit30: { title: "30 m transit-first arterial", summary: "Add buses or light rail and give pedestrians generous space." },
      school15: { title: "15 m shaded school route", summary: "Keep a drop-off space while children walk under trees." },
      green40: { title: "40 m permeable boulevard", summary: "Besides transit and traffic, leave room for rainwater and shade." },
    },
    rule: (r) => {
      switch (r.key) {
        case "fits": return `Right-of-way stays ${r.n} m and nothing sticks out`;
        case "bothSidewalks": return `Raised sidewalks of ${r.n} m or more on both sides`;
        case "fireAccess": return "At least 3.5 m of clear carriageway (fire access)";
        case "seniorCrossing": return `Senior crossing within ${r.n} s`;
        case "shade": return `At least ${r.n}% of walking space shaded`;
        case "transit": return "Has a bus lane or light rail";
        case "curbZone": return "A parking or loading bay on at least one side";
        case "bikeClear": return "Has a bike lane outside the door zone";
        case "pphpdAtLeast": return `Peak direction capacity of ${r.n.toLocaleString("en-US")} or more (1.3 × today)`;
        case "protectedBike": return "Has a protected bike lane";
        case "losAB": return "Pedestrian LOS A or B";
        case "pphpdOver": return `Peak direction capacity above ${r.n.toLocaleString("en-US")}`;
        case "curbStop": return "A parking or stopping bay on at least one side";
        case "permeable": return `At least ${r.n}% of the right-of-way permeable or green`;
        case "motorLanes": return `At least ${r.n} general lanes`;
      }
    },
    value: (v) => {
      switch (v.kind) {
        case "used": return `${v.usedM}/${v.rowM} m used`;
        case "sides": return `left ${v.leftM} m, right ${v.rightM} m`;
        case "metres": return `${v.n} m`;
        case "seconds": return `${v.n} s`;
        case "percent": return v.n === null ? "no walking space" : `${v.n}%`;
        case "installed": return v.ok ? "present" : "not yet";
        case "places": return `${v.n} found`;
        case "bike": return { none: "no bike lane", exposed: "in the door zone", clear: "enough buffer" }[v.state];
        case "number": return v.n.toLocaleString("en-US");
        case "los": return `LOS ${v.los}`;
        case "count": return `${v.n}`;
      }
    },
  },

  climate: {
    region: "Shade and permeability",
    heading: "Shade and permeability",
    shade: "Walking space shaded",
    permeable: "Permeable / green (of width)",
    paved: "Sealed surface",
    permeableSidewalk: "Permeable paving on raised sidewalks",
    note: (planting, crown, refugePct) =>
      `${UNVERIFIED}: vertical midday projection. Planting strips and refuges of ${planting} m or more carry continuous street trees with a ${crown} m crown radius; arcades are fully shaded. Permeable area counts the full planting strip and ${refugePct}% of refuges; unallocated width counts as sealed.`,
  },

  embed: {
    capacity: "People moved (both directions)",
    capacityValue: (n) => `${n} people/h`,
    capacityDetail: `Estimate · ${UNVERIFIED}`,
    senior: "Senior crossing time",
    seconds: (n) => `${n} s`,
    seniorDetail: (m, speed) => `${m} m ÷ ${speed} m/s · the senior speed is a model assumption (unverified)`,
    los: "Pedestrian LOS",
    losDetail: (left, right) => `Left ${left}, right ${right} · demand is a model assumption (unverified)`,
    toggle: "Before or after",
    credit: (disclaimer) => `StreetLab · PINGWEI LI. ${disclaimer}`,
    openEditor: "Open the full editor in StreetLab",
  },

  params: {
    summary: "Advanced parameters (sensitivity)",
    changed: "changed",
    intro: "These affect this visit only and are not stored in the share link. Both sides of a comparison use the same values.",
    reset: "Restore defaults",
    fields: {
      carOccupancy: { label: "People per car", unit: "people", hint: "The 2024 Ministry of Transportation weekday average is 1.7; the default 1.3 is a model assumption" },
      busesPerHour: { label: "Buses per direction", unit: "per hour", hint: "The default 120 is a high-frequency case, far above ordinary routes" },
      busLoad: { label: "Passengers per bus", unit: "people", hint: "Model assumption" },
      busStopLossPct: { label: "Lane capacity lost to kerbside bus stops", unit: "%", hint: "Applied to the outer lane on a side without a bus bay; default 0 (model assumption)" },
      peakHourFactor: { label: "Pedestrian peak hour factor (PHF)", unit: "", hint: "Lower means crowds bunch within 15 minutes; affects pedestrian LOS only" },
      shyDistanceM: { label: "Sidewalk shy distance (each edge)", unit: "m", hint: "Space people keep from walls and kerbs (model assumption)" },
    },
  },

  drafts: {
    region: "Drafts and design files",
    heading: "Drafts and design files",
    intro: "Drafts stay in this browser on this device and are lost if site data is cleared. Export a JSON file to keep or share one.",
    name: "Draft name",
    save: "Save current design",
    exportJson: "Export JSON",
    exported: "JSON design file exported.",
    importJson: "Import JSON",
    chooseFile: "Choose a design file to import",
    unavailable: "Drafts are not available right now.",
    needName: "Enter a draft name first.",
    limit: (max) => `There is room for ${max} drafts. Delete some first.`,
    saved: (name) => `Draft saved: ${name}`,
    emptyName: "A draft name cannot be empty.",
    renamed: (name) => `Renamed to: ${name}`,
    deleted: (name) => `Draft deleted: ${name}`,
    restored: (name) => `Draft restored: ${name}`,
    tooLarge: "Import failed: the file is over 64 KB and is not a StreetLab design.",
    unreadableFile: "Import failed: this file cannot be read.",
    importFailed: (reason) => `Import failed: ${reason}`,
    imported: (name) => `Imported: ${name}. Undo returns to the previous design.`,
    undoDelete: (name) => `Undo delete of "${name}"`,
    blocked: "The browser blocks site data, so drafts cannot be used. JSON export and import still work.",
    corrupt: "The stored drafts cannot be read; they may be damaged or from a newer version. They will not be overwritten until you clear them.",
    downloadRaw: "Download raw data",
    cleared: "Draft data cleared.",
    confirmClear: "Confirm: cannot be undone",
    clear: "Clear draft data",
    hidden: (n) => `${n} unreadable drafts are kept as they are and not listed.`,
    empty: "No drafts yet.",
    list: "Saved drafts",
    newName: "New draft name",
    confirm: "OK",
    cancel: "Cancel",
    meta: (rowM, count) => `${rowM} m · ${count} parts`,
    load: "Load",
    loadLabel: (name) => `Load draft: ${name}`,
    loaded: (name) => `Draft loaded: ${name}. Undo returns to the previous design.`,
    baseline: "Use as baseline",
    baselineLabel: (name) => `Use as baseline: ${name}`,
    baselineSet: (name) => `"${name}" is now the comparison baseline.`,
    rename: "Rename",
    renameLabel: (name) => `Rename draft: ${name}`,
    remove: "Delete",
    removeLabel: (name) => `Delete draft: ${name}`,
    storageFull: "Browser storage is full, so nothing was saved. Delete some drafts or export a JSON file.",
    storageBlocked: "The browser does not allow site data, so nothing was saved. Export a JSON file instead.",
  },

  fileError: (e) => {
    switch (e.id) {
      case "tooLarge": return "The file is over 64 KB and is not a StreetLab design.";
      case "notJson": return "The file is not JSON.";
      case "notDesign": return `Not a StreetLab design: version ${e.version} and a complete design are required.`;
      case "name": return "The design name must be 1 to 80 characters.";
      case "rowWidth": return "The right-of-way must be 8 to 40 m.";
      case "segmentCount": return "A design needs 1 to 24 street parts.";
      case "kind": return `Part ${e.at}: unknown type.`;
      case "width": return `Part ${e.at}: the width is not a valid number.`;
      case "direction": return `Part ${e.at}: unknown travel direction.`;
      case "segment": return `Part ${e.at}: invalid content.`;
      case "range": return `Part ${e.at} (${en.segments[e.kind].name}) is ${e.widthM} m, outside ${e.minM} to ${e.maxM} m.`;
      case "noDirection": return `Part ${e.at} (${en.segments[e.kind].name}) has no travel direction, but the file sets one.`;
    }
  },

  card: {
    kicker: "STREETLAB · PEOPLE-FIRST STREET LAB",
    title: (name, rowM) => `${name} (${rowM} m)`,
    capacity: "People moved (both ways / peak direction)",
    capacityValue: (total, peak) => `${total} / ${peak} people/h`,
    senior: "Senior crossing time (0.8 m/s)",
    seniorValue: (s, m) => `${s} s (${m} m)`,
    sidewalk: "Raised sidewalk / LOS (left, right)",
    sidewalkValue: (m, left, right) => `${m} m · LOS ${left}, ${right}`,
    compareTitle: "Before and after",
    custom: "Custom model parameters. ",
    footer: "Capacity is a model estimate. LOS thresholds: Taiwan Highway Capacity Manual 2022, Table 19.5. Sources: github.com/kbs0830/StreetLab (docs/MODEL.md) · PINGWEI LI",
  },

  report: {
    severity: { error: "Error", warn: "Warning", info: "Advice", pass: "Pass" },
    kicker: "STREETLAB · PEOPLE-FIRST STREET LAB · PINGWEI LI",
    title: "Street cross-section report",
    subtitle: (name, rowM, date) => `${name} (right-of-way ${rowM} m) · printed ${date}`,
    before: "Before",
    after: "After",
    sideTitle: (badge, name, rowM) => `${badge}: ${name} (${rowM} m)`,
    leftToRight: (list) => `Left to right: ${list}`,
    listJoin: ", ",
    capacityHeading: "People moved by mode (per hour, both directions)",
    mode: "Mode",
    beforeWidth: "Width before",
    beforeCapacity: "People before",
    afterWidth: "Width after",
    afterCapacity: "People after",
    total: "Total",
    peak: "Peak direction (PPHPD)",
    capacityNote: "Capacities are estimates for comparing orders of magnitude. Base values include model assumptions (unverified); see the base value sources for each status.",
    crossingHeading: "Crossing time and pedestrian level of service (LOS)",
    item: "Item",
    beforeShort: "Before",
    afterShort: "After",
    maxCrossing: "Longest unbroken crossing",
    adult: (speed) => `Adult crossing (${speed} m/s)`,
    senior: (speed) => `Senior crossing (${speed} m/s, model assumption (unverified))`,
    seconds: (n) => `${n} s`,
    refuge: "Central refuge",
    yes: "Yes",
    no: "No",
    sideRow: (side) => `${side === "left" ? "Left" : "Right"} walking space (width / effective / LOS)`,
    sideValue: (w, e, los) => `${w} m / ${e} m / ${los}`,
    demand: (n) => `Peak two-way pedestrian demand ${n} per hour. ${UNVERIFIED}.`,
    customParams: (p) =>
      `This report uses custom model parameters: ${p.carOccupancy} people per car, ${p.busesPerHour} buses per hour, ${p.busLoad} passengers per bus, ${p.busStopLossPct}% bus stop loss, peak hour factor ${p.peakHourFactor}, shy distance ${p.shyDistanceM} m. The share link and QR code do not include them.`,
    diagnosticsHeading: (badge) => `Checks and sources: ${badge}`,
    noDiagnostics: "No check rule was triggered.",
    basis: (status, basis) => `Basis (${status}): ${basis}`,
    formulas: "Formulas",
    formulaList: (shyM) => [
      "Crossing time = longest unbroken crossing ÷ walking speed.",
      `Pedestrian flow vp = demand on that side ÷ peak hour factor ÷ 60 ÷ effective width; effective width = width − 2 × ${shyM} m (shy distance, model assumption (unverified)). The worse side is reported.`,
      "LOS thresholds: Taiwan Highway Capacity Manual 2022, Table 19.5, level walkway (commercial area).",
      "Capacity = sum of the base values of all parts; peak direction (PPHPD) is the larger direction.",
    ],
    basesHeading: "Base value sources",
    baseLine: (name, note) => `${name}: ${note}`,
    sourcesHeading: "References",
    sources: [
      `${STANDARD}, amended 2021-08-11`,
      `${CODE}, full text 2022-02-10, checked against the 2024 and 2026 gazette amendments`,
      `${MARKING}, amended 2026-03-11`,
      `${HCM}, chapters 18 and 19`,
      `${FIRE}, amended 2013`,
    ],
    sourcesNote: "Full list and secondary sources: docs/MODEL.md at https://github.com/kbs0830/StreetLab.",
    qrLabel: "QR code of the share link for this design",
    qrScan: "Scan the QR code to restore this design",
    qrTooLong: "The link is too long for a QR code. Use the address below.",
  },

  junction: {
    noRoad: "This section has no carriageway or kerbside space, so no junction can be derived. Add lanes in the cross-section first.",
    seconds: (v) => `${v} s`,
    extrapolated: " (extrapolated)",
    vehicles: { car: "Car", bus: "City bus", truck: "Truck" },
    vehicleSpecs: { car: "car", bus: "city bus (12.2 m)", truck: "rigid truck (9 m)" },
    noExtension: "No extension",
    extension: (left, right) => `Left extended ${left} m, right extended ${right} m`,
    shapes: { cross: "crossroads", t: "T-junction" },
    shapeOptions: { cross: "Crossroads", t: "T-junction" },
    title: (name, shape, radius, setback, vehicle) =>
      `${name}: ${shape}, R ${radius} m, crossing set back ${setback} m, ${vehicle} turning right`,
    planLabel: (title, longest, overlap) =>
      `Junction plan. ${title}. Longest unbroken crossing ${longest}${
        overlap
          ? `; the right-turn swept path overlaps the exit crossing by ${overlap.crosswalk} m² and the sidewalk by ${overlap.curb} m²`
          : ""
      }. Figures are in the tables below.`,
    walk: {
      before: "Not yet in the swept area",
      inside: "Inside the swept area",
      past: "Past the swept area",
    },
    longest: "Longest unbroken crossing",
    stages: (list) => `Stages ${list}`,
    stageJoin: " + ",
    noIsland: "No refuge to wait on",
    clearance: "Clearance time (adult / senior)",
    pair: (a, b) => `${a} / ${b}`,
    turnSpeed: "Estimated turning speed",
    pathNote: (path, radius, limited) =>
      `Path radius ${path} (kerb radius ${radius} m)${limited ? ", at the vehicle's minimum turning radius" : ""}`,
    offTracking: "Off-tracking (largest in this turn)",
    sweepCrosswalk: "Sweep over the exit crossing",
    turnedNote: (deg) => `The vehicle has turned ${deg}° when its front reaches the crossing`,
    sweepCurb: "Sweep over the sidewalk",
    curbNote: "This vehicle cannot make the turn on this path and would borrow another lane",
    intro:
      "Derived from the current section: the cross street uses the same section, traffic keeps right, the lower leg enters upwards and vehicles turn right round the lower right corner. Kerb lines follow the inner edge of the walking space and the crossing is 3 m wide. This is a static geometry sketch, not signal timing or detailed design.",
    conditions: "Junction settings",
    radius: "Corner radius",
    vehicle: "Turning vehicle",
    setback: "Crossing setback",
    setbackNote: "From the cross street kerb line; Art. 185 of the marking rules advises 3–5 m",
    extensionLabel: "Kerb extension",
    extensionHelp: (note) => `Uses only kerbside parking, bus bays and planting strips. ${note}`,
    lpi: "Leading pedestrian interval",
    secondsUnit: "s",
    lpiHelp: "Seconds pedestrians start before vehicles going the same way",
    metresSpoken: (v) => `${v} metres`,
    shape: "Junction shape",
    blindSpot: "Show blind spot sketch (Model assumption (unverified), not a measured view)",
    planRegion: "Junction plan",
    tableRegion: (title: string) => `${title}, table`,
    noTurn: "No lane heads towards the junction, so no right-turn path is drawn.",
    radiusTable: "Corner radius comparison (car)",
    radiusHead: ["Kerb radius", "Longest crossing", "Shorter than 12 m", "Adult / senior time", "Turning speed"],
    radiusNote:
      "Time saved uses the senior speed. The speed formula is a secondary source (NCHRP Report 672 simplification via Oregon DOT); path radius = kerb radius plus lane centre offset, a model assumption (unverified).",
    setbackTable: (vehicle, radius) => `Crossing setback comparison (${vehicle}, R ${radius} m)`,
    setbackHead: ["Setback", "Longest crossing", "Over crossing", "Over sidewalk", "Turned at crossing"],
    degrees: (v) => `${v}°`,
    setbackTableNote: "Overlap area does not always fall with setback. The straighter the vehicle, the more directly the driver faces the crossing; this is geometry, not a measured view.",
    lpiTable: (s) => `${s} s leading interval: where pedestrians are when turning vehicles start`,
    lpiHead: ["Pedestrian", "Speed", "Distance walked", "Relative to the turning vehicle"],
    adult: "Adult",
    senior: "Senior",
    lpiNote: (span) =>
      `${span ? `The turning vehicle sweeps the exit crossing from ${span.from} to ${span.to} from the starting kerb. ` : ""}Pedestrians start at the right corner. This is a sketch, not signal design; timing belongs to the sister project SignalForge.`,
    clearTable: "Clearance time (flashing pedestrian signal)",
    clearHead: ["Stage", "Length", "Adult 1.0 m/s", "Senior 0.8 m/s"],
    stage: (n) => `Stage ${n}`,
    wholeStage: "Full width",
    oneGo: "In one go (including refuge)",
    clearNote: (twoStage) =>
      `${twoStage ? "With a refuge, Art. 231 of the marking rules uses the wider part from kerb to refuge; pedestrians cross in stages. " : "No refuge: the full width is used. "}1.0 m/s is the general value in that article; its 0.8 m/s applies to places with many schoolchildren, so using it for seniors is a model assumption (unverified).`,
    footnote: `Vehicle sizes are from Table 1.1 of ${CODE}. The swept path is a rigid-body kinematic model without tyre slip, driver correction or lane borrowing. Formulas, limits and sources:`,
    period: ".",
    plan: {
      adultMark: "A",
      seniorMark: "S",
      crossingWidth: (m) => `Kerb to kerb ${m} m`,
      setback: (m) => `Setback ${m} m`,
      legendFull: "Band: right-turn sweep; dashed: rear wheel; blue: pedestrians after head start. Sketch only · StreetLab · PINGWEI LI",
      legendCorner: "Band: sweep; dashed: rear wheel; dots: people",
    },
  },

  standards: {
    region: "Checking standard",
    heading: "Checking standard",
    intro: "Compare the same section with another country's width requirements. Only traffic lane, sidewalk and protected cycle track widths are compared; the Taiwanese checks above are unchanged.",
    select: "Standard",
    names: { tw: "Taiwan", jp: "Japan", nl: "Netherlands" },
    items: { lane: "General traffic lane", sidewalk: "Raised sidewalk", cycle: "Protected cycle track" },
    verdicts: { met: "Requirement met", "not-met": "Not met", "not-comparable": "Not comparable" },
    narrowest: (m) => `narrowest ${m} m`,
    reasons: {
      meets: "Meets the required width.",
      below: "Below the required width.",
      absent: "The section has no such part.",
      "road-class": "The limit depends on the road class, which this tool does not determine.",
      approval: "Allowed only where existing conditions force it and the authority approves.",
      volume: "Depends on pedestrian volume: 3.5 m on busy roads, 2 m otherwise.",
      exception: "Allowed only where terrain or other special reasons make it unavoidable.",
      unverified: "The Dutch figure could not be verified, so it is not compared.",
    },
    requirement: {
      tw: {
        lane: "3.25 m or more on expressways, 3 m on major and minor roads, 2.8 m on service roads",
        sidewalk: "1.5 m clear or more; 1.2 m where the road is 12 m or less",
        cycle: "1.2 m or more",
      },
      jp: {
        lane: "Class 4 ordinary roads: grade 1 3.25 m, grades 2 and 3 3 m; small-vehicle roads 2.75 m",
        sidewalk: "3.5 m or more on roads with many pedestrians, otherwise 2 m or more",
        cycle: "2 m or more for a 自転車道 (cycle track); 1.5 m where unavoidable",
      },
      nl: {
        lane: "Not verified",
        sidewalk: "Not verified",
        cycle: "Recommended minimum 2.3 m for a cycle path (two riding side by side); a recommendation, not law",
      },
    },
    sources: {
      tw: { lane: `${STANDARD}, Art. 11`, sidewalk: `${STANDARD}, Art. 16`, cycle: `${STANDARD}, Art. 11` },
      jp: {
        lane: "《道路構造令》 (Road Structure Ordinance, Japan), Art. 5",
        sidewalk: "《道路構造令》 (Road Structure Ordinance, Japan), Art. 11",
        cycle: "《道路構造令》 (Road Structure Ordinance, Japan), Art. 10",
      },
      nl: { lane: "", sidewalk: "", cycle: "CROW website article “CROW manual updates bike lane width recommendation”" },
    },
    requirementLabel: "Requirement",
    sourceLabel: "Source",
    openSource: "Open source",
    openSourceLabel: (source) => `Open source: ${source}`,
    note: "Widths are the widths of the parts, not clear width after street furniture. The CROW manual is a paid publication that this tool has not read.",
  },
};
