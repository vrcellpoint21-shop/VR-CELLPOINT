# Admin Web Application — Screens Audit

**Audit Date:** 2026 (this session)
**Scope:** The 172-screen Admin Web Application specification
**Codebase:** `apps/admin` (Next.js App Router, `src/app/*/page.tsx` delegating to view components in `src/components/admin/`)

---

## Architecture Note

The admin app does not implement one page per screen. It uses **26 route pages** backed by **28 view components**, each combining many screens from the spec into a single module view. This audit maps the 172 spec screens to what actually exists in the code, classifying each as:

- ✅ **Implemented** — fully functional
- ⚠️ **Partial** — basic/embedded version exists, key functionality missing
- ❌ **Missing** — no UI exists

---

## Totals

| Status | Count | % of 172 |
|---|---|---|
| ✅ Implemented | **66** | 38% |
| ⚠️ Partial | **33** | 19% |
| ❌ Missing | **73** | 42% |

---

## Module-by-Module Audit

### 1. Authentication (1/6) ✅1 ⚠️0 ❌5

| # | Screen | Status | Evidence |
|---|---|---|---|
| 1 | Admin Login | ✅ | `login/page.tsx` — email/password, show/hide, error handling |
| 2 | Forgot Password | ❌ | API route `/api/auth/forgot-password` exists; no UI |
| 3 | Reset Password | ❌ | Not implemented |
| 4 | Admin OTP Verification | ❌ | API routes `/api/auth/otp/send` + `verify` exist; no UI |
| 5 | Session Expired | ❌ | Not implemented |
| 6 | Access Denied | ❌ | Not implemented |

### 2. Dashboard (4/10) ✅4 ⚠️4 ❌2

| # | Screen | Status | Evidence |
|---|---|---|---|
| 7 | Main Dashboard | ✅ | `DashboardView.tsx` (560 lines) — KPIs, charts |
| 8 | Sales Analytics | ✅ | B2B/B2C revenue chart in dashboard |
| 9 | Orders Analytics | ⚠️ | Status-tab strip in recent-orders card only |
| 10 | Customer Analytics | ⚠️ | B2C/B2B split counts only, no trends |
| 11 | B2B Approval Overview | ✅ | "Pending B2B Approvals" KPI card |
| 12 | Product Performance | ❌ | Not implemented |
| 13 | Inventory Overview | ⚠️ | Low-stock KPI number only |
| 14 | Low Stock Overview | ⚠️ | KPI; full list lives in InventoryView |
| 15 | Recent Orders | ✅ | Recent orders table |
| 16 | Recent Activities | ❌ | Not implemented |

### 3. Customer Management (2/9) ✅2 ⚠️1 ❌6

| # | Screen | Status | Evidence |
|---|---|---|---|
| 17 | Customer Directory | ✅ | `CustomersView.tsx` — search, B2C/B2B filter, counts |
| 18 | Customer Details | ❌ | No customer detail route |
| 19 | Add Customer | ❌ | Not implemented |
| 20 | Edit Customer | ❌ | Not implemented |
| 21 | Customer Order History | ❌ | Not implemented |
| 22 | Customer Addresses | ❌ | Not implemented |
| 23 | Customer Status Management | ✅ | Suspend/Activate toggle (PATCH) |
| 24 | Customer Group Assignment | ⚠️ | Groups exist in PricingView, no assignment UI |
| 25 | Customer Activity History | ❌ | Not implemented |

### 4. B2B Verification (5/10) ✅5 ⚠️5 ❌0

| # | Screen | Status | Evidence |
|---|---|---|---|
| 26 | B2B Applications | ✅ | `B2BApplicationsView.tsx` (383 lines) |
| 27 | Pending Applications | ⚠️ | Status filter, not a dedicated queue |
| 28 | Application Details | ✅ | Inspection panel (shop, owner, GST, PAN) |
| 29 | Business Document Verification | ✅ | Uploaded documents list with view links |
| 30 | PAN Verification | ⚠️ | PAN displayed; manual review only |
| 31 | GSTIN Details | ⚠️ | GSTIN displayed; no verification service |
| 32 | Approve Application | ✅ | Approve with review notes |
| 33 | Reject Application | ✅ | Reject with review notes |
| 34 | Request Additional Information | ✅ | `ADDITIONAL_DOCUMENTS_REQUIRED` decision |
| 35 | B2B Approval History | ⚠️ | Via Audit Logs "B2B Approvals" tab |

### 5. Category Management (2/9) ✅2 ⚠️0 ❌7

| # | Screen | Status | Evidence |
|---|---|---|---|
| 36 | Category List | ✅ | `CategoriesBrandsView.tsx` |
| 37 | Add Category | ✅ | Inline add form |
| 38 | Edit Category | ❌ | Not implemented |
| 39 | Category Details | ❌ | Not implemented |
| 40 | Subcategory List | ❌ | No subcategory support |
| 41 | Add Subcategory | ❌ | Not implemented |
| 42 | Edit Subcategory | ❌ | Not implemented |
| 43 | Category Hierarchy | ❌ | Flat list only |
| 44 | Category Image Management | ❌ | Not implemented |

### 6. Brand Management (2/5) ✅2 ⚠️0 ❌3

| # | Screen | Status | Evidence |
|---|---|---|---|
| 45 | Brand List | ✅ | `BrandsView.tsx` (277 lines) |
| 46 | Add Brand | ✅ | Inline add form |
| 47 | Edit Brand | ❌ | Not implemented |
| 48 | Brand Details | ❌ | Not implemented |
| 49 | Brand Logo Management | ❌ | Not implemented |

### 7. Product Management (5/16) ✅5 ⚠️1 ❌10

| # | Screen | Status | Evidence |
|---|---|---|---|
| 50 | Product List | ✅ | `ProductsView.tsx` — search, category/brand/stock filters |
| 51 | Add Product | ✅ | `AddProductView.tsx` (450 lines) + `/products/new` |
| 52 | Edit Product | ❌ | Not implemented |
| 53 | Product Details | ❌ | No product detail route |
| 54 | Product Images | ❌ | Not implemented |
| 55 | Product Variants | ❌ | Not implemented |
| 56 | Product Specifications | ❌ | Not implemented |
| 57 | Product SKU Management | ⚠️ | SKU field + search only |
| 58 | Barcode Management | ❌ | Not implemented |
| 59 | Product Compatibility | ✅ | `compatibleModels` per product |
| 60 | Mobile Manufacturer Management | ✅ | `MobileModelsView.tsx` brand add |
| 61 | Mobile Model Management | ✅ | Model + code add (e.g., A2890) |
| 62 | Product Visibility | ❌ | Not implemented |
| 63 | Product Archive | ❌ | Not implemented |
| 64 | Bulk Product Import | ✅ | `BulkImportView.tsx` + `/products/import` |
| 65 | Bulk Product Export | ❌ | Not implemented |

### 8. Pricing Management (5/14) ✅5 ⚠️0 ❌9

| # | Screen | Status | Evidence |
|---|---|---|---|
| 66 | Pricing Dashboard | ✅ | `PricingView.tsx` (462 lines) |
| 67 | B2C Pricing | ✅ | "Retail Pricing (B2C)" tab |
| 68 | B2B Pricing | ✅ | "Wholesale Pricing (B2B)" tab |
| 69 | Distributor Pricing | ❌ | Not implemented |
| 70 | Customer-Specific Pricing | ✅ | Tab present |
| 71 | Customer Group Management | ✅ | Tab present |
| 72–74 | Price List CRUD | ❌ | No price list module |
| 75 | Quantity-Based Pricing | ✅ | Tab present |
| 76 | MOQ Settings | ❌ | Not implemented |
| 77 | Price Effective Dates | ❌ | Not implemented |
| 78 | Price History | ❌ | Not implemented |
| 79 | Price Change Logs | ❌ | Not implemented |

### 9. Inventory Management (6/11) ✅6 ⚠️2 ❌3

| # | Screen | Status | Evidence |
|---|---|---|---|
| 80 | Inventory Dashboard | ✅ | `InventoryView.tsx` (487 lines) |
| 81 | Stock Overview | ✅ | Full SKU stock table |
| 82 | Product Stock Details | ⚠️ | Stock column only, no detail view |
| 83 | Add Stock | ✅ | Adjustment form with supplier invoice ref |
| 84 | Update Stock | ✅ | Included |
| 85 | Stock Adjustment | ✅ | Included |
| 86 | Stock Adjustment Reasons | ⚠️ | Reason field in form |
| 87 | Stock Movement History | ❌ | Not implemented |
| 88 | Low Stock Products | ✅ | LOW_STOCK filter |
| 89 | Out-of-Stock Products | ✅ | OUT_OF_STOCK filter |
| 90 | Stock Reservation Details | ❌ | Not implemented |

### 10. Order Management (5/19) ✅5 ⚠️11 ❌3

| # | Screen | Status | Evidence |
|---|---|---|---|
| 91 | Order Dashboard | ⚠️ | KPIs on main dashboard only |
| 92 | All Orders | ✅ | `OrdersView.tsx` |
| 93–99 | Status lists (7) | ⚠️ | One combined status dropdown, no per-status queues |
| 100 | Order Details | ✅ | `OrderDetailsView.tsx` + `/orders/[id]` |
| 101 | Order Item Details | ✅ | Included in details view |
| 102 | Update Order Status | ✅ | Status select in table + details |
| 103 | Order Status History | ✅ | Timeline in details view |
| 104 | Cancellation Management | ⚠️ | Monitored in ReturnsView, no actions |
| 105 | Return Requests | ⚠️ | `ReturnsView.tsx` (102 lines) — basic list |
| 106 | Return Request Details | ❌ | Not implemented |
| 107 | Return Approval | ❌ | Not implemented |
| 108 | Refund Management | ⚠️ | Refund status column only |
| 109 | Refund Details | ❌ | Not implemented |

### 11. Payment Management (3/9) ✅3 ⚠️3 ❌3

| # | Screen | Status | Evidence |
|---|---|---|---|
| 110 | Payment Dashboard | ❌ | No payment KPIs |
| 111 | Payment Transactions | ✅ | `PaymentsView.tsx` transaction table |
| 112–114 | Status views (3) | ⚠️ | Status shown per row, no filters |
| 115 | Payment Details | ❌ | No detail route |
| 116 | Gateway Transaction Details | ✅ | Gateway order/payment IDs shown |
| 117 | Webhook Events | ✅ | Webhook table with signature validity |
| 118 | Refund Transactions | ❌ | Not implemented |

### 12. Promotions & Coupons (4/8) ✅4 ⚠️0 ❌4

| # | Screen | Status | Evidence |
|---|---|---|---|
| 119 | Promotions Dashboard | ❌ | Not implemented |
| 120 | Coupon List | ✅ | `PromotionsView.tsx` |
| 121 | Create Coupon | ✅ | Percentage/fixed discount creation |
| 122 | Edit Coupon | ❌ | Not implemented |
| 123 | Coupon Details | ❌ | Not implemented |
| 124 | Discount Management | ✅ | PERCENTAGE / FIXED |
| 125 | Customer Group Restrictions | ✅ | B2C / B2B / All targeting |
| 126 | Coupon Usage History | ❌ | Not implemented |

### 13. Banner Management (4/10) ✅4 ⚠️1 ❌5

| # | Screen | Status | Evidence |
|---|---|---|---|
| 127 | Banner Dashboard | ❌ | Not implemented |
| 128 | Banner List | ✅ | `BannersView.tsx` |
| 129 | Add Banner | ✅ | Inline add form |
| 130 | Edit Banner | ❌ | Not implemented |
| 131 | Banner Image Upload | ❌ | Headline/target text only |
| 132 | Banner Scheduling | ✅ | Live/Scheduled slots |
| 133 | Banner Ordering | ⚠️ | Slot numbers imply order |
| 134 | Banner Redirect Configuration | ❌ | Not implemented |
| 135 | Banner Target Selection | ✅ | Target audience field |
| 136 | Banner Status Management | ✅ | Live/Scheduled status |

### 14. Reports (6/12) ✅6 ⚠️0 ❌6

| # | Screen | Status | Evidence |
|---|---|---|---|
| 137 | Reports Dashboard | ✅ | `ReportsView.tsx` with date range |
| 138 | Sales Reports | ✅ | "Sales" category |
| 139 | Order Reports | ✅ | "Order" category |
| 140 | Customer Reports | ❌ | Not in `REPORT_CATEGORIES` |
| 141 | B2B Reports | ✅ | "B2B" category |
| 142 | Product Performance Reports | ❌ | Not in categories |
| 143 | Inventory Reports | ✅ | "Inventory" category |
| 144 | Stock Movement Reports | ❌ | Not implemented |
| 145 | Returns Reports | ❌ | Not implemented |
| 146 | Refund Reports | ❌ | Not implemented |
| 147 | Payment Reports | ✅ | "GST & Payments" category |
| 148 | Export Reports | ✅ | CSV download per category |

### 15. Settings (4/10) ✅4 ⚠️2 ❌4

| # | Screen | Status | Evidence |
|---|---|---|---|
| 149 | General Settings | ✅ | `SettingsView.tsx` |
| 150 | Company Information | ✅ | Store profile section |
| 151 | Delivery Charge Settings | ⚠️ | Thresholds only; courier rates in ShippingView |
| 152 | Tax Configuration | ✅ | GST defaults |
| 153 | Payment Gateway Settings | ❌ | Cashfree keys not configurable in UI |
| 154 | Notification Settings | ⚠️ | OTP-on-register toggle only |
| 155 | Email Configuration | ❌ | Not implemented |
| 156 | SMS Configuration | ❌ | Not implemented |
| 157 | Policy Management | ❌ | Not implemented |
| 158 | Operational Threshold Settings | ✅ | Thresholds section |

### 16. User & Access Management (3/7) ✅3 ⚠️1 ❌3

| # | Screen | Status | Evidence |
|---|---|---|---|
| 159 | Admin User List | ❌ | Not implemented |
| 160 | Add Admin User | ❌ | Not implemented |
| 161 | Edit Admin User | ❌ | Not implemented |
| 162 | Role Management | ✅ | `RolesView.tsx` + `/settings/roles` |
| 163 | Permission Management | ✅ | Permissions per role |
| 164 | Role Assignment | ⚠️ | adminCount display only |
| 165 | Admin Activity Logs | ✅ | `AuditLogsView.tsx` |

### 17. System Management (5/7) ✅5 ⚠️2 ❌0

| # | Screen | Status | Evidence |
|---|---|---|---|
| 166 | Global Search | ⚠️ | Topbar search filters current view only |
| 167 | Notification Centre | ⚠️ | Topbar dropdown |
| 168 | Audit Logs | ✅ | `AuditLogsView.tsx` (265 lines) |
| 169 | System Activity History | ✅ | Event types: All / B2B / Inventory / Pricing / Orders |
| 170 | Profile Settings | ✅ | `AdminProfileView.tsx` |
| 171 | Change Password | ✅ | Credentials + 2FA + sessions in profile |
| 172 | Admin Account Settings | ✅ | Included in profile view |

---

## Bonus Modules (not in the 172 list, but implemented)

| Module | View | Lines |
|---|---|---|
| Warehouse Operations (bin picks, warranty seals) | `WarehouseView.tsx` | 230 |
| Shipping & Couriers (partners, zones, rates) | `ShippingView.tsx` | 365 |
| Support Tickets (RMA claims, responses) | `SupportView.tsx` | 519 |

---

## Priority Gaps to Close Next

1. **Authentication flow (5 missing)** — Forgot/Reset Password, OTP, Session Expired, Access Denied. Backend APIs already exist; only UI is needed.
2. **Customer detail & CRUD (6 missing)** — no detail page, no add/edit, no order history, no addresses.
3. **Product depth (10 missing)** — edit, details, images, variants, specifications, barcode, visibility, archive, export.
4. **Returns/Refunds workflow (3 missing + 3 partial)** — approval flow and refund details are the biggest order-lifecycle gap.
5. **Admin user management (3 missing)** — no admin user CRUD.
6. **Price lists, history, logs (9 missing)** — pricing module covers core tiers but lacks list management and audit trail.
7. **Category hierarchy & subcategories (7 missing)** — flat structure only.

---

## Existing Route Pages (26)

```
/ (dashboard)          /login               /audit-logs
/b2b-applications      /banners             /brands
/categories            /customers           /inventory
/models                /orders + /orders/[id] /payments
/pricing               /products + /new + /import
/profile               /promotions          /reports
/returns               /settings + /settings/roles
/shipping              /support             /warehouse
```
