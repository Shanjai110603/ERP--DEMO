import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Cleaning existing data...');
  // Delete in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.journalLine.deleteMany();
  await prisma.journalEntry.deleteMany();
  await prisma.account.deleteMany();
  await prisma.voucher.deleteMany();
  await prisma.creditDebitNote.deleteMany();
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.rentalBatch.deleteMany();
  await prisma.challanLine.deleteMany();
  await prisma.challan.deleteMany();
  await prisma.quotationLine.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.stockLedger.deleteMany();
  await prisma.repairLog.deleteMany();
  await prisma.vendorPurchase.deleteMany();
  await prisma.equipmentKitLine.deleteMany();
  await prisma.equipmentKit.deleteMany();
  await prisma.equipmentItem.deleteMany();
  await prisma.taxGroup.deleteMany();
  await prisma.partySite.deleteMany();
  await prisma.party.deleteMany();
  await prisma.companySettings.deleteMany();

  console.log('🏢 Seeding Company Settings...');
  const company = await prisma.companySettings.create({
    data: {
      companyName: 'ERP Demo Model',
      tagline: 'Centering, Scaffolding & Construction Machinery Rentals ERP',
      address: 'SF No. 142/2A, Industrial Estate Road',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      stateCode: '33',
      gstin: '33AABCS1429B1Z5',
      pan: 'AABCS1429B',
      phone: '+91 98422 12345',
      email: 'demo@erpdemo.in',
      bankName: 'State Bank of India',
      accountNo: '30129482910',
      ifsc: 'SBIN0000898',
      upiId: 'erpdemo@sbi',
      dcPrefix: 'DC-',
      invoicePrefix: 'INV-',
      graceHours: 2,
      termsAndConditions:
        '1. Equipment must be inspected before dispatch.\n2. Damage/loss during hire will be charged at current replacement rates.\n3. Minimum hire period applies as per agreement.\n4. Hire charges continue until physical return at our yard.\n5. Jurisdiction: Pollachi courts only.',
    },
  });

  console.log('🏷️ Seeding Tax Groups...');
  const tgScaffolding = await prisma.taxGroup.create({
    data: {
      name: 'Centering & Scaffolding Rental',
      hsnSacCode: '997312',
      defaultGstRate: new Prisma.Decimal(18.0),
    },
  });

  const tgTransport = await prisma.taxGroup.create({
    data: {
      name: 'GTA Transport & Freight',
      hsnSacCode: '996511',
      defaultGstRate: new Prisma.Decimal(5.0),
    },
  });

  const tgReplacement = await prisma.taxGroup.create({
    data: {
      name: 'Replacement Sale & Shortage',
      hsnSacCode: '730840',
      defaultGstRate: new Prisma.Decimal(18.0),
    },
  });

  const tgExempt = await prisma.taxGroup.create({
    data: {
      name: 'Exempt / Labor & Hamali',
      hsnSacCode: '998719',
      defaultGstRate: new Prisma.Decimal(0.0),
    },
  });

  console.log('⚙️ Seeding 15 Equipment Items...');
  const equipmentSpecs = [
    {
      sku: 'SPAN-ADJ-01',
      name: 'Adjustable Telescopic Spans (2.5m - 4.0m)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 800,
      yardAvailable: 520,
      outOnRent: 240,
      underRepair: 30,
      lostScrapped: 10,
      lowStockThreshold: 100,
      dailyRate: 3.5,
      weeklyRate: 22.0,
      monthlyRate: 75.0,
      minRentalDays: 15,
      replacementCost: 1200.0,
      defaultRepairFee: 150.0,
    },
    {
      sku: 'JACK-ADJ-01',
      name: 'Adjustable M.S. Jackies / Props (2m - 3.5m)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 1500,
      yardAvailable: 850,
      outOnRent: 580,
      underRepair: 50,
      lostScrapped: 20,
      lowStockThreshold: 200,
      dailyRate: 2.5,
      weeklyRate: 16.0,
      monthlyRate: 55.0,
      minRentalDays: 15,
      replacementCost: 850.0,
      defaultRepairFee: 120.0,
    },
    {
      sku: 'SHT-3X2-01',
      name: 'Centering Steel Plates (3ft x 2ft - 14 Gauge)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 2000,
      yardAvailable: 1100,
      outOnRent: 820,
      underRepair: 60,
      lostScrapped: 20,
      lowStockThreshold: 250,
      dailyRate: 1.5,
      weeklyRate: 10.0,
      monthlyRate: 35.0,
      minRentalDays: 15,
      replacementCost: 550.0,
      defaultRepairFee: 80.0,
    },
    {
      sku: 'SHT-3X1.5-01',
      name: 'Centering Steel Plates (3ft x 1.5ft)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 1200,
      yardAvailable: 700,
      outOnRent: 460,
      underRepair: 30,
      lostScrapped: 10,
      lowStockThreshold: 150,
      dailyRate: 1.25,
      weeklyRate: 8.0,
      monthlyRate: 28.0,
      minRentalDays: 15,
      replacementCost: 450.0,
      defaultRepairFee: 70.0,
    },
    {
      sku: 'CUP-VERT-3M',
      name: 'Cuplock System Verticals (3.0m Standard)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 600,
      yardAvailable: 320,
      outOnRent: 250,
      underRepair: 20,
      lostScrapped: 10,
      lowStockThreshold: 80,
      dailyRate: 4.0,
      weeklyRate: 26.0,
      monthlyRate: 90.0,
      minRentalDays: 30,
      replacementCost: 1400.0,
      defaultRepairFee: 180.0,
    },
    {
      sku: 'CUP-LEDG-1.5M',
      name: 'Cuplock System Ledgers (1.5m Standard)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 900,
      yardAvailable: 480,
      outOnRent: 390,
      underRepair: 20,
      lostScrapped: 10,
      lowStockThreshold: 100,
      dailyRate: 2.25,
      weeklyRate: 15.0,
      monthlyRate: 50.0,
      minRentalDays: 30,
      replacementCost: 750.0,
      defaultRepairFee: 90.0,
    },
    {
      sku: 'COL-BOX-2X2',
      name: 'Heavy Duty Column Box Shuttering (2ft x 2ft)',
      unit: 'Sets',
      trackingMode: 'BULK',
      totalOwned: 80,
      yardAvailable: 45,
      outOnRent: 30,
      underRepair: 5,
      lostScrapped: 0,
      lowStockThreshold: 15,
      dailyRate: 25.0,
      weeklyRate: 160.0,
      monthlyRate: 550.0,
      minRentalDays: 7,
      replacementCost: 4500.0,
      defaultRepairFee: 400.0,
    },
    {
      sku: 'JACK-BASE-U',
      name: 'M.S. Base & Universal U-Head Jacks (350mm)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 1000,
      yardAvailable: 620,
      outOnRent: 350,
      underRepair: 20,
      lostScrapped: 10,
      lowStockThreshold: 150,
      dailyRate: 1.5,
      weeklyRate: 9.5,
      monthlyRate: 32.0,
      minRentalDays: 15,
      replacementCost: 380.0,
      defaultRepairFee: 50.0,
    },
    {
      sku: 'PLANK-STL-01',
      name: 'Perforated Non-Slip Steel Walkways (Planks - 2.5m)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 350,
      yardAvailable: 190,
      outOnRent: 140,
      underRepair: 15,
      lostScrapped: 5,
      lowStockThreshold: 50,
      dailyRate: 5.0,
      weeklyRate: 32.0,
      monthlyRate: 110.0,
      minRentalDays: 15,
      replacementCost: 1600.0,
      defaultRepairFee: 150.0,
    },
    {
      sku: 'MIX-1BAG-01',
      name: 'Concrete Mixer (1-Bag / 10/7 CFT with Kirloskar Engine)',
      unit: 'Nos',
      trackingMode: 'SERIALIZED',
      serialNumbersJson: JSON.stringify(['MIX-2024-001', 'MIX-2024-002', 'MIX-2025-003', 'MIX-2025-004', 'MIX-2025-005', 'MIX-2026-006', 'MIX-2026-007', 'MIX-2026-008']),
      totalOwned: 8,
      yardAvailable: 4,
      outOnRent: 3,
      underRepair: 1,
      lostScrapped: 0,
      lowStockThreshold: 2,
      dailyRate: 350.0,
      weeklyRate: 2200.0,
      monthlyRate: 7500.0,
      minRentalDays: 3,
      replacementCost: 85000.0,
      defaultRepairFee: 2500.0,
    },
    {
      sku: 'VIB-NDL-01',
      name: 'High-Frequency Needle Vibrator (2 HP Petrol/Electric)',
      unit: 'Nos',
      trackingMode: 'SERIALIZED',
      serialNumbersJson: JSON.stringify(['VIB-01', 'VIB-02', 'VIB-03', 'VIB-04', 'VIB-05', 'VIB-06', 'VIB-07', 'VIB-08', 'VIB-09', 'VIB-10', 'VIB-11', 'VIB-12', 'VIB-13', 'VIB-14', 'VIB-15']),
      totalOwned: 15,
      yardAvailable: 8,
      outOnRent: 6,
      underRepair: 1,
      lostScrapped: 0,
      lowStockThreshold: 3,
      dailyRate: 120.0,
      weeklyRate: 750.0,
      monthlyRate: 2500.0,
      minRentalDays: 3,
      replacementCost: 18000.0,
      defaultRepairFee: 800.0,
    },
    {
      sku: 'RAM-ERTH-01',
      name: 'Earth Compactor / Plate Rammer (5 HP Honda GX)',
      unit: 'Nos',
      trackingMode: 'SERIALIZED',
      serialNumbersJson: JSON.stringify(['RAM-101', 'RAM-102', 'RAM-103', 'RAM-104', 'RAM-105', 'RAM-106']),
      totalOwned: 6,
      yardAvailable: 3,
      outOnRent: 2,
      underRepair: 1,
      lostScrapped: 0,
      lowStockThreshold: 2,
      dailyRate: 400.0,
      weeklyRate: 2500.0,
      monthlyRate: 8500.0,
      minRentalDays: 2,
      replacementCost: 95000.0,
      defaultRepairFee: 3000.0,
    },
    {
      sku: 'BEAM-BOT-10F',
      name: 'Beam Bottom Channels (10ft MS Pressed)',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 400,
      yardAvailable: 210,
      outOnRent: 170,
      underRepair: 15,
      lostScrapped: 5,
      lowStockThreshold: 50,
      dailyRate: 4.5,
      weeklyRate: 28.0,
      monthlyRate: 100.0,
      minRentalDays: 15,
      replacementCost: 1500.0,
      defaultRepairFee: 160.0,
    },
    {
      sku: 'CLMP-SWIV-01',
      name: 'Heavy Duty Forged Swivel & Fixed Couplers',
      unit: 'Nos',
      trackingMode: 'BULK',
      totalOwned: 3000,
      yardAvailable: 1800,
      outOnRent: 1100,
      underRepair: 70,
      lostScrapped: 30,
      lowStockThreshold: 400,
      dailyRate: 0.5,
      weeklyRate: 3.5,
      monthlyRate: 12.0,
      minRentalDays: 30,
      replacementCost: 120.0,
      defaultRepairFee: 25.0,
    },
    {
      sku: 'BAR-BEND-01',
      name: 'Semi-Automatic Bar Bending Machine (up to 32mm)',
      unit: 'Nos',
      trackingMode: 'SERIALIZED',
      serialNumbersJson: JSON.stringify(['BBM-01', 'BBM-02', 'BBM-03', 'BBM-04']),
      totalOwned: 4,
      yardAvailable: 2,
      outOnRent: 2,
      underRepair: 0,
      lostScrapped: 0,
      lowStockThreshold: 1,
      dailyRate: 500.0,
      weeklyRate: 3200.0,
      monthlyRate: 11000.0,
      minRentalDays: 7,
      replacementCost: 140000.0,
      defaultRepairFee: 4500.0,
    },
  ];

  const itemsMap: Record<string, string> = {};

  for (const spec of equipmentSpecs) {
    const item = await prisma.equipmentItem.create({
      data: {
        sku: spec.sku,
        name: spec.name,
        unit: spec.unit,
        trackingMode: spec.trackingMode,
        serialNumbersJson: spec.serialNumbersJson || null,
        totalOwned: spec.totalOwned,
        yardAvailable: spec.yardAvailable,
        outOnRent: spec.outOnRent,
        underRepair: spec.underRepair,
        lostScrapped: spec.lostScrapped,
        lowStockThreshold: spec.lowStockThreshold,
        dailyRate: new Prisma.Decimal(spec.dailyRate),
        weeklyRate: new Prisma.Decimal(spec.weeklyRate),
        monthlyRate: new Prisma.Decimal(spec.monthlyRate),
        minRentalDays: spec.minRentalDays,
        replacementCost: new Prisma.Decimal(spec.replacementCost),
        defaultRepairFee: new Prisma.Decimal(spec.defaultRepairFee),
        taxGroupId: tgScaffolding.id,
      },
    });
    itemsMap[spec.sku] = item.id;

    // Seed opening stock ledger
    await prisma.stockLedger.create({
      data: {
        itemId: item.id,
        movementType: 'OPENING',
        deltaQty: spec.totalOwned,
        yardBalanceAfter: spec.yardAvailable,
        referenceNo: 'INIT-2026',
        notes: `Opening inventory balance for FY 2026-27 (${spec.name})`,
      },
    });
  }

  console.log('📦 Seeding 2 Pre-built Equipment Kits...');
  const kit1 = await prisma.equipmentKit.create({
    data: {
      name: '1000 Sq.Ft Slab Centering Kit',
      description: 'Standard package for 1000 sq ft RCC slab shuttering and propping',
      lines: {
        create: [
          { itemId: itemsMap['SHT-3X2-01']!, defaultQty: 180 },
          { itemId: itemsMap['SPAN-ADJ-01']!, defaultQty: 40 },
          { itemId: itemsMap['JACK-ADJ-01']!, defaultQty: 90 },
          { itemId: itemsMap['JACK-BASE-U']!, defaultQty: 90 },
        ],
      },
    },
  });

  const kit2 = await prisma.equipmentKit.create({
    data: {
      name: 'Heavy Duty Column Shuttering Kit',
      description: 'Complete shuttering kit for four 2x2 ft columns up to 10ft height',
      lines: {
        create: [
          { itemId: itemsMap['COL-BOX-2X2']!, defaultQty: 8 },
          { itemId: itemsMap['CLMP-SWIV-01']!, defaultQty: 32 },
          { itemId: itemsMap['JACK-ADJ-01']!, defaultQty: 16 },
        ],
      },
    },
  });

  console.log('👥 Seeding 4 Contractors (Parties) & Sites...');
  // Party 1: Kovai Infra (Coimbatore, TN)
  const p1 = await prisma.party.create({
    data: {
      name: 'Kovai Infra Projects Pvt Ltd',
      contactPerson: 'Er. R. Sundaralingam',
      phone: '+91 94433 88120',
      whatsapp: '+91 94433 88120',
      gstin: '33AAACK8921F1ZM',
      stateCode: '33',
      address: 'Plot 45, Gandhipuram 4th Street, Coimbatore, TN - 641012',
      creditLimit: new Prisma.Decimal(500000.0),
      cautionDepositBalance: new Prisma.Decimal(75000.0),
      sites: {
        create: [
          {
            siteName: 'Race Course Commercial Tower',
            address: 'Old No. 12, Race Course Road, Coimbatore',
            stateCode: '33',
            siteEngineerName: 'V. Murugan (Site Engr)',
            siteEngineerPhone: '+91 97890 11223',
          },
          {
            siteName: 'Saravanampatti IT Park Phase-2',
            address: 'SF 88, Sathy Main Road, Saravanampatti, Coimbatore',
            stateCode: '33',
            siteEngineerName: 'K. Balaji (Project Mgr)',
            siteEngineerPhone: '+91 97890 44556',
          },
        ],
      },
    },
    include: { sites: true },
  });

  // Party 2: Marutham Builders (Pollachi, TN)
  const p2 = await prisma.party.create({
    data: {
      name: 'Marutham Builders & Promoters',
      contactPerson: 'Mr. P. Velusamy',
      phone: '+91 98428 55667',
      whatsapp: '+91 98428 55667',
      gstin: '33BBFPM4412K1Z8',
      stateCode: '33',
      address: '22, Palakkad Road, Near CTC Corner, Pollachi, TN - 642001',
      creditLimit: new Prisma.Decimal(300000.0),
      cautionDepositBalance: new Prisma.Decimal(40000.0),
      sites: {
        create: [
          {
            siteName: 'Udumalai Road Luxury Villas',
            address: 'Opp. Nachimuthu Polytechnic, Pollachi',
            stateCode: '33',
            siteEngineerName: 'S. Rajesh',
            siteEngineerPhone: '+91 99441 22334',
          },
          {
            siteName: 'Meenkarai Residential Enclave',
            address: 'Meenkarai Road, Zamin Uthukuli, Pollachi',
            stateCode: '33',
            siteEngineerName: 'M. Anand',
            siteEngineerPhone: '+91 99441 55667',
          },
        ],
      },
    },
    include: { sites: true },
  });

  // Party 3: Kongu Structural Contractors (Udumalpet, TN)
  const p3 = await prisma.party.create({
    data: {
      name: 'Kongu Structural Contractors',
      contactPerson: 'Er. C. Natarajan',
      phone: '+91 94421 99880',
      whatsapp: '+91 94421 99880',
      gstin: '33CCAKK3329D1Z3',
      stateCode: '33',
      address: '14A, Dhali Road, Udumalpet, Tirupur Dist, TN - 642126',
      creditLimit: new Prisma.Decimal(250000.0),
      cautionDepositBalance: new Prisma.Decimal(30000.0),
      sites: {
        create: [
          {
            siteName: 'Kaniyur Industrial Warehouse',
            address: 'Kaniyur Industrial Estate, Udumalpet',
            stateCode: '33',
            siteEngineerName: 'T. Karthik',
            siteEngineerPhone: '+91 98421 66778',
          },
          {
            siteName: 'Dharapuram Highway Flyover',
            address: 'Dharapuram Bypass Junction, Udumalpet',
            stateCode: '33',
            siteEngineerName: 'N. Senthil',
            siteEngineerPhone: '+91 98421 33445',
          },
        ],
      },
    },
    include: { sites: true },
  });

  // Party 4: Malabar Highrise Infra LLP (Palakkad, Kerala - Inter-State 32)
  const p4 = await prisma.party.create({
    data: {
      name: 'Malabar Highrise Infra LLP',
      contactPerson: 'Er. Mathew Varghese',
      phone: '+91 98470 33211',
      whatsapp: '+91 98470 33211',
      gstin: '32AALFM9921B1ZU',
      stateCode: '32', // Inter-state!
      address: 'Door 18/422, TB Road, Near Victoria College, Palakkad, KL - 678001',
      creditLimit: new Prisma.Decimal(600000.0),
      cautionDepositBalance: new Prisma.Decimal(90000.0),
      sites: {
        create: [
          {
            siteName: 'Kanjikode Logistics Hub',
            address: 'WISE Park, Kanjikode Industrial Area, Palakkad',
            stateCode: '32',
            siteEngineerName: 'Pradeep Kumar',
            siteEngineerPhone: '+91 94471 88990',
          },
          {
            siteName: 'Palakkad Town Plaza Mall',
            address: 'English Church Road, Palakkad City',
            stateCode: '32',
            siteEngineerName: 'Sanjay Nair',
            siteEngineerPhone: '+91 94471 22334',
          },
        ],
      },
    },
    include: { sites: true },
  });

  console.log('📚 Seeding Standard Chart of Accounts (Double-Entry)...');
  const accountsData = [
    // Assets (1000)
    { code: '1010', name: 'Cash in Hand (Yard Petty Cash)', type: 'ASSET', description: 'Liquid cash in yard office' },
    { code: '1020', name: 'State Bank of India Current A/c', type: 'ASSET', description: 'Primary business operating bank account' },
    { code: '1030', name: 'Accounts Receivable (Trade Debtors)', type: 'ASSET', description: 'Outstanding hire charges due from contractors' },
    { code: '1050', name: 'Equipment & Scaffolding Fixed Assets', type: 'ASSET', description: 'Capital value of scaffolding and machinery fleet' },
    { code: '1061', name: 'Input CGST Ledger', type: 'ASSET', description: 'Central tax input credit from purchases' },
    { code: '1062', name: 'Input SGST Ledger', type: 'ASSET', description: 'State tax input credit from purchases' },
    { code: '1063', name: 'Input IGST Ledger', type: 'ASSET', description: 'Integrated tax input credit' },
    // Liabilities (2000)
    { code: '2010', name: 'Accounts Payable (Trade Creditors)', type: 'LIABILITY', description: 'Payable to steel vendors and machinery suppliers' },
    { code: '2020', name: 'Customer Caution Deposits (Security)', type: 'LIABILITY', description: 'Security deposits held against rental equipment' },
    { code: '2031', name: 'Output CGST Liability', type: 'LIABILITY', description: 'Central tax collected on hire bills' },
    { code: '2032', name: 'Output SGST Liability', type: 'LIABILITY', description: 'State tax collected on hire bills' },
    { code: '2033', name: 'Output IGST Liability', type: 'LIABILITY', description: 'Integrated tax collected on inter-state hire bills' },
    // Equity (3000)
    { code: '3010', name: "Owner's Capital Account", type: 'EQUITY', description: 'Initial owner investment in yard fleet' },
    { code: '3020', name: 'Retained Earnings', type: 'EQUITY', description: 'Accumulated profits retained in the enterprise' },
    // Income (4000)
    { code: '4010', name: 'Rental Income - Centering & Scaffolding', type: 'INCOME', description: 'Monthly/daily equipment hire charges' },
    { code: '4020', name: 'Transport & Freight Income', type: 'INCOME', description: 'Delivery & collection charges billed to party' },
    { code: '4030', name: 'Damage & Shortage Compensation Income', type: 'INCOME', description: 'Recovery for bent/cut items and lost units' },
    { code: '4040', name: 'Scrap & Unusable Asset Sales', type: 'INCOME', description: 'Proceeds from selling unrepairable scrap steel' },
    // Expenses (5000)
    { code: '5010', name: 'Yard Maintenance & Welding Expense', type: 'EXPENSE', description: 'Straightening, welding rods, painting, repairs' },
    { code: '5020', name: 'Vehicle Freight & GTA Hire Charges', type: 'EXPENSE', description: 'Paid to lorry/tempo drivers' },
    { code: '5030', name: 'Hamali & Loading/Unloading Labor', type: 'EXPENSE', description: 'Daily wages for yard loading staff' },
    { code: '5040', name: 'Yard Rent & Utilities', type: 'EXPENSE', description: 'Land lease and electricity bills' },
    { code: '5050', name: 'Machinery Fuel & Consumables', type: 'EXPENSE', description: 'Diesel for mixers, engine oil, grease' },
  ];

  const acctMap: Record<string, string> = {};
  for (const acct of accountsData) {
    const created = await prisma.account.create({
      data: acct,
    });
    acctMap[acct.code] = created.id;
  }

  console.log('📋 Seeding Outward Challans, Rental Batches & Active Sites...');
  // Challan 1: Outward to Kovai Infra (Race Course)
  const dc1 = await prisma.challan.create({
    data: {
      dcNumber: 'DC-2026-0089',
      type: 'OUTWARD',
      partyId: p1.id,
      toSiteId: p1.sites[0]!.id,
      challanDate: new Date('2026-06-10T10:30:00Z'),
      vehicleNo: 'TN 38 BX 4490 (Tata 407)',
      driverName: 'S. Ramasamy',
      driverPhone: '+91 98421 11222',
      transportFee: new Prisma.Decimal(2500.0),
      hamaliFee: new Prisma.Decimal(1200.0),
      notes: 'Dispatched 1000 sq.ft slab set with Jackies and Spans',
      lines: {
        create: [
          { itemId: itemsMap['SPAN-ADJ-01']!, qtyGood: 120, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['JACK-ADJ-01']!, qtyGood: 250, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['SHT-3X2-01']!, qtyGood: 400, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['JACK-BASE-U']!, qtyGood: 150, qtyDamaged: 0, qtyLost: 0 },
        ],
      },
    },
  });

  // Create RentalBatches for DC1
  const b1 = await prisma.rentalBatch.create({
    data: {
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      itemId: itemsMap['SPAN-ADJ-01']!,
      sourceChallanId: dc1.id,
      initialQty: 120,
      openQty: 120,
      startDate: new Date('2026-06-10T10:30:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(3.5),
      minRentalDays: 15,
      status: 'ACTIVE',
    },
  });

  const b2 = await prisma.rentalBatch.create({
    data: {
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      itemId: itemsMap['JACK-ADJ-01']!,
      sourceChallanId: dc1.id,
      initialQty: 250,
      openQty: 250,
      startDate: new Date('2026-06-10T10:30:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(2.5),
      minRentalDays: 15,
      status: 'ACTIVE',
    },
  });

  const b3 = await prisma.rentalBatch.create({
    data: {
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      itemId: itemsMap['SHT-3X2-01']!,
      sourceChallanId: dc1.id,
      initialQty: 400,
      openQty: 400,
      startDate: new Date('2026-06-10T10:30:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(1.5),
      minRentalDays: 15,
      status: 'ACTIVE',
    },
  });

  // Challan 2: Outward to Marutham Builders (Udumalai Road)
  const dc2 = await prisma.challan.create({
    data: {
      dcNumber: 'DC-2026-0112',
      type: 'OUTWARD',
      partyId: p2.id,
      toSiteId: p2.sites[0]!.id,
      challanDate: new Date('2026-07-05T09:00:00Z'),
      vehicleNo: 'TN 41 AT 8820 (Eicher 14ft)',
      driverName: 'K. Muthusamy',
      driverPhone: '+91 98423 33444',
      transportFee: new Prisma.Decimal(1800.0),
      hamaliFee: new Prisma.Decimal(800.0),
      lines: {
        create: [
          { itemId: itemsMap['CUP-VERT-3M']!, qtyGood: 150, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['CUP-LEDG-1.5M']!, qtyGood: 220, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['MIX-1BAG-01']!, qtyGood: 1, qtyDamaged: 0, qtyLost: 0 },
        ],
      },
    },
  });

  await prisma.rentalBatch.create({
    data: {
      partyId: p2.id,
      siteId: p2.sites[0]!.id,
      itemId: itemsMap['CUP-VERT-3M']!,
      sourceChallanId: dc2.id,
      initialQty: 150,
      openQty: 150,
      startDate: new Date('2026-07-05T09:00:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(4.0),
      minRentalDays: 30,
      status: 'ACTIVE',
    },
  });

  await prisma.rentalBatch.create({
    data: {
      partyId: p2.id,
      siteId: p2.sites[0]!.id,
      itemId: itemsMap['MIX-1BAG-01']!,
      sourceChallanId: dc2.id,
      initialQty: 1,
      openQty: 1,
      startDate: new Date('2026-07-05T09:00:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(350.0),
      minRentalDays: 3,
      status: 'ACTIVE',
    },
  });

  // Challan 3: Inward Return from Kovai Infra (Partial Return with damage and shortage!)
  const dcReturn = await prisma.challan.create({
    data: {
      dcNumber: 'DC-2026-0158',
      type: 'INWARD',
      partyId: p1.id,
      fromSiteId: p1.sites[0]!.id,
      challanDate: new Date('2026-08-20T16:00:00Z'),
      vehicleNo: 'TN 38 BX 4490',
      driverName: 'S. Ramasamy',
      transportFee: new Prisma.Decimal(0.0),
      notes: 'Partial return of 3x2 plates: 300 returned (270 Good, 20 Damaged/bent, 10 Lost)',
      lines: {
        create: [
          {
            itemId: itemsMap['SHT-3X2-01']!,
            qtyGood: 270,
            qtyDamaged: 20,
            qtyLost: 10,
            appliedRepairFee: new Prisma.Decimal(1600.0), // 20 * 80
            appliedShortageFee: new Prisma.Decimal(5500.0), // 10 * 550
          },
        ],
      },
    },
  });

  // Stock ledger entries for return
  await prisma.stockLedger.create({
    data: {
      itemId: itemsMap['SHT-3X2-01']!,
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      movementType: 'INWARD_GOOD',
      deltaQty: 270,
      yardBalanceAfter: 1100,
      referenceNo: dcReturn.dcNumber,
      notes: 'Returned in good reusable condition',
    },
  });

  await prisma.stockLedger.create({
    data: {
      itemId: itemsMap['SHT-3X2-01']!,
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      movementType: 'INWARD_DAMAGED',
      deltaQty: 20,
      yardBalanceAfter: 1100,
      referenceNo: dcReturn.dcNumber,
      notes: 'Edges bent - sent to welding bay for straightening',
    },
  });

  await prisma.stockLedger.create({
    data: {
      itemId: itemsMap['SHT-3X2-01']!,
      partyId: p1.id,
      siteId: p1.sites[0]!.id,
      movementType: 'INWARD_LOST',
      deltaQty: -10,
      yardBalanceAfter: 1100,
      referenceNo: dcReturn.dcNumber,
      notes: 'Contractor reported 10 plates embedded in concrete / lost on site',
    },
  });

  // Challan 4: Outward to Malabar Highrise (Kerala - Inter-State)
  const dcKerala = await prisma.challan.create({
    data: {
      dcNumber: 'DC-2026-0195',
      type: 'OUTWARD',
      partyId: p4.id,
      toSiteId: p4.sites[0]!.id,
      challanDate: new Date('2026-09-01T11:00:00Z'),
      vehicleNo: 'KL 09 AQ 7712 (10-Wheel Taurus)',
      driverName: 'K. Jayan',
      driverPhone: '+91 98471 00998',
      transportFee: new Prisma.Decimal(8500.0),
      hamaliFee: new Prisma.Decimal(3500.0),
      notes: 'Inter-state dispatch to Palakkad logistics hub with E-Way Bill',
      lines: {
        create: [
          { itemId: itemsMap['BAR-BEND-01']!, qtyGood: 1, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['COL-BOX-2X2']!, qtyGood: 20, qtyDamaged: 0, qtyLost: 0 },
          { itemId: itemsMap['PLANK-STL-01']!, qtyGood: 100, qtyDamaged: 0, qtyLost: 0 },
        ],
      },
    },
  });

  await prisma.rentalBatch.create({
    data: {
      partyId: p4.id,
      siteId: p4.sites[0]!.id,
      itemId: itemsMap['BAR-BEND-01']!,
      sourceChallanId: dcKerala.id,
      initialQty: 1,
      openQty: 1,
      startDate: new Date('2026-09-01T11:00:00Z'),
      lastBilledDate: new Date('2026-10-31T23:59:59Z'),
      agreedDailyRate: new Prisma.Decimal(500.0),
      minRentalDays: 7,
      status: 'ACTIVE',
    },
  });

  console.log('📈 Seeding 6 Months of Historical GST Invoices & Cash-Flow...');
  // We generate invoices for June, July, August, September, October, and early November 2026
  const monthlyInvoices = [
    {
      month: 'June 2026',
      party: p1,
      site: p1.sites[0]!,
      from: new Date('2026-06-01T00:00:00Z'),
      to: new Date('2026-06-30T23:59:59Z'),
      invNo: 'INV-2026-0034',
      subtotal: 58500.0,
      taxable: 58500.0,
      cgst: 5265.0,
      sgst: 5265.0,
      igst: 0.0,
      total: 69030.0,
      paid: 69030.0,
      status: 'PAID',
      interState: false,
    },
    {
      month: 'July 2026',
      party: p2,
      site: p2.sites[0]!,
      from: new Date('2026-07-01T00:00:00Z'),
      to: new Date('2026-07-31T23:59:59Z'),
      invNo: 'INV-2026-0052',
      subtotal: 72000.0,
      taxable: 72000.0,
      cgst: 6480.0,
      sgst: 6480.0,
      igst: 0.0,
      total: 84960.0,
      paid: 84960.0,
      status: 'PAID',
      interState: false,
    },
    {
      month: 'August 2026',
      party: p1,
      site: p1.sites[0]!,
      from: new Date('2026-08-01T00:00:00Z'),
      to: new Date('2026-08-31T23:59:59Z'),
      invNo: 'INV-2026-0078',
      subtotal: 94500.0,
      taxable: 94500.0,
      cgst: 8505.0,
      sgst: 8505.0,
      igst: 0.0,
      total: 111510.0,
      paid: 111510.0,
      status: 'PAID',
      interState: false,
    },
    {
      month: 'September 2026 (Inter-State KL)',
      party: p4,
      site: p4.sites[0]!,
      from: new Date('2026-09-01T00:00:00Z'),
      to: new Date('2026-09-30T23:59:59Z'),
      invNo: 'INV-2026-0098',
      subtotal: 118000.0,
      taxable: 118000.0,
      cgst: 0.0,
      sgst: 0.0,
      igst: 21240.0, // 18% IGST on Inter-state
      total: 139240.0,
      paid: 100000.0,
      status: 'PARTIAL',
      interState: true,
    },
    {
      month: 'October 2026',
      party: p3,
      site: p3.sites[0]!,
      from: new Date('2026-10-01T00:00:00Z'),
      to: new Date('2026-10-31T23:59:59Z'),
      invNo: 'INV-2026-0125',
      subtotal: 86400.0,
      taxable: 86400.0,
      cgst: 7776.0,
      sgst: 7776.0,
      igst: 0.0,
      total: 101952.0,
      paid: 50000.0,
      status: 'PARTIAL',
      interState: false,
    },
    {
      month: 'November 2026 (Current Active)',
      party: p1,
      site: p1.sites[1]!,
      from: new Date('2026-11-01T00:00:00Z'),
      to: new Date('2026-11-13T23:59:59Z'),
      invNo: 'INV-2026-0142',
      subtotal: 42000.0,
      taxable: 42000.0,
      cgst: 3780.0,
      sgst: 3780.0,
      igst: 0.0,
      total: 49560.0,
      paid: 0.0,
      status: 'UNPAID',
      interState: false,
    },
  ];

  for (const invData of monthlyInvoices) {
    const inv = await prisma.invoice.create({
      data: {
        invoiceNo: invData.invNo,
        docType: 'TAX_INVOICE',
        taxMode: 'EXCLUSIVE',
        partyId: invData.party.id,
        siteId: invData.site.id,
        billingFrom: invData.from,
        billingTo: invData.to,
        isInterState: invData.interState,
        subtotal: new Prisma.Decimal(invData.subtotal),
        totalCgst: new Prisma.Decimal(invData.cgst),
        totalSgst: new Prisma.Decimal(invData.sgst),
        totalIgst: new Prisma.Decimal(invData.igst),
        roundOff: new Prisma.Decimal(0.0),
        grandTotal: new Prisma.Decimal(invData.total),
        paidAmount: new Prisma.Decimal(invData.paid),
        status: invData.status,
        createdAt: invData.to,
        lines: {
          create: [
            {
              section: 'RENTAL',
              description: `Monthly Centering & Equipment Hire Charges (${invData.month})`,
              hsnSacCode: '997312',
              qty: new Prisma.Decimal(1),
              days: 30,
              rate: new Prisma.Decimal(invData.subtotal),
              taxableAmount: new Prisma.Decimal(invData.subtotal),
              appliedGstPct: new Prisma.Decimal(18.0),
              cgstAmount: new Prisma.Decimal(invData.cgst),
              sgstAmount: new Prisma.Decimal(invData.sgst),
              igstAmount: new Prisma.Decimal(invData.igst),
              lineTotal: new Prisma.Decimal(invData.total),
            },
          ],
        },
      },
    });

    // Journal Entry for Invoice: Dr. AR, Cr. Income, Cr. Output GST
    const jEntryNo = `JV-INV-${inv.invoiceNo}`;
    const jEntry = await prisma.journalEntry.create({
      data: {
        entryNumber: jEntryNo,
        date: invData.to,
        narration: `Tax Invoice ${inv.invoiceNo} billed to ${invData.party.name}`,
        referenceType: 'INVOICE',
        referenceId: inv.id,
        totalDebit: new Prisma.Decimal(invData.total),
        totalCredit: new Prisma.Decimal(invData.total),
      },
    });

    // Dr. Accounts Receivable
    await prisma.journalLine.create({
      data: {
        journalEntryId: jEntry.id,
        accountId: acctMap['1030']!, // AR
        debit: new Prisma.Decimal(invData.total),
        credit: new Prisma.Decimal(0),
        partyId: invData.party.id,
      },
    });

    // Cr. Rental Income
    await prisma.journalLine.create({
      data: {
        journalEntryId: jEntry.id,
        accountId: acctMap['4010']!, // Rental Income
        debit: new Prisma.Decimal(0),
        credit: new Prisma.Decimal(invData.subtotal),
      },
    });

    if (invData.interState) {
      // Cr. Output IGST
      await prisma.journalLine.create({
        data: {
          journalEntryId: jEntry.id,
          accountId: acctMap['2033']!, // Output IGST
          debit: new Prisma.Decimal(0),
          credit: new Prisma.Decimal(invData.igst),
        },
      });
    } else {
      // Cr. Output CGST + SGST
      await prisma.journalLine.create({
        data: {
          journalEntryId: jEntry.id,
          accountId: acctMap['2031']!, // Output CGST
          debit: new Prisma.Decimal(0),
          credit: new Prisma.Decimal(invData.cgst),
        },
      });
      await prisma.journalLine.create({
        data: {
          journalEntryId: jEntry.id,
          accountId: acctMap['2032']!, // Output SGST
          debit: new Prisma.Decimal(0),
          credit: new Prisma.Decimal(invData.sgst),
        },
      });
    }

    // If paid, create Receipt Voucher and Journal Entry
    if (invData.paid > 0) {
      const vNo = `RCT-${inv.invoiceNo.replace('INV-', '')}`;
      await prisma.voucher.create({
        data: {
          voucherNo: vNo,
          voucherType: 'RECEIPT',
          paymentMode: invData.paid > 80000 ? 'NEFT_RTGS' : 'UPI',
          partyId: invData.party.id,
          invoiceId: inv.id,
          amount: new Prisma.Decimal(invData.paid),
          date: new Date(invData.to.getTime() + 5 * 24 * 3600 * 1000), // Paid 5 days later
          referenceNo: `UTR-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          notes: `Payment received against ${inv.invoiceNo}`,
        },
      });

      const rctEntry = await prisma.journalEntry.create({
        data: {
          entryNumber: `JV-${vNo}`,
          date: new Date(invData.to.getTime() + 5 * 24 * 3600 * 1000),
          narration: `Payment received from ${invData.party.name} for ${inv.invoiceNo}`,
          referenceType: 'VOUCHER',
          referenceId: vNo,
          totalDebit: new Prisma.Decimal(invData.paid),
          totalCredit: new Prisma.Decimal(invData.paid),
        },
      });

      // Dr. Bank A/c
      await prisma.journalLine.create({
        data: {
          journalEntryId: rctEntry.id,
          accountId: acctMap['1020']!, // SBI Bank
          debit: new Prisma.Decimal(invData.paid),
          credit: new Prisma.Decimal(0),
        },
      });

      // Cr. AR
      await prisma.journalLine.create({
        data: {
          journalEntryId: rctEntry.id,
          accountId: acctMap['1030']!, // AR
          debit: new Prisma.Decimal(0),
          credit: new Prisma.Decimal(invData.paid),
          partyId: invData.party.id,
        },
      });
    }
  }

  // Seed a pending PDC cheque for Marutham Builders
  await prisma.voucher.create({
    data: {
      voucherNo: 'PDC-2026-0012',
      voucherType: 'RECEIPT',
      paymentMode: 'CHEQUE',
      partyId: p2.id,
      amount: new Prisma.Decimal(35000.0),
      date: new Date('2026-11-05T00:00:00Z'),
      pdcDate: new Date('2026-11-25T00:00:00Z'), // Pending PDC!
      chequeNo: '449120',
      chequeBank: 'HDFC Bank, Pollachi Branch',
      chequeStatus: 'PENDING_PDC',
      notes: 'PDC cheque given by Mr. Velusamy for upcoming slab casting',
    },
  });

  // Seed 2 RepairBay logs
  await prisma.repairLog.create({
    data: {
      itemId: itemsMap['SPAN-ADJ-01']!,
      damagedQty: 30,
      repairedQty: 10,
      damageDescription: 'Telescopic sliding pins jammed and outer tube bent',
      repairCost: new Prisma.Decimal(1800.0),
      vendorOrTechnician: 'Selvam Welding Works, Pollachi',
      status: 'IN_BAY',
      receivedDate: new Date('2026-10-15T00:00:00Z'),
    },
  });

  await prisma.repairLog.create({
    data: {
      itemId: itemsMap['MIX-1BAG-01']!,
      damagedQty: 1,
      repairedQty: 0,
      damageDescription: 'Engine carburetor servicing and mixing drum bearing replacement',
      repairCost: new Prisma.Decimal(3200.0),
      vendorOrTechnician: 'Apex Diesel Engineers, Coimbatore',
      status: 'IN_BAY',
      receivedDate: new Date('2026-11-02T00:00:00Z'),
    },
  });

  // Seed initial equity & cash balance so Balance Sheet balances perfectly
  // Initial Equity: 15,00,000 (Owner Capital) = Fixed Assets 12,00,000 + Bank 3,00,000
  const openingJV = await prisma.journalEntry.create({
    data: {
      entryNumber: 'JV-OPENING-2026',
      date: new Date('2026-04-01T00:00:00Z'),
      narration: "Owner's Opening Capital & Fleet Valuation FY 2026-27",
      totalDebit: new Prisma.Decimal(1500000.0),
      totalCredit: new Prisma.Decimal(1500000.0),
      lines: {
        create: [
          { accountId: acctMap['1050']!, debit: new Prisma.Decimal(1200000.0), credit: new Prisma.Decimal(0) }, // Fixed Assets
          { accountId: acctMap['1020']!, debit: new Prisma.Decimal(300000.0), credit: new Prisma.Decimal(0) }, // Bank
          { accountId: acctMap['3010']!, debit: new Prisma.Decimal(0), credit: new Prisma.Decimal(1500000.0) }, // Owner's Equity
        ],
      },
    },
  });

  // Initial Caution Deposits: Dr. Bank 2,35,000 / Cr. Customer Caution Deposits 2,35,000
  await prisma.journalEntry.create({
    data: {
      entryNumber: 'JV-DEPOSIT-2026',
      date: new Date('2026-04-10T00:00:00Z'),
      narration: 'Initial Caution Security Deposits collected from Contractors',
      totalDebit: new Prisma.Decimal(235000.0),
      totalCredit: new Prisma.Decimal(235000.0),
      lines: {
        create: [
          { accountId: acctMap['1020']!, debit: new Prisma.Decimal(235000.0), credit: new Prisma.Decimal(0) }, // Bank
          { accountId: acctMap['2020']!, debit: new Prisma.Decimal(0), credit: new Prisma.Decimal(235000.0) }, // Caution Deposits Liability
        ],
      },
    },
  });

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

