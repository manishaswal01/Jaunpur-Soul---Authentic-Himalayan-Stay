require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'dashboard:view', description: 'View admin analytics dashboard' },
  { code: 'rooms:read', description: 'View rooms and availability' },
  { code: 'rooms:write', description: 'Create, edit, delete rooms and pricing' },
  { code: 'housekeeping:manage', description: 'View and update room housekeeping status' },
  { code: 'bookings:read', description: 'View homestay bookings' },
  { code: 'bookings:manage', description: 'Confirm, reject, check-in, check-out, cancel bookings' },
  { code: 'treks:read', description: 'View treks and schedules' },
  { code: 'treks:manage', description: 'Create/edit treks, dates, guides, and trek bookings' },
  { code: 'treks:guide', description: 'View assigned treks and update trek progress' },
  { code: 'experiences:manage', description: 'Manage village experiences and bookings' },
  { code: 'customers:manage', description: 'View and manage customer accounts' },
  { code: 'staff:manage', description: 'Manage staff accounts and roles' },
  { code: 'finance:manage', description: 'View revenue, payments, refunds, expenses, reports' },
  { code: 'kitchen:view', description: 'View guest meal preferences and dining counts' },
  { code: 'settings:manage', description: 'Edit business settings and policies' },
  { code: 'gallery:manage', description: 'Manage gallery images and reviews' },
];

const ROLE_PERMISSIONS = {
  SUPER_ADMIN: PERMISSIONS.map((p) => p.code),
  RECEPTIONIST: ['dashboard:view', 'rooms:read', 'bookings:read', 'bookings:manage', 'customers:manage', 'treks:read'],
  TREK_GUIDE: ['treks:read', 'treks:guide'],
  HOUSEKEEPING: ['rooms:read', 'housekeeping:manage'],
  KITCHEN: ['bookings:read', 'kitchen:view'],
  CUSTOMER: [],
};

async function main() {
  console.log('🌱 Seeding JAUNPUR SOUL database (safe additive upsert)...');

  // 1. Seed Permissions
  const permMap = {};
  for (const perm of PERMISSIONS) {
    const p = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
    permMap[perm.code] = p.id;
  }

  // 2. Seed Roles & RolePermissions
  const roleMap = {};
  for (const [roleName, permCodes] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: {
        name: roleName,
        description: `${roleName.replace('_', ' ')} access role`,
      },
    });
    roleMap[roleName] = role.id;

    for (const code of permCodes) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permMap[code] } },
        update: {},
        create: { roleId: role.id, permissionId: permMap[code] },
      });
    }
  }

  // 3. Business Settings
  await prisma.businessSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      businessName: 'JAUNPUR SOUL',
      tagline: 'Experience the Soul of the Himalayas.',
      contactPhone: '+91 9410505636',
      whatsappNumber: '919410505636',
      emailAddress: 'bookings@jaunpursoul.com',
      address: 'Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand, India',
      checkInTime: '12:00 PM',
      checkOutTime: '10:00 AM',
      gstNumber: '05DEMO0000A1Z5',
      gstEnabled: true,
      gstRatePercent: 12,
      currency: 'INR',
      currencySymbol: '₹',
      advancePaymentPct: 30,
      cancellationPolicy:
        'Free cancellation up to 7 days before check-in. 50% refund between 3–7 days prior. No refund within 72 hours of arrival.',
      bookingPolicy:
        'Valid government photo ID is mandatory for all adult guests at check-in. Quiet hours begin at 10:00 PM to preserve village tranquility.',
      paymentPolicy:
        '30% advance payment confirms your reservation. Balance can be paid online before arrival or at the property.',
      facebookUrl: 'https://facebook.com',
      instagramUrl: 'https://instagram.com',
      emailSenderName: 'Jaunpur Soul Hospitality',
      emailNotificationsOn: true,
    },
  });

  // 4. Demo Users (Super Admin, Receptionist, Trek Guide, Housekeeping, Kitchen, Customer)
  const adminHash = await bcrypt.hash('Admin@123', 12);
  const staffHash = await bcrypt.hash('Staff@123', 12);
  const customerHash = await bcrypt.hash('Guest@123', 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@jaunpursoul.com' },
    update: {},
    create: {
      email: 'admin@jaunpursoul.com',
      passwordHash: adminHash,
      fullName: 'Manish Aswal (Super Admin)',
      phone: '+91 9410505636',
      isEmailVerified: true,
      roleId: roleMap.SUPER_ADMIN,
      staffProfile: {
        create: {
          employeeCode: 'JS-EMP-001',
          department: 'Management',
          designation: 'Founder & Super Admin',
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'reception@jaunpursoul.com' },
    update: {},
    create: {
      email: 'reception@jaunpursoul.com',
      passwordHash: staffHash,
      fullName: 'Kavita Rawat (Demo Receptionist)',
      phone: '+91 9410505601',
      isEmailVerified: true,
      roleId: roleMap.RECEPTIONIST,
      staffProfile: {
        create: {
          employeeCode: 'JS-EMP-002',
          department: 'Front Desk',
          designation: 'Guest Relations & Receptionist',
        },
      },
    },
  });

  const guideUser = await prisma.user.upsert({
    where: { email: 'guide@jaunpursoul.com' },
    update: {},
    create: {
      email: 'guide@jaunpursoul.com',
      passwordHash: staffHash,
      fullName: 'Vikram Singh (Demo Trek Lead)',
      phone: '+91 9410505602',
      isEmailVerified: true,
      roleId: roleMap.TREK_GUIDE,
      staffProfile: {
        create: {
          employeeCode: 'JS-EMP-003',
          department: 'Trekking Operations',
          designation: 'Mountain Trek Coordinator',
        },
      },
    },
    include: { staffProfile: true },
  });

  await prisma.user.upsert({
    where: { email: 'housekeeping@jaunpursoul.com' },
    update: {},
    create: {
      email: 'housekeeping@jaunpursoul.com',
      passwordHash: staffHash,
      fullName: 'Sunita Devi (Demo Housekeeping)',
      phone: '+91 9410505603',
      isEmailVerified: true,
      roleId: roleMap.HOUSEKEEPING,
      staffProfile: {
        create: {
          employeeCode: 'JS-EMP-004',
          department: 'Housekeeping',
          designation: 'Housekeeping Supervisor',
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'kitchen@jaunpursoul.com' },
    update: {},
    create: {
      email: 'kitchen@jaunpursoul.com',
      passwordHash: staffHash,
      fullName: 'Ramesh Negi (Demo Kitchen)',
      phone: '+91 9410505604',
      isEmailVerified: true,
      roleId: roleMap.KITCHEN,
      staffProfile: {
        create: {
          employeeCode: 'JS-EMP-005',
          department: 'Organic Kitchen',
          designation: 'Traditional Pahadi Chef',
        },
      },
    },
  });

  const demoCustomer = await prisma.user.upsert({
    where: { email: 'guest@jaunpursoul.com' },
    update: {},
    create: {
      email: 'guest@jaunpursoul.com',
      passwordHash: customerHash,
      fullName: 'Aarav Sharma (Demo Guest)',
      phone: '+91 9876543210',
      isEmailVerified: true,
      roleId: roleMap.CUSTOMER,
      customerProfile: {
        create: {
          city: 'Dehradun',
          state: 'Uttarakhand',
          country: 'India',
          preferences: 'Organic Pahadi Thali, Morning tea with mountain view',
        },
      },
    },
  });

  // 5. Trek Guide record (marked isVerified: false so admin verifies real credentials)
  let guide = await prisma.trekGuide.findFirst({ where: { staffProfileId: guideUser.staffProfile?.id } });
  if (!guide) {
    guide = await prisma.trekGuide.create({
      data: {
        staffProfileId: guideUser.staffProfile?.id,
        fullName: 'Vikram Singh [DEMO]',
        phone: '+91 9410505602',
        email: 'guide@jaunpursoul.com',
        bio: 'Demo guide profile — Admin should update verified local guide bio and credentials in Admin > Trekking.',
        languages: 'Hindi, Garhwali, English',
        experienceYears: 5,
        isVerified: false,
      },
    });
  }

  // 6. Room Categories & Rooms (using REAL preserved Jaunpur Soul photos!)
  const categoriesData = [
    {
      name: 'Heritage Mud & Wood Suite',
      slug: 'heritage-mud-wood-suite',
      description: 'Traditional Jaunpuri stone-and-deodar architecture with panoramic valley balconies and warm handwoven textiles.',
      basePrice: 4500,
      maxGuests: 3,
    },
    {
      name: 'Himalayan Valley Deluxe',
      slug: 'himalayan-valley-deluxe',
      description: 'Sunlit mountain-facing room overlooking terraced farms, pine forests, and crisp Garhwal ridgelines.',
      basePrice: 3500,
      maxGuests: 3,
    },
    {
      name: 'Orchard Family Cottage',
      slug: 'orchard-family-cottage',
      description: 'Spacious family retreat nestled beside fruit orchards with two double beds and a private veranda.',
      basePrice: 5800,
      maxGuests: 5,
    },
    {
      name: 'Starlight Mountain Camp',
      slug: 'starlight-mountain-camp',
      description: 'Luxury weatherproof alpine tents with cozy bedding, private sit-out, and bonfire access under clear Himalayan skies.',
      basePrice: 2400,
      maxGuests: 2,
    },
  ];

  const catMap = {};
  for (const cat of categoriesData) {
    const c = await prisma.roomCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    catMap[cat.slug] = c.id;
  }

  const roomsData = [
    {
      roomNumber: 'JS-101',
      name: 'Deodar Heritage Suite',
      slug: 'deodar-heritage-suite',
      categorySlug: 'heritage-mud-wood-suite',
      description:
        'Handcrafted with aged deodar timber and natural Pahadi stonework, this signature suite opens onto a sweeping view of Miriyagaon valley. Ideal for couples and slow travelers seeking authentic warmth.',
      bedConfiguration: '1 King-Size Deodar Bed + Daybed',
      maxAdults: 2,
      maxChildren: 1,
      maxOccupancy: 3,
      sizeSqFt: 420,
      floor: 'First Floor',
      viewType: 'Panoramic Himalayan Valley',
      pricePerNight: 4500,
      images: [
        { url: '/images/room-deodar-suite.jpg', caption: 'Deodar Heritage Suite View', isPrimary: true, sortOrder: 0 },
        { url: '/images/homestay-heritage.jpg', caption: 'Traditional Village Surroundings', isPrimary: false, sortOrder: 1 },
      ],
      amenities: ['Panoramic Balcony', 'Organic Breakfast Included', '24/7 Hot Water', 'High-Speed Wi-Fi', 'Room Heater', 'Artisanal Pahadi Tea Kit'],
    },
    {
      roomNumber: 'JS-102',
      name: 'Nainbagh Pine View Room',
      slug: 'nainbagh-pine-view-room',
      categorySlug: 'himalayan-valley-deluxe',
      description:
        'Wake up to birdsong and golden sunrise over pine-clad ridges. Features locally woven wool throws, sunlit reading nook, and serene valley views.',
      bedConfiguration: '1 Queen-Size Bed',
      maxAdults: 2,
      maxChildren: 1,
      maxOccupancy: 3,
      sizeSqFt: 320,
      floor: 'First Floor',
      viewType: 'Pine Forest & Terraced Farms',
      pricePerNight: 3500,
      images: [
        { url: '/images/room-pine-view.jpg', caption: 'Pine Forest Balcony View', isPrimary: true, sortOrder: 0 },
        { url: '/images/homestay-heritage.jpg', caption: 'Jaunpur Soul Exterior', isPrimary: false, sortOrder: 1 },
      ],
      amenities: ['Valley View Window', 'Organic Breakfast Included', 'Hot Water Geyser', 'Wi-Fi', 'Work Desk', 'Bonfire Access'],
    },
    {
      roomNumber: 'JS-201',
      name: 'Bageecha Family Cottage',
      slug: 'bageecha-family-cottage',
      categorySlug: 'orchard-family-cottage',
      description:
        'Designed for families and small groups, surrounded by seasonal fruit orchards. Includes two comfortable double beds, a spacious sitting verandah, and direct garden access.',
      bedConfiguration: '2 Queen-Size Beds + Extra Floor Mattress',
      maxAdults: 4,
      maxChildren: 2,
      maxOccupancy: 5,
      sizeSqFt: 640,
      floor: 'Ground Level Cottage',
      viewType: 'Orchard & Mountain Peaks',
      pricePerNight: 5800,
      images: [
        { url: '/images/room-family-cottage.jpg', caption: 'Orchard Cottage Surroundings', isPrimary: true, sortOrder: 0 },
        { url: '/images/village-terraced-farm.jpg', caption: 'Terraced Fields & Nature', isPrimary: false, sortOrder: 1 },
      ],
      amenities: ['Private Orchard Veranda', 'Organic Breakfast Included', '2 Bathrooms', 'Room Heaters', 'Wi-Fi', 'Kids Play Lawn'],
    },
    {
      roomNumber: 'JS-301',
      name: 'Alpine Starlight Camp Tent',
      slug: 'alpine-starlight-camp-tent',
      categorySlug: 'starlight-mountain-camp',
      description:
        'Experience mountain camping without compromising comfort. Insulated luxury tent pitched on a scenic ridge with cozy quilts, evening bonfire, and freshly cooked Pahadi dinner.',
      bedConfiguration: '1 Double Mattress Setup (Heavy Winter Quilts)',
      maxAdults: 2,
      maxChildren: 0,
      maxOccupancy: 2,
      sizeSqFt: 200,
      floor: 'Meadow Deck',
      viewType: '360° Sky & Ridge View',
      pricePerNight: 2400,
      images: [
        { url: '/images/camp-starlight.jpg', caption: 'Starlight Alpine Glamping Camp', isPrimary: true, sortOrder: 0 },
        { url: '/images/bonfire-night.jpg', caption: 'Evening Himalayan Bonfire', isPrimary: false, sortOrder: 1 },
      ],
      amenities: ['Insulated Alpine Tent', 'Bonfire & Stargazing', 'Attached Washroom', 'Breakfast & Tea', 'Solar Lighting'],
    },
  ];

  const createdRooms = [];
  for (const r of roomsData) {
    const existing = await prisma.room.findUnique({ where: { slug: r.slug } });
    if (!existing) {
      const room = await prisma.room.create({
        data: {
          roomNumber: r.roomNumber,
          name: r.name,
          slug: r.slug,
          categoryId: catMap[r.categorySlug],
          description: r.description,
          bedConfiguration: r.bedConfiguration,
          maxAdults: r.maxAdults,
          maxChildren: r.maxChildren,
          maxOccupancy: r.maxOccupancy,
          sizeSqFt: r.sizeSqFt,
          floor: r.floor,
          viewType: r.viewType,
          pricePerNight: r.pricePerNight,
          images: { create: r.images },
          amenities: { create: r.amenities.map((name) => ({ name })) },
        },
      });
      createdRooms.push(room);
    } else {
      createdRooms.push(existing);
    }
  }

  // 7. Demo Trekking Packages (clearly marked DEMO so admin configures verified business routes/policies)
  const treksData = [
    {
      name: 'Jaunpur Ridge & Forest Trail [DEMO]',
      slug: 'jaunpur-ridge-forest-trail',
      tagline: 'Demo Package — Configure verified route & guide details in Admin Dashboard',
      description:
        'A scenic guided mountain trail starting near Miriyagaon through oak and rhododendron trails with panoramic Garhwal views. (Demo listing — edit exact verified waypoints, permits, and safety protocols in Admin > Trekking.)',
      difficulty: 'EASY',
      durationDays: 1,
      durationLabel: '1 Day Guided Hike',
      distanceKm: 8.5,
      startingPoint: 'Miriyagaon, Nainbagh (Verify in Admin)',
      endingPoint: 'Miriyagaon Base Homestay',
      maxGroupSize: 12,
      minAge: 10,
      pricePerPerson: 1800,
      coverImage: '/images/trek-ridge.jpg',
      galleryImages: [
        '/images/trek-ridge.jpg',
        '/images/village-terraced-farm.jpg',
      ],
      itinerary: [
        { day: 1, title: 'Morning Briefing & Ridge Ascent', description: 'Meet at Jaunpur Soul homestay after organic breakfast, depart on guided village-to-ridge trail, enjoy packed Pahadi lunch, and return by sunset.' },
      ],
      inclusions: ['Local trek coordinator', 'Packed organic Pahadi lunch', 'Evening herbal tea at homestay', 'Basic first-aid kit'],
      exclusions: ['Personal trekking gear', 'Travel insurance', 'Transport to Miriyagaon'],
      equipment: ['Sturdy hiking shoes', '1L reusable water bottle', 'Warm fleece layer', 'Sun cap & sunglasses'],
      isDemoContent: true,
    },
    {
      name: 'Nag Tibba Weekend Expedition [DEMO]',
      slug: 'nag-tibba-weekend-expedition',
      tagline: 'Demo Package — Configure verified trailhead, permits & certified guide details in Admin',
      description:
        'A classic Garhwal alpine weekend trek featuring cedar forests, ridge camping, and sunrise Himalayan panoramas. (Demo package — update verified operator logistics and guide details from Admin > Trekking.)',
      difficulty: 'MODERATE',
      durationDays: 2,
      durationLabel: '2 Days / 1 Night',
      distanceKm: 16.0,
      startingPoint: 'Jaunpur Region Trailhead (Verify in Admin)',
      endingPoint: 'Jaunpur Soul Base / Trailhead',
      maxGroupSize: 10,
      minAge: 12,
      pricePerPerson: 3800,
      coverImage: '/images/camp-starlight.jpg',
      galleryImages: [
        '/images/camp-starlight.jpg',
        '/images/bonfire-night.jpg',
      ],
      itinerary: [
        { day: 1, title: 'Base Camp Ascent & Sunset Ridge', description: 'Morning trek briefing, climb through pine and oak forests to camp meadow, hot dinner and stargazing.' },
        { day: 2, title: 'Sunrise Viewpoint & Descent', description: 'Early morning ascent for Himalayan sunrise views, breakfast at camp, and descent back to base.' },
      ],
      inclusions: ['Alpine tents & sleeping bags', 'All freshly cooked vegetarian meals', 'Local trek support team', 'Campfire (weather permitting)'],
      exclusions: ['Personal backpack & trekking poles', 'Personal medication', 'Anything not listed in inclusions'],
      equipment: ['High-ankle trekking shoes', 'Thermal innerwear & down jacket', 'Headlamp', 'Rain poncho'],
      isDemoContent: true,
    },
    {
      name: 'Himalayan Cultural & Meadow Traverse [DEMO]',
      slug: 'himalayan-cultural-meadow-traverse',
      tagline: 'Demo Package — Multi-day village-to-meadow adventure (Verify route in Admin)',
      description:
        'Combine authentic Jaunpuri village hospitality with high-altitude meadow walks and temple trails. (Demo listing — configure verified dates and route details in Admin.)',
      difficulty: 'CHALLENGING',
      durationDays: 3,
      durationLabel: '3 Days / 2 Nights',
      distanceKm: 24.0,
      startingPoint: 'Miriyagaon, Jaunpur (Verify in Admin)',
      endingPoint: 'Nainbagh Valley Point',
      maxGroupSize: 8,
      minAge: 15,
      pricePerPerson: 6200,
      coverImage: '/images/hero-himalayas.jpg',
      galleryImages: [
        '/images/hero-himalayas.jpg',
        '/images/room-family-cottage.jpg',
      ],
      itinerary: [
        { day: 1, title: 'Village Trail & Forest Camp', description: 'Walk through terraced fields and ancient footpaths to the forest clearing camp.' },
        { day: 2, title: 'High Meadow Exploration', description: 'Full-day traverse across alpine ridges with packed organic meals.' },
        { day: 3, title: 'Return via Heritage Hamlet', description: 'Descend through traditional Jaunpur settlements and celebrate with a Pahadi feast.' },
      ],
      inclusions: ['2 nights stay (1 homestay + 1 camp)', 'All organic meals', 'Support crew & trek coordinator'],
      exclusions: ['Personal trekking boots & jacket', 'Porter/mule charges for personal bags'],
      equipment: ['40L backpack', 'Trekking shoes', 'Warm layers', 'Trekking pole'],
      isDemoContent: true,
    },
  ];

  const createdTreks = [];
  for (const t of treksData) {
    let trek = await prisma.trek.findUnique({ where: { slug: t.slug } });
    if (!trek) {
      trek = await prisma.trek.create({ data: t });
      // Add 3 upcoming dates for each trek
      const base = new Date();
      for (const offsetDays of [10, 24, 38]) {
        const start = new Date(base.getTime() + offsetDays * 86400000);
        start.setHours(6, 0, 0, 0);
        const end = new Date(start.getTime() + (t.durationDays - 1) * 86400000);
        await prisma.trekDate.create({
          data: {
            trekId: trek.id,
            startDate: start,
            endDate: end,
            maxParticipants: t.maxGroupSize,
            bookedSlots: 0,
            guideId: guide.id,
          },
        });
      }
    }
    createdTreks.push(trek);
  }

  // 8. 8 Village & Cultural Experiences
  const experiencesData = [
    {
      name: 'Heritage Village Walk',
      slug: 'heritage-village-walk',
      category: 'Village Walk',
      shortDesc: 'Walk through Miriyagaon lanes, historic wood-carved homes, and ancient temples with local storytellers.',
      description: 'Immerse yourself in the timeless rhythm of Jaunpur. Meet local artisans, explore traditional Pahadi architecture, visit ancient village mandirs, and enjoy chai with village elders.',
      durationLabel: '2.5 Hours',
      pricePerPerson: 600,
      maxGuests: 12,
      imageUrl: '/images/homestay-heritage.jpg',
      highlights: ['Guided heritage walk', 'Ancient Mandir visit', 'Local tea & snacks'],
    },
    {
      name: 'Organic Farming & Orchard Harvest',
      slug: 'organic-farming-session',
      category: 'Organic Farming',
      shortDesc: 'Hands-on terraced farming, seasonal fruit picking, and learning traditional Himalayan agriculture.',
      description: 'Step into our chemical-free terraced farms. Participate in seasonal sowing or harvesting, pluck fresh orchard fruits, and discover how Jaunpur families sustain mountain soil for generations.',
      durationLabel: '3 Hours',
      pricePerPerson: 750,
      maxGuests: 10,
      imageUrl: '/images/village-terraced-farm.jpg',
      highlights: ['Terraced farm session', 'Fresh orchard fruit tasting', 'Farm-to-table insights'],
    },
    {
      name: 'Traditional Uttarakhandi Food Experience',
      slug: 'traditional-uttarakhandi-food',
      category: 'Traditional Food',
      shortDesc: 'Savor Mandua ki roti, Gahat ki daal, Jhangora kheer, and freshly churned homemade makkhan.',
      description: 'Watch and cook alongside our village kitchen hosts over a traditional chulha. Learn the secrets of Garhwali spices, slow-cooked Gahat daal, fresh Pahadi raita, and seasonal wild greens.',
      durationLabel: '2 Hours (Cooking + Feast)',
      pricePerPerson: 900,
      maxGuests: 15,
      imageUrl: '/images/food-pahadi-thali.jpg',
      highlights: ['Live chulha cooking demo', 'Full authentic Pahadi Thali', 'Homemade makkhan & chutney'],
    },
    {
      name: 'Himalayan Mountain Photography Walk',
      slug: 'mountain-photography',
      category: 'Mountain Photography',
      shortDesc: 'Golden-hour sunrise and dusk shoots capturing mist-filled valleys, peaks, and village portraits.',
      description: 'Discover the best vantage points around Nainbagh and Miriyagaon during golden hour and blue hour. Ideal for landscape, culture, and astrophotography enthusiasts.',
      durationLabel: '3 Hours (Sunrise / Sunset)',
      pricePerPerson: 850,
      maxGuests: 8,
      imageUrl: '/images/hero-himalayas.jpg',
      highlights: ['Golden hour ridge spots', 'Local guide accompaniment', 'Hot Pahadi chai at sunrise'],
    },
    {
      name: 'Mountain Meadow Camping',
      slug: 'mountain-camping',
      category: 'Camping',
      shortDesc: 'Spend an unforgettable evening under crystal-clear Garhwal stars in comfortable alpine tents.',
      description: 'Pitch in at our scenic ridge meadow overlooking the valley. Enjoy warm lighting, cozy bedding, mountain breeze, and waking up to clouds drifting past your tent.',
      durationLabel: 'Overnight',
      pricePerPerson: 1800,
      maxGuests: 12,
      imageUrl: '/images/camp-starlight.jpg',
      highlights: ['Insulated tent & bedding', 'Evening snacks & dinner', 'Stargazing meadow'],
    },
    {
      name: 'Himalayan Bonfire & Folk Stories',
      slug: 'bonfire-folk-stories',
      category: 'Bonfire',
      shortDesc: 'Gather around a crackling mountain bonfire with roasted seasonal snacks and Jaunpuri folk tales.',
      description: 'As crisp mountain night falls, warm up beside a woodfire under the stars while listening to local legends, folk melodies, and sharing stories with fellow travelers.',
      durationLabel: '2 Hours (Evening)',
      pricePerPerson: 500,
      maxGuests: 20,
      imageUrl: '/images/bonfire-night.jpg',
      highlights: ['Woodfire setup', 'Roasted corn & Pahadi snacks', 'Local storytelling'],
    },
    {
      name: 'Jaunpuri Cultural & Folk Evening',
      slug: 'local-cultural-experiences',
      category: 'Cultural Experience',
      shortDesc: 'Celebrate Jaunpur’s vibrant heritage with traditional attire, folk music, and community traditions.',
      description: 'Experience the living heritage of Jaunpur—famous across Uttarakhand for its distinct folk dances, traditional wool craft, and warm community hospitality.',
      durationLabel: '2.5 Hours',
      pricePerPerson: 1100,
      maxGuests: 20,
      imageUrl: '/images/culture-uttarakhand.jpg',
      highlights: ['Traditional folk showcase', 'Cultural storytelling', 'Festive Pahadi sweets'],
    },
    {
      name: 'Nature & Forest Exploration',
      slug: 'nature-exploration',
      category: 'Nature Exploration',
      shortDesc: 'Guided forest bathing, birdwatching, and natural spring trails around Miriyagaon.',
      description: 'Slow down on quiet pine and oak trails, spot Himalayan bird species, drink from pristine mountain springs, and reconnect with unspoiled nature.',
      durationLabel: '3 Hours',
      pricePerPerson: 700,
      maxGuests: 10,
      imageUrl: '/images/trek-ridge.jpg',
      highlights: ['Forest trail walk', 'Birdwatching spots', 'Natural mountain stream'],
    },
  ];

  for (const exp of experiencesData) {
    await prisma.experience.upsert({
      where: { slug: exp.slug },
      update: {},
      create: exp,
    });
  }

  // 9. Gallery Images (ALL 10 preserved real photos!)
  const existingGalleryCount = await prisma.galleryImage.count();
  if (existingGalleryCount === 0) {
    await prisma.galleryImage.createMany({
      data: [
        { title: 'Himalayan Horizon at Jaunpur Soul', category: 'MOUNTAINS', imageUrl: '/images/hero-himalayas.jpg', caption: 'Golden sunrise mountain vistas from Miriyagaon', sortOrder: 1 },
        { title: 'Virasat — Blue Hour Homestay', category: 'VILLAGE_LIFE', imageUrl: '/images/homestay-heritage.jpg', caption: 'Everyday warmth and heritage of Jaunpur', sortOrder: 2 },
        { title: 'Pure Kitchen — Traditional Pahadi Thali', category: 'FOOD', imageUrl: '/images/food-pahadi-thali.jpg', caption: 'Mandua ki roti, Gahat daal, and homemade makkhan', sortOrder: 3 },
        { title: 'Terraced Organic Farming', category: 'VILLAGE_LIFE', imageUrl: '/images/village-terraced-farm.jpg', caption: 'Chemical-free mountain cultivation in Miriyagaon', sortOrder: 4 },
        { title: 'Deodar Heritage Suite', category: 'ROOMS', imageUrl: '/images/room-deodar-suite.jpg', caption: 'Carved timber luxury opening to snowy Himalayan peaks', sortOrder: 5 },
        { title: 'Jaunpur Ridge Trail Above Clouds', category: 'TREKKING', imageUrl: '/images/trek-ridge.jpg', caption: 'Guided dawn trails across Jaunpur ridgelines', sortOrder: 6 },
        { title: 'Starlight Alpine Meadow', category: 'TREKKING', imageUrl: '/images/camp-starlight.jpg', caption: 'Luxury glowing glamping under Tehri Garhwal stars', sortOrder: 7 },
        { title: 'Orchard Cottage Retreat', category: 'HOMESTAY', imageUrl: '/images/room-family-cottage.jpg', caption: 'Peaceful stone-and-timber cottage in fruit orchards', sortOrder: 8 },
        { title: 'Twilight Bonfire & Chai', category: 'CULTURE', imageUrl: '/images/bonfire-night.jpg', caption: 'Cozy woodfire evenings beneath deep teal mountain skies', sortOrder: 9 },
        { title: 'Jaunpur Cultural Heritage Courtyard', category: 'CULTURE', imageUrl: '/images/culture-uttarakhand.jpg', caption: 'Glowing brass diyas and marigold traditions of Tehri Garhwal', sortOrder: 10 },
        { title: 'Nainbagh Pine View Balcony', category: 'ROOMS', imageUrl: '/images/room-pine-view.jpg', caption: 'Sunlit mountain bedroom overlooking pine valleys', sortOrder: 11 },
      ],
    });
  }

  // 10. Approved Demo Testimonials
  const existingReviewCount = await prisma.review.count();
  if (existingReviewCount === 0) {
    await prisma.review.createMany({
      data: [
        {
          userId: demoCustomer.id,
          guestName: 'Aarav Sharma',
          location: 'New Delhi',
          rating: 5,
          title: 'Unmatched Himalayan warmth & organic food',
          comment: 'Waking up to misty ridges in Miriyagaon and eating freshly made Mandua roti with homemade makkhan felt like coming home. The hospitality is genuinely heartfelt.',
          stayType: 'Deodar Heritage Suite',
          isApproved: true,
        },
        {
          guestName: 'Priya & Rohan Mehta',
          location: 'Mumbai',
          rating: 5,
          title: 'Authentic village life far from crowded tourist towns',
          comment: 'If you want peace away from Mussoorie crowds, Jaunpur Soul is magic. Our kids loved plucking fresh orchard fruit and walking the village trails.',
          stayType: 'Bageecha Family Cottage',
          isApproved: true,
        },
        {
          guestName: 'Siddharth Verma',
          location: 'Bengaluru',
          rating: 5,
          title: 'Seamless trek & cozy homestay base',
          comment: 'Booked both our stay and weekend ridge trek together. Crisp air, bonfire evenings, and super attentive hosts.',
          stayType: 'Trekking + Starlight Camp',
          isApproved: true,
        },
      ],
    });
  }

  // 11. Sample Demo Booking, Payment, Invoice & Expense (for real Admin Dashboard analytics)
  const existingBookingCount = await prisma.roomBooking.count();
  if (existingBookingCount === 0 && createdRooms.length > 0) {
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 3);
    checkIn.setHours(12, 0, 0, 0);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + 2);

    const subtotal = 9000;
    const taxAmount = 1080;
    const totalAmount = 10080;
    const advanceAmount = 3024;

    const demoBooking = await prisma.roomBooking.create({
      data: {
        bookingCode: 'JS-STAY-DEMO-0001',
        userId: demoCustomer.id,
        roomId: createdRooms[0].id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        nights: 2,
        adults: 2,
        children: 0,
        guestName: demoCustomer.fullName,
        guestEmail: demoCustomer.email,
        guestPhone: demoCustomer.phone || '+91 9876543210',
        specialRequests: 'Traditional Pahadi dinner on arrival evening (Demo Booking)',
        subtotal,
        taxAmount,
        totalAmount,
        advanceAmount,
        paidAmount: totalAmount,
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        paymentMethod: 'RAZORPAY',
      },
    });

    await prisma.payment.create({
      data: {
        roomBookingId: demoBooking.id,
        razorpayOrderId: 'order_demo_js_0001',
        razorpayPaymentId: 'pay_demo_js_0001',
        amount: totalAmount,
        currency: 'INR',
        method: 'RAZORPAY',
        status: 'PAID',
        paidAt: new Date(),
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: 'INV-JS-2026-0001',
        roomBookingId: demoBooking.id,
        customerName: demoCustomer.fullName,
        customerEmail: demoCustomer.email,
        customerPhone: demoCustomer.phone || '+91 9876543210',
        subtotal,
        taxRate: 12,
        taxAmount,
        totalAmount,
        paidAmount: totalAmount,
        status: 'PAID',
      },
    });
  }

  const existingExpenseCount = await prisma.expense.count();
  if (existingExpenseCount === 0) {
    await prisma.expense.createMany({
      data: [
        { title: 'Organic Kitchen Supplies (Mandua, Gahat, Spices) [DEMO]', category: 'KITCHEN', amount: 4200, recordedBy: superAdmin.fullName },
        { title: 'Room Linens & Wool Blankets Maintenance [DEMO]', category: 'HOUSEKEEPING', amount: 2800, recordedBy: superAdmin.fullName },
        { title: 'Solar & Water Heater Servicing [DEMO]', category: 'UTILITIES', amount: 1950, recordedBy: superAdmin.fullName },
      ],
    });
  }

  // 12. Site Banners & 4K Cinema Videos (Editable from /admin/media Studio)
  const bannersSeed = [
    { key: 'hero', label: 'Hero Banner (Top Full-Screen)', imageUrl: '/images/hero-himalayas.jpg', caption: 'Golden sunrise over snow-capped Garhwal Himalayas' },
    { key: 'homestay', label: 'Home — Virasat Heritage Photo', imageUrl: '/images/homestay-heritage.jpg', caption: 'Blue-hour stone & deodar homestay with golden lanterns' },
    { key: 'pahadiThali', label: 'Home — Pure Kitchen Thali Photo', imageUrl: '/images/food-pahadi-thali.jpg', caption: 'Traditional Uttarakhandi Pahadi Thali & homemade makkhan' },
    { key: 'terracedFarm', label: 'Home — Terraced Organic Farm Photo', imageUrl: '/images/village-terraced-farm.jpg', caption: 'Emerald terraced organic farms in Miriyagaon' },
    { key: 'aboutCourtyard', label: 'About Page — Heritage Courtyard Photo', imageUrl: '/images/culture-uttarakhand.jpg', caption: 'Glowing brass diyas & marigold courtyard at sunset' },
    { key: 'bonfire', label: 'Bonfire & Evening Atmosphere', imageUrl: '/images/bonfire-night.jpg', caption: 'Crackling mountain bonfire under deep teal twilight skies' },
    { key: 'starlightCamp', label: 'Starlight Alpine Camp Banner', imageUrl: '/images/camp-starlight.jpg', caption: 'Luxury glowing glamping tents under the Milky Way' },
    { key: 'trekRidge', label: 'Trekking Ridge Banner', imageUrl: '/images/trek-ridge.jpg', caption: 'Guided ridge hike above morning clouds' },
  ];
  for (const b of bannersSeed) {
    await prisma.siteBanner.upsert({
      where: { key: b.key },
      update: {},
      create: b,
    });
  }

  const existingVideoCount = await prisma.siteVideo.count();
  if (existingVideoCount === 0) {
    await prisma.siteVideo.createMany({
      data: [
        {
          title: 'Garhwal Himalayas From Above',
          subtitle: '4K Drone Aerial • Dhanaulti, Mussoorie & Tehri Ridges',
          description: 'Soar above emerald pine valleys, drifting golden mist, and snow-crowned peaks right across the Jaunpur–Dhanaulti Himalayan corridor.',
          tag: 'Featured Film',
          duration: '04:12',
          videoType: 'YOUTUBE',
          videoUrl: 'POJkyZboGfk',
          posterUrl: '/images/hero-himalayas.jpg',
          isFeatured: true,
          sortOrder: 1,
        },
        {
          title: 'Nag Tibba Ridge — Silent 4K Trek',
          subtitle: 'Mountain of the Serpent God • Jaunpur Trailhead',
          description: 'Walk quietly through rhododendron forests, alpine meadows, and sunrise ridge camps towering above Miriyagaon & Pantwari.',
          tag: 'Trekking Film',
          duration: '08:45',
          videoType: 'YOUTUBE',
          videoUrl: 'xs0pS6T9vm4',
          posterUrl: '/images/trek-ridge.jpg',
          isFeatured: false,
          sortOrder: 2,
        },
        {
          title: 'Winter Peaks & Golden Dawn',
          subtitle: 'Uttarakhand Alpine Expedition • 4K Experience',
          description: 'Crisp morning trails, sparkling ridgelines, and sweeping panoramas of Bandarpoonch and Swargarohini peaks.',
          tag: 'Adventure',
          duration: '06:28',
          videoType: 'YOUTUBE',
          videoUrl: 'Sa9M65FnxEY',
          posterUrl: '/images/room-pine-view.jpg',
          isFeatured: false,
          sortOrder: 3,
        },
        {
          title: 'Under Himalayan Stars & Bonfire',
          subtitle: 'Night Trek & Campfire Stories • Garhwal',
          description: 'Experience the hush of midnight under crystal-clear mountain skies, crackling woodfire warmth, and glowing ridge tents.',
          tag: 'Night Cinema',
          duration: '05:19',
          videoType: 'YOUTUBE',
          videoUrl: '3-EwL8-r6l8',
          posterUrl: '/images/camp-starlight.jpg',
          isFeatured: false,
          sortOrder: 4,
        },
      ],
    });
  }

  console.log('✅ JAUNPUR SOUL database seeded successfully!');
  console.log('   Demo Super Admin : admin@jaunpursoul.com / Admin@123');
  console.log('   Demo Receptionist: reception@jaunpursoul.com / Staff@123');
  console.log('   Demo Trek Guide  : guide@jaunpursoul.com / Staff@123');
  console.log('   Demo Housekeeping: housekeeping@jaunpursoul.com / Staff@123');
  console.log('   Demo Kitchen     : kitchen@jaunpursoul.com / Staff@123');
  console.log('   Demo Customer    : guest@jaunpursoul.com / Guest@123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
