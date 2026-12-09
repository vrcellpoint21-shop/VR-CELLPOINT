import { Suspense } from "react";
import { ProductDetailView } from "@/features/catalog/components/ProductDetailView";

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading product...</div>}>
      <ProductDetailView />
    </Suspense>
  );
}
