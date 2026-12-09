export interface PermissionActionDef {
  code: string;
  label: string;
  description: string;
  kind: "read" | "write";
}

export interface EmployeeModuleDef {
  key: string;
  title: string;
  description: string;
  actions: PermissionActionDef[];
}

export const EMPLOYEE_PERMISSION_MODULES: EmployeeModuleDef[] = [
  {
    key: "dashboard",
    title: "Dashboard & KPIs",
    description: "Sales overview, revenue charts, and daily alerts",
    actions: [
      {
        code: "dashboard.read",
        label: "View Dashboard",
        description: "Access KPI summary cards, revenue trends, and recent orders",
        kind: "read",
      },
    ],
  },
  {
    key: "customers",
    title: "Customers",
    description: "B2C & B2B customer accounts",
    actions: [
      {
        code: "customers.read",
        label: "View Customers",
        description: "Browse customer list and account details",
        kind: "read",
      },
      {
        code: "customers.write",
        label: "Manage Customers",
        description: "Block, unblock, or update customer accounts",
        kind: "write",
      },
    ],
  },
  {
    key: "b2b",
    title: "B2B Applications",
    description: "GSTIN/PAN verification and wholesale partner approvals",
    actions: [
      {
        code: "b2b.read",
        label: "View B2B Applications",
        description: "Inspect submitted B2B partner documents and status",
        kind: "read",
      },
      {
        code: "b2b.write",
        label: "Review & Approve B2B",
        description: "Approve, reject, or request document re-upload",
        kind: "write",
      },
    ],
  },
  {
    key: "categories",
    title: "Categories & Subcategories",
    description: "Spare-part category hierarchy",
    actions: [
      {
        code: "categories.read",
        label: "View Categories",
        description: "View categories and subcategories",
        kind: "read",
      },
      {
        code: "categories.write",
        label: "Manage Categories",
        description: "Create, edit, reorder, or delete categories",
        kind: "write",
      },
    ],
  },
  {
    key: "brands",
    title: "Brands",
    description: "Spare-part manufacturer brands",
    actions: [
      {
        code: "brands.read",
        label: "View Brands",
        description: "View brand directory",
        kind: "read",
      },
      {
        code: "brands.write",
        label: "Manage Brands",
        description: "Create, edit, or deactivate brands",
        kind: "write",
      },
    ],
  },
  {
    key: "products",
    title: "Products",
    description: "Spare parts catalog, images, and specs",
    actions: [
      {
        code: "products.read",
        label: "View Products",
        description: "Browse product catalog and details",
        kind: "read",
      },
      {
        code: "products.write",
        label: "Manage Products",
        description: "Create, edit, import, or archive products",
        kind: "write",
      },
    ],
  },
  {
    key: "models",
    title: "Mobile Brands & Models",
    description: "Device brands and smartphone models",
    actions: [
      {
        code: "models.read",
        label: "View Mobile Models",
        description: "View smartphone brands and models",
        kind: "read",
      },
      {
        code: "models.write",
        label: "Manage Mobile Models",
        description: "Add, edit, or remove mobile brands and models",
        kind: "write",
      },
    ],
  },
  {
    key: "inventory",
    title: "Inventory & Stock",
    description: "Warehouse stock levels and adjustments",
    actions: [
      {
        code: "inventory.read",
        label: "View Inventory",
        description: "Monitor stock counts and low-stock alerts",
        kind: "read",
      },
      {
        code: "inventory.write",
        label: "Adjust Stock",
        description: "Perform stock-in, stock-out, and threshold updates",
        kind: "write",
      },
    ],
  },
  {
    key: "pricing",
    title: "Pricing",
    description: "B2C retail, B2B wholesale, and custom partner rates",
    actions: [
      {
        code: "pricing.read",
        label: "View Pricing",
        description: "View B2C/B2B price lists and margins",
        kind: "read",
      },
      {
        code: "pricing.write",
        label: "Update Pricing",
        description: "Modify retail, wholesale, and custom pricing",
        kind: "write",
      },
    ],
  },
  {
    key: "orders",
    title: "Orders & Dispatch Queue",
    description: "Customer orders, packing, and dispatch workflow",
    actions: [
      {
        code: "orders.read",
        label: "View Orders & Dispatch",
        description: "View orders, shipping addresses, and dispatch queue",
        kind: "read",
      },
      {
        code: "orders.write",
        label: "Update Order Status",
        description: "Confirm, pack, ship, deliver, or cancel orders",
        kind: "write",
      },
    ],
  },
  {
    key: "returns",
    title: "Returns & Refunds",
    description: "RMA returns and refund processing",
    actions: [
      {
        code: "returns.read",
        label: "View Returns",
        description: "View return requests and refund status",
        kind: "read",
      },
      {
        code: "returns.write",
        label: "Process Returns",
        description: "Approve or reject returns and issue refunds",
        kind: "write",
      },
    ],
  },
  {
    key: "payments",
    title: "Payments",
    description: "Cashfree payment logs and settlements",
    actions: [
      {
        code: "payments.read",
        label: "View Payments",
        description: "View transaction history and payment status",
        kind: "read",
      },
      {
        code: "payments.write",
        label: "Manage Payments",
        description: "Update settlement or payment reconciliation status",
        kind: "write",
      },
    ],
  },
  {
    key: "promotions",
    title: "Coupons & Offers",
    description: "Discount coupons and promo codes",
    actions: [
      {
        code: "promotions.read",
        label: "View Coupons",
        description: "View active and expired coupons",
        kind: "read",
      },
      {
        code: "promotions.write",
        label: "Manage Coupons",
        description: "Create, edit, or deactivate coupons",
        kind: "write",
      },
    ],
  },
  {
    key: "banners",
    title: "Banner Management",
    description: "Mobile home banners and showcase creatives",
    actions: [
      {
        code: "banners.read",
        label: "View Banners",
        description: "View promotional banners",
        kind: "read",
      },
      {
        code: "banners.write",
        label: "Manage Banners",
        description: "Create, edit, or reorder banners",
        kind: "write",
      },
    ],
  },
  {
    key: "support",
    title: "Support & RMA",
    description: "Customer support tickets and replies",
    actions: [
      {
        code: "support.read",
        label: "View Support Tickets",
        description: "Read customer support tickets",
        kind: "read",
      },
      {
        code: "support.write",
        label: "Reply & Resolve Tickets",
        description: "Respond to tickets and update ticket status",
        kind: "write",
      },
    ],
  },
  {
    key: "reports",
    title: "Reports",
    description: "Sales, inventory, and operational exports",
    actions: [
      {
        code: "reports.read",
        label: "View & Export Reports",
        description: "View analytical reports and export CSVs",
        kind: "read",
      },
    ],
  },
];

export const ALL_EMPLOYEE_PERMISSION_CODES: string[] =
  EMPLOYEE_PERMISSION_MODULES.flatMap((m) => m.actions.map((a) => a.code));

export const READ_ONLY_EMPLOYEE_PERMISSION_CODES: string[] =
  EMPLOYEE_PERMISSION_MODULES.flatMap((m) =>
    m.actions.filter((a) => a.kind === "read").map((a) => a.code)
  );
