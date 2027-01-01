import type { BilingualText, Destination, Language, TourPackage } from '../types';
import { ASSETS } from '../data/seedData';

export interface TourAddon {
  id: string;
  label: BilingualText;
  pricePerPax: number;
  description: BilingualText;
}

export interface TourReview {
  id: number;
  author: string;
  origin: string;
  rating: number;
  dateLabel: BilingualText;
  title: BilingualText;
  comment: BilingualText;
}

export interface TourFaq {
  question: BilingualText;
  answer: BilingualText;
}

export interface TimedItineraryStop {
  time: string;
  activity: BilingualText;
}

export interface EnrichedTourDetails {
  gallery: Array<{ url: string | null; fallbackTheme: TourPackage['imageFallbackTheme']; caption: BilingualText }>;
  ageRange: string;
  languages: string;
  mealsInfo: BilingualText;
  bestSeason: BilingualText;
  highlights: BilingualText[];
  spots: Array<{ name: string; detail: BilingualText }>;
  activities: BilingualText[];
  tags: string[];
  rating: number;
  reviewCount: number;
  dayStops: Record<number, TimedItineraryStop[]>;
  addons: TourAddon[];
  faqs: TourFaq[];
  terms: BilingualText[];
  reviews: TourReview[];
}

export function getEnrichedTourDetails(
  pkg: TourPackage,
  destination?: Destination
): EnrichedTourDetails {
  const gallery: EnrichedTourDetails['gallery'] = [];
  const pushUnique = (url: string | null, caption?: BilingualText) => {
    if (!url && gallery.length > 0) return;
    if (url && gallery.some((g) => g.url === url)) return;
    gallery.push({
      url,
      fallbackTheme: pkg.imageFallbackTheme,
      caption: caption ?? {
        id: `Galeri ${pkg.title.id}`,
        en: `${pkg.title.en} Gallery`,
      },
    });
  };

  if (pkg.imageUrl) {
    pushUnique(pkg.imageUrl, { id: pkg.title.id, en: pkg.title.en });
  }

  if (Array.isArray(pkg.gallery)) {
    // Super Admin explicitly manages this package's gallery (empty array means no extra gallery photos)
    pkg.gallery.forEach((url, idx) => {
      if (url) {
        pushUnique(url, {
          id: `${pkg.title.id} — Foto ${idx + 1}`,
          en: `${pkg.title.en} — Photo ${idx + 1}`,
        });
      }
    });
    if (gallery.length === 0) {
      gallery.push({
        url: null,
        fallbackTheme: pkg.imageFallbackTheme,
        caption: { id: pkg.title.id, en: pkg.title.en },
      });
    }
  } else {
    if (gallery.length === 0) {
      gallery.push({
        url: pkg.imageUrl,
        fallbackTheme: pkg.imageFallbackTheme,
        caption: { id: pkg.title.id, en: pkg.title.en },
      });
    }
    const extraUrls = [
      ...(destination?.gallery ?? []),
      ASSETS.heroRajaAmpat,
      ASSETS.destRajaAmpat,
      ASSETS.footerGazebo,
      ASSETS.destBiak,
    ];
    for (const url of extraUrls) {
      if (gallery.length >= 5) break;
      pushUnique(url, {
        id: `Panorama ${destination?.name ?? 'Papua'}`,
        en: `${destination?.name ?? 'Papua'} Panorama`,
      });
    }
  }

  const isMarine =
    destination?.category === 'marine' ||
    destination?.category === 'island' ||
    pkg.slug.includes('raja-ampat') ||
    pkg.slug.includes('biak') ||
    pkg.slug.includes('nabire');

  const isHighland = destination?.slug === 'wamena';

  const dayStops: Record<number, TimedItineraryStop[]> = {};
  pkg.itinerary.forEach((day, idx) => {
    if (idx === 0) {
      dayStops[day.day] = [
        {
          time: '07.30 – 08.30',
          activity: {
            id: `Penjemputan & briefing peserta di ${pkg.meetingPoint.id}`,
            en: `Guest pickup & trip briefing at ${pkg.meetingPoint.en}`,
          },
        },
        {
          time: '09.00 – 12.00',
          activity: {
            id: day.title.id,
            en: day.title.en,
          },
        },
        {
          time: '12.00 – 13.30',
          activity: {
            id: 'Makan siang bersama & istirahat sejenak',
            en: 'Local lunch & short rest',
          },
        },
        {
          time: '14.00 – 17.30',
          activity: {
            id: day.description.id,
            en: day.description.en,
          },
        },
        {
          time: '18.30 – 20.00',
          activity: {
            id: 'Check-in akomodasi, makan malam & waktu bebas',
            en: 'Accommodation check-in, dinner & leisure time',
          },
        },
      ];
    } else if (idx === pkg.itinerary.length - 1) {
      dayStops[day.day] = [
        {
          time: '07.00 – 08.30',
          activity: { id: 'Sarapan pagi & persiapan check-out', en: 'Breakfast & check-out preparation' },
        },
        {
          time: '09.00 – 11.30',
          activity: { id: day.description.id, en: day.description.en },
        },
        {
          time: '12.00 – 14.00',
          activity: {
            id: `Pengantaran kembali ke ${pkg.meetingPoint.id} & trip selesai`,
            en: `Transfer back to ${pkg.meetingPoint.en} & end of tour`,
          },
        },
      ];
    } else {
      dayStops[day.day] = [
        {
          time: '06.30 – 07.30',
          activity: { id: 'Sarapan pagi & persiapan aktivitas', en: 'Breakfast & activity prep' },
        },
        {
          time: '08.00 – 12.00',
          activity: { id: `Eksplorasi utama: ${day.title.id}`, en: `Main highlight: ${day.title.en}` },
        },
        {
          time: '12.00 – 13.15',
          activity: { id: 'Makan siang di lokasi wisata & foto bersama', en: 'Lunch on-site & group photos' },
        },
        {
          time: '13.30 – 16.30',
          activity: { id: day.description.id, en: day.description.en },
        },
        {
          time: '17.00 – 19.30',
          activity: {
            id: 'Menikmati senja, kembali ke penginapan & makan malam',
            en: 'Sunset viewing, return to lodge & dinner',
          },
        },
      ];
    }
  });

  const highlights: BilingualText[] = destination?.activities?.length
    ? destination.activities
    : [
        { id: `Eksplorasi destinasi terbaik ${destination?.name ?? 'Papua'}`, en: `Explore top spots in ${destination?.name ?? 'Papua'}` },
        { id: 'Pemandu lokal berlisensi & berpengalaman', en: 'Licensed & experienced local guide' },
        { id: 'Jadwal santai dan aman untuk pemula', en: 'Relaxed, beginner-friendly schedule' },
      ];

  const spots = (destination?.activities ?? []).map((act, idx) => ({
    name: `${destination?.name ?? 'Papua'} — Spot ${idx + 1}`,
    detail: act,
  }));

  const activities: BilingualText[] = isMarine
    ? [
        { id: 'Island Hopping', en: 'Island Hopping' },
        { id: 'Snorkeling', en: 'Snorkeling' },
        { id: 'Dokumentasi Foto & Video', en: 'Photo & Video' },
        { id: 'Sunrise / Sunset Viewing', en: 'Sunrise / Sunset Viewing' },
      ]
    : isHighland
    ? [
        { id: 'Wisata Budaya Adat', en: 'Cultural Visit' },
        { id: 'Trekking Lembah', en: 'Valley Trekking' },
        { id: 'Belanja Kerajinan Noken', en: 'Noken Crafts' },
        { id: 'Fotografi Lanskap', en: 'Landscape Photo' },
      ]
    : [
        { id: 'Jelajah Alam', en: 'Nature Exploration' },
        { id: 'Pengamatan Satwa', en: 'Wildlife Watching' },
        { id: 'Wisata Lokal', en: 'Local Heritage' },
        { id: 'Sunset Viewing', en: 'Sunset Viewing' },
      ];

  const addons: TourAddon[] = isMarine
    ? [
        {
          id: 'drone-doc',
          label: { id: 'Dokumentasi Drone & Underwater', en: 'Drone & Underwater Pack' },
          pricePerPax: 250000,
          description: { id: 'Raw & edit highlight siap media sosial', en: 'Raw clips & social-ready edit' },
        },
        {
          id: 'premium-snorkel',
          label: { id: 'Upgrade Fin & Mask Premium', en: 'Premium Fins & Mask Upgrade' },
          pricePerPax: 100000,
          description: { id: 'Ukuran lengkap & anti-fog', en: 'Full sizing & anti-fog lens' },
        },
      ]
    : [
        {
          id: 'doc-pack',
          label: { id: 'Dokumentasi Kamera & Drone', en: 'Camera & Drone Documentation' },
          pricePerPax: 200000,
          description: { id: 'File foto HD dikirim via link', en: 'HD photo gallery delivered online' },
        },
        {
          id: 'airport-vip',
          label: { id: 'Antar-Jemput Bandara Privat', en: 'Private Airport Transfer' },
          pricePerPax: 150000,
          description: { id: 'Penjemputan tepat waktu sesuai jadwal', en: 'On-time pickup for your flight' },
        },
      ];

  const faqs: TourFaq[] = [
    {
      question: {
        id: `Apakah paket ${pkg.title.id} cocok untuk pemula atau keluarga?`,
        en: `Is ${pkg.title.en} suitable for first-timers or families?`,
      },
      answer: {
        id: 'Ya, seluruh rute didampingi pemandu lokal berpengalaman dan ritme perjalanan dapat disesuaikan dengan kenyamanan peserta untuk rombongan maupun keluarga.',
        en: 'Yes, all routes are led by experienced local guides and the pace adapts comfortably for beginners and families.',
      },
    },
    {
      question: {
        id: 'Bagaimana cara konfirmasi pembayaran setelah membuat pesanan?',
        en: 'How is payment confirmed after booking?',
      },
      answer: {
        id: 'Setelah booking dibuat, Anda akan mendapat kode unik dan instruksi transfer manual. Unggah bukti transfer di Dashboard Pelanggan agar tim admin memverifikasi.',
        en: 'After creating a booking, you receive a unique code and manual bank transfer instructions. Upload your receipt inside the Customer Dashboard for admin verification.',
      },
    },
    {
      question: {
        id: 'Apakah jadwal dapat diubah jika ada kendala penerbangan?',
        en: 'Can dates be rescheduled if flights are delayed?',
      },
      answer: {
        id: 'Perubahan jadwal dapat diajukan paling lambat 7 hari sebelum keberangkatan sesuai ketersediaan kuota. Hubungi WhatsApp kami untuk bantuan cepat.',
        en: 'Rescheduling requests can be made up to 7 days prior depending on availability. Reach us via WhatsApp for quick help.',
      },
    },
  ];

  const terms: BilingualText[] = [
    pkg.cancellationPolicy,
    {
      id: 'Perubahan tanggal keberangkatan dapat diajukan paling lambat 7 hari sebelum berangkat dan bergantung pada ketersediaan kuota.',
      en: 'Departure date changes may be requested up to 7 days prior and remain subject to seat availability.',
    },
    {
      id: 'Harga yang tercantum berlaku untuk jumlah peserta minimal yang disebutkan pada paket; perubahan jumlah peserta dapat memengaruhi biaya per orang.',
      en: 'Listed pricing applies to the minimum guest count stated on the package; fewer guests may adjust the per-person rate.',
    },
    {
      id: 'Peserta wajib membawa dokumen identitas yang masih berlaku dan menyerahkan data peserta sesuai tenggat waktu yang ditentukan.',
      en: 'Travelers must carry valid identification and submit passenger details before the stated deadline.',
    },
    {
      id: 'Operator berhak menyesuaikan urutan rute demi keselamatan peserta apabila terjadi perubahan cuaca atau kondisi laut.',
      en: 'The operator may adjust route order for safety reasons in case of weather or sea condition changes.',
    },
  ];

  const reviews: TourReview[] = [
    {
      id: 1,
      author: 'Dimas Pratama',
      origin: 'Jakarta',
      rating: 5,
      dateLabel: { id: '2 minggu lalu', en: '2 weeks ago' },
      title: { id: 'Perjalanan Papua paling berkesan!', en: 'Most unforgettable Papua trip!' },
      comment: {
        id: `Jadwal rapi, pemandu lokal sangat ramah, dan pemandangan ${destination?.name ?? 'Papua'} jauh melampaui ekspektasi. Komunikasi via WhatsApp juga responsif.`,
        en: `Smooth itinerary, super welcoming local guides, and ${destination?.name ?? 'Papua'} scenery far exceeded expectations. Fast WhatsApp support too.`,
      },
    },
    {
      id: 2,
      author: 'Nadia Kartika',
      origin: 'Surabaya',
      rating: 5,
      dateLabel: { id: '1 bulan lalu', en: '1 month ago' },
      title: { id: 'Aman & transparan dari booking sampai pulang', en: 'Safe and transparent end-to-end' },
      comment: {
        id: 'Awalnya sempat ragu pesan trip jauh ke timur, tapi rincian fasilitas dan alur verifikasi pembayarannya sangat jelas. Sangat direkomendasikan!',
        en: 'At first I hesitated booking a trip to eastern Indonesia, yet inclusions and payment verification were crystal clear. Highly recommended!',
      },
    },
    {
      id: 3,
      author: 'Budi Santoso',
      origin: 'Makassar',
      rating: 5,
      dateLabel: { id: '2 bulan lalu', en: '2 months ago' },
      title: { id: 'Cocok untuk liburan bareng keluarga', en: 'Perfect for a family getaway' },
      comment: {
        id: 'Durasi di setiap spot pas, tidak terburu-buru, dan dokumentasinya keren. Pasti akan kembali menjelajahi wilayah Papua lainnya.',
        en: 'Well-paced stops, zero rushing, and great documentation. Definitely returning to explore more of Papua.',
      },
    },
  ];

  return {
    gallery,
    ageRange: isHighland ? '6 – 60' : '3 – 63',
    languages: 'ID, EN',
    mealsInfo: {
      id: pkg.durationDays === 1 ? '1x Makan (Lunch Box)' : `Makan ${pkg.durationDays} hari (sesuai itinerary)`,
      en: pkg.durationDays === 1 ? '1x Meal (Lunch Box)' : `Daily meals (${pkg.durationDays} days)`,
    },
    bestSeason: destination?.bestTimeToVisit ?? {
      id: 'April – Oktober',
      en: 'April – October',
    },
    highlights,
    spots,
    activities,
    tags: [
      `#${pkg.tripType.replace(/_/g, '')}`,
      `#${(destination?.name ?? 'Papua').replace(/\s+/g, '')}`,
      '#ExplorePapua',
      isMarine ? '#MarineLife' : '#CultureTrip',
    ],
    rating: 4.9,
    reviewCount: 18 + (pkg.id % 9),
    dayStops,
    addons,
    faqs,
    terms,
    reviews,
  };
}

export function getGoogleMapsLink(dest?: Destination, fallbackText?: string): string {
  if (dest?.coordinates) {
    const [lat, lng] = dest.coordinates;
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fallbackText || 'Papua Indonesia'
  )}`;
}

export function formatShortDate(isoDate: string, lang: Language): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
