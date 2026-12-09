import { Suspense } from "react";
import { OrderDetailsView } from "@/features/orders/components/OrderDetailsView";

async function OrderDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailsView orderId={id} />;
}

export default function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading order...</div>}>
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}
