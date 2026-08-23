// Bosy Affiliate - Database Seed Script
import { db } from '../src/lib/db'
import { hashPassword } from '../src/lib/auth'

async function main() {
  console.log('🌱 Seeding Bosy Affiliate database...')

  // Clear existing data
  await db.auditLog.deleteMany()
  await db.notification.deleteMany()
  await db.walletTransaction.deleteMany()
  await db.wallet.deleteMany()
  await db.shipping.deleteMany()
  await db.order.deleteMany()
  await db.offer.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.user.deleteMany()

  // 1. Create Admin user
  const admin = await db.user.create({
    data: {
      email: 'admin@bosy.com',
      passwordHash: hashPassword('admin123'),
      name: 'Bosy Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      phone: '+201000000000',
      governorate: 'Cairo',
      city: 'Nasr City',
      address: 'Bosy HQ, Abbas El Akkad St.',
    },
  })
  console.log('✓ Created admin:', admin.email)

  // 2. Create Categories
  const electronics = await db.category.create({
    data: { name: 'Electronics', description: 'Phones, gadgets, and tech accessories', active: true },
  })
  const clothes = await db.category.create({
    data: { name: 'Clothes', description: 'Fashion and apparel', active: true },
  })
  const home = await db.category.create({
    data: { name: 'Home', description: 'Home appliances and decor', active: true },
  })
  const beauty = await db.category.create({
    data: { name: 'Beauty', description: 'Skincare, perfume, and cosmetics', active: true },
  })
  const accessories = await db.category.create({
    data: { name: 'Accessories', description: 'Bags, wallets, and fashion accessories', active: true },
  })
  console.log('✓ Created 5 categories')

  // 3. Create Products
  const products = [
    {
      name: 'Premium Wireless Headphones',
      description: 'Over-ear wireless headphones with active noise cancellation, 40-hour battery life, and premium rose gold finish. Perfect for music lovers and professionals.',
      images: '["/products/headphones.png"]',
      basePrice: 1800,
      discount: 200,
      categoryId: electronics.id,
      featured: true,
    },
    {
      name: 'Smart Watch Pro',
      description: 'Modern smartwatch with leather band, health tracking, GPS, and 7-day battery life. Water resistant up to 50m.',
      images: '["/products/smartwatch.png"]',
      basePrice: 2200,
      discount: 0,
      categoryId: electronics.id,
      featured: true,
    },
    {
      name: 'Wireless Earbuds Elite',
      description: 'True wireless earbuds with charging case, noise cancellation, and crystal clear sound quality.',
      images: '["/products/earbuds.png"]',
      basePrice: 950,
      discount: 100,
      categoryId: electronics.id,
      featured: false,
    },
    {
      name: 'Leather Handbag Classic',
      description: 'Elegant tan brown leather handbag with spacious interior and premium gold-tone hardware. Handcrafted genuine leather.',
      images: '["/products/handbag.png"]',
      basePrice: 1500,
      discount: 0,
      categoryId: accessories.id,
      featured: true,
    },
    {
      name: 'Leather Wallet Premium',
      description: 'Cognac brown genuine leather wallet with RFID protection. Multiple card slots and slim design.',
      images: '["/products/wallet.png"]',
      basePrice: 450,
      discount: 50,
      categoryId: accessories.id,
      featured: false,
    },
    {
      name: 'Luxury Skincare Set',
      description: 'Complete skincare regimen set with gold-accented jars. Includes day cream, night cream, and serum.',
      images: '["/products/skincare.png"]',
      basePrice: 1200,
      discount: 0,
      categoryId: beauty.id,
      featured: true,
    },
    {
      name: 'Amber Perfume Elixir',
      description: 'Luxury perfume with warm amber notes and gold cap. Long-lasting fragrance, 100ml bottle.',
      images: '["/products/perfume.png"]',
      basePrice: 850,
      discount: 100,
      categoryId: beauty.id,
      featured: false,
    },
    {
      name: 'Espresso Coffee Machine',
      description: 'Stainless steel espresso machine with milk frother. Professional-grade brewing at home.',
      images: '["/products/coffeemaker.png"]',
      basePrice: 3500,
      discount: 500,
      categoryId: home.id,
      featured: true,
    },
    {
      name: 'Premium Cotton T-Shirt',
      description: 'Olive green premium cotton crew neck t-shirt. Soft, breathable, and durable. Available in multiple sizes.',
      images: '["/products/tshirt.png"]',
      basePrice: 250,
      discount: 0,
      categoryId: clothes.id,
      featured: false,
    },
  ]

  for (const p of products) {
    const finalPrice = p.basePrice - p.discount
    await db.product.create({
      data: {
        ...p,
        finalPrice,
        active: true,
        createdById: admin.id,
      },
    })
  }
  console.log(`✓ Created ${products.length} products`)

  // 4. Create Marketers
  const marketers = []
  const marketerData = [
    { name: 'Ahmed Hassan', email: 'ahmed@marketer.com', status: 'APPROVED', phone: '+201111111111', gov: 'Cairo', city: 'Maadi', address: 'Street 9, Maadi' },
    { name: 'Sara Mohamed', email: 'sara@marketer.com', status: 'APPROVED', phone: '+201222222222', gov: 'Giza', city: 'Dokki', address: 'Tahrir St, Dokki' },
    { name: 'Omar Khaled', email: 'omar@marketer.com', status: 'APPROVED', phone: '+201333333333', gov: 'Alexandria', city: 'Smouha', address: 'Smouha District' },
    { name: 'Mona Ali', email: 'mona@marketer.com', status: 'PENDING', phone: '+201444444444', gov: 'Cairo', city: 'Heliopolis', address: 'Al Hegaz St' },
    { name: 'Youssef Nabil', email: 'youssef@marketer.com', status: 'PENDING', phone: '+201555555555', gov: 'Giza', city: '6th October', address: 'Dream Land' },
    { name: 'Reem Adel', email: 'reem@marketer.com', status: 'REJECTED', phone: '+201666666666', gov: 'Cairo', city: 'Zamalek', address: '26th July St' },
  ]

  for (const m of marketerData) {
    const marketer = await db.user.create({
      data: {
        email: m.email,
        passwordHash: hashPassword('marketer123'),
        name: m.name,
        role: 'MARKETER',
        status: m.status,
        phone: m.phone,
        governorate: m.gov,
        city: m.city,
        address: m.address,
        wallet: { create: {} },
      },
      include: { wallet: true },
    })
    marketers.push(marketer)
  }
  console.log(`✓ Created ${marketers.length} marketers (3 approved, 2 pending, 1 rejected)`)

  // 5. Create Offers
  const headphonesProduct = await db.product.findFirst({ where: { name: 'Premium Wireless Headphones' } })
  const perfumeProduct = await db.product.findFirst({ where: { name: 'Amber Perfume Elixir' } })
  if (headphonesProduct && perfumeProduct) {
    await db.offer.create({
      data: {
        name: 'Summer Tech Sale',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        active: true,
        productId: headphonesProduct.id,
      },
    })
    await db.offer.create({
      data: {
        name: 'Beauty Flash Sale',
        discountType: 'FIXED',
        discountValue: 150,
        startDate: new Date(),
        endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        active: true,
        productId: perfumeProduct.id,
      },
    })
    console.log('✓ Created 2 offers')
  }

  // 6. Create Sample Orders for Ahmed (approved marketer)
  const ahmed = marketers[0]
  const watchProduct = await db.product.findFirst({ where: { name: 'Smart Watch Pro' } })
  const bagProduct = await db.product.findFirst({ where: { name: 'Leather Handbag Classic' } })

  if (watchProduct && bagProduct && ahmed.wallet) {
    // Order 1: Delivered product order (earnings available)
    const order1 = await db.order.create({
      data: {
        orderNumber: 'BA-10001',
        type: 'PRODUCT',
        customerName: 'Khaled Mostafa',
        customerPhone: '+201000111222',
        customerGovernorate: 'Cairo',
        customerCity: 'Nasr City',
        customerAddress: 'Abbas El Akkad, Building 25, Apartment 12',
        customerNotes: 'Call before delivery',
        productId: watchProduct.id,
        basePrice: 2200,
        sellingPrice: 2600,
        marketerProfit: 400,
        shippingFee: 60,
        customerTotal: 2660,
        depositAmount: 0,
        remainingAmount: 2660,
        orderStatus: 'DELIVERED',
        paymentMethod: 'COD',
        paymentStatus: 'PAID',
        approvedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        approvedById: admin.id,
        marketerId: ahmed.id,
        shipping: {
          create: {
            shippingCompany: 'Bosta',
            trackingNumber: 'BOS-TRK-001',
            shippingStatus: 'DELIVERED',
            shippedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
            deliveredAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          },
        },
      },
    })
    // Wallet transaction for delivered order
    await db.walletTransaction.create({
      data: {
        walletId: ahmed.wallet.id,
        type: 'EARNING',
        amount: 400,
        status: 'AVAILABLE',
        description: `Earnings from order ${order1.orderNumber}`,
        orderId: order1.id,
      },
    })
    await db.wallet.update({
      where: { id: ahmed.wallet.id },
      data: {
        totalEarnings: { increment: 400 },
        availableBalance: { increment: 400 },
      },
    })

    // Order 2: Shipped product order (earnings pending)
    const order2 = await db.order.create({
      data: {
        orderNumber: 'BA-10002',
        type: 'PRODUCT',
        customerName: 'Nour Sherif',
        customerPhone: '+201000333444',
        customerGovernorate: 'Giza',
        customerCity: 'Dokki',
        customerAddress: 'Tahrir St, Building 8, Floor 3',
        productId: bagProduct.id,
        basePrice: 1500,
        sellingPrice: 1850,
        marketerProfit: 350,
        shippingFee: 50,
        customerTotal: 1900,
        depositAmount: 500,
        remainingAmount: 1400,
        orderStatus: 'SHIPPED',
        paymentMethod: 'DEPOSIT',
        paymentStatus: 'DEPOSIT_PAID',
        approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        approvedById: admin.id,
        marketerId: ahmed.id,
        shipping: {
          create: {
            shippingCompany: 'Aramex',
            trackingNumber: 'ARX-TRK-002',
            shippingStatus: 'SHIPPED',
            shippedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          },
        },
      },
    })
    await db.walletTransaction.create({
      data: {
        walletId: ahmed.wallet.id,
        type: 'EARNING',
        amount: 350,
        status: 'PENDING',
        description: `Pending earnings from order ${order2.orderNumber}`,
        orderId: order2.id,
      },
    })
    await db.wallet.update({
      where: { id: ahmed.wallet.id },
      data: {
        totalEarnings: { increment: 350 },
        pendingEarnings: { increment: 350 },
      },
    })

    // Order 3: Pending product order
    await db.order.create({
      data: {
        orderNumber: 'BA-10003',
        type: 'PRODUCT',
        customerName: 'Mahmoud Reda',
        customerPhone: '+201000555666',
        customerGovernorate: 'Cairo',
        customerCity: 'Maadi',
        customerAddress: 'Road 9, Near Cafe',
        productId: watchProduct.id,
        basePrice: 2200,
        sellingPrice: 2700,
        marketerProfit: 500,
        shippingFee: 60,
        customerTotal: 2760,
        depositAmount: 0,
        remainingAmount: 2760,
        orderStatus: 'PENDING',
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        marketerId: ahmed.id,
      },
    })

    // Order 4: Commission order - Pending
    await db.order.create({
      data: {
        orderNumber: 'BA-10004',
        type: 'COMMISSION',
        customerName: 'Fatma El Sayed',
        customerPhone: '+201000777888',
        customerSecondaryPhone: '+201000777889',
        customerGovernorate: 'Alexandria',
        customerCity: 'Smouha',
        customerAddress: 'Smouha, Victor Emmanuel Square',
        customerNotes: 'Customer wants urgent delivery',
        requestedProduct: 'Custom Gold Necklace with engraving',
        description: '18k gold necklace with customer name engraving. Length 45cm.',
        sellingPrice: 3000,
        marketerProfit: 0,
        shippingFee: 80,
        customerTotal: 3080,
        depositAmount: 1000,
        remainingAmount: 2080,
        orderStatus: 'PENDING',
        paymentMethod: 'DEPOSIT',
        paymentStatus: 'UNPAID',
        marketerId: ahmed.id,
      },
    })

    console.log('✓ Created 4 sample orders')
  }

  // 7. Create notifications
  await db.notification.create({
    data: {
      userId: admin.id,
      title: 'New Marketer Registration',
      message: 'Mona Ali has registered and is pending approval.',
      type: 'REGISTRATION',
      relatedEntityType: 'USER',
      relatedEntityId: marketers[3].id,
    },
  })
  await db.notification.create({
    data: {
      userId: admin.id,
      title: 'New Marketer Registration',
      message: 'Youssef Nabil has registered and is pending approval.',
      type: 'REGISTRATION',
      relatedEntityType: 'USER',
      relatedEntityId: marketers[4].id,
    },
  })
  await db.notification.create({
    data: {
      userId: admin.id,
      title: 'New Commission Order',
      message: 'A new commission order BA-10004 requires your review.',
      type: 'ORDER_STATUS',
      relatedEntityType: 'ORDER',
    },
  })
  await db.notification.create({
    data: {
      userId: ahmed.id,
      title: 'Order Delivered',
      message: 'Your order BA-10001 has been delivered. Earnings of 400 EGP are now available.',
      type: 'EARNING',
    },
  })
  await db.notification.create({
    data: {
      userId: ahmed.id,
      title: 'Order Shipped',
      message: 'Your order BA-10002 has been shipped via Aramex.',
      type: 'ORDER_STATUS',
    },
  })
  await db.notification.create({
    data: {
      userId: ahmed.id,
      title: 'New Pending Order',
      message: 'Your order BA-10003 is pending admin review.',
      type: 'ORDER_STATUS',
    },
  })
  console.log('✓ Created notifications')

  // 8. Audit logs
  await db.auditLog.createMany({
    data: [
      {
        userId: admin.id,
        action: 'APPROVE_ORDER',
        entity: 'Order',
        entityId: 'BA-10001',
        newValue: 'APPROVED -> DELIVERED',
      },
      {
        userId: admin.id,
        action: 'APPROVE_ORDER',
        entity: 'Order',
        entityId: 'BA-10002',
        newValue: 'APPROVED -> SHIPPED',
      },
      {
        userId: admin.id,
        action: 'CREATE_PRODUCT',
        entity: 'Product',
        newValue: '9 products created',
      },
      {
        userId: admin.id,
        action: 'APPROVE_MARKETER',
        entity: 'User',
        entityId: marketers[0].id,
        newValue: 'PENDING -> APPROVED',
      },
    ],
  })
  console.log('✓ Created audit logs')

  console.log('\n🎉 Seed completed successfully!')
  console.log('\n📋 Login Credentials:')
  console.log('   Admin:    admin@bosy.com / admin123')
  console.log('   Marketer: ahmed@marketer.com / marketer123')
  console.log('   (pending) mona@marketer.com / marketer123')
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
