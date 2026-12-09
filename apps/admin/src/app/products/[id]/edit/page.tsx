import { Suspense } from "react";
import { ProductEditView } from "@/features/catalog/components/ProductEditView";

export default function ProductEditPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading product editor...</div>}>
      <ProductEditView />
    </Suspense>
  );
}
