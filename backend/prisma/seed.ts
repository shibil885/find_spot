import { PrismaClient, Role, PlaceStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding FindSpot database...\n');

  // ─────────────────────────────────────────────────────────────────────────
  // CATEGORIES & SUBCATEGORIES
  // ─────────────────────────────────────────────────────────────────────────

  const categories = [
    {
      name: 'Nature',
      slug: 'nature',
      description: 'Natural landscapes, water bodies, and scenic outdoors',
      icon: '🌊',
      color: '#22c55e',
      sortOrder: 1,
      subcategories: [
        { name: 'Waterfall', slug: 'waterfall' },
        { name: 'River', slug: 'river' },
        { name: 'Lake', slug: 'lake' },
        { name: 'Hill', slug: 'hill' },
        { name: 'Viewpoint', slug: 'viewpoint' },
        { name: 'Forest', slug: 'forest' },
        { name: 'Beach', slug: 'beach' },
        { name: 'Sunset Spot', slug: 'sunset' },
        { name: 'Sunrise Spot', slug: 'sunrise' },
      ],
    },
    {
      name: 'Food',
      slug: 'food',
      description: 'Local eateries, tea shops, and culinary experiences',
      icon: '☕',
      color: '#f59e0b',
      sortOrder: 2,
      subcategories: [
        { name: 'Tea Shop', slug: 'tea-shop' },
        { name: 'Restaurant', slug: 'restaurant' },
        { name: 'Local Food', slug: 'local-food' },
        { name: 'Scenic Food Spot', slug: 'scenic-food-spot' },
        { name: 'Budget Food', slug: 'budget-food' },
      ],
    },
    {
      name: 'Hangout',
      slug: 'hangout',
      description: 'Places to relax, meet friends, and spend time',
      icon: '👥',
      color: '#8b5cf6',
      sortOrder: 3,
      subcategories: [
        { name: 'Friends Hangout', slug: 'friends' },
        { name: 'Family Outing', slug: 'family' },
        { name: 'Peaceful Spot', slug: 'peaceful' },
        { name: 'Evening Hangout', slug: 'evening' },
        { name: 'Night Spot', slug: 'night' },
      ],
    },
    {
      name: 'Photography',
      slug: 'photography',
      description: 'Scenic spots ideal for photography',
      icon: '📸',
      color: '#ec4899',
      sortOrder: 4,
      subcategories: [
        { name: 'Landscape', slug: 'landscape' },
        { name: 'Sunset Photography', slug: 'sunset' },
        { name: 'Portrait Spot', slug: 'portrait' },
        { name: 'Scenic Route', slug: 'scenic' },
      ],
    },
  ];

  const createdCategories: Record<string, { id: string; subcategories: Record<string, string> }> =
    {};

  for (const cat of categories) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon,
        color: cat.color,
        sortOrder: cat.sortOrder,
      },
    });

    createdCategories[cat.slug] = { id: created.id, subcategories: {} };

    for (const sub of cat.subcategories) {
      const createdSub = await prisma.subcategory.upsert({
        where: { categoryId_slug: { categoryId: created.id, slug: sub.slug } },
        update: {},
        create: {
          name: sub.name,
          slug: sub.slug,
          categoryId: created.id,
        },
      });
      createdCategories[cat.slug].subcategories[sub.slug] = createdSub.id;
    }

    console.log(`  ✓ Category: ${cat.name} (${cat.subcategories.length} subcategories)`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // USERS
  // ─────────────────────────────────────────────────────────────────────────

  const adminPasswordHash = await bcrypt.hash('Admin@FindSpot2026!', 12);
  const userPasswordHash = await bcrypt.hash('Demo@FindSpot2026!', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@findspot.local' },
    update: {},
    create: {
      email: 'admin@findspot.local',
      username: 'findspot_admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });
  console.log(`  ✓ Admin user: ${adminUser.email}`);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@findspot.local' },
    update: {},
    create: {
      email: 'demo@findspot.local',
      username: 'local_explorer',
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });
  console.log(`  ✓ Demo user: ${demoUser.email}`);

  // ─────────────────────────────────────────────────────────────────────────
  // DEMO PLACES (Kozhikode region — clearly marked as DEMO data)
  // NOTE: These are approximate/illustrative coordinates only.
  // Do not treat these as verified real-world locations.
  // ─────────────────────────────────────────────────────────────────────────

  const demoPlaces = [
    {
      name: '[DEMO] Coastal Viewpoint North',
      slug: 'demo-coastal-viewpoint-north',
      description:
        '[DEMO DATA] A demonstration place entry showing a fictional coastal viewpoint near Kozhikode. ' +
        'Not a real verified location. Replace with actual community-submitted content.',
      latitude: 11.2735,
      longitude: 75.7731,
      categorySlug: 'nature',
      subcategorySlug: 'viewpoint',
      status: PlaceStatus.APPROVED,
      visitCount: 28,
      recentVisitCount: 8,
      reviewCount: 0,
      photoCount: 0,
    },
    {
      name: '[DEMO] Riverside Tea Shop',
      slug: 'demo-riverside-tea-shop',
      description:
        '[DEMO DATA] A demonstration entry for a fictional riverside tea shop. ' +
        'This is sample seed data only. Replace with real community content.',
      latitude: 11.2588,
      longitude: 75.7804,
      categorySlug: 'food',
      subcategorySlug: 'tea-shop',
      status: PlaceStatus.APPROVED,
      visitCount: 12,
      recentVisitCount: 4,
      reviewCount: 0,
      photoCount: 0,
    },
    {
      name: '[DEMO] Hilltop Sunset Spot',
      slug: 'demo-hilltop-sunset-spot',
      description:
        '[DEMO DATA] A demonstration entry for a fictional hilltop sunset viewing location. ' +
        'Seed data only — not a verified real place.',
      latitude: 11.2412,
      longitude: 75.8023,
      categorySlug: 'nature',
      subcategorySlug: 'sunset',
      status: PlaceStatus.APPROVED,
      visitCount: 45,
      recentVisitCount: 15,
      reviewCount: 0,
      photoCount: 0,
    },
    {
      name: '[DEMO] Pending Community Spot',
      slug: 'demo-pending-community-spot',
      description:
        '[DEMO DATA] A demonstration pending place to show the moderation workflow. ' +
        'This entry is in PENDING status awaiting admin review.',
      latitude: 11.265,
      longitude: 75.77,
      categorySlug: 'hangout',
      subcategorySlug: 'peaceful',
      status: PlaceStatus.PENDING,
      visitCount: 0,
      recentVisitCount: 0,
      reviewCount: 0,
      photoCount: 0,
    },
  ];

  for (const place of demoPlaces) {
    const catId = createdCategories[place.categorySlug].id;
    const subId = createdCategories[place.categorySlug].subcategories[place.subcategorySlug];

    await prisma.$executeRaw`
      INSERT INTO places (
        id, name, slug, description, status, category_id, subcategory_id,
        created_by_id, latitude, longitude,
        visit_count, recent_visit_count, review_count, photo_count,
        region, district, created_at, updated_at
      ) VALUES (
        gen_random_uuid()::text,
        ${place.name},
        ${place.slug},
        ${place.description},
        ${place.status}::"PlaceStatus",
        ${catId},
        ${subId},
        ${adminUser.id},
        ${place.latitude},
        ${place.longitude},
        ${place.visitCount},
        ${place.recentVisitCount},
        ${place.reviewCount},
        ${place.photoCount},
        'kozhikode',
        'Kozhikode',
        NOW(),
        NOW()
      )
      ON CONFLICT (slug) DO NOTHING
    `;

    console.log(`  ✓ Demo place: ${place.name} [${place.status}]`);
  }

  console.log('\n✅ Seed complete!');
  console.log('\n📋 Demo credentials:');
  console.log('   Admin  → admin@findspot.local / Admin@FindSpot2026!');
  console.log('   User   → demo@findspot.local  / Demo@FindSpot2026!');
  console.log('\n⚠️  All places are clearly marked [DEMO]. Replace with real community data.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
