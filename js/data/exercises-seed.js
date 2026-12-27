/* =========================================================
   LiftBook – Exercise Seed Catalog (190+ Exercises)
   Bilingual German + English search, GymBook Pro+ coverage
   ========================================================= */

export const MUSCLES = {
  chest:      { label: 'Brust',            side: 'front', group: 'Brust' },
  front_delts:{ label: 'Vordere Schulter', side: 'front', group: 'Schultern' },
  side_delts: { label: 'Seitliche Schulter',side: 'both', group: 'Schultern' },
  rear_delts: { label: 'Hintere Schulter', side: 'back',  group: 'Schultern' },
  biceps:     { label: 'Bizeps',           side: 'front', group: 'Arme' },
  triceps:    { label: 'Trizeps',          side: 'back',  group: 'Arme' },
  forearms:   { label: 'Unterarme',        side: 'both',  group: 'Arme' },
  abs:        { label: 'Bauch',            side: 'front', group: 'Core' },
  obliques:   { label: 'Seitl. Bauch',     side: 'front', group: 'Core' },
  quads:      { label: 'Quadrizeps',       side: 'front', group: 'Beine' },
  adductors:  { label: 'Adduktoren',       side: 'front', group: 'Beine' },
  calves:     { label: 'Waden',            side: 'both',  group: 'Beine' },
  traps:      { label: 'Nacken / Trapez',  side: 'back',  group: 'Rücken' },
  lats:       { label: 'Latissimus',       side: 'back',  group: 'Rücken' },
  upper_back: { label: 'Oberer Rücken',    side: 'back',  group: 'Rücken' },
  lower_back: { label: 'Unterer Rücken',   side: 'back',  group: 'Rücken' },
  glutes:     { label: 'Gesäß',            side: 'back',  group: 'Beine' },
  hamstrings: { label: 'Beinbeuger',       side: 'back',  group: 'Beine' }
};

export const MUSCLE_IDS = Object.keys(MUSCLES);

export const REGIONS = [
  'Brust',
  'Rücken',
  'Schultern',
  'Bizeps',
  'Trizeps',
  'Beine',
  'Bauch',
  'Unterarme',
  'Cardio',
  'Mobility'
];

export const EQUIPMENT_TYPES = [
  'Langhantel',
  'Kurzhantel',
  'Maschine',
  'Kabelzug',
  'Körpergewicht',
  'Multipresse',
  'SZ-Stange',
  'Kettlebell',
  'Widerstandsband',
  'Cardio-Gerät',
  'Sonstiges'
];

export const TRACKING_TYPES = [
  { id: 'weight_reps', label: 'Gewicht × Wdh.' },
  { id: 'reps',        label: 'Nur Wdh.' },
  { id: 'time',        label: 'Zeit (Sek.)' },
  { id: 'distance_time', label: 'Distanz (km) / Zeit (Min.)' }
];

export const SET_TYPES = [
  { id: 'N', label: 'Arbeitssatz', short: '#' },
  { id: 'W', label: 'Aufwärmsatz', short: 'W' },
  { id: 'D', label: 'Drop-Set',    short: 'D' },
  { id: 'F', label: 'Bis Failure', short: 'F' }
];

// Compact helper to build well-formed seed exercise objects
function ex(id, name, en, region, equipment, primary, secondary = [], opts = {}) {
  const category = region === 'Cardio' ? 'Cardio' : region === 'Mobility' ? 'Stretching' : 'Kraft';
  const defaultTracking = region === 'Cardio' ? 'distance_time' : region === 'Mobility' ? 'time' : 'weight_reps';
  return {
    id,
    name,
    en,
    category,
    region,
    primaryMuscles: primary,
    secondaryMuscles: secondary,
    equipment,
    trackingType: opts.t || defaultTracking,
    defaultRest: opts.r ?? (category === 'Cardio' ? 60 : category === 'Stretching' ? 30 : 90),
    notes: opts.n || '',
    isCustom: false
  };
}

export const SEED_EXERCISES = [
  // ===================== BRUST (22) =====================
  ex('ch_bb_bench', 'Flachbankdrücken (Langhantel)', 'Barbell Bench Press', 'Brust', 'Langhantel', ['chest'], ['front_delts', 'triceps'], { r: 150, n: 'Schulterblätter zusammenziehen, Füße fest am Boden, kontrolliert bis zur Brust absenken.' }),
  ex('ch_bb_incline', 'Schrägbankdrücken (Langhantel)', 'Incline Barbell Bench Press', 'Brust', 'Langhantel', ['chest'], ['front_delts', 'triceps'], { r: 150, n: 'Bankwinkel 25–35°, Fokus obere Brust.' }),
  ex('ch_bb_decline', 'Negativbankdrücken (Langhantel)', 'Decline Barbell Bench Press', 'Brust', 'Langhantel', ['chest'], ['triceps', 'front_delts'], { r: 120 }),
  ex('ch_db_bench', 'Flachbankdrücken (Kurzhantel)', 'Dumbbell Bench Press', 'Brust', 'Kurzhantel', ['chest'], ['front_delts', 'triceps'], { r: 120, n: 'Größerer Bewegungsumfang als Langhantel, volle Dehnung unten.' }),
  ex('ch_db_incline', 'Schrägbankdrücken (Kurzhantel)', 'Incline Dumbbell Press', 'Brust', 'Kurzhantel', ['chest'], ['front_delts', 'triceps'], { r: 120 }),
  ex('ch_db_decline', 'Negativbankdrücken (Kurzhantel)', 'Decline Dumbbell Press', 'Brust', 'Kurzhantel', ['chest'], ['triceps'], { r: 120 }),
  ex('ch_smith_bench', 'Bankdrücken (Multipresse)', 'Smith Machine Bench Press', 'Brust', 'Multipresse', ['chest'], ['front_delts', 'triceps'], { r: 120 }),
  ex('ch_smith_incline', 'Schrägbankdrücken (Multipresse)', 'Smith Machine Incline Press', 'Brust', 'Multipresse', ['chest'], ['front_delts', 'triceps'], { r: 120 }),
  ex('ch_mach_press', 'Brustpresse (Maschine)', 'Chest Press Machine', 'Brust', 'Maschine', ['chest'], ['triceps', 'front_delts'], { r: 90 }),
  ex('ch_mach_incline', 'Schrägbank-Brustpresse (Maschine)', 'Incline Chest Press Machine', 'Brust', 'Maschine', ['chest'], ['front_delts', 'triceps'], { r: 90 }),
  ex('ch_mach_decline', 'Negativ-Brustpresse (Maschine)', 'Decline Chest Press Machine', 'Brust', 'Maschine', ['chest'], ['triceps'], { r: 90 }),
  ex('ch_plate_press', 'Plate-Loaded Brustpresse', 'Plate Loaded Chest Press', 'Brust', 'Maschine', ['chest'], ['front_delts', 'triceps'], { r: 120 }),
  ex('ch_db_fly', 'Fliegende (Kurzhantel)', 'Dumbbell Flyes', 'Brust', 'Kurzhantel', ['chest'], ['front_delts'], { r: 75 }),
  ex('ch_db_inc_fly', 'Schrägbank Fliegende (Kurzhantel)', 'Incline Dumbbell Flyes', 'Brust', 'Kurzhantel', ['chest'], ['front_delts'], { r: 75 }),
  ex('ch_pec_deck', 'Butterfly / Pec Deck', 'Pec Deck Fly Machine', 'Brust', 'Maschine', ['chest'], ['front_delts'], { r: 75, n: 'Endposition 1 Sekunde bewusst anspannen.' }),
  ex('ch_cable_high', 'Kabelzug-Fliegende von oben', 'High-to-Low Cable Crossover', 'Brust', 'Kabelzug', ['chest'], ['front_delts'], { r: 75 }),
  ex('ch_cable_mid', 'Kabelzug-Fliegende gerade', 'Cable Chest Fly', 'Brust', 'Kabelzug', ['chest'], ['front_delts'], { r: 75 }),
  ex('ch_cable_low', 'Kabelzug-Fliegende von unten', 'Low-to-High Cable Fly', 'Brust', 'Kabelzug', ['chest'], ['front_delts'], { r: 75 }),
  ex('ch_dips', 'Brust-Dips', 'Chest Dips', 'Brust', 'Körpergewicht', ['chest'], ['triceps', 'front_delts'], { r: 120, n: 'Oberkörper leicht nach vorn lehnen, Ellenbogen moderat nach außen.' }),
  ex('ch_pushup', 'Liegestütze', 'Push-Ups', 'Brust', 'Körpergewicht', ['chest'], ['triceps', 'front_delts', 'abs'], { t: 'reps', r: 60 }),
  ex('ch_pushup_inc', 'Schräge Liegestütze', 'Incline Push-Ups', 'Brust', 'Körpergewicht', ['chest'], ['triceps', 'front_delts'], { t: 'reps', r: 60 }),
  ex('ch_pullover', 'Überzüge (Kurzhantel)', 'Dumbbell Pullover', 'Brust', 'Kurzhantel', ['chest', 'lats'], ['triceps'], { r: 90 }),

  // ===================== RÜCKEN (24) =====================
  ex('bk_deadlift', 'Kreuzheben (Langhantel)', 'Barbell Deadlift', 'Rücken', 'Langhantel', ['lower_back', 'glutes', 'hamstrings'], ['lats', 'traps', 'forearms'], { r: 180, n: 'Rücken neutral halten, Stange nah am Körper führen.' }),
  ex('bk_pullup', 'Klimmzüge (Obergriff)', 'Pull-Ups', 'Rücken', 'Körpergewicht', ['lats', 'upper_back'], ['biceps', 'rear_delts'], { t: 'reps', r: 120 }),
  ex('bk_chinup', 'Klimmzüge (Untergriff)', 'Chin-Ups', 'Rücken', 'Körpergewicht', ['lats', 'biceps'], ['upper_back'], { t: 'reps', r: 120 }),
  ex('bk_pullup_ast', 'Klimmzüge (unterstützt)', 'Assisted Pull-Up Machine', 'Rücken', 'Maschine', ['lats', 'upper_back'], ['biceps'], { r: 90 }),
  ex('bk_lat_wide', 'Latzug breit (Obergriff)', 'Wide-Grip Lat Pulldown', 'Rücken', 'Kabelzug', ['lats'], ['upper_back', 'biceps'], { r: 90 }),
  ex('bk_lat_close', 'Latzug eng (Parallelgriff)', 'Close-Grip Lat Pulldown', 'Rücken', 'Kabelzug', ['lats'], ['biceps', 'upper_back'], { r: 90 }),
  ex('bk_lat_under', 'Latzug Untergriff', 'Reverse-Grip Lat Pulldown', 'Rücken', 'Kabelzug', ['lats', 'biceps'], ['upper_back'], { r: 90 }),
  ex('bk_lat_single', 'Latzug einarmig (Kabel)', 'Single-Arm Cable Pulldown', 'Rücken', 'Kabelzug', ['lats'], ['biceps'], { r: 75 }),
  ex('bk_bb_row', 'Langhantel-Rudern vorgebeugt', 'Barbell Bent-Over Row', 'Rücken', 'Langhantel', ['upper_back', 'lats'], ['lower_back', 'biceps', 'rear_delts'], { r: 120 }),
  ex('bk_pendlay', 'Pendlay Row', 'Pendlay Row', 'Rücken', 'Langhantel', ['upper_back', 'lats'], ['lower_back', 'rear_delts'], { r: 120 }),
  ex('bk_db_row', 'Einarmiges Kurzhantel-Rudern', 'Single-Arm Dumbbell Row', 'Rücken', 'Kurzhantel', ['lats', 'upper_back'], ['biceps', 'rear_delts'], { r: 90 }),
  ex('bk_chest_row', 'Brustgestütztes Rudern (Kurzhantel)', 'Chest-Supported Dumbbell Row', 'Rücken', 'Kurzhantel', ['upper_back', 'lats'], ['rear_delts', 'biceps'], { r: 90 }),
  ex('bk_cable_row', 'Sitzendes Kabelrudern (eng)', 'Seated Cable Row', 'Rücken', 'Kabelzug', ['lats', 'upper_back'], ['biceps', 'rear_delts'], { r: 90 }),
  ex('bk_cable_row_w', 'Sitzendes Kabelrudern (breit)', 'Wide-Grip Seated Cable Row', 'Rücken', 'Kabelzug', ['upper_back', 'rear_delts'], ['lats', 'biceps'], { r: 90 }),
  ex('bk_tbar_row', 'T-Bar Rudern', 'T-Bar Row', 'Rücken', 'Maschine', ['upper_back', 'lats'], ['lower_back', 'biceps'], { r: 120 }),
  ex('bk_mach_row', 'Rudermaschine (brustgestützt)', 'Seated Row Machine', 'Rücken', 'Maschine', ['upper_back', 'lats'], ['biceps', 'rear_delts'], { r: 90 }),
  ex('bk_high_row', 'High Row Maschine', 'High Row Machine', 'Rücken', 'Maschine', ['lats', 'upper_back'], ['biceps'], { r: 90 }),
  ex('bk_pulldown_sa', 'Straight-Arm Pulldown (Kabel)', 'Straight-Arm Pulldown', 'Rücken', 'Kabelzug', ['lats'], ['abs', 'triceps'], { r: 75, n: 'Arme fast gestreckt halten, Fokus reine Lat-Arbeit.' }),
  ex('bk_seal_row', 'Seal Row (Langhantel)', 'Seal Row', 'Rücken', 'Langhantel', ['upper_back', 'lats'], ['rear_delts', 'biceps'], { r: 120 }),
  ex('bk_inv_row', 'Invertiertes Rudern (TRX / Stange)', 'Inverted Row', 'Rücken', 'Körpergewicht', ['upper_back'], ['lats', 'biceps', 'rear_delts'], { t: 'reps', r: 75 }),
  ex('bk_rack_pull', 'Rack Pulls', 'Barbell Rack Pull', 'Rücken', 'Langhantel', ['lower_back', 'traps'], ['glutes', 'forearms'], { r: 150 }),
  ex('bk_hyperext', 'Hyperextensions / Rückenstrecker', 'Back Extension', 'Rücken', 'Körpergewicht', ['lower_back'], ['glutes', 'hamstrings'], { r: 75 }),
  ex('bk_bb_shrug', 'Shrugs (Langhantel)', 'Barbell Shrugs', 'Rücken', 'Langhantel', ['traps'], ['forearms'], { r: 75 }),
  ex('bk_db_shrug', 'Shrugs (Kurzhantel)', 'Dumbbell Shrugs', 'Rücken', 'Kurzhantel', ['traps'], ['forearms'], { r: 75 }),

  // ===================== SCHULTERN (20) =====================
  ex('sh_ohp', 'Schulterdrücken stehend (Langhantel)', 'Overhead Barbell Press', 'Schultern', 'Langhantel', ['front_delts', 'side_delts'], ['triceps', 'abs', 'traps'], { r: 150 }),
  ex('sh_db_press', 'Schulterdrücken sitzend (Kurzhantel)', 'Seated Dumbbell Shoulder Press', 'Schultern', 'Kurzhantel', ['front_delts', 'side_delts'], ['triceps'], { r: 120 }),
  ex('sh_arnold', 'Arnold Press', 'Arnold Press', 'Schultern', 'Kurzhantel', ['front_delts', 'side_delts'], ['triceps'], { r: 105 }),
  ex('sh_mach_press', 'Schulterpresse (Maschine)', 'Shoulder Press Machine', 'Schultern', 'Maschine', ['front_delts', 'side_delts'], ['triceps'], { r: 90 }),
  ex('sh_smith_press', 'Schulterdrücken (Multipresse)', 'Smith Machine Overhead Press', 'Schultern', 'Multipresse', ['front_delts', 'side_delts'], ['triceps'], { r: 120 }),
  ex('sh_lat_db', 'Seitheben (Kurzhantel)', 'Dumbbell Lateral Raise', 'Schultern', 'Kurzhantel', ['side_delts'], ['traps'], { r: 60, n: 'Leichte Vorneigung, mit dem Ellenbogen führen.' }),
  ex('sh_lat_cable', 'Seitheben am Kabelzug', 'Cable Lateral Raise', 'Schultern', 'Kabelzug', ['side_delts'], ['traps'], { r: 60, n: 'Konstante Spannung auch im unteren Punkt.' }),
  ex('sh_lat_mach', 'Seitheben-Maschine', 'Lateral Raise Machine', 'Schultern', 'Maschine', ['side_delts'], ['traps'], { r: 60 }),
  ex('sh_lat_lean', 'Seitheben angelehnt (Kurzhantel)', 'Leaning Lateral Raise', 'Schultern', 'Kurzhantel', ['side_delts'], [], { r: 60 }),
  ex('sh_front_db', 'Frontheben (Kurzhantel)', 'Dumbbell Front Raise', 'Schultern', 'Kurzhantel', ['front_delts'], ['chest'], { r: 60 }),
  ex('sh_front_cable', 'Frontheben am Kabelzug', 'Cable Front Raise', 'Schultern', 'Kabelzug', ['front_delts'], [], { r: 60 }),
  ex('sh_front_plate', 'Frontheben mit Gewichtsscheibe', 'Plate Front Raise', 'Schultern', 'Sonstiges', ['front_delts'], ['abs'], { r: 60 }),
  ex('sh_facepull', 'Face Pulls (Seil)', 'Cable Face Pull', 'Schultern', 'Kabelzug', ['rear_delts', 'upper_back'], ['traps'], { r: 75, n: 'Seil zur Stirn ziehen, Außenrotation am Ende.' }),
  ex('sh_rev_pec', 'Reverse Butterfly (Maschine)', 'Reverse Pec Deck', 'Schultern', 'Maschine', ['rear_delts'], ['upper_back'], { r: 75 }),
  ex('sh_rear_db', 'Seitheben vorgebeugt (Kurzhantel)', 'Bent-Over Rear Delt Fly', 'Schultern', 'Kurzhantel', ['rear_delts'], ['upper_back'], { r: 60 }),
  ex('sh_rear_cable', 'Reverse Fly am Kabelzug', 'Cable Rear Delt Fly', 'Schultern', 'Kabelzug', ['rear_delts'], ['upper_back'], { r: 60 }),
  ex('sh_upright_bb', 'Aufrechtes Rudern (Langhantel)', 'Barbell Upright Row', 'Schultern', 'Langhantel', ['side_delts', 'traps'], ['biceps'], { r: 90 }),
  ex('sh_upright_cable', 'Aufrechtes Rudern (Kabelzug)', 'Cable Upright Row', 'Schultern', 'Kabelzug', ['side_delts', 'traps'], ['biceps'], { r: 75 }),
  ex('sh_landmine', 'Landmine Press (einarmig)', 'Single-Arm Landmine Press', 'Schultern', 'Langhantel', ['front_delts', 'chest'], ['triceps', 'abs'], { r: 90 }),
  ex('sh_pike_pu', 'Pike Push-Ups', 'Pike Push-Ups', 'Schultern', 'Körpergewicht', ['front_delts', 'side_delts'], ['triceps'], { t: 'reps', r: 75 }),

  // ===================== BIZEPS (16) =====================
  ex('bi_bb_curl', 'Langhantel-Curls', 'Barbell Curl', 'Bizeps', 'Langhantel', ['biceps'], ['forearms'], { r: 75 }),
  ex('bi_ez_curl', 'SZ-Curls', 'EZ-Bar Curl', 'Bizeps', 'SZ-Stange', ['biceps'], ['forearms'], { r: 75 }),
  ex('bi_db_curl', 'Kurzhantel-Curls stehend', 'Dumbbell Bicep Curl', 'Bizeps', 'Kurzhantel', ['biceps'], ['forearms'], { r: 75 }),
  ex('bi_db_alt', 'Kurzhantel-Curls alternierend', 'Alternating Dumbbell Curl', 'Bizeps', 'Kurzhantel', ['biceps'], ['forearms'], { r: 75 }),
  ex('bi_hammer', 'Hammer Curls (Kurzhantel)', 'Hammer Curl', 'Bizeps', 'Kurzhantel', ['biceps', 'forearms'], [], { r: 75 }),
  ex('bi_incline', 'Schrägbank-Curls (Kurzhantel)', 'Incline Dumbbell Curl', 'Bizeps', 'Kurzhantel', ['biceps'], ['forearms'], { r: 75, n: 'Volle Dehnung des langen Bizepskopfes.' }),
  ex('bi_preacher_ez', 'Scott-Curls (SZ-Stange)', 'Preacher Curl (EZ-Bar)', 'Bizeps', 'SZ-Stange', ['biceps'], ['forearms'], { r: 75 }),
  ex('bi_preacher_db', 'Scott-Curls einarmig (Kurzhantel)', 'Single-Arm Preacher Curl', 'Bizeps', 'Kurzhantel', ['biceps'], [], { r: 60 }),
  ex('bi_conc', 'Konzentrations-Curls', 'Concentration Curl', 'Bizeps', 'Kurzhantel', ['biceps'], [], { r: 60 }),
  ex('bi_spider', 'Spider Curls', 'Spider Curl', 'Bizeps', 'Kurzhantel', ['biceps'], [], { r: 60 }),
  ex('bi_cable_curl', 'Kabelzug-Curls (Stange)', 'Cable Bicep Curl', 'Bizeps', 'Kabelzug', ['biceps'], ['forearms'], { r: 60 }),
  ex('bi_cable_rope', 'Kabelzug Hammer Curls (Seil)', 'Cable Rope Hammer Curl', 'Bizeps', 'Kabelzug', ['biceps', 'forearms'], [], { r: 60 }),
  ex('bi_bayesian', 'Bayesian Cable Curl', 'Bayesian Cable Curl', 'Bizeps', 'Kabelzug', ['biceps'], [], { r: 60, n: 'Schritt nach vorn vom Kabel weg für maximale Dehnung.' }),
  ex('bi_mach', 'Bizeps-Maschine', 'Bicep Curl Machine', 'Bizeps', 'Maschine', ['biceps'], [], { r: 60 }),
  ex('bi_reverse', 'Reverse Curls (SZ-Stange)', 'Reverse EZ-Bar Curl', 'Bizeps', 'SZ-Stange', ['forearms', 'biceps'], [], { r: 60 }),
  ex('bi_zottman', 'Zottman Curls', 'Zottman Curl', 'Bizeps', 'Kurzhantel', ['biceps', 'forearms'], [], { r: 60 }),

  // ===================== TRIZEPS (16) =====================
  ex('tr_push_rope', 'Trizepsdrücken am Kabel (Seil)', 'Cable Tricep Rope Pushdown', 'Trizeps', 'Kabelzug', ['triceps'], [], { r: 75, n: 'Seil unten auseinanderziehen und kurz halten.' }),
  ex('tr_push_bar', 'Trizepsdrücken am Kabel (Stange)', 'Cable Tricep Bar Pushdown', 'Trizeps', 'Kabelzug', ['triceps'], [], { r: 75 }),
  ex('tr_push_v', 'Trizepsdrücken am Kabel (V-Griff)', 'V-Bar Tricep Pushdown', 'Trizeps', 'Kabelzug', ['triceps'], [], { r: 75 }),
  ex('tr_oh_rope', 'Überkopf-Trizepsdrücken (Seil)', 'Overhead Cable Rope Extension', 'Trizeps', 'Kabelzug', ['triceps'], [], { r: 75 }),
  ex('tr_oh_db', 'Überkopf-Trizepsdrücken (Kurzhantel)', 'Overhead Dumbbell Tricep Extension', 'Trizeps', 'Kurzhantel', ['triceps'], [], { r: 75 }),
  ex('tr_skull_ez', 'Stirndrücken / Skullcrushers (SZ)', 'EZ-Bar Skullcrusher', 'Trizeps', 'SZ-Stange', ['triceps'], [], { r: 90 }),
  ex('tr_skull_db', 'Skullcrushers (Kurzhantel)', 'Dumbbell Skullcrusher', 'Trizeps', 'Kurzhantel', ['triceps'], [], { r: 90 }),
  ex('tr_close_bench', 'Enges Bankdrücken', 'Close-Grip Bench Press', 'Trizeps', 'Langhantel', ['triceps'], ['chest', 'front_delts'], { r: 120 }),
  ex('tr_dips', 'Trizeps-Dips (aufrecht)', 'Tricep Dips', 'Trizeps', 'Körpergewicht', ['triceps'], ['chest', 'front_delts'], { r: 105 }),
  ex('tr_bench_dips', 'Bank-Dips', 'Bench Dips', 'Trizeps', 'Körpergewicht', ['triceps'], ['front_delts'], { t: 'reps', r: 60 }),
  ex('tr_dip_mach', 'Dips-Maschine', 'Seated Dip Machine', 'Trizeps', 'Maschine', ['triceps'], ['chest'], { r: 90 }),
  ex('tr_ext_mach', 'Trizeps-Maschine', 'Tricep Extension Machine', 'Trizeps', 'Maschine', ['triceps'], [], { r: 75 }),
  ex('tr_kickback_db', 'Trizeps-Kickbacks (Kurzhantel)', 'Dumbbell Tricep Kickback', 'Trizeps', 'Kurzhantel', ['triceps'], [], { r: 60 }),
  ex('tr_kickback_cb', 'Trizeps-Kickbacks (Kabel)', 'Cable Tricep Kickback', 'Trizeps', 'Kabelzug', ['triceps'], [], { r: 60 }),
  ex('tr_jm_press', 'JM Press', 'JM Press', 'Trizeps', 'Langhantel', ['triceps'], ['chest'], { r: 120 }),
  ex('tr_diamond', 'Diamant-Liegestütze', 'Diamond Push-Ups', 'Trizeps', 'Körpergewicht', ['triceps'], ['chest', 'abs'], { t: 'reps', r: 60 }),

  // ===================== BEINE – QUAD, GESÄSS, BEINBEUGER, WADEN (34) =====================
  ex('lg_squat', 'Kniebeuge (Langhantel)', 'Barbell Back Squat', 'Beine', 'Langhantel', ['quads', 'glutes'], ['hamstrings', 'lower_back', 'abs'], { r: 180, n: 'Tiefe kontrolliert halten, Knie in Richtung Zehenspitzen.' }),
  ex('lg_front_sq', 'Frontkniebeuge (Langhantel)', 'Barbell Front Squat', 'Beine', 'Langhantel', ['quads'], ['glutes', 'abs', 'upper_back'], { r: 150 }),
  ex('lg_goblet', 'Goblet Squat (Kurzhantel)', 'Goblet Squat', 'Beine', 'Kurzhantel', ['quads', 'glutes'], ['abs'], { r: 90 }),
  ex('lg_smith_sq', 'Kniebeuge (Multipresse)', 'Smith Machine Squat', 'Beine', 'Multipresse', ['quads', 'glutes'], ['hamstrings'], { r: 150 }),
  ex('lg_hack_sq', 'Hackenschmidt-Maschine', 'Hack Squat', 'Beine', 'Maschine', ['quads'], ['glutes'], { r: 150 }),
  ex('lg_pendulum', 'Pendulum Squat', 'Pendulum Squat', 'Beine', 'Maschine', ['quads', 'glutes'], [], { r: 150 }),
  ex('lg_leg_press', 'Beinpresse 45°', '45° Leg Press', 'Beine', 'Maschine', ['quads', 'glutes'], ['hamstrings'], { r: 120 }),
  ex('lg_leg_press_h', 'Beinpresse horizontal', 'Horizontal Leg Press', 'Beine', 'Maschine', ['quads', 'glutes'], [], { r: 105 }),
  ex('lg_leg_ext', 'Beinstrecker (Maschine)', 'Leg Extension', 'Beine', 'Maschine', ['quads'], [], { r: 75, n: 'Oben 1 Sekunde voll anspannen.' }),
  ex('lg_bulgarian', 'Bulgarian Split Squat', 'Bulgarian Split Squat', 'Beine', 'Kurzhantel', ['quads', 'glutes'], ['hamstrings'], { r: 105 }),
  ex('lg_lunge_db', 'Ausfallschritte (Kurzhantel)', 'Dumbbell Lunges', 'Beine', 'Kurzhantel', ['quads', 'glutes'], ['hamstrings'], { r: 90 }),
  ex('lg_lunge_walk', 'Walking Lunges', 'Walking Lunges', 'Beine', 'Kurzhantel', ['quads', 'glutes'], ['hamstrings'], { r: 90 }),
  ex('lg_rev_lunge', 'Rückwärts-Ausfallschritte', 'Reverse Lunges', 'Beine', 'Kurzhantel', ['quads', 'glutes'], ['hamstrings'], { r: 90 }),
  ex('lg_stepup', 'Step-Ups (Kurzhantel)', 'Dumbbell Step-Ups', 'Beine', 'Kurzhantel', ['quads', 'glutes'], [], { r: 90 }),
  ex('lg_sissy', 'Sissy Squats', 'Sissy Squat', 'Beine', 'Körpergewicht', ['quads'], ['abs'], { t: 'reps', r: 75 }),
  ex('lg_wall_sit', 'Wandsitzen (Wall Sit)', 'Wall Sit', 'Beine', 'Körpergewicht', ['quads'], ['glutes'], { t: 'time', r: 60 }),
  ex('lg_hip_thrust', 'Hip Thrust (Langhantel)', 'Barbell Hip Thrust', 'Beine', 'Langhantel', ['glutes'], ['hamstrings'], { r: 120, n: 'Oben Becken voll strecken, Kinn leicht zur Brust.' }),
  ex('lg_hip_mach', 'Hip Thrust Maschine', 'Hip Thrust Machine', 'Beine', 'Maschine', ['glutes'], ['hamstrings'], { r: 105 }),
  ex('lg_glute_br', 'Glute Bridge', 'Glute Bridge', 'Beine', 'Körpergewicht', ['glutes'], ['hamstrings', 'abs'], { r: 75 }),
  ex('lg_kickback', 'Glute Kickback (Kabelzug)', 'Cable Glute Kickback', 'Beine', 'Kabelzug', ['glutes'], ['hamstrings'], { r: 60 }),
  ex('lg_abd_mach', 'Abduktoren-Maschine', 'Hip Abduction Machine', 'Beine', 'Maschine', ['glutes'], [], { r: 60 }),
  ex('lg_add_mach', 'Adduktoren-Maschine', 'Hip Adduction Machine', 'Beine', 'Maschine', ['adductors'], ['glutes'], { r: 60 }),
  ex('lg_kb_swing', 'Kettlebell Swings', 'Kettlebell Swing', 'Beine', 'Kettlebell', ['glutes', 'hamstrings'], ['lower_back', 'abs'], { r: 75 }),
  ex('lg_sumo_dl', 'Sumo-Kreuzheben (Langhantel)', 'Sumo Deadlift', 'Beine', 'Langhantel', ['glutes', 'quads', 'adductors'], ['hamstrings', 'lower_back'], { r: 150 }),
  ex('lg_rdl_bb', 'Rumänisches Kreuzheben (Langhantel)', 'Romanian Deadlift (RDL)', 'Beine', 'Langhantel', ['hamstrings', 'glutes'], ['lower_back'], { r: 120 }),
  ex('lg_rdl_db', 'Rumänisches Kreuzheben (Kurzhantel)', 'Dumbbell RDL', 'Beine', 'Kurzhantel', ['hamstrings', 'glutes'], ['lower_back'], { r: 105 }),
  ex('lg_stiff_dl', 'Gestrecktes Kreuzheben', 'Stiff-Leg Deadlift', 'Beine', 'Langhantel', ['hamstrings', 'lower_back'], ['glutes'], { r: 120 }),
  ex('lg_curl_lying', 'Beinbeuger liegend (Maschine)', 'Lying Leg Curl', 'Beine', 'Maschine', ['hamstrings'], ['calves'], { r: 75 }),
  ex('lg_curl_sit', 'Beinbeuger sitzend (Maschine)', 'Seated Leg Curl', 'Beine', 'Maschine', ['hamstrings'], [], { r: 75 }),
  ex('lg_nordic', 'Nordic Hamstring Curl', 'Nordic Curl', 'Beine', 'Körpergewicht', ['hamstrings'], ['glutes'], { t: 'reps', r: 105 }),
  ex('lg_good_morn', 'Good Mornings (Langhantel)', 'Barbell Good Morning', 'Beine', 'Langhantel', ['hamstrings', 'lower_back'], ['glutes'], { r: 105 }),
  ex('lg_calf_stand', 'Wadenheben stehend (Maschine)', 'Standing Calf Raise', 'Beine', 'Maschine', ['calves'], [], { r: 60, n: 'Unten kurz pausieren, kein Wippen.' }),
  ex('lg_calf_seat', 'Wadenheben sitzend (Maschine)', 'Seated Calf Raise', 'Beine', 'Maschine', ['calves'], [], { r: 60 }),
  ex('lg_calf_press', 'Wadenheben an der Beinpresse', 'Leg Press Calf Raise', 'Beine', 'Maschine', ['calves'], [], { r: 60 }),

  // ===================== BAUCH & CORE (18) =====================
  ex('ab_crunch', 'Crunches', 'Crunches', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'reps', r: 45 }),
  ex('ab_cable_cr', 'Cable Crunch (knieend)', 'Kneeling Cable Crunch', 'Bauch', 'Kabelzug', ['abs'], ['obliques'], { r: 60, n: 'Wirbelsäule bewusst einrollen, Hüfte bleibt ruhig.' }),
  ex('ab_mach_cr', 'Bauch-Maschine (Crunch)', 'Ab Crunch Machine', 'Bauch', 'Maschine', ['abs'], [], { r: 60 }),
  ex('ab_leg_raise', 'Beinheben hängend', 'Hanging Leg Raise', 'Bauch', 'Körpergewicht', ['abs'], ['obliques'], { t: 'reps', r: 60 }),
  ex('ab_knee_raise', 'Knieheben hängend / Dip-Station', 'Hanging Knee Raise', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'reps', r: 60 }),
  ex('ab_rev_cr', 'Reverse Crunches', 'Reverse Crunch', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'reps', r: 45 }),
  ex('ab_plank', 'Plank (Unterarmstütz)', 'Plank', 'Bauch', 'Körpergewicht', ['abs'], ['obliques', 'lower_back'], { t: 'time', r: 60 }),
  ex('ab_side_plk', 'Seitstütz (Side Plank)', 'Side Plank', 'Bauch', 'Körpergewicht', ['obliques'], ['abs'], { t: 'time', r: 45 }),
  ex('ab_wheel', 'Ab Wheel Rollout', 'Ab Wheel Rollout', 'Bauch', 'Sonstiges', ['abs'], ['lats', 'lower_back'], { t: 'reps', r: 75 }),
  ex('ab_russian', 'Russian Twist', 'Russian Twist', 'Bauch', 'Sonstiges', ['obliques', 'abs'], [], { r: 60 }),
  ex('ab_bicycle', 'Bicycle Crunches', 'Bicycle Crunch', 'Bauch', 'Körpergewicht', ['abs', 'obliques'], [], { t: 'reps', r: 45 }),
  ex('ab_woodchop', 'Woodchopper (Kabelzug)', 'Cable Woodchopper', 'Bauch', 'Kabelzug', ['obliques'], ['abs'], { r: 60 }),
  ex('ab_pallof', 'Pallof Press (Kabelzug)', 'Pallof Press', 'Bauch', 'Kabelzug', ['obliques', 'abs'], [], { r: 60 }),
  ex('ab_deadbug', 'Dead Bug', 'Dead Bug', 'Bauch', 'Körpergewicht', ['abs'], ['lower_back'], { t: 'reps', r: 45 }),
  ex('ab_hollow', 'Hollow Body Hold', 'Hollow Body Hold', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'time', r: 60 }),
  ex('ab_mountain', 'Mountain Climbers', 'Mountain Climbers', 'Bauch', 'Körpergewicht', ['abs'], ['quads', 'front_delts'], { t: 'time', r: 45 }),
  ex('ab_vup', 'V-Ups / Klappmesser', 'V-Ups', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'reps', r: 60 }),
  ex('ab_situp', 'Sit-Ups', 'Sit-Ups', 'Bauch', 'Körpergewicht', ['abs'], [], { t: 'reps', r: 60 }),

  // ===================== UNTERARME (6) =====================
  ex('fa_wrist_db', 'Handgelenk-Curls (Kurzhantel)', 'Dumbbell Wrist Curl', 'Unterarme', 'Kurzhantel', ['forearms'], [], { r: 45 }),
  ex('fa_wrist_bb', 'Handgelenk-Curls (Langhantel)', 'Barbell Wrist Curl', 'Unterarme', 'Langhantel', ['forearms'], [], { r: 45 }),
  ex('fa_rev_wrist', 'Reverse Wrist Curls', 'Reverse Wrist Curl', 'Unterarme', 'Kurzhantel', ['forearms'], [], { r: 45 }),
  ex('fa_farmer', 'Farmer’s Walk', 'Farmer’s Carry', 'Unterarme', 'Kurzhantel', ['forearms', 'traps'], ['abs', 'glutes'], { r: 75 }),
  ex('fa_dead_hang', 'Dead Hang (Griffkraft)', 'Dead Hang', 'Unterarme', 'Körpergewicht', ['forearms'], ['lats', 'traps'], { t: 'time', r: 60 }),
  ex('fa_roller', 'Wrist Roller', 'Wrist Roller', 'Unterarme', 'Sonstiges', ['forearms'], [], { t: 'reps', r: 60 }),

  // ===================== CARDIO (14) =====================
  ex('ca_tread_run', 'Laufband (Joggen / Laufen)', 'Treadmill Run', 'Cardio', 'Cardio-Gerät', ['quads', 'hamstrings', 'calves'], ['glutes'], { r: 60 }),
  ex('ca_tread_inc', 'Laufband (Steigungsgehen)', 'Incline Treadmill Walk', 'Cardio', 'Cardio-Gerät', ['glutes', 'calves'], ['hamstrings', 'quads'], { r: 60 }),
  ex('ca_bike', 'Ergometer / Fahrrad', 'Stationary Bike', 'Cardio', 'Cardio-Gerät', ['quads'], ['hamstrings', 'calves'], { r: 60 }),
  ex('ca_spin', 'Indoor Cycling / Spinning', 'Spin Bike', 'Cardio', 'Cardio-Gerät', ['quads', 'glutes'], ['calves'], { r: 60 }),
  ex('ca_elliptical', 'Crosstrainer / Ellipsentrainer', 'Elliptical', 'Cardio', 'Cardio-Gerät', ['quads', 'glutes'], ['hamstrings', 'front_delts'], { r: 60 }),
  ex('ca_rower', 'Rudergerät (Ergometer)', 'Rowing Machine', 'Cardio', 'Cardio-Gerät', ['lats', 'quads'], ['upper_back', 'hamstrings', 'abs'], { r: 60 }),
  ex('ca_stair', 'Stairmaster / Treppensteiger', 'Stairmaster', 'Cardio', 'Cardio-Gerät', ['glutes', 'quads'], ['calves'], { r: 60 }),
  ex('ca_assault', 'Assault / Air Bike', 'Air Bike', 'Cardio', 'Cardio-Gerät', ['quads', 'front_delts'], ['lats', 'abs'], { r: 60 }),
  ex('ca_skierg', 'SkiErg', 'SkiErg', 'Cardio', 'Cardio-Gerät', ['lats', 'abs'], ['triceps', 'glutes'], { r: 60 }),
  ex('ca_jump_rope', 'Seilspringen', 'Jump Rope', 'Cardio', 'Sonstiges', ['calves'], ['quads', 'forearms'], { t: 'time', r: 45 }),
  ex('ca_burpees', 'Burpees', 'Burpees', 'Cardio', 'Körpergewicht', ['quads', 'chest'], ['abs', 'front_delts'], { t: 'reps', r: 60 }),
  ex('ca_box_jump', 'Box Jumps', 'Box Jumps', 'Cardio', 'Sonstiges', ['quads', 'glutes'], ['calves'], { t: 'reps', r: 75 }),
  ex('ca_battle', 'Battle Ropes', 'Battle Ropes', 'Cardio', 'Sonstiges', ['front_delts', 'abs'], ['forearms', 'upper_back'], { t: 'time', r: 60 }),
  ex('ca_outdoor', 'Laufen (Outdoor)', 'Outdoor Running', 'Cardio', 'Körpergewicht', ['quads', 'hamstrings', 'calves'], ['glutes'], { r: 60 }),

  // ===================== MOBILITY & STRETCHING (16) =====================
  ex('mb_chest', 'Brustdehnung (Türrahmen / Wand)', 'Chest Stretch', 'Mobility', 'Körpergewicht', ['chest'], ['front_delts']),
  ex('mb_lat', 'Lat-Dehnung', 'Lat Stretch', 'Mobility', 'Körpergewicht', ['lats'], ['triceps']),
  ex('mb_shoulder', 'Schulter-Dislocations (Band)', 'Band Shoulder Dislocations', 'Mobility', 'Widerstandsband', ['front_delts', 'chest'], ['rear_delts']),
  ex('mb_catcow', 'Cat-Cow (Katze-Kuh)', 'Cat-Cow Stretch', 'Mobility', 'Körpergewicht', ['lower_back', 'upper_back'], ['abs']),
  ex('mb_child', 'Child’s Pose', 'Child’s Pose', 'Mobility', 'Körpergewicht', ['lats', 'lower_back'], ['glutes']),
  ex('mb_hipflex', 'Hüftbeuger-Dehnung (Ausfallschritt)', 'Hip Flexor Stretch', 'Mobility', 'Körpergewicht', ['quads'], ['glutes']),
  ex('mb_pigeon', 'Pigeon Pose (Gesäßdehnung)', 'Pigeon Pose', 'Mobility', 'Körpergewicht', ['glutes'], ['lower_back']),
  ex('mb_ham', 'Beinbeuger-Dehnung', 'Hamstring Stretch', 'Mobility', 'Körpergewicht', ['hamstrings'], ['lower_back']),
  ex('mb_quad', 'Quadrizeps-Dehnung stehend', 'Standing Quad Stretch', 'Mobility', 'Körpergewicht', ['quads'], []),
  ex('mb_calf', 'Wadendehnung an der Wand', 'Wall Calf Stretch', 'Mobility', 'Körpergewicht', ['calves'], []),
  ex('mb_worlds', 'World’s Greatest Stretch', 'World’s Greatest Stretch', 'Mobility', 'Körpergewicht', ['glutes', 'hamstrings'], ['upper_back', 'chest']),
  ex('mb_thoracic', 'Brustwirbelsäulen-Rotation', 'Thoracic Spine Rotation', 'Mobility', 'Körpergewicht', ['upper_back'], ['obliques']),
  ex('mb_9090', '90/90 Hüftmobilität', '90/90 Hip Mobility', 'Mobility', 'Körpergewicht', ['glutes', 'adductors'], []),
  ex('mb_band_pull', 'Band Pull-Aparts (Warm-up)', 'Band Pull-Aparts', 'Mobility', 'Widerstandsband', ['rear_delts', 'upper_back'], ['traps'], { t: 'reps', r: 45 }),
  ex('mb_foam_back', 'Faszienrolle oberer Rücken', 'Foam Roll Upper Back', 'Mobility', 'Sonstiges', ['upper_back'], ['lats']),
  ex('mb_foam_it', 'Faszienrolle Oberschenkel', 'Foam Roll Quads / IT Band', 'Mobility', 'Sonstiges', ['quads'], ['hamstrings'])
];

export const SEED_ROUTINES = [
  {
    id: 'rt_lower',
    name: 'Unterkörper',
    color: '#FF9F0A',
    notes: 'ca. 45 Min. · Fokus Beine, Gesäß & Waden.',
    order: 0,
    exercises: [
      { exerciseId: 'lg_squat',      rest: 150, supersetGroup: null, sets: [{ type: 'W', reps: 8, weight: 50 }, { type: 'N', reps: 8, weight: 80 }, { type: 'N', reps: 8, weight: 80 }, { type: 'N', reps: 8, weight: 80 }] },
      { exerciseId: 'lg_rdl_bb',     rest: 120, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 65 }, { type: 'N', reps: 10, weight: 65 }, { type: 'N', reps: 10, weight: 65 }] },
      { exerciseId: 'lg_leg_press',  rest: 120, supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 130 }, { type: 'N', reps: 12, weight: 130 }, { type: 'N', reps: 12, weight: 130 }] },
      { exerciseId: 'lg_curl_sit',   rest: 75,  supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 45 }, { type: 'N', reps: 12, weight: 45 }, { type: 'N', reps: 12, weight: 45 }] },
      { exerciseId: 'lg_leg_ext',    rest: 75,  supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }] },
      { exerciseId: 'lg_calf_stand', rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 60 }, { type: 'N', reps: 15, weight: 60 }, { type: 'N', reps: 15, weight: 60 }] }
    ]
  },
  {
    id: 'rt_upper',
    name: 'Oberkörper',
    color: '#0A84FF',
    notes: 'ca. 50 Min. · Kompletter Oberkörper (Brust, Rücken, Schultern, Arme).',
    order: 1,
    exercises: [
      { exerciseId: 'ch_bb_bench',   rest: 150, supersetGroup: null, sets: [{ type: 'W', reps: 10, weight: 40 }, { type: 'N', reps: 8, weight: 70 }, { type: 'N', reps: 8, weight: 70 }, { type: 'N', reps: 8, weight: 70 }] },
      { exerciseId: 'bk_lat_wide',   rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 60 }, { type: 'N', reps: 10, weight: 60 }, { type: 'N', reps: 10, weight: 60 }] },
      { exerciseId: 'ch_db_incline', rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 24 }, { type: 'N', reps: 10, weight: 24 }, { type: 'N', reps: 10, weight: 24 }] },
      { exerciseId: 'bk_cable_row',  rest: 90,  supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 55 }, { type: 'N', reps: 10, weight: 55 }, { type: 'N', reps: 10, weight: 55 }] },
      { exerciseId: 'sh_db_press',   rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 20 }, { type: 'N', reps: 10, weight: 20 }, { type: 'N', reps: 10, weight: 20 }] },
      { exerciseId: 'sh_lat_cable',  rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 7.5 }, { type: 'N', reps: 15, weight: 7.5 }, { type: 'N', reps: 15, weight: 7.5 }] },
      { exerciseId: 'bi_ez_curl',    rest: 60,  supersetGroup: 'A',  sets: [{ type: 'N', reps: 10, weight: 30 }, { type: 'N', reps: 10, weight: 30 }, { type: 'N', reps: 10, weight: 30 }] },
      { exerciseId: 'tr_push_rope',  rest: 75,  supersetGroup: 'A',  sets: [{ type: 'N', reps: 12, weight: 22.5 }, { type: 'N', reps: 12, weight: 22.5 }, { type: 'N', reps: 12, weight: 22.5 }] }
    ]
  },
  {
    id: 'rt_chest_back',
    name: 'Brust + Rücken',
    color: '#30D158',
    notes: 'ca. 45 Min. · Torso-Fokus mit Push/Pull-Balance.',
    order: 2,
    exercises: [
      { exerciseId: 'ch_bb_bench',    rest: 150, supersetGroup: null, sets: [{ type: 'W', reps: 10, weight: 40 }, { type: 'N', reps: 8, weight: 70 }, { type: 'N', reps: 8, weight: 70 }, { type: 'N', reps: 8, weight: 70 }] },
      { exerciseId: 'bk_lat_wide',    rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 60 }, { type: 'N', reps: 10, weight: 60 }, { type: 'N', reps: 10, weight: 60 }] },
      { exerciseId: 'ch_db_incline',  rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 24 }, { type: 'N', reps: 10, weight: 24 }, { type: 'N', reps: 10, weight: 24 }] },
      { exerciseId: 'bk_db_row',      rest: 90,  supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 26 }, { type: 'N', reps: 10, weight: 26 }, { type: 'N', reps: 10, weight: 26 }] },
      { exerciseId: 'ch_pec_deck',    rest: 75,  supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }] },
      { exerciseId: 'bk_cable_row_w', rest: 90,  supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }, { type: 'N', reps: 12, weight: 50 }] },
      { exerciseId: 'sh_facepull',    rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 20 }, { type: 'N', reps: 15, weight: 20 }, { type: 'N', reps: 15, weight: 20 }] }
    ]
  },
  {
    id: 'rt_arms_sh_abs',
    name: 'Arme, Schultern + Bauch',
    color: '#BF5AF2',
    notes: 'ca. 35 Min. · Kompakter Fokus auf Schultern, Arme & Core.',
    order: 3,
    exercises: [
      { exerciseId: 'sh_db_press',  rest: 105, supersetGroup: null, sets: [{ type: 'N', reps: 10, weight: 20 }, { type: 'N', reps: 10, weight: 20 }, { type: 'N', reps: 10, weight: 20 }] },
      { exerciseId: 'sh_lat_cable', rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 7.5 }, { type: 'N', reps: 15, weight: 7.5 }, { type: 'N', reps: 15, weight: 7.5 }] },
      { exerciseId: 'sh_rev_pec',   rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 35 }, { type: 'N', reps: 15, weight: 35 }, { type: 'N', reps: 15, weight: 35 }] },
      { exerciseId: 'bi_ez_curl',   rest: 60,  supersetGroup: 'A',  sets: [{ type: 'N', reps: 10, weight: 30 }, { type: 'N', reps: 10, weight: 30 }, { type: 'N', reps: 10, weight: 30 }] },
      { exerciseId: 'tr_push_rope', rest: 75,  supersetGroup: 'A',  sets: [{ type: 'N', reps: 12, weight: 22.5 }, { type: 'N', reps: 12, weight: 22.5 }, { type: 'N', reps: 12, weight: 22.5 }] },
      { exerciseId: 'bi_hammer',    rest: 60,  supersetGroup: 'B',  sets: [{ type: 'N', reps: 12, weight: 14 }, { type: 'N', reps: 12, weight: 14 }, { type: 'N', reps: 12, weight: 14 }] },
      { exerciseId: 'tr_oh_rope',   rest: 75,  supersetGroup: 'B',  sets: [{ type: 'N', reps: 12, weight: 20 }, { type: 'N', reps: 12, weight: 20 }, { type: 'N', reps: 12, weight: 20 }] },
      { exerciseId: 'ab_cable_cr',  rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 15, weight: 30 }, { type: 'N', reps: 15, weight: 30 }, { type: 'N', reps: 15, weight: 30 }] },
      { exerciseId: 'ab_leg_raise', rest: 60,  supersetGroup: null, sets: [{ type: 'N', reps: 12, weight: 0 }, { type: 'N', reps: 12, weight: 0 }, { type: 'N', reps: 12, weight: 0 }] }
    ]
  }
];

/**
 * Generates realistic 4-week demo history & measurements when user explicitly
 * clicks "Demo-Daten laden" in Settings (never auto-inserted on clean boot).
 */
export function createDemoHistory() {
  const now = Date.now();
  const day = 86400000;
  const makeLog = (daysAgo, routineId, name, color, durationSec, entries) => {
    const startTime = now - daysAgo * day - durationSec * 1000;
    const endTime = startTime + durationSec * 1000;
    const exercises = entries.map((e) => ({
      exerciseId: e.id,
      sets: e.sets.map(([type, weight, reps]) => ({
        type, weight, reps, done: true
      }))
    }));
    let totalVolume = 0;
    let totalSets = 0;
    exercises.forEach((exItem) => {
      exItem.sets.forEach((s) => {
        if (s.done) {
          totalSets++;
          if (s.type !== 'W') totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
      });
    });
    return {
      id: `demo_log_${daysAgo}_${routineId}`,
      routineId,
      name,
      color,
      startTime,
      endTime,
      durationSec,
      totalVolume: Math.round(totalVolume),
      totalSets,
      notes: 'Demo-Trainingseinheit',
      exercises
    };
  };

  const logs = [
    makeLog(24, 'rt_push', 'Push – Brust, Schulter, Trizeps', '#0A84FF', 3420, [
      { id: 'ch_bb_bench',   sets: [['W', 40, 10], ['N', 65, 8], ['N', 65, 8], ['N', 65, 7]] },
      { id: 'ch_db_incline', sets: [['N', 22, 10], ['N', 22, 10], ['N', 22, 9]] },
      { id: 'ch_pec_deck',   sets: [['N', 45, 12], ['N', 45, 12]] },
      { id: 'sh_db_press',   sets: [['N', 18, 10], ['N', 18, 10]] },
      { id: 'sh_lat_cable',  sets: [['N', 7.5, 15], ['N', 7.5, 14]] },
      { id: 'tr_push_rope',  sets: [['N', 20, 12], ['N', 20, 12]] }
    ]),
    makeLog(21, 'rt_pull', 'Pull – Rücken & Bizeps', '#30D158', 3180, [
      { id: 'bk_lat_wide',  sets: [['W', 35, 12], ['N', 55, 10], ['N', 55, 10], ['N', 55, 9]] },
      { id: 'bk_cable_row', sets: [['N', 50, 10], ['N', 50, 10], ['N', 50, 10]] },
      { id: 'bk_db_row',    sets: [['N', 24, 10], ['N', 24, 10]] },
      { id: 'sh_facepull',  sets: [['N', 17.5, 15], ['N', 17.5, 15]] },
      { id: 'bi_ez_curl',   sets: [['N', 27.5, 10], ['N', 27.5, 9]] }
    ]),
    makeLog(18, 'rt_legs', 'Beine & Core', '#FF9F0A', 3720, [
      { id: 'lg_squat',      sets: [['W', 50, 8], ['N', 85, 8], ['N', 85, 8], ['N', 85, 7]] },
      { id: 'lg_rdl_bb',     sets: [['N', 65, 10], ['N', 65, 10], ['N', 65, 10]] },
      { id: 'lg_leg_press',  sets: [['N', 130, 12], ['N', 130, 12]] },
      { id: 'lg_curl_sit',   sets: [['N', 42.5, 12], ['N', 42.5, 12]] },
      { id: 'lg_calf_stand', sets: [['N', 55, 15], ['N', 55, 15]] },
      { id: 'ab_cable_cr',   sets: [['N', 27.5, 15], ['N', 27.5, 15]] }
    ]),
    makeLog(14, 'rt_push', 'Push – Brust, Schulter, Trizeps', '#0A84FF', 3510, [
      { id: 'ch_bb_bench',   sets: [['W', 40, 10], ['N', 67.5, 8], ['N', 67.5, 8], ['N', 67.5, 8]] },
      { id: 'ch_db_incline', sets: [['N', 24, 10], ['N', 24, 9], ['N', 24, 9]] },
      { id: 'ch_pec_deck',   sets: [['N', 47.5, 12], ['N', 47.5, 12]] },
      { id: 'sh_db_press',   sets: [['N', 20, 10], ['N', 20, 9]] },
      { id: 'sh_lat_cable',  sets: [['N', 7.5, 15], ['N', 7.5, 15]] },
      { id: 'tr_push_rope',  sets: [['N', 22.5, 12], ['N', 22.5, 12]] }
    ]),
    makeLog(10, 'rt_pull', 'Pull – Rücken & Bizeps', '#30D158', 3240, [
      { id: 'bk_lat_wide',  sets: [['W', 35, 12], ['N', 60, 10], ['N', 60, 10], ['N', 60, 9]] },
      { id: 'bk_cable_row', sets: [['N', 55, 10], ['N', 55, 10], ['N', 55, 10]] },
      { id: 'bk_db_row',    sets: [['N', 26, 10], ['N', 26, 10]] },
      { id: 'sh_facepull',  sets: [['N', 20, 15], ['N', 20, 15]] },
      { id: 'bi_ez_curl',   sets: [['N', 30, 10], ['N', 30, 10]] }
    ]),
    makeLog(6, 'rt_legs', 'Beine & Core', '#FF9F0A', 3680, [
      { id: 'lg_squat',      sets: [['W', 50, 8], ['N', 90, 8], ['N', 90, 8], ['N', 90, 8]] },
      { id: 'lg_rdl_bb',     sets: [['N', 70, 10], ['N', 70, 10], ['N', 70, 10]] },
      { id: 'lg_leg_press',  sets: [['N', 140, 12], ['N', 140, 12]] },
      { id: 'lg_curl_sit',   sets: [['N', 45, 12], ['N', 45, 12]] },
      { id: 'lg_calf_stand', sets: [['N', 60, 15], ['N', 60, 15]] },
      { id: 'ab_cable_cr',   sets: [['N', 30, 15], ['N', 30, 15]] }
    ]),
    makeLog(2, 'rt_push', 'Push – Brust, Schulter, Trizeps', '#0A84FF', 3490, [
      { id: 'ch_bb_bench',   sets: [['W', 40, 10], ['N', 70, 8], ['N', 70, 8], ['N', 70, 8]] },
      { id: 'ch_db_incline', sets: [['N', 24, 10], ['N', 24, 10], ['N', 24, 10]] },
      { id: 'ch_pec_deck',   sets: [['N', 50, 12], ['N', 50, 12], ['D', 45, 10]] },
      { id: 'sh_db_press',   sets: [['N', 20, 10], ['N', 20, 10], ['N', 20, 9]] },
      { id: 'sh_lat_cable',  sets: [['N', 7.5, 16], ['N', 7.5, 16], ['N', 7.5, 15]] },
      { id: 'tr_push_rope',  sets: [['N', 25, 12], ['N', 25, 12], ['N', 25, 11]] }
    ])
  ];

  const dateStr = (daysAgo) => new Date(now - daysAgo * day).toISOString().slice(0, 10);
  const measurements = [
    { id: 'demo_m_1', date: dateStr(28), weight: 82.4, bodyFat: 17.8, chest: 101.5, waist: 86.0, bicepsL: 36.2, bicepsR: 36.5, thighL: 58.0, thighR: 58.2 },
    { id: 'demo_m_2', date: dateStr(21), weight: 81.9, bodyFat: 17.4, chest: 101.8, waist: 85.4, bicepsL: 36.4, bicepsR: 36.7, thighL: 58.1, thighR: 58.3 },
    { id: 'demo_m_3', date: dateStr(14), weight: 81.5, bodyFat: 16.9, chest: 102.0, waist: 84.9, bicepsL: 36.5, bicepsR: 36.8, thighL: 58.4, thighR: 58.6 },
    { id: 'demo_m_4', date: dateStr(7),  weight: 81.2, bodyFat: 16.5, chest: 102.3, waist: 84.2, bicepsL: 36.7, bicepsR: 37.0, thighL: 58.6, thighR: 58.8 },
    { id: 'demo_m_5', date: dateStr(1),  weight: 80.9, bodyFat: 16.1, chest: 102.6, waist: 83.8, bicepsL: 36.9, bicepsR: 37.2, thighL: 58.9, thighR: 59.0 }
  ];

  return { logs, measurements };
}
