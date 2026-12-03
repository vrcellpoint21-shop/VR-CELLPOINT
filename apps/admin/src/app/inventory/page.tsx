import { ModulePlaceholder } from "@/components/admin/ModulePlaceholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Inventory"
      description="Track total, available, reserved, sold, and damaged stock with movement logs."
      scheduledDay="Day 5 & Day 8"
    />
  );
}
