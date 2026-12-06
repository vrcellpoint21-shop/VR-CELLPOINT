import { Suspense } from "react";
import { CustomerDetailView } from "@/components/admin/CustomerDetailView";

export default function CustomerDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading customer...</div>}>
      <CustomerDetailView />
    </Suspense>
  );
}
