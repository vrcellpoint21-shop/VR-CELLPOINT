import type { Prisma } from "@prisma/client";

export function extractCustomerNamePrefix(fullName?: string | null): string {
  const letters = (fullName ?? "").replace(/[^a-zA-Z]/g, "").toUpperCase();
  if (!letters) return "CUS";
  return letters.slice(0, 3).padEnd(3, "X");
}

export function formatCustomerId(params: {
  fullName?: string | null;
  customerType: string;
  sequence: number;
}): string {
  const namePrefix = extractCustomerNamePrefix(params.fullName);
  const typeCode = params.customerType.toUpperCase().includes("B2B")
    ? "B2B"
    : "B2C";
  const seq = String(Math.max(1, Math.floor(params.sequence))).padStart(5, "0");
  return `VR-${namePrefix}-${typeCode}-${seq}`;
}

export async function generateUniqueCustomerId(
  tx: Prisma.TransactionClient,
  customerType: string,
  fullName?: string | null
): Promise<string> {
  const [totalCount, existingFormatted] = await Promise.all([
    tx.customer.count(),
    tx.customer.findMany({
      where: {
        OR: [{ id: { startsWith: "VR-" } }, { id: { startsWith: "VRMALL-" } }],
      },
      select: { id: true },
    }),
  ]);

  let maxSeq = 0;
  for (const row of existingFormatted) {
    const newMatch = /^VR-[A-Z]{3}-(?:B2B|B2C)-(\d+)$/.exec(row.id);
    const legacyMatch = /^VRMALL-(?:B2B|B2C)-(\d+)-\d{8}$/.exec(row.id);
    const seqStr = newMatch?.[1] ?? legacyMatch?.[1];
    if (seqStr) {
      const parsed = Number.parseInt(seqStr, 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  let nextSequence = Math.max(maxSeq, totalCount) + 1;
  while (true) {
    const candidate = formatCustomerId({
      fullName,
      customerType,
      sequence: nextSequence,
    });
    const exists = await tx.customer.findUnique({
      where: { id: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    nextSequence += 1;
  }
}
