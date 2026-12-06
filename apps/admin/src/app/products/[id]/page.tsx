import { Suspense } from "react";
import { ProductDetailView } from "@/components/admin/ProductDetailView";

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading product...</div>}>
      <ProductDetailView />
    </Suspense>
  );
}
