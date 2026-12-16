import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLATES_DIR = path.join(__dirname, 'demo-plates');

const PLATE_FILES = {
  'PH-01': '01-palm-house.jpg',
  'PH-02': '02-church-steps.jpg',
  'PH-03': '03-conservatory.jpg',
  'PH-04': '04-cottage-door.jpg',
  'PH-05': '05-helford-boat.jpg',
  'PH-06': '06-fern-plate.jpg',
  'PH-07': '07-cotswold-stile.jpg',
  'PH-08': '08-oak-table.jpg',
  'PH-09': '09-seaside-pebbles.jpg',
};

const DEMO_ARCHIVE_ID = '096c32ec-b7c5-4405-87d0-6e19b86684e6';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const reset = process.argv.includes('--reset');

// Fixed deterministic UUIDs so demo links stay stable across resets.
const P = {
  arthur: '11111111-1111-4111-8111-111111111101',
  eleanor: '11111111-1111-4111-8111-111111111102',
  tomVance: '11111111-1111-4111-8111-111111111103',
  clara: '11111111-1111-4111-8111-111111111104',
  sam: '11111111-1111-4111-8111-111111111105',
  leo: '11111111-1111-4111-8111-111111111106',
  tomHargreave: '11111111-1111-4111-8111-111111111107',
  miriam: '11111111-1111-4111-8111-111111111108',
};

const L = {
  sycamore: '22222222-2222-4222-8222-222222222201',
  cottage: '22222222-2222-4222-8222-222222222202',
  kew: '22222222-2222-4222-8222-222222222203',
  parade: '22222222-2222-4222-8222-222222222204',
  cotswold: '22222222-2222-4222-8222-222222222205',
  church: '22222222-2222-4222-8222-222222222206',
};

const E = {
  somerset: '33333333-3333-4333-8333-333333333301',
  bristol: '33333333-3333-4333-8333-333333333302',
  kewRain: '33333333-3333-4333-8333-333333333303',
  wedding: '33333333-3333-4333-8333-333333333304',
  claraBirth: '33333333-3333-4333-8333-333333333305',
  cottageBuy: '33333333-3333-4333-8333-333333333306',
  fernShow: '33333333-3333-4333-8333-333333333307',
  cotswoldWalk: '33333333-3333-4333-8333-333333333308',
  claraWedding: '33333333-3333-4333-8333-333333333309',
  helfordTrip: '33333333-3333-4333-8333-333333333310',
  terraceChess: '33333333-3333-4333-8333-333333333311',
};

const PH = {
  palmHouse: '44444444-4444-4444-8444-444444444401',
  churchSteps: '44444444-4444-4444-8444-444444444402',
  conservatory: '44444444-4444-4444-8444-444444444403',
  cottageDoor: '44444444-4444-4444-8444-444444444404',
  helfordBoat: '44444444-4444-4444-8444-444444444405',
  fernPlate: '44444444-4444-4444-8444-444444444406',
  cotswoldStile: '44444444-4444-4444-8444-444444444407',
  oakTable: '44444444-4444-4444-8444-444444444408',
  seasidePebbles: '44444444-4444-4444-8444-444444444409',
};

function makePlateSvg({ width, height, code, title, motif }) {
  const esc = (s) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const cx = Math.round(width / 2);
  const cy = Math.round(height * 0.44);

  const motifs = {
    arch: `
      <rect x="${cx - 180}" y="${cy - 140}" width="360" height="260" fill="none" stroke="#303030" stroke-width="3"/>
      <path d="M ${cx - 140} ${cy + 120} L ${cx - 140} ${cy - 20} A 140 120 0 0 1 ${cx + 140} ${cy - 20} L ${cx + 140} ${cy + 120}" fill="#D8D1C2" stroke="#171717" stroke-width="3"/>
      <line x1="${cx}" y1="${cy - 140}" x2="${cx}" y2="${cy + 120}" stroke="#52554C" stroke-width="2"/>
      <line x1="${cx - 140}" y1="${cy}" x2="${cx + 140}" y2="${cy}" stroke="#52554C" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy - 30}" r="36" fill="#B44732" fill-opacity="0.22" stroke="#9A3624" stroke-width="2"/>
    `,
    cottage: `
      <polygon points="${cx - 190},${cy + 10} ${cx},${cy - 110} ${cx + 190},${cy + 10}" fill="#686B61" stroke="#171717" stroke-width="3"/>
      <rect x="${cx - 150}" y="${cy + 10}" width="300" height="140" fill="#DCD4C4" stroke="#171717" stroke-width="3"/>
      <rect x="${cx - 28}" y="${cy + 60}" width="56" height="90" fill="#B44732" stroke="#171717" stroke-width="2.5"/>
      <rect x="${cx - 115}" y="${cy + 45}" width="52" height="52" fill="#E6E0D4" stroke="#171717" stroke-width="2"/>
      <rect x="${cx + 63}" y="${cy + 45}" width="52" height="52" fill="#E6E0D4" stroke="#171717" stroke-width="2"/>
      <line x1="60" y1="${cy + 175}" x2="${width - 60}" y2="${cy + 175}" stroke="#52554C" stroke-width="2"/>
    `,
    boat: `
      <path d="M ${cx - 220} ${cy + 70} Q ${cx - 80} ${cy + 125} ${cx + 220} ${cy + 70} L ${cx + 170} ${cy + 125} L ${cx - 170} ${cy + 125} Z" fill="#303030" stroke="#171717" stroke-width="3"/>
      <line x1="${cx - 15}" y1="${cy + 75}" x2="${cx - 15}" y2="${cy - 145}" stroke="#171717" stroke-width="4"/>
      <polygon points="${cx - 10},${cy - 135} ${cx + 145},${cy + 55} ${cx - 10},${cy + 55}" fill="#DCD4C4" stroke="#171717" stroke-width="2.5"/>
      <line x1="70" y1="${cy + 150}" x2="${width - 70}" y2="${cy + 150}" stroke="#52554C" stroke-width="2" stroke-dasharray="10 8"/>
      <line x1="110" y1="${cy + 172}" x2="${width - 110}" y2="${cy + 172}" stroke="#686B61" stroke-width="1.5"/>
    `,
    fern: `
      <line x1="${cx}" y1="${cy + 150}" x2="${cx}" y2="${cy - 145}" stroke="#171717" stroke-width="3.5"/>
      <line x1="${cx}" y1="${cy + 100}" x2="${cx - 120}" y2="${cy + 40}" stroke="#303030" stroke-width="2.5"/>
      <line x1="${cx}" y1="${cy + 100}" x2="${cx + 120}" y2="${cy + 40}" stroke="#303030" stroke-width="2.5"/>
      <line x1="${cx}" y1="${cy + 45}" x2="${cx - 140}" y2="${cy - 20}" stroke="#303030" stroke-width="2.5"/>
      <line x1="${cx}" y1="${cy + 45}" x2="${cx + 140}" y2="${cy - 20}" stroke="#303030" stroke-width="2.5"/>
      <line x1="${cx}" y1="${cy - 15}" x2="${cx - 105}" y2="${cy - 75}" stroke="#303030" stroke-width="2"/>
      <line x1="${cx}" y1="${cy - 15}" x2="${cx + 105}" y2="${cy - 75}" stroke="#303030" stroke-width="2"/>
      <line x1="${cx}" y1="${cy - 70}" x2="${cx - 65}" y2="${cy - 115}" stroke="#303030" stroke-width="2"/>
      <line x1="${cx}" y1="${cy - 70}" x2="${cx + 65}" y2="${cy - 115}" stroke="#303030" stroke-width="2"/>
      <rect x="${cx + 110}" y="${cy - 135}" width="110" height="58" fill="#E6E0D4" stroke="#9A3624" stroke-width="1.5"/>
      <text x="${cx + 122}" y="${cy - 100}" font-family="Georgia, serif" font-size="16" fill="#9A3624">FIG. IV</text>
    `,
    ridge: `
      <path d="M 40 ${cy + 130} Q ${cx - 140} ${cy - 40} ${cx + 20} ${cy + 30} T ${width - 40} ${cy + 20} L ${width - 40} ${cy + 165} L 40 ${cy + 165} Z" fill="#D5CEBF" stroke="#171717" stroke-width="2.5"/>
      <path d="M 40 ${cy + 165} Q ${cx - 60} ${cy + 30} ${cx + 140} ${cy + 85} T ${width - 40} ${cy + 115}" fill="none" stroke="#52554C" stroke-width="2"/>
      <circle cx="${cx + 150}" cy="${cy - 90}" r="34" fill="none" stroke="#9A3624" stroke-width="2.5"/>
    `,
    table: `
      <rect x="${cx - 210}" y="${cy - 20}" width="420" height="24" fill="#303030" stroke="#171717" stroke-width="2"/>
      <rect x="${cx - 180}" y="${cy + 4}" width="22" height="145" fill="#52554C" stroke="#171717" stroke-width="2"/>
      <rect x="${cx + 158}" y="${cy + 4}" width="22" height="145" fill="#52554C" stroke="#171717" stroke-width="2"/>
      <rect x="${cx - 135}" y="${cy - 100}" width="150" height="72" fill="#E6E0D4" stroke="#171717" stroke-width="2"/>
      <rect x="${cx + 50}" y="${cy - 65}" width="72" height="45" fill="#B44732" fill-opacity="0.25" stroke="#9A3624" stroke-width="2"/>
    `,
  };

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#DDD6C7"/>
      <rect x="28" y="28" width="${width - 56}" height="${height - 56}" fill="#E6E0D4" stroke="#171717" stroke-width="2"/>
      <rect x="44" y="44" width="${width - 88}" height="${height - 150}" fill="#ECE7DC" stroke="#52554C" stroke-width="1"/>
      ${motifs[motif] ?? motifs.arch}
      <line x1="44" y1="${height - 92}" x2="${width - 44}" y2="${height - 92}" stroke="#171717" stroke-width="1.5"/>
      <text x="48" y="${height - 60}" font-family="sans-serif" font-size="18" font-weight="700" letter-spacing="2" fill="#52554C">${esc(code)}  DEMO PLATE</text>
      <text x="48" y="${height - 36}" font-family="Georgia, serif" font-size="24" fill="#171717">${esc(title)}</text>
    </svg>
  `;
}

async function clearDemoStorage() {
  for (const folder of ['photos', 'thumbs']) {
    const prefix = `${DEMO_ARCHIVE_ID}/${folder}`;
    const { data: files, error } = await supabase.storage
      .from('archive-media')
      .list(prefix, { limit: 1000 });
    if (error) {
      console.warn(`Could not list ${prefix}:`, error.message);
      continue;
    }
    if (files && files.length > 0) {
      const paths = files.map((f) => `${prefix}/${f.name}`);
      const { error: rmErr } = await supabase.storage.from('archive-media').remove(paths);
      if (rmErr) {
        console.warn(`Could not remove storage files in ${prefix}:`, rmErr.message);
      }
    }
  }
}

async function main() {
  const { data: archive, error: archiveErr } = await supabase
    .from('archives')
    .select('id, owner_name, is_demo')
    .eq('id', DEMO_ARCHIVE_ID)
    .maybeSingle();

  if (archiveErr) {
    throw new Error(`Failed to read archive: ${archiveErr.message}`);
  }

  if (!archive) {
    const { error: insertArchErr } = await supabase
      .from('archives')
      .insert({ id: DEMO_ARCHIVE_ID, owner_name: 'Arthur Vance', is_demo: true });
    if (insertArchErr) {
      throw new Error(`Failed to create demo archive: ${insertArchErr.message}`);
    }
  } else if (!archive.is_demo) {
    throw new Error(
      `Refusing to seed or reset archive ${DEMO_ARCHIVE_ID} because is_demo is false.`,
    );
  }

  const { data: members, error: membersErr } = await supabase
    .from('archive_members')
    .select('user_id, role')
    .eq('archive_id', DEMO_ARCHIVE_ID)
    .is('revoked_at', null);

  if (membersErr) {
    throw new Error(`Failed to read archive members: ${membersErr.message}`);
  }

  const caregiverId = members?.find((m) => m.role === 'caregiver')?.user_id ?? null;
  const primaryId = members?.find((m) => m.role === 'primary')?.user_id ?? caregiverId;

  if (reset) {
    // Double-check is_demo on the archive right before deleting.
    const { data: verifyDemo } = await supabase
      .from('archives')
      .select('id')
      .eq('id', DEMO_ARCHIVE_ID)
      .eq('is_demo', true)
      .single();

    if (!verifyDemo) {
      throw new Error('Reset aborted: target archive is not marked is_demo = true.');
    }

    const tablesToReset = [
      'suggestions',
      'reflections',
      'moments',
      'prompt_dismissals',
      'person_relations',
      'photo_people',
      'event_people',
      'photo_metadata',
      'photos',
      'events',
      'places',
      'people',
    ];

    for (const table of tablesToReset) {
      const { error } = await supabase.from(table).delete().eq('archive_id', DEMO_ARCHIVE_ID);
      if (error) {
        throw new Error(`Failed clearing ${table}: ${error.message}`);
      }
    }

    await clearDemoStorage();
  } else {
    const { count } = await supabase
      .from('people')
      .select('*', { count: 'exact', head: true })
      .eq('archive_id', DEMO_ARCHIVE_ID);

    if (count && count > 0) {
      console.log('Demonstration archive already has records. Run with --reset to recreate.');
      console.log('Demonstration archive created: 8 people, 6 places, 11 events, 9 photographs');
      return;
    }
  }

  // 1. Insert 8 people (including Tom Vance and Tom Hargreave for disambiguation)
  const peopleRows = [
    {
      id: P.arthur,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Arthur Vance',
      aliases: ['Arthur', 'Dad'],
      relationship_label: 'Yourself (Archive owner)',
      notes: 'Botanical illustrator and former biology teacher. Living at 24 Sycamore Lane in Bath.',
      birth_date: '1946-04-12',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.eleanor,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Eleanor Vance',
      aliases: ['Eleanor', 'Ellie'],
      relationship_label: 'Your wife',
      notes: 'Retired cellist and music teacher. You met in April 1971 beneath the Kew Gardens Palm House dome.',
      birth_date: '1948-09-03',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.tomVance,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Tom Vance',
      aliases: ['Uncle Tom'],
      relationship_label: 'Your younger brother',
      notes: 'Retired wooden-boat builder near Falmouth in Cornwall. Co-owner of Rosemullion Cottage since 1988.',
      birth_date: '1949-06-18',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.clara,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Clara Vance-Hayes',
      aliases: ['Clara', 'Clara Vance'],
      relationship_label: 'Your daughter',
      notes: 'Architect practicing in Bath. Often visits Sycamore Lane on Sunday afternoons with Leo.',
      birth_date: '1978-05-03',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.sam,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Sam Hayes',
      aliases: ['Sam'],
      relationship_label: 'Your son-in-law',
      notes: 'Furniture maker married to Clara since 2010. Built the oak drafting table in your study.',
      birth_date: '1976-11-22',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.leo,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Leo Hayes',
      aliases: ['Leo'],
      relationship_label: 'Your grandson',
      notes: 'Clara and Sam\'s son. Enjoys pressing autumn leaves in your study notebooks.',
      birth_date: '2015-08-14',
      birth_precision: 'day',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.tomHargreave,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Tom Hargreave',
      aliases: ['Tom H.'],
      relationship_label: 'Old friend and chess partner',
      notes: 'Retired botanist from Lansdown in Bath. Walked the Cotswold Way with you in 1996.',
      birth_date: '1945-02-01',
      birth_precision: 'month',
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: P.miriam,
      archive_id: DEMO_ARCHIVE_ID,
      display_name: 'Dr Miriam Patel',
      aliases: ['Miriam', 'Dr Patel'],
      relationship_label: 'Colleague and family friend',
      notes: 'Curator at the Bath Botanical Society who collaborated on the 1992 fern monograph.',
      birth_date: '1954-01-01',
      birth_precision: 'year',
      status: 'verified',
      created_by: caregiverId,
    },
  ];

  const { error: pErr } = await supabase.from('people').insert(peopleRows);
  if (pErr) throw new Error(`People insert failed: ${pErr.message}`);

  // 2. Insert 6 places
  const placeRows = [
    {
      id: L.sycamore,
      archive_id: DEMO_ARCHIVE_ID,
      name: '24 Sycamore Lane, Bath',
      aliases: ['Sycamore Lane', 'home', 'our house'],
      description: 'Limestone terrace house with the north-facing glass conservatory where you worked for forty years.',
      lat: 51.3811,
      lng: -2.359,
      match_radius_m: 200,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: L.cottage,
      archive_id: DEMO_ARCHIVE_ID,
      name: 'Rosemullion Cottage, Helford',
      aliases: ['the cottage', 'Rosemullion Cottage', 'Helford'],
      description: 'Stone cottage above the Helford River estuary, restored with Tom Vance in 1988.',
      lat: 50.1045,
      lng: -5.1068,
      match_radius_m: 400,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: L.kew,
      archive_id: DEMO_ARCHIVE_ID,
      name: 'Kew Gardens Palm House',
      aliases: ['Kew Gardens', 'Palm House', 'Kew'],
      description: 'Victorian iron-and-glass conservatory in London where you sheltered from an April storm in 1971.',
      lat: 51.4792,
      lng: -0.2925,
      match_radius_m: 350,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: L.parade,
      archive_id: DEMO_ARCHIVE_ID,
      name: 'Bath Parade Gardens',
      aliases: ['Parade Gardens', 'Bath Abbey'],
      description: 'Riverside lawn below Pulteney Weir where Clara and Sam held their wedding reception.',
      lat: 51.3814,
      lng: -2.3589,
      match_radius_m: 250,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: L.cotswold,
      archive_id: DEMO_ARCHIVE_ID,
      name: 'Cotswold Way Ridge',
      aliases: ['Cotswold Way', 'Lansdown Ridge'],
      description: 'Limestone ridge above Bath overlooking the Severn estuary.',
      lat: 51.425,
      lng: -2.371,
      match_radius_m: 1200,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: L.church,
      archive_id: DEMO_ARCHIVE_ID,
      name: 'St Bartholomew Parish Church',
      aliases: ['St Bartholomew', 'the church'],
      description: 'Stone parish church where you and Eleanor were married in June 1974.',
      lat: 51.3895,
      lng: -2.3642,
      match_radius_m: 200,
      status: 'verified',
      created_by: caregiverId,
    },
  ];

  const { error: lErr } = await supabase.from('places').insert(placeRows);
  if (lErr) throw new Error(`Places insert failed: ${lErr.message}`);

  // 3. Insert 11 events
  const eventRows = [
    {
      id: E.somerset,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Childhood summers in Somerset',
      description: 'Early sketching expeditions along the Mendip lanes with a pocket magnifying glass.',
      starts_on: '1950-01-01',
      starts_precision: 'decade',
      place_id: null,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.bristol,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'First biology teaching post in Bristol',
      description: 'Began teaching sixth-form botany and setting up the school herbarium.',
      starts_on: '1969-09-01',
      starts_precision: 'month',
      place_id: null,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.kewRain,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Meeting Eleanor in the rain at Kew Gardens',
      description: 'You both sheltered beneath the Palm House fern gallery during a sudden April hailstorm.',
      starts_on: '1971-04-17',
      starts_precision: 'day',
      place_id: L.kew,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.wedding,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Our wedding at St Bartholomew',
      description: 'Small afternoon ceremony followed by tea in the church hall.',
      starts_on: '1974-06-15',
      starts_precision: 'day',
      place_id: L.church,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.claraBirth,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Birth of Clara',
      description: 'Clara arrived early on a bright May morning; the hawthorn hedge was in full flower.',
      starts_on: '1978-05-03',
      starts_precision: 'day',
      place_id: L.sycamore,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.cottageBuy,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Buying Rosemullion Cottage with Tom',
      description: 'You and Tom Vance took on the derelict roof and spent August painting window frames.',
      starts_on: '1988-07-01',
      starts_precision: 'month',
      place_id: L.cottage,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.fernShow,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Bath Fern Monograph Exhibition',
      description: 'Twenty-four ink and watercolour botanical plates exhibited with Dr Miriam Patel.',
      starts_on: '1992-01-01',
      starts_precision: 'year',
      place_id: L.sycamore,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.cotswoldWalk,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Walking the Cotswold Way',
      description: 'A four-day ridge walk with Tom Hargreave, stopping for thermos tea at every stile.',
      starts_on: '1996-07-01',
      starts_precision: 'month',
      place_id: L.cotswold,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.claraWedding,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Clara and Sam\'s wedding reception',
      description: 'Eleanor played a Bach suite before speeches beside the river.',
      starts_on: '2010-06-19',
      starts_precision: 'day',
      place_id: L.parade,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.helfordTrip,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Leo\'s first seaside trip to Helford',
      description: 'Three generations on the estuary beach collecting crab shells and sea glass.',
      starts_on: '2017-08-12',
      starts_precision: 'day',
      place_id: L.cottage,
      status: 'verified',
      created_by: caregiverId,
    },
    {
      id: E.terraceChess,
      archive_id: DEMO_ARCHIVE_ID,
      title: 'Afternoon tea and chess on the terrace',
      description: 'Unsure which summer this game was played, though Tom Hargreave brought fruitcake.',
      starts_on: null,
      starts_precision: 'unknown',
      place_id: L.sycamore,
      status: 'uncertain',
      created_by: caregiverId,
    },
  ];

  const { error: eErr } = await supabase.from('events').insert(eventRows);
  if (eErr) throw new Error(`Events insert failed: ${eErr.message}`);

  const eventPeopleRows = [
    [E.somerset, P.arthur],
    [E.somerset, P.tomVance],
    [E.bristol, P.arthur],
    [E.kewRain, P.arthur],
    [E.kewRain, P.eleanor],
    [E.wedding, P.arthur],
    [E.wedding, P.eleanor],
    [E.wedding, P.tomVance],
    [E.claraBirth, P.arthur],
    [E.claraBirth, P.eleanor],
    [E.claraBirth, P.clara],
    [E.cottageBuy, P.arthur],
    [E.cottageBuy, P.eleanor],
    [E.cottageBuy, P.tomVance],
    [E.cottageBuy, P.clara],
    [E.fernShow, P.arthur],
    [E.fernShow, P.miriam],
    [E.fernShow, P.eleanor],
    [E.cotswoldWalk, P.arthur],
    [E.cotswoldWalk, P.tomHargreave],
    [E.claraWedding, P.arthur],
    [E.claraWedding, P.eleanor],
    [E.claraWedding, P.clara],
    [E.claraWedding, P.sam],
    [E.claraWedding, P.tomVance],
    [E.helfordTrip, P.arthur],
    [E.helfordTrip, P.eleanor],
    [E.helfordTrip, P.clara],
    [E.helfordTrip, P.sam],
    [E.helfordTrip, P.leo],
    [E.helfordTrip, P.tomVance],
    [E.terraceChess, P.arthur],
    [E.terraceChess, P.tomHargreave],
  ].map(([event_id, person_id]) => ({
    event_id,
    person_id,
    archive_id: DEMO_ARCHIVE_ID,
    status: event_id === E.terraceChess ? 'uncertain' : 'verified',
  }));

  const { error: epErr } = await supabase.from('event_people').insert(eventPeopleRows);
  if (epErr) throw new Error(`Event people insert failed: ${epErr.message}`);

  // 4. Generate and upload 9 documentary placeholder photographs + thumbnails
  const photoSpecs = [
    {
      id: PH.palmHouse,
      code: 'PH-01',
      title: 'Under the Kew Palm House dome',
      caption: 'April rain on the cast-iron ribs of the Palm House where you met Eleanor.',
      motif: 'arch',
      width: 1200,
      height: 820,
      event_id: E.kewRain,
      place_id: L.kew,
      taken_on: '1971-04-17',
      taken_precision: 'day',
      taken_basis: 'caregiver',
      status: 'verified',
      people: [P.arthur, P.eleanor],
      meta: {
        capture_at: '1971-04-17T14:20:00Z',
        capture_source: 'caregiver',
        camera_make: 'Pentax',
        camera_model: 'Spotmatic SP',
        lens_model: 'Super-Takumar 50mm f/1.4',
        iso: 125,
        gps_lat: 51.4792,
        gps_lng: -0.2925,
      },
    },
    {
      id: PH.churchSteps,
      code: 'PH-02',
      title: 'Steps of St Bartholomew, June 1974',
      caption: 'Eleanor holding sweet peas beside the limestone porch after the service.',
      motif: 'arch',
      width: 900,
      height: 1080,
      event_id: E.wedding,
      place_id: L.church,
      taken_on: '1974-06-15',
      taken_precision: 'day',
      taken_basis: 'caregiver',
      status: 'verified',
      people: [P.arthur, P.eleanor, P.tomVance],
      meta: {
        capture_at: '1974-06-15T15:10:00Z',
        capture_source: 'caregiver',
        camera_make: 'Pentax',
        camera_model: 'Spotmatic SP',
        lens_model: 'Super-Takumar 35mm f/3.5',
        iso: 100,
        gps_lat: 51.3895,
        gps_lng: -2.3642,
      },
    },
    {
      id: PH.conservatory,
      code: 'PH-03',
      title: 'Sketchbooks in the Sycamore Lane conservatory',
      caption: 'Clara age seven leaning over your watercolour tray on a wet Saturday.',
      motif: 'table',
      width: 1180,
      height: 840,
      event_id: E.claraBirth,
      place_id: L.sycamore,
      taken_on: '1985-01-01',
      taken_precision: 'year',
      taken_basis: 'estimated',
      status: 'verified',
      people: [P.arthur, P.clara],
      meta: {
        capture_at: null,
        capture_source: 'unknown',
        camera_make: 'Olympus',
        camera_model: 'OM-1',
        lens_model: 'Zuiko 50mm f/1.8',
        iso: 400,
        gps_lat: null,
        gps_lng: null,
      },
    },
    {
      id: PH.cottageDoor,
      code: 'PH-04',
      title: 'Newly painted red door at Rosemullion Cottage',
      caption: 'Tom Vance on the stone steps the afternoon the roof timbers were finished.',
      motif: 'cottage',
      width: 1080,
      height: 880,
      event_id: E.cottageBuy,
      place_id: L.cottage,
      taken_on: '1988-08-01',
      taken_precision: 'month',
      taken_basis: 'caregiver',
      status: 'verified',
      people: [P.tomVance, P.eleanor],
      meta: {
        capture_at: '1988-08-14T11:45:00Z',
        capture_source: 'caregiver',
        camera_make: 'Olympus',
        camera_model: 'OM-1',
        lens_model: 'Zuiko 28mm f/2.8',
        iso: 200,
        gps_lat: 50.1045,
        gps_lng: -5.1068,
      },
    },
    {
      id: PH.helfordBoat,
      code: 'PH-05',
      title: 'Morning tide below the cottage moorings',
      caption: 'Tom\'s clinker dinghy ready for the short row to Helford village.',
      motif: 'boat',
      width: 1200,
      height: 780,
      event_id: E.cottageBuy,
      place_id: L.cottage,
      taken_on: '1990-07-01',
      taken_precision: 'decade',
      taken_basis: 'estimated',
      status: 'verified',
      people: [P.tomVance, P.arthur],
      meta: {
        capture_at: null,
        capture_source: 'unknown',
        camera_make: 'Olympus',
        camera_model: 'OM-1',
        lens_model: 'Zuiko 50mm f/1.8',
        iso: 200,
        gps_lat: 50.1041,
        gps_lng: -5.1059,
      },
    },
    {
      id: PH.fernPlate,
      code: 'PH-06',
      title: 'Dryopteris plate for the Bath Fern Monograph',
      caption: 'Study sheet mounted by Dr Miriam Patel before the 1992 exhibition opening.',
      motif: 'fern',
      width: 860,
      height: 1120,
      event_id: E.fernShow,
      place_id: L.sycamore,
      taken_on: '1992-01-01',
      taken_precision: 'year',
      taken_basis: 'caregiver',
      status: 'verified',
      people: [P.arthur, P.miriam],
      meta: {
        capture_at: '1992-05-10T10:00:00Z',
        capture_source: 'caregiver',
        camera_make: 'Nikon',
        camera_model: 'FM2',
        lens_model: 'Micro-Nikkor 55mm f/2.8',
        iso: 64,
        gps_lat: 51.3811,
        gps_lng: -2.359,
      },
    },
    {
      id: PH.cotswoldStile,
      code: 'PH-07',
      title: 'Dry-stone stile above Lansdown',
      caption: 'Midday pause with Tom Hargreave looking back toward the Bath valley mist.',
      motif: 'ridge',
      width: 1200,
      height: 820,
      event_id: E.cotswoldWalk,
      place_id: L.cotswold,
      taken_on: '1996-07-01',
      taken_precision: 'month',
      taken_basis: 'caregiver',
      status: 'verified',
      people: [P.arthur, P.tomHargreave],
      meta: {
        capture_at: '1996-07-21T12:35:00Z',
        capture_source: 'caregiver',
        camera_make: 'Nikon',
        camera_model: 'FM2',
        lens_model: 'Nikkor 35mm f/2',
        iso: 200,
        gps_lat: 51.425,
        gps_lng: -2.371,
      },
    },
    {
      id: PH.oakTable,
      code: 'PH-08',
      title: 'The oak drafting table Sam made for the study',
      caption: 'Measured drawings and brass compasses arranged by the north window.',
      motif: 'table',
      width: 1140,
      height: 860,
      event_id: E.claraWedding,
      place_id: L.parade,
      taken_on: '2010-06-19',
      taken_precision: 'day',
      taken_basis: 'exif',
      status: 'verified',
      people: [P.sam, P.clara, P.arthur],
      meta: {
        capture_at: '2010-06-19T16:40:00Z',
        capture_source: 'exif',
        camera_make: 'Fujifilm',
        camera_model: 'FinePix X100',
        lens_model: 'Fujinon 23mm f/2',
        iso: 400,
        gps_lat: 51.3814,
        gps_lng: -2.3589,
      },
    },
    {
      id: PH.seasidePebbles,
      code: 'PH-09',
      title: 'Leo sorting shells on the Helford wall',
      caption: 'Late afternoon sun across the slate wall while Eleanor poured tea.',
      motif: 'cottage',
      width: 1020,
      height: 940,
      event_id: E.helfordTrip,
      place_id: L.cottage,
      taken_on: '2017-08-12',
      taken_precision: 'day',
      taken_basis: 'exif',
      status: 'verified',
      people: [P.leo, P.eleanor, P.clara],
      meta: {
        capture_at: '2017-08-12T17:15:00Z',
        capture_source: 'exif',
        camera_make: 'Fujifilm',
        camera_model: 'X-T2',
        lens_model: 'XF 35mm f/1.4',
        iso: 200,
        gps_lat: 50.1045,
        gps_lng: -5.1068,
      },
    },
  ];

  for (const spec of photoSpecs) {
    const localPlate = PLATE_FILES[spec.code]
      ? path.join(PLATES_DIR, PLATE_FILES[spec.code])
      : null;

    let fullBuffer;
    let finalWidth = spec.width;
    let finalHeight = spec.height;

    if (localPlate && fs.existsSync(localPlate)) {
      const rendered = await sharp(localPlate)
        .rotate()
        .resize({ width: 1400, withoutEnlargement: true })
        .jpeg({ quality: 86 })
        .toBuffer({ resolveWithObject: true });
      fullBuffer = rendered.data;
      finalWidth = rendered.info.width ?? spec.width;
      finalHeight = rendered.info.height ?? spec.height;
    } else {
      const svg = makePlateSvg(spec);
      fullBuffer = await sharp(Buffer.from(svg))
        .jpeg({ quality: 88 })
        .toBuffer();
    }

    const thumbBuffer = await sharp(fullBuffer)
      .resize({ width: 480, withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();

    const storagePath = `${DEMO_ARCHIVE_ID}/photos/${spec.id}.jpg`;
    const thumbPath = `${DEMO_ARCHIVE_ID}/thumbs/${spec.id}.jpg`;

    const { error: upFullErr } = await supabase.storage
      .from('archive-media')
      .upload(storagePath, fullBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });
    if (upFullErr) throw new Error(`Photo upload failed (${spec.code}): ${upFullErr.message}`);

    const { error: upThumbErr } = await supabase.storage
      .from('archive-media')
      .upload(thumbPath, thumbBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });
    if (upThumbErr) throw new Error(`Thumb upload failed (${spec.code}): ${upThumbErr.message}`);

    const { error: rowErr } = await supabase.from('photos').insert({
      id: spec.id,
      archive_id: DEMO_ARCHIVE_ID,
      storage_path: storagePath,
      title: spec.title,
      caption: spec.caption,
      event_id: spec.event_id,
      place_id: spec.place_id,
      taken_on: spec.taken_on,
      taken_precision: spec.taken_precision,
      taken_basis: spec.taken_basis,
      source: 'caregiver',
      status: spec.status,
      width: finalWidth,
      height: finalHeight,
      uploaded_by: caregiverId,
    });
    if (rowErr) throw new Error(`Photo row insert failed (${spec.code}): ${rowErr.message}`);

    const { error: metaErr } = await supabase.from('photo_metadata').insert({
      photo_id: spec.id,
      archive_id: DEMO_ARCHIVE_ID,
      capture_at: spec.meta.capture_at,
      capture_source: spec.meta.capture_source,
      file_modified_at: spec.meta.capture_at,
      camera_make: spec.meta.camera_make,
      camera_model: spec.meta.camera_model,
      lens_model: spec.meta.lens_model,
      iso: spec.meta.iso,
      gps_lat: spec.meta.gps_lat,
      gps_lng: spec.meta.gps_lng,
    });
    if (metaErr) throw new Error(`Photo metadata failed (${spec.code}): ${metaErr.message}`);

    const ppRows = spec.people.map((personId) => ({
      photo_id: spec.id,
      person_id: personId,
      archive_id: DEMO_ARCHIVE_ID,
      status: 'verified',
    }));
    const { error: ppErr } = await supabase.from('photo_people').insert(ppRows);
    if (ppErr) throw new Error(`Photo people failed (${spec.code}): ${ppErr.message}`);
  }

  // 5. Person relations
  const relationRows = [
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.arthur, to_person: P.eleanor, label: 'Husband and wife' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.arthur, to_person: P.tomVance, label: 'Brothers' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.arthur, to_person: P.clara, label: 'Father and daughter' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.clara, to_person: P.sam, label: 'Married in 2010' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.clara, to_person: P.leo, label: 'Mother and son' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.arthur, to_person: P.tomHargreave, label: 'Botany & chess friends' },
    { archive_id: DEMO_ARCHIVE_ID, from_person: P.arthur, to_person: P.miriam, label: 'Monograph collaborators' },
  ];
  const { error: relErr } = await supabase.from('person_relations').insert(relationRows);
  if (relErr) throw new Error(`Relations insert failed: ${relErr.message}`);

  // 6. 3 reflections (verified, personal recollection/pending, uncertain)
  if (primaryId) {
    const reflectionRows = [
      {
        archive_id: DEMO_ARCHIVE_ID,
        author_id: caregiverId ?? primaryId,
        body: 'Eleanor still keeps the wet Kew Gardens admission stub tucked inside her copy of Bach cello suites.',
        photo_id: PH.palmHouse,
        event_id: E.kewRain,
        place_id: L.kew,
        status: 'verified',
        reviewed_by: caregiverId,
        reviewed_at: new Date().toISOString(),
      },
      {
        archive_id: DEMO_ARCHIVE_ID,
        author_id: primaryId,
        body: 'We always painted the cottage front door burnt red so we could spot it from the ferry landing.',
        photo_id: PH.cottageDoor,
        place_id: L.cottage,
        status: 'pending',
        reviewed_by: null,
      },
      {
        archive_id: DEMO_ARCHIVE_ID,
        author_id: primaryId,
        body: 'I think Tom Hargreave brought ginger cake in his rucksack on that ridge walk, or perhaps it was shortbread.',
        event_id: E.cotswoldWalk,
        person_id: P.tomHargreave,
        status: 'uncertain',
        reviewed_by: caregiverId,
        reviewed_at: new Date().toISOString(),
      },
    ];
    const { error: refErr } = await supabase.from('reflections').insert(reflectionRows);
    if (refErr) throw new Error(`Reflections insert failed: ${refErr.message}`);
  }

  console.log('Demonstration archive created: 8 people, 6 places, 11 events, 9 photographs');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
