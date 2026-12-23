import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run seed.");
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const PERMISSIONS: Array<{ code: string; module: string; description: string }> = [
  { code: "admins.manage", module: "admins", description: "Manage admin users" },
  { code: "roles.manage", module: "roles", description: "Manage roles and permissions" },
  { code: "customers.read", module: "customers", description: "View customers" },
  { code: "customers.write", module: "customers", description: "Manage customers" },
  { code: "b2b.review", module: "b2b", description: "Approve or reject B2B applications" },
  { code: "products.read", module: "products", description: "View products" },
  { code: "products.write", module: "products", description: "Create and edit products" },
  { code: "categories.write", module: "categories", description: "Manage categories" },
  { code: "brands.write", module: "brands", description: "Manage brands" },
  { code: "inventory.read", module: "inventory", description: "View stock and movements" },
  { code: "inventory.write", module: "inventory", description: "Update stock and adjustments" },
  { code: "pricing.read", module: "pricing", description: "View pricing rules" },
  { code: "pricing.write", module: "pricing", description: "Manage pricing rules" },
  { code: "orders.read", module: "orders", description: "View orders" },
  { code: "orders.write", module: "orders", description: "Update order status, cancellations, returns" },
  { code: "payments.read", module: "payments", description: "View payments and webhooks" },
  { code: "promotions.write", module: "promotions", description: "Manage coupons and promotions" },
  { code: "reports.read", module: "reports", description: "View reports" },
  { code: "settings.write", module: "settings", description: "Manage app settings" },
  { code: "audit.read", module: "audit", description: "View audit logs" },
];

const ROLE_DEFINITIONS: Array<{
  slug: string;
  name: string;
  description: string;
  permissionCodes: string[];
}> = [
  {
    slug: "super_admin",
    name: "Super Admin",
    description: "Complete control over VRShop1 platform.",
    permissionCodes: PERMISSIONS.map((p) => p.code),
  },
  {
    slug: "admin",
    name: "Admin",
    description: "Manage customers, B2B approvals, catalog, inventory, pricing, orders, promotions, and reports.",
    permissionCodes: [
      "customers.read",
      "customers.write",
      "b2b.review",
      "products.read",
      "products.write",
      "categories.write",
      "brands.write",
      "inventory.read",
      "inventory.write",
      "pricing.read",
      "pricing.write",
      "orders.read",
      "orders.write",
      "promotions.write",
      "reports.read",
    ],
  },
  {
    slug: "product_manager",
    name: "Product Manager",
    description: "Manage products, categories, brands, compatibility, and images.",
    permissionCodes: [
      "products.read",
      "products.write",
      "categories.write",
      "brands.write",
    ],
  },
  {
    slug: "inventory_manager",
    name: "Inventory Manager",
    description: "View and adjust stock levels, movements, and low-stock alerts.",
    permissionCodes: ["inventory.read", "inventory.write"],
  },
  {
    slug: "order_manager",
    name: "Order Manager",
    description: "View orders, update fulfillment status, manage cancellations and returns.",
    permissionCodes: ["orders.read", "orders.write", "payments.read"],
  },
];

async function main() {
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { slug: roleDef.slug },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
      create: {
        slug: roleDef.slug,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
    });

    const permissions = await prisma.permission.findMany({
      where: { code: { in: roleDef.permissionCodes } },
    });

    for (const perm of permissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: perm.id,
        },
      });
    }
  }

  const superAdminRole = await prisma.role.findUnique({
    where: { slug: "super_admin" },
  });
  if (superAdminRole) {
    const defaultAdminEmail =
      (process.env.SEED_SUPER_ADMIN_EMAIL ?? "admin@vrshop1.com").toLowerCase();
    const defaultAdminPassword =
      process.env.SEED_SUPER_ADMIN_PASSWORD ?? "Admin@123456";
    const passwordHash = await bcrypt.hash(defaultAdminPassword, 10);

    await prisma.adminUser.upsert({
      where: { email: defaultAdminEmail },
      update: {
        fullName: "Eeresh",
        roleId: superAdminRole.id,
        isActive: true,
      },
      create: {
        fullName: "Eeresh",
        email: defaultAdminEmail,
        passwordHash,
        roleId: superAdminRole.id,
        isActive: true,
      },
    });
  }

  console.log("Seeded VRShop1 RBAC roles, permissions, and Super Admin.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
