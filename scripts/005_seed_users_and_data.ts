import { neon } from "@neondatabase/serverless"
import bcrypt from "bcryptjs"

const sql = neon(process.env.DATABASE_URL!)

async function seedDatabase() {
  console.log("🌱 Starting database seeding...")

  try {
    // Hash password for all users
    const passwordHash = await bcrypt.hash("Admin@123", 10)

    // 1. Insert Users
    console.log("Creating users...")
    await sql`
      INSERT INTO users (email, password_hash, full_name, phone, role, is_active)
      VALUES
        ('admin@church.org', ${passwordHash}, 'John Administrator', '+234-800-0001', 'admin', true),
        ('finance@church.org', ${passwordHash}, 'Sarah Finance', '+234-800-0002', 'finance_manager', true),
        ('treasurer@church.org', ${passwordHash}, 'David Treasurer', '+234-800-0003', 'treasurer', true),
        ('member@church.org', ${passwordHash}, 'Mary Member', '+234-800-0004', 'member', true),
        ('pastor@church.org', ${passwordHash}, 'Pastor James', '+234-800-0005', 'admin', true)
      ON CONFLICT (email) DO NOTHING
    `
    console.log("✅ Users created")

    // 2. Insert Income Categories
    console.log("Creating income categories...")
    await sql`
      INSERT INTO income_categories (name, description, is_active)
      VALUES
        ('Tithes', 'Member tithes and offerings', true),
        ('Offerings', 'General offerings during services', true),
        ('Donations', 'Special donations and gifts', true),
        ('Fundraising', 'Fundraising events and campaigns', true),
        ('Pledges', 'Member pledges and commitments', true),
        ('Other Income', 'Miscellaneous income', true)
      ON CONFLICT (name) DO NOTHING
    `
    console.log("✅ Income categories created")

    // 3. Insert Expense Categories
    console.log("Creating expense categories...")
    await sql`
      INSERT INTO expense_categories (name, description, budget_limit, is_active)
      VALUES
        ('Salaries', 'Staff salaries and wages', 500000.00, true),
        ('Utilities', 'Electricity, water, internet bills', 50000.00, true),
        ('Maintenance', 'Building and equipment maintenance', 100000.00, true),
        ('Ministry', 'Ministry programs and activities', 150000.00, true),
        ('Outreach', 'Community outreach programs', 80000.00, true),
        ('Administration', 'Administrative expenses', 40000.00, true),
        ('Transportation', 'Vehicle fuel and maintenance', 30000.00, true),
        ('Other Expenses', 'Miscellaneous expenses', 20000.00, true)
      ON CONFLICT (name) DO NOTHING
    `
    console.log("✅ Expense categories created")

    // 4. Get category and user IDs for sample data
    const incomeCategories = await sql`SELECT id, name FROM income_categories ORDER BY id LIMIT 6`
    const expenseCategories = await sql`SELECT id, name FROM expense_categories ORDER BY id LIMIT 8`
    const users = await sql`SELECT id, email FROM users ORDER BY id LIMIT 5`

    // 5. Insert Sample Income Transactions
    console.log("Creating sample income transactions...")
    const incomeData = [
      {
        category: "Tithes",
        amount: 250000.0,
        date: "2024-01-07",
        source: "Sunday Service",
        payment: "Cash",
        ref: "INC-2024-001",
        desc: "Tithes collected during Sunday worship service",
        receipt: "RCP-001",
      },
      {
        category: "Offerings",
        amount: 180000.0,
        date: "2024-01-07",
        source: "Sunday Service",
        payment: "Cash",
        ref: "INC-2024-002",
        desc: "General offerings from morning service",
        receipt: "RCP-002",
      },
      {
        category: "Donations",
        amount: 500000.0,
        date: "2024-01-10",
        source: "Mr. Peter Johnson",
        payment: "Bank Transfer",
        ref: "INC-2024-003",
        desc: "Special donation for building expansion",
        receipt: "RCP-003",
      },
      {
        category: "Tithes",
        amount: 320000.0,
        date: "2024-01-14",
        source: "Sunday Service",
        payment: "Cash",
        ref: "INC-2024-004",
        desc: "Tithes collected during Sunday worship",
        receipt: "RCP-004",
      },
      {
        category: "Fundraising",
        amount: 450000.0,
        date: "2024-01-15",
        source: "Building Fund Campaign",
        payment: "Multiple",
        ref: "INC-2024-005",
        desc: "Fundraising event for new building project",
        receipt: "RCP-005",
      },
      {
        category: "Pledges",
        amount: 100000.0,
        date: "2024-01-18",
        source: "Mrs. Grace Emmanuel",
        payment: "Bank Transfer",
        ref: "INC-2024-006",
        desc: "Monthly pledge payment",
        receipt: "RCP-006",
      },
      {
        category: "Offerings",
        amount: 210000.0,
        date: "2024-01-21",
        source: "Sunday Service",
        payment: "Cash",
        ref: "INC-2024-007",
        desc: "Sunday service offerings",
        receipt: "RCP-007",
      },
      {
        category: "Tithes",
        amount: 380000.0,
        date: "2024-01-28",
        source: "Sunday Service",
        payment: "Cash",
        ref: "INC-2024-008",
        desc: "Tithes from end of month service",
        receipt: "RCP-008",
      },
    ]

    for (const income of incomeData) {
      const category = incomeCategories.find((c) => c.name === income.category)
      if (!category) {
        console.warn(`[ChurchMGT] Category not found for income: ${income.category}`)
        continue
      }
      const recordedBy = users[0].id // Admin user

      await sql`
        INSERT INTO income_transactions (
          category_id, amount, transaction_date, source, payment_method,
          reference_number, description, receipt_number, recorded_by,
          approval_status, approved_by, approval_date
        )
        VALUES (
          ${category.id}, ${income.amount}, ${income.date}, ${income.source},
          ${income.payment}, ${income.ref}, ${income.desc}, ${income.receipt},
          ${recordedBy}, 'approved', ${users[2].id}, NOW()
        )
      `
    }
    console.log("✅ Sample income transactions created")

    // 6. Insert Sample Expense Transactions
    console.log("Creating sample expense transactions...")
    const expenseData = [
      {
        category: "Salaries",
        amount: 450000.0,
        date: "2024-01-05",
        payee: "Staff Payroll",
        payment: "Bank Transfer",
        ref: "EXP-2024-001",
        desc: "January salary payments",
        invoice: "INV-001",
        status: "approved",
      },
      {
        category: "Utilities",
        amount: 35000.0,
        date: "2024-01-08",
        payee: "Electric Company",
        payment: "Bank Transfer",
        ref: "EXP-2024-002",
        desc: "Electricity bill for December",
        invoice: "INV-002",
        status: "approved",
      },
      {
        category: "Maintenance",
        amount: 85000.0,
        date: "2024-01-12",
        payee: "ABC Contractors",
        payment: "Cheque",
        ref: "EXP-2024-003",
        desc: "Church building roof repairs",
        invoice: "INV-003",
        status: "approved",
      },
      {
        category: "Ministry",
        amount: 120000.0,
        date: "2024-01-13",
        payee: "Youth Ministry",
        payment: "Cash",
        ref: "EXP-2024-004",
        desc: "Youth camp and activities budget",
        invoice: "INV-004",
        status: "approved",
      },
      {
        category: "Outreach",
        amount: 65000.0,
        date: "2024-01-16",
        payee: "Community Care",
        payment: "Cash",
        ref: "EXP-2024-005",
        desc: "Food and supplies for community outreach",
        invoice: "INV-005",
        status: "pending",
      },
      {
        category: "Administration",
        amount: 28000.0,
        date: "2024-01-19",
        payee: "Office Supplies Ltd",
        payment: "Bank Transfer",
        ref: "EXP-2024-006",
        desc: "Office supplies and stationery",
        invoice: "INV-006",
        status: "pending",
      },
      {
        category: "Transportation",
        amount: 22000.0,
        date: "2024-01-22",
        payee: "Fuel Station",
        payment: "Cash",
        ref: "EXP-2024-007",
        desc: "Fuel for church vehicles",
        invoice: "INV-007",
        status: "approved",
      },
      {
        category: "Utilities",
        amount: 15000.0,
        date: "2024-01-25",
        payee: "Internet Provider",
        payment: "Bank Transfer",
        ref: "EXP-2024-008",
        desc: "Internet service for January",
        invoice: "INV-008",
        status: "approved",
      },
    ]

    for (const expense of expenseData) {
      const category = expenseCategories.find((c) => c.name === expense.category)
      if (!category) {
        console.warn(`[ChurchMGT] Category not found for expense: ${expense.category}`)
        continue
      }
      const recordedBy = users[1].id // Finance manager
      const approvedBy = expense.status === "approved" ? users[2].id : null // Treasurer

      await sql`
        INSERT INTO expense_transactions (
          category_id, amount, transaction_date, payment_method, payee,
          reference_number, description, invoice_number, recorded_by,
          approval_status, approved_by, approval_date
        )
        VALUES (
          ${category.id}, ${expense.amount}, ${expense.date}, ${expense.payment},
          ${expense.payee}, ${expense.ref}, ${expense.desc}, ${expense.invoice},
          ${recordedBy}, ${expense.status}, ${approvedBy},
          ${expense.status === "approved" ? sql`NOW()` : null}
        )
      `
    }
    console.log("✅ Sample expense transactions created")

    // 7. Insert Sample Members
    console.log("Creating sample members...")
    await sql`
      INSERT INTO members (full_name, email, phone, date_of_birth, gender, address, membership_status, join_date)
      VALUES
        ('John Doe', 'john.doe@email.com', '+234-800-1001', '1985-03-15', 'Male', '123 Church Street, Lagos', 'active', '2020-01-15'),
        ('Jane Smith', 'jane.smith@email.com', '+234-800-1002', '1990-07-22', 'Female', '456 Faith Avenue, Lagos', 'active', '2019-05-20'),
        ('Peter Johnson', 'peter.j@email.com', '+234-800-1003', '1978-11-08', 'Male', '789 Hope Road, Lagos', 'active', '2018-03-10'),
        ('Grace Emmanuel', 'grace.e@email.com', '+234-800-1004', '1982-09-30', 'Female', '321 Love Lane, Lagos', 'active', '2021-02-14'),
        ('David Williams', 'david.w@email.com', '+234-800-1005', '1995-05-12', 'Male', '654 Peace Close, Lagos', 'active', '2022-06-01')
      ON CONFLICT (email) DO NOTHING
    `
    console.log("✅ Sample members created")

    console.log("🎉 Database seeding completed successfully!")
  } catch (error) {
    console.error("❌ Error seeding database:", error)
    throw error
  }
}

seedDatabase()
