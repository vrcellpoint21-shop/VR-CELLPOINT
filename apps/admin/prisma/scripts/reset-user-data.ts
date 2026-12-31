import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run reset-user-data.");
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

/**
 * Deletes all customer/user data, orders, catalog items, and uploaded images
 * while preserving AdminUser, Employee, Role, Permission, RolePermission, and AppSetting.
 */
async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.couponRedemption.deleteMany();
    await tx.shipmentTrackingEvent.deleteMany();
    await tx.shipment.deleteMany();
    await tx.returnItem.deleteMany();
    await tx.returnRequest.deleteMany();
    await tx.refund.deleteMany();
    await tx.paymentWebhookLog.deleteMany();
    await tx.payment.deleteMany();
    await tx.orderStatusHistory.deleteMany();
    await tx.orderItem.deleteMany();
    await tx.order.deleteMany();

    await tx.cartItem.deleteMany();
    await tx.cart.deleteMany();
    await tx.wishlistItem.deleteMany();
    await tx.wishlist.deleteMany();
    await tx.productReview.deleteMany();
    await tx.notification.deleteMany();
    await tx.deviceToken.deleteMany();

    await tx.b2BDocument.deleteMany();
    await tx.b2BApplication.deleteMany();
    await tx.customerAddress.deleteMany();
    await tx.customerSpecificPrice.deleteMany();
    await tx.customerGroupAssignment.deleteMany();
    await tx.customerGroup.deleteMany();
    await tx.customer.deleteMany();

    await tx.stockReservation.deleteMany();
    await tx.stockMovement.deleteMany();
    await tx.inventory.deleteMany();
    await tx.priceChangeLog.deleteMany();
    await tx.quantityPriceBreak.deleteMany();
    await tx.productPrice.deleteMany();
    await tx.productVariant.deleteMany();
    await tx.productCompatibility.deleteMany();
    await tx.productImage.deleteMany();
    await tx.product.deleteMany();

    await tx.subcategory.deleteMany();
    await tx.category.deleteMany();
    await tx.mobileModel.deleteMany();
    await tx.mobileBrand.deleteMany();
    await tx.brand.deleteMany();
    await tx.banner.deleteMany();
    await tx.coupon.deleteMany();
    await tx.promotion.deleteMany();
    await tx.priceList.deleteMany();
    await tx.shippingRule.deleteMany();
    await tx.auditLog.deleteMany();
    await tx.appSetting.deleteMany({ where: { key: "support_tickets" } });
  });

  console.log(
    "Cleared all user, catalog, order, and image data. Preserved AdminUser, Employee, Role, Permission, and AppSetting."
  );
}

main()
  .catch((err) => {
    console.error("Reset error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
