import type { BilingualText } from '../types';
import { ASSETS } from './seedData';

export interface SpeedboatUnit {
  id: string;
  name: BilingualText;
  category: 'express' | 'long_range' | 'family' | 'vip';
  badge: BilingualText;
  capacityMin: number;
  capacityMax: number;
  engineSpec: string;
  lengthMeters: string;
  cruiseSpeedKnots: string;
  crewCount: number;
  pricePerDay: number;
  fuelEstimate: BilingualText;
  bestFor: BilingualText;
  popularRoutes: string[];
  features: BilingualText[];
  safetyGear: BilingualText[];
  imageUrl: string;
  fallbackTheme: 'ocean' | 'coast';
  description: BilingualText;
}

export interface SpeedboatRoute {
  id: string;
  from: string;
  to: string;
  distanceNm: string;
  duration: BilingualText;
  seaCondition: BilingualText;
  recommendedBoat: string;
  priceFrom: number;
  highlights: BilingualText;
}

export interface SpeedboatFaq {
  question: BilingualText;
  answer: BilingualText;
}

export const SPEEDBOAT_FLEET: SpeedboatUnit[] = [
  {
    id: 'express-200',
    name: {
      id: 'Speedboat Express 2×200 HP',
      en: 'Express Speedboat 2×200 HP',
    },
    category: 'express',
    badge: { id: 'TERPOPULER', en: 'MOST POPULAR' },
    capacityMin: 2,
    capacityMax: 12,
    engineSpec: 'Twin Yamaha 2×200 HP',
    lengthMeters: '10.5 m',
    cruiseSpeedKnots: '28–32 knots',
    crewCount: 2,
    pricePerDay: 6500000,
    fuelEstimate: {
      id: 'Sudah termasuk BBM rute reguler',
      en: 'Fuel included for standard route',
    },
    bestFor: {
      id: 'Island hopping Piaynemo, Friwen, Arborek & Pasir Timbul',
      en: 'Island hopping Piaynemo, Friwen, Arborek & sandbars',
    },
    popularRoutes: ['Sorong – Waisai', 'Waisai – Piaynemo', 'Waisai – Arborek'],
    features: [
      { id: 'Kanopi pelindung UV penuh', en: 'Full UV sun canopy' },
      { id: 'Cooler box es & air mineral', en: 'Cooler box & drinking water' },
      { id: 'Tangga naik snorkeling di buritan', en: 'Rear swim & snorkel ladder' },
      { id: 'Port USB charger & dry box kamera', en: 'USB charging & dry box' },
    ],
    safetyGear: [
      { id: 'Life jacket standar SNI (semua penumpang)', en: 'Certified life jackets for all guests' },
      { id: 'GPS marine plotter & kompas', en: 'Marine GPS plotter & compass' },
      { id: 'Radio komunikasi VHF & HP satelit cadangan', en: 'VHF radio & backup comm line' },
      { id: 'Kotak P3K lengkap & ring buoy', en: 'Full first-aid kit & ring buoy' },
    ],
    imageUrl: ASSETS.destRajaAmpat,
    fallbackTheme: 'ocean',
    description: {
      id: 'Armada favorit untuk perjalanan harian maupun paket 4H3M di Raja Ampat. Lincah bermanuver di perairan laguna dangkal dengan dek luas dan tempat duduk empuk.',
      en: 'Our favorite vessel for day trips and 4D3N island hopping in Raja Ampat. Nimble through shallow lagoons with wide decks and cushioned seating.',
    },
  },
  {
    id: 'long-range-250',
    name: {
      id: 'Long-Range Charter 2×250 HP',
      en: 'Long-Range Charter 2×250 HP',
    },
    category: 'long_range',
    badge: { id: 'WAYAG & MISOOL', en: 'WAYAG & MISOOL' },
    capacityMin: 4,
    capacityMax: 14,
    engineSpec: 'Twin Yamaha 2×250 HP',
    lengthMeters: '12.0 m',
    cruiseSpeedKnots: '30–36 knots',
    crewCount: 3,
    pricePerDay: 9500000,
    fuelEstimate: {
      id: 'Tangki besar 800L (rute jarak jauh)',
      en: '800L reserve tank (long-range routes)',
    },
    bestFor: {
      id: 'Ekspedisi Wayag Utara, Misool Selatan & Teluk Triton',
      en: 'Northern Wayag, Southern Misool & Triton Bay',
    },
    popularRoutes: ['Waisai – Wayag', 'Sorong – Misool', 'Kaimana – Teluk Triton'],
    features: [
      { id: 'Kursi ergonomis anti-guncang jarak jauh', en: 'Ergonomic long-distance seating' },
      { id: 'Toilet portabel bersih & bilas air tawar', en: 'Portable marine toilet & fresh rinse' },
      { id: 'Dek depan untuk dokumentasi & drone', en: 'Wide bow deck for photo & drone' },
      { id: 'Cooler box besar & dispenser air', en: 'Large cooler box & drink station' },
    ],
    safetyGear: [
      { id: 'Life jacket otomatis + jaket anak', en: 'Auto life jackets + child sizes' },
      { id: 'Radar cuaca, GPS & Fish Finder', en: 'Weather radar, GPS & depth finder' },
      { id: 'APAR & pompa bilge otomatis ganda', en: 'Fire extinguisher & dual bilge pumps' },
      { id: 'EPIRB darurat & Radio VHF', en: 'Emergency EPIRB & VHF radio' },
    ],
    imageUrl: ASSETS.heroRajaAmpat,
    fallbackTheme: 'ocean',
    description: {
      id: 'Dirancang khusus untuk menyeberangi selat terbuka menuju Wayag dan Misool dengan stabil, bertenaga, dan tetap hemat waktu tempuh.',
      en: 'Purpose-built for open-channel crossings to Wayag and Misool with superior hull stability, twin power, and faster travel times.',
    },
  },
  {
    id: 'family-cabin-150',
    name: {
      id: 'Family Cabin Cruiser 2×150 HP',
      en: 'Family Cabin Cruiser 2×150 HP',
    },
    category: 'family',
    badge: { id: 'RAMAH KELUARGA', en: 'FAMILY FRIENDLY' },
    capacityMin: 2,
    capacityMax: 8,
    engineSpec: 'Twin Suzuki 2×150 HP',
    lengthMeters: '9.5 m',
    cruiseSpeedKnots: '22–26 knots',
    crewCount: 2,
    pricePerDay: 5200000,
    fuelEstimate: {
      id: 'Hemat BBM untuk rute santai teluk',
      en: 'Fuel-efficient for calm bay routes',
    },
    bestFor: {
      id: 'Keluarga, anak-anak, fotografer & Kepulauan Padaido',
      en: 'Families, children, photographers & Padaido Islands',
    },
    popularRoutes: ['Biak – Padaido', 'Sorong – Pulau Doom', 'Nabire – Kwatisore'],
    features: [
      { id: 'Kabin tertutup AC ringan & kaca panoramik', en: 'Shaded cabin with panoramic windows' },
      { id: 'Area santai depan + beanbag opsional', en: 'Front lounge deck with soft cushions' },
      { id: 'Ruang simpan tas kering di dalam kabin', en: 'Dry indoor luggage compartment' },
      { id: 'Set snorkeling dasar & pelampung anak', en: 'Basic snorkel gear & child floats' },
    ],
    safetyGear: [
      { id: 'Life jacket dewasa & balita lengkap', en: 'Adult & toddler life jackets' },
      { id: 'Pagar pegangan stainless keliling', en: 'Full stainless safety handrails' },
      { id: 'Radio VHF & GPS Garmin', en: 'VHF radio & Garmin GPS' },
      { id: 'P3K maritim & obat mabuk laut', en: 'Marine first-aid & motion relief kit' },
    ],
    imageUrl: ASSETS.destBiak,
    fallbackTheme: 'coast',
    description: {
      id: 'Pilihan nyaman bagi keluarga atau grup kecil yang menginginkan kabin teduh terlindung dari panas matahari dan cipratan ombak.',
      en: 'Ideal for families or small groups seeking a shaded enclosed cabin away from tropical sun and ocean spray.',
    },
  },
  {
    id: 'vip-triple-250',
    name: {
      id: 'VIP Expedition 3×250 HP',
      en: 'VIP Expedition 3×250 HP',
    },
    category: 'vip',
    badge: { id: 'VIP & GRUP BESAR', en: 'VIP & GROUPS' },
    capacityMin: 6,
    capacityMax: 16,
    engineSpec: 'Triple Yamaha 3×250 HP',
    lengthMeters: '14.2 m',
    cruiseSpeedKnots: '34–40 knots',
    crewCount: 4,
    pricePerDay: 14500000,
    fuelEstimate: {
      id: 'Termasuk kru lengkap & kapten ekspedisi',
      en: 'Includes full crew & expedition captain',
    },
    bestFor: {
      id: 'Gathering perusahaan, produksi film, diving & charter privat',
      en: 'Corporate retreats, film shoots, diving & VIP charters',
    },
    popularRoutes: ['Sorong – Wayag Express', 'Sorong – Misool VIP', 'Custom Multi-Island'],
    features: [
      { id: 'Kabin VIP ber-AC + sofa kulit', en: 'Air-conditioned VIP lounge cabin' },
      { id: 'Toilet laut & shower bilas air tawar', en: 'Private marine restroom & fresh shower' },
      { id: 'Meja saji makanan ringan & kopi onboard', en: 'Snack & coffee refreshment bar' },
      { id: 'Area rak peralatan diving & drone', en: 'Dedicated dive tank & drone racks' },
    ],
    safetyGear: [
      { id: 'Standar keselamatan penuh + rakit penolong', en: 'Full safety suite + inflatable life raft' },
      { id: '3 mesin independen (cadangan tenaga)', en: 'Triple engine redundancy' },
      { id: 'Satellite tracker & komunikasi VHF ganda', en: 'Satellite tracker & dual VHF radio' },
      { id: 'Kru bersertifikat pertolongan pertama laut', en: 'First-aid certified marine crew' },
    ],
    imageUrl: ASSETS.footerGazebo,
    fallbackTheme: 'ocean',
    description: {
      id: 'Speedboat ekspedisi kasta tertinggi di Papua Barat Daya dengan tiga mesin bertenaga, kabin ber-AC, dan kapasitas lega untuk rombongan premium.',
      en: 'Premier expedition boat in Southwest Papua featuring triple engines, air-conditioned cabin, and generous capacity for VIP charters.',
    },
  },
];

export const SPEEDBOAT_ROUTES: SpeedboatRoute[] = [
  {
    id: 'soq-waisai',
    from: 'Sorong (Pelabuhan)',
    to: 'Waisai (Raja Ampat)',
    distanceNm: '38 NM',
    duration: { id: '± 1 jam 15 mnt', en: '~1 hr 15 min' },
    seaCondition: { id: 'Tenang (Selat Dampier)', en: 'Calm (Dampier Strait)' },
    recommendedBoat: 'Express 2×200 HP',
    priceFrom: 6500000,
    highlights: {
      id: 'Transfer privat langsung sesuai jam mendarat pesawat Anda.',
      en: 'Direct private transfer timed to your flight arrival.',
    },
  },
  {
    id: 'waisai-piaynemo',
    from: 'Waisai / Friwen',
    to: 'Piaynemo & Telaga Bintang',
    distanceNm: '24 NM',
    duration: { id: '± 55 menit', en: '~55 mins' },
    seaCondition: { id: 'Tenang – Sedang', en: 'Calm – Moderate' },
    recommendedBoat: 'Express 2×200 HP',
    priceFrom: 6500000,
    highlights: {
      id: 'Rute ikonik karst Raja Ampat, Arborek, & Pasir Timbul.',
      en: 'Iconic karst peaks, Arborek village & sandbars.',
    },
  },
  {
    id: 'waisai-wayag',
    from: 'Waisai',
    to: 'Kepulauan Wayag Utara',
    distanceNm: '58 NM',
    duration: { id: '± 2 jam 15 mnt', en: '~2 hr 15 min' },
    seaCondition: { id: 'Perairan Terbuka', en: 'Open Water' },
    recommendedBoat: 'Long-Range 2×250 HP',
    priceFrom: 9500000,
    highlights: {
      id: 'Lintas khatulistiwa menuju laguna karst paling fotogenik.',
      en: 'Cross the equator to Papua’s most iconic lagoon peaks.',
    },
  },
  {
    id: 'soq-misool',
    from: 'Sorong',
    to: 'Misool Selatan (Yellu)',
    distanceNm: '76 NM',
    duration: { id: '± 2 jam 45 mnt', en: '~2 hr 45 min' },
    seaCondition: { id: 'Sedang (Berangkat pagi)', en: 'Moderate (Morning run)' },
    recommendedBoat: 'Long-Range 2×250 HP',
    priceFrom: 9500000,
    highlights: {
      id: 'Akses cepat ke Harfat Peak, Balbulol & Danau Ubur-Ubur.',
      en: 'Fast direct link to Harfat Peak & Jellyfish Lake.',
    },
  },
  {
    id: 'biak-padaido',
    from: 'Biak Kota',
    to: 'Kepulauan Padaido (Owi/Auki)',
    distanceNm: '16 NM',
    duration: { id: '± 40 menit', en: '~40 mins' },
    seaCondition: { id: 'Tenang sepanjang pagi', en: 'Calm mornings' },
    recommendedBoat: 'Family Cabin 2×150 HP',
    priceFrom: 5200000,
    highlights: {
      id: 'Pantai pasir putih jernih dan terumbu karang dangkal.',
      en: 'Crystal white-sand islands and shallow coral reefs.',
    },
  },
  {
    id: 'nabire-kwatisore',
    from: 'Nabire',
    to: 'Bagan Hiu Paus Kwatisore',
    distanceNm: '32 NM',
    duration: { id: '± 1 jam 30 mnt', en: '~1 hr 30 min' },
    seaCondition: { id: 'Sangat Tenang (Teluk)', en: 'Very Calm (Bay)' },
    recommendedBoat: 'Family Cabin 2×150 HP',
    priceFrom: 5200000,
    highlights: {
      id: 'Berangkat subuh bertemu hiu paus di Teluk Cenderawasih.',
      en: 'Dawn cruise for whale shark sightings in calm waters.',
    },
  },
];

export const SPEEDBOAT_SAFETY_PILLARS: Array<{
  title: BilingualText;
  desc: BilingualText;
}> = [
  {
    title: { id: 'Nahkoda & ABK Berlisensi Lokal', en: 'Licensed Local Captains & Crew' },
    desc: {
      id: 'Dipimpin pelaut asli Papua yang hafal selat, arus, pasang surut, dan titik berlindung aman.',
      en: 'Led by native Papuan skippers skilled in local currents, tides, and sheltered coves.',
    },
  },
  {
    title: { id: 'Pemantauan Cuaca BMKG Real-Time', en: 'Daily Weather & Sea Monitoring' },
    desc: {
      id: 'Jadwal keberangkatan selalu dievaluasi berdasarkan tinggi gelombang dan kecepatan angin terbaru.',
      en: 'Departures are reviewed daily against real-time wave height and wind advisories.',
    },
  },
  {
    title: { id: 'Perawatan Mesin Rutin & Redundansi', en: 'Dual/Triple Engine Reliability' },
    desc: {
      id: 'Seluruh armada charter menggunakan minimal 2 mesin tempel terawat demi keamanan lintasan jauh.',
      en: 'Every charter boat runs twin or triple maintained engines for safe open-water crossings.',
    },
  },
  {
    title: { id: 'Perlengkapan Darurat Lengkap', en: 'Full Marine Safety Suite' },
    desc: {
      id: 'Life jacket sesuai jumlah penumpang, GPS, radio VHF, APAR, ring buoy, dan kotak P3K selalu siap.',
      en: 'Life jackets for every seat, GPS plotter, VHF radio, extinguisher, ring buoy, and first-aid kit.',
    },
  },
];

export const SPEEDBOAT_INCLUSIONS: BilingualText[] = [
  { id: 'Armada speedboat privat sesuai pilihan', en: 'Private speedboat matching selected tier' },
  { id: 'Nahkoda berpengalaman & ABK pendamping', en: 'Experienced captain & deck crew' },
  { id: 'Life jacket dewasa & perlengkapan keselamatan', en: 'Adult life jackets & safety equipment' },
  { id: 'Cooler box, es batu & air mineral', en: 'Cooler box, ice & drinking water' },
  { id: 'Bantuan penjemputan di dermaga / pelabuhan', en: 'Pier boarding assistance' },
];

export const SPEEDBOAT_EXCLUSIONS: BilingualText[] = [
  { id: 'BBM tambahan di luar rute standar (bila ada)', en: 'Extra fuel outside agreed route' },
  { id: 'Kartu Jasa Lingkungan (PIN/TLP) Raja Ampat', en: 'Raja Ampat Marine Park Permit (TLP)' },
  { id: 'Retribusi masuk pulau / kampung adat', en: 'Island / village entrance fees' },
  { id: 'Pemandu snorkeling khusus & konsumsi makan', en: 'Dedicated snorkel guide & meals' },
];

export const SPEEDBOAT_FAQS: SpeedboatFaq[] = [
  {
    question: {
      id: 'Apakah harga sewa speedboat sudah termasuk bahan bakar (BBM)?',
      en: 'Does the charter rate include fuel?',
    },
    answer: {
      id: 'Untuk rute standar harian (mis. Waisai–Piaynemo atau Sorong–Waisai) BBM umumnya sudah termasuk atau dihitung transparan sebelum berangkat. Untuk rute kustom jarak jauh seperti Wayag/Misool, estimasi liter BBM dikonfirmasi jelas di WhatsApp.',
      en: 'Standard routes generally include fuel or display a transparent estimate upfront. For custom long-range routes like Wayag or Misool, fuel usage is confirmed clearly before booking.',
    },
  },
  {
    question: {
      id: 'Bagaimana jika cuaca atau gelombang sedang tinggi?',
      en: 'What happens in case of rough seas or bad weather?',
    },
    answer: {
      id: 'Keselamatan selalu utama. Nahkoda berhak menyesuaikan jam berangkat (biasanya lebih pagi saat laut teduh), memindahkan rute ke laguna terlindung, atau menjadwal ulang tanpa biaya penalti bila BMKG mengeluarkan peringatan.',
      en: 'Safety comes first. Captains may shift departure times, reroute to sheltered lagoons, or reschedule free of charge during weather advisories.',
    },
  },
  {
    question: {
      id: 'Apakah speedboat bisa menjemput langsung setelah pesawat mendarat di Sorong?',
      en: 'Can the boat pick us up right after landing in Sorong?',
    },
    answer: {
      id: 'Bisa. Anda cukup informasikan nomor dan jam kedatangan penerbangan di Bandara Domine Eduard Osok (SOQ). Tim darat kami akan mengantar Anda ke dermaga dan speedboat siap berangkat tanpa menunggu jadwal kapal umum.',
      en: 'Yes. Share your SOQ flight arrival time and our ground team will transfer you directly to the pier where your private speedboat awaits.',
    },
  },
  {
    question: {
      id: 'Berapa maksimal koper/tas yang dapat dibawa ke speedboat?',
      en: 'How much luggage can we bring onboard?',
    },
    answer: {
      id: 'Disarankan membawa ransel atau tas lunak (duffel bag) agar mudah masuk kompartemen kering. Untuk koper ukuran besar, kru akan menata di bagian kabin terlindung.',
      en: 'Soft backpacks or duffel bags are recommended for dry storage compartments. Large hard suitcases can also be stowed safely inside covered racks.',
    },
  },
];
