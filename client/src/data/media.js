// Centralized media resolver, cinema video reels, and resilient fallback content
// Ensures EVERY image across Jaunpur Soul resolves cleanly — even if the database
// still contains legacy "/images/WhatsApp Image ..." paths.

export const MEDIA = {
  hero: '/images/hero-himalayas.jpg',
  homestay: '/images/homestay-heritage.jpg',
  deodarSuite: '/images/room-deodar-suite.jpg',
  pineView: '/images/room-pine-view.jpg',
  familyCottage: '/images/room-family-cottage.jpg',
  starlightCamp: '/images/camp-starlight.jpg',
  pahadiThali: '/images/food-pahadi-thali.jpg',
  terracedFarm: '/images/village-terraced-farm.jpg',
  bonfire: '/images/bonfire-night.jpg',
  // These reuse the best matching bespoke photo until/unless dedicated files exist
  trekRidge: '/images/trek-ridge.jpg',
  culture: '/images/culture-uttarakhand.jpg',
  mistyDusk: '/images/misty-dusk.jpg',
};

const LEGACY_MAP = {
  '8.13.47 PM': MEDIA.hero,
  '6.54.15 PM': MEDIA.homestay,
  '8.13.45 PM': MEDIA.culture,
  '8.14.30 PM': MEDIA.trekRidge,
  '8.14.31 PM': MEDIA.starlightCamp,
  '8.14.37 PM': MEDIA.familyCottage,
  '8.14.44 PM': MEDIA.pahadiThali,
  '8.14.45 PM': MEDIA.bonfire,
  '8.14.48 PM': MEDIA.culture,
  '8.14.53 PM': MEDIA.terracedFarm,
};

const API_BASE = import.meta.env.VITE_API_URL || '';
const UPLOAD_ORIGIN = API_BASE.startsWith('http') ? API_BASE.replace(/\/api\/?$/, '') : '';

/**
 * Maps legacy WhatsApp filenames or missing paths to real bundled photos in /images/*.jpg.
 * In production with a separate backend origin, prefixes /uploads/ URLs with that origin.
 */
export function resolveMediaUrl(url, fallback = MEDIA.hero) {
  if (!url || typeof url !== 'string') return fallback;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads/') && UPLOAD_ORIGIN) {
    return `${UPLOAD_ORIGIN}${url}`;
  }
  if (url.includes('WhatsApp Image')) {
    for (const [token, mapped] of Object.entries(LEGACY_MAP)) {
      if (url.includes(token)) return mapped;
    }
    return fallback;
  }
  return url;
}

// Curated 4K cinematic Himalayan & Jaunpur/Garhwal region video reels (real YouTube IDs)
export const CINEMA_VIDEOS = [
  {
    id: 'garhwal-aerial',
    youtubeId: 'POJkyZboGfk',
    title: 'Garhwal Himalayas From Above',
    subtitle: '4K Drone Aerial • Dhanaulti, Mussoorie & Tehri Ridges',
    duration: '04:12',
    tag: 'Featured Film',
    poster: MEDIA.hero,
    description:
      'Soar above emerald pine valleys, drifting golden mist, and snow-crowned peaks right across the Jaunpur–Dhanaulti Himalayan corridor.',
  },
  {
    id: 'nag-tibba-silent',
    youtubeId: 'xs0pS6T9vm4',
    title: 'Nag Tibba Ridge — Silent 4K Trek',
    subtitle: 'Mountain of the Serpent God • Jaunpur Trailhead',
    duration: '08:45',
    tag: 'Trekking Film',
    poster: MEDIA.trekRidge,
    description:
      'Walk quietly through rhododendron forests, alpine meadows, and sunrise ridge camps towering above Miriyagaon & Pantwari.',
  },
  {
    id: 'nag-tibba-snow',
    youtubeId: 'Sa9M65FnxEY',
    title: 'Winter Peaks & Golden Dawn',
    subtitle: 'Uttarakhand Alpine Expedition • 4K Experience',
    duration: '06:28',
    tag: 'Adventure',
    poster: MEDIA.pineView,
    description:
      'Crisp morning trails, sparkling ridgelines, and sweeping panoramas of Bandarpoonch and Swargarohini peaks.',
  },
  {
    id: 'night-starlight',
    youtubeId: '3-EwL8-r6l8',
    title: 'Under Himalayan Stars & Bonfire',
    subtitle: 'Night Trek & Campfire Stories • Garhwal',
    duration: '05:19',
    tag: 'Night Cinema',
    poster: MEDIA.starlightCamp,
    description:
      'Experience the hush of midnight under crystal-clear mountain skies, crackling woodfire warmth, and glowing ridge tents.',
  },
];

// Fallback catalog data so the website looks ultra-rich even if API/DB is offline or empty
export const FALLBACK_ROOMS = [
  {
    id: 'demo-deodar',
    roomNumber: 'JS-101',
    name: 'Deodar Heritage Suite',
    slug: 'deodar-heritage-suite',
    category: { name: 'Heritage Mud & Wood Suite', slug: 'heritage-mud-wood-suite' },
    description:
      'Handcrafted with aged deodar timber and panoramic floor-to-ceiling Himalayan glass views overlooking Miriyagaon valley.',
    bedConfiguration: '1 King-Size Deodar Bed',
    maxOccupancy: 3,
    sizeSqFt: 420,
    viewType: 'Panoramic Himalayan Valley',
    pricePerNight: 4500,
    images: [{ url: MEDIA.deodarSuite, caption: 'Deodar Heritage Suite', isPrimary: true }],
    amenities: [
      { id: '1', name: 'Panoramic Window' },
      { id: '2', name: 'Organic Breakfast' },
      { id: '3', name: '24/7 Hot Water' },
      { id: '4', name: 'High-Speed Wi-Fi' },
    ],
  },
  {
    id: 'demo-pine',
    roomNumber: 'JS-102',
    name: 'Nainbagh Pine View Room',
    slug: 'nainbagh-pine-view-room',
    category: { name: 'Himalayan Valley Deluxe', slug: 'himalayan-valley-deluxe' },
    description:
      'Sunlit mountain retreat with a private wooden balcony, morning brass-cup chai, and sweeping pine-clad ridge views.',
    bedConfiguration: '1 Queen-Size Bed',
    maxOccupancy: 3,
    sizeSqFt: 320,
    viewType: 'Pine Forest & Terraced Farms',
    pricePerNight: 3500,
    images: [{ url: MEDIA.pineView, caption: 'Pine View Balcony Room', isPrimary: true }],
    amenities: [
      { id: '1', name: 'Private Balcony' },
      { id: '2', name: 'Organic Breakfast' },
      { id: '3', name: 'Work Desk' },
      { id: '4', name: 'Bonfire Access' },
    ],
  },
  {
    id: 'demo-cottage',
    roomNumber: 'JS-201',
    name: 'Bageecha Family Cottage',
    slug: 'bageecha-family-cottage',
    category: { name: 'Orchard Family Cottage', slug: 'orchard-family-cottage' },
    description:
      'Charming stone-and-timber cottage surrounded by blooming apple & peach orchards, terraced green lawns, and valley breezes.',
    bedConfiguration: '2 Queen-Size Beds',
    maxOccupancy: 5,
    sizeSqFt: 640,
    viewType: 'Orchard & Mountain Peaks',
    pricePerNight: 5800,
    images: [{ url: MEDIA.familyCottage, caption: 'Orchard Family Cottage', isPrimary: true }],
    amenities: [
      { id: '1', name: 'Orchard Veranda' },
      { id: '2', name: 'Organic Meals' },
      { id: '3', name: '2 Bathrooms' },
      { id: '4', name: 'Family Lawn' },
    ],
  },
  {
    id: 'demo-camp',
    roomNumber: 'JS-301',
    name: 'Alpine Starlight Camp Tent',
    slug: 'alpine-starlight-camp-tent',
    category: { name: 'Starlight Mountain Camp', slug: 'starlight-mountain-camp' },
    description:
      'Insulated luxury glamping canvas tents glowing warm under crystal-clear Milky Way skies with evening woodfire & dinner.',
    bedConfiguration: '1 Double Cozy Setup',
    maxOccupancy: 2,
    sizeSqFt: 200,
    viewType: '360° Sky & Ridge View',
    pricePerNight: 2400,
    images: [{ url: MEDIA.starlightCamp, caption: 'Starlight Glamping Camp', isPrimary: true }],
    amenities: [
      { id: '1', name: 'Heated Quilts' },
      { id: '2', name: 'Bonfire & Stargazing' },
      { id: '3', name: 'Attached Washroom' },
    ],
  },
];

export const FALLBACK_TREKS = [
  {
    id: 'demo-trek-1',
    name: 'Jaunpur Ridge & Forest Trail',
    difficulty: 'EASY',
    durationLabel: '1 Day Guided Hike',
    distanceKm: 8.5,
    minAge: 10,
    maxGroupSize: 12,
    startingPoint: 'Miriyagaon, Nainbagh',
    endingPoint: 'Miriyagaon Base Homestay',
    pricePerPerson: 1800,
    coverImage: MEDIA.trekRidge,
    description:
      'Walk through terraced organic villages, fragrant pine trails, and quiet ridges overlooking sweeping Garhwal panoramas.',
  },
  {
    id: 'demo-trek-2',
    name: 'Nag Tibba Weekend Expedition',
    difficulty: 'MODERATE',
    durationLabel: '2 Days / 1 Night',
    distanceKm: 16.0,
    minAge: 12,
    maxGroupSize: 10,
    startingPoint: 'Jaunpur Region Trailhead',
    endingPoint: 'Jaunpur Soul Base',
    pricePerPerson: 3800,
    coverImage: MEDIA.starlightCamp,
    description:
      'Classic alpine summit trek with cedar forests, glowing ridge camps under the stars, and breathtaking Himalayan sunrise views.',
  },
  {
    id: 'demo-trek-3',
    name: 'Himalayan Cultural & Meadow Traverse',
    difficulty: 'CHALLENGING',
    durationLabel: '3 Days / 2 Nights',
    distanceKm: 24.0,
    minAge: 15,
    maxGroupSize: 8,
    startingPoint: 'Miriyagaon, Jaunpur',
    endingPoint: 'Nainbagh Valley Point',
    pricePerPerson: 6200,
    coverImage: MEDIA.hero,
    description:
      'Combine authentic Pahadi hospitality, ancient temple footpaths, high-altitude ridge camps, and organic mountain feasts.',
  },
];

export const FALLBACK_EXPERIENCES = [
  {
    id: 'exp-1',
    name: 'Heritage Village Walk',
    category: 'Village Walk',
    shortDesc: 'Walk through Miriyagaon lanes, historic wood-carved homes, and ancient temples with local storytellers.',
    durationLabel: '2.5 Hours',
    maxGuests: 12,
    pricePerPerson: 600,
    imageUrl: MEDIA.homestay,
  },
  {
    id: 'exp-2',
    name: 'Organic Farming & Orchard Harvest',
    category: 'Organic Farming',
    shortDesc: 'Hands-on terraced farming, seasonal fruit picking, and learning traditional Himalayan agriculture.',
    durationLabel: '3 Hours',
    maxGuests: 10,
    pricePerPerson: 750,
    imageUrl: MEDIA.terracedFarm,
  },
  {
    id: 'exp-3',
    name: 'Traditional Uttarakhandi Food Experience',
    category: 'Traditional Food',
    shortDesc: 'Savor Mandua ki roti, Gahat ki daal, Jhangora kheer, and freshly churned homemade makkhan.',
    durationLabel: '2 Hours',
    maxGuests: 15,
    pricePerPerson: 900,
    imageUrl: MEDIA.pahadiThali,
  },
  {
    id: 'exp-4',
    name: 'Mountain Meadow Camping',
    category: 'Camping',
    shortDesc: 'Spend an unforgettable evening under crystal-clear Garhwal stars in comfortable alpine tents.',
    durationLabel: 'Overnight',
    maxGuests: 12,
    pricePerPerson: 1800,
    imageUrl: MEDIA.starlightCamp,
  },
  {
    id: 'exp-5',
    name: 'Himalayan Bonfire & Folk Stories',
    category: 'Bonfire',
    shortDesc: 'Gather around a crackling mountain bonfire with steaming brass chai and Jaunpuri folk tales.',
    durationLabel: '2 Hours',
    maxGuests: 20,
    pricePerPerson: 500,
    imageUrl: MEDIA.bonfire,
  },
  {
    id: 'exp-6',
    name: 'Sunrise Photography Walk',
    category: 'Photography',
    shortDesc: 'Golden-hour sunrise shoots capturing mist-filled valleys, peaks, and terraced villages.',
    durationLabel: '3 Hours',
    maxGuests: 8,
    pricePerPerson: 850,
    imageUrl: MEDIA.hero,
  },
];

export const FALLBACK_GALLERY = [
  { id: 'g1', title: 'Golden Dawn Over Garhwal Peaks', category: 'MOUNTAINS', imageUrl: MEDIA.hero, caption: 'Saffron morning light sweeping across Miriyagaon valley' },
  { id: 'g2', title: 'Virasat — Blue Hour Homestay', category: 'HOMESTAY', imageUrl: MEDIA.homestay, caption: 'Handcrafted stone & deodar sanctuary lit with golden lanterns' },
  { id: 'g3', title: 'Deodar Heritage Suite', category: 'ROOMS', imageUrl: MEDIA.deodarSuite, caption: 'Carved timber interiors opening directly onto snowy ridges' },
  { id: 'g4', title: 'Pure Kitchen — Pahadi Thali', category: 'FOOD', imageUrl: MEDIA.pahadiThali, caption: 'Mandua ki roti, homemade makkhan, Gahat daal & Jhangora kheer' },
  { id: 'g5', title: 'Starlight Alpine Glamping', category: 'TREKKING', imageUrl: MEDIA.starlightCamp, caption: 'Warm glowing canvas tents under the Himalayan Milky Way' },
  { id: 'g6', title: 'Terraced Farms of Miriyagaon', category: 'VILLAGE_LIFE', imageUrl: MEDIA.terracedFarm, caption: 'Emerald organic fields draped in drifting valley mist' },
  { id: 'g7', title: 'Nainbagh Pine View Balcony', category: 'ROOMS', imageUrl: MEDIA.pineView, caption: 'Morning brass-cup chai overlooking sunlit pine hills' },
  { id: 'g8', title: 'Bageecha Orchard Cottage', category: 'HOMESTAY', imageUrl: MEDIA.familyCottage, caption: 'Stone-and-timber cottage wrapped in blooming orchards' },
  { id: 'g9', title: 'Twilight Bonfire & Chai', category: 'CULTURE', imageUrl: MEDIA.bonfire, caption: 'Crackling mountain woodfire beneath deep teal twilight skies' },
  { id: 'g10', title: 'Jaunpur Ridge Trek Above Clouds', category: 'TREKKING', imageUrl: MEDIA.trekRidge, caption: 'Dawn hikes across emerald ridges overlooking Garhwal snow peaks' },
  { id: 'g11', title: 'Jaunpur Heritage Courtyard Dusk', category: 'CULTURE', imageUrl: MEDIA.culture, caption: 'Glowing brass diyas and marigold lanterns beneath sunset mountains' },
];

export const FALLBACK_REVIEWS = [
  {
    id: 'r1',
    guestName: 'Aarav Sharma',
    location: 'New Delhi',
    rating: 5,
    title: 'Unmatched Himalayan warmth & organic food',
    comment:
      'Waking up to golden ridges in Miriyagaon and eating freshly made Mandua roti with homemade makkhan felt like magic. Pure peace!',
    stayType: 'Deodar Heritage Suite',
  },
  {
    id: 'r2',
    guestName: 'Priya & Rohan Mehta',
    location: 'Mumbai',
    rating: 5,
    title: 'Authentic village life far from crowds',
    comment:
      'Far beyond typical hill stations. Our family loved the orchard cottage, morning fog walks, and heartfelt Uttarakhandi hospitality.',
    stayType: 'Bageecha Family Cottage',
  },
  {
    id: 'r3',
    guestName: 'Siddharth Verma',
    location: 'Bengaluru',
    rating: 5,
    title: 'Milky Way camping & unreal sunrise trek',
    comment:
      'Sitting around the crackling bonfire under a sky packed with stars after our ridge hike was a core memory I will never forget.',
    stayType: 'Starlight Alpine Camp',
  },
];
