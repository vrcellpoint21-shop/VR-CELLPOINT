import { Suspense } from "react";
import { CustomerDetailView } from "@/features/customers/components/CustomerDetailView";

export default function CustomerDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading customer...</div>}>
      <CustomerDetailView />
    </Suspense>
  );
}
