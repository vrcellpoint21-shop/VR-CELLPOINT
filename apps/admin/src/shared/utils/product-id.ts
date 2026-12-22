import type { Prisma } from "@prisma/client";

const CATEGORY_CODE_MAP: Record<string, string> = {
  "display & touch screens": "DSP",
  "batteries": "BAT",
  "charging parts": "CHG",
  "mobile chargers": "MCH",
  "charging & data cables": "CBL",
  "camera parts": "CAM",
  "audio & speaker parts": "AUD",
  "flex cables": "FLX",
  "body & housing parts": "HSG",
  "motherboard & ic components": "MIC",
  "sensors & small components": "SNS",
  "mobile accessories": "ACC",
  "repair tools & equipment": "TLS",
  "adhesives & consumables": "ADH",
  "sim & memory components": "SIM",
};

function toThreeLetterCode(raw: string | undefined | null, fallback: string): string {
  const cleaned = (raw ?? "").trim();
  if (!cleaned) return fallback;
  const mapped = CATEGORY_CODE_MAP[cleaned.toLowerCase()];
  if (mapped) return mapped;

  const alphaNum = cleaned.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!alphaNum) return fallback;
  return alphaNum.slice(0, 3).padEnd(3, "X");
}

export function formatProductId(params: {
  brandName?: string | null;
  categoryName?: string | null;
  subcategoryName?: string | null;
  sequence: number;
}): string {
  const brandCode = toThreeLetterCode(params.brandName, "BRD");
  const categoryCode = toThreeLetterCode(params.categoryName, "CAT");
  const subCode = params.subcategoryName?.trim()
    ? toThreeLetterCode(params.subcategoryName, "")
    : "";
  const seq = String(Math.max(1, Math.floor(params.sequence))).padStart(5, "0");

  const parts = ["VR", brandCode, categoryCode];
  if (subCode) parts.push(subCode);
  parts.push(seq);
  return parts.join("-");
}

const PRODUCT_SEQUENCE_KEY = "product_id_sequence";

/**
 * Generates a globally unique, permanent Product ID in the format:
 * VR-BRAND-CATEGORY-[SUBCATEGORY-]SEQUENCE (e.g. VR-SAM-DSP-00001).
 * Sequence numbers are persisted in AppSetting so deleted Product IDs are never reused.
 */
export async function generateUniqueProductId(
  tx: Prisma.TransactionClient,
  params: {
    brandName?: string | null;
    categoryName?: string | null;
    subcategoryName?: string | null;
  }
): Promise<string> {
  const [seqSetting, existingProducts] = await Promise.all([
    tx.appSetting.findUnique({
      where: { key: PRODUCT_SEQUENCE_KEY },
      select: { value: true },
    }),
    tx.product.findMany({
      where: { id: { startsWith: "VR-" } },
      select: { id: true },
    }),
  ]);

  let storedSeq = 0;
  if (
    seqSetting?.value &&
    typeof seqSetting.value === "object" &&
    !Array.isArray(seqSetting.value)
  ) {
    const raw = (seqSetting.value as Record<string, unknown>).lastSequence;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      storedSeq = Math.max(0, Math.floor(raw));
    }
  }

  let maxExistingSeq = 0;
  for (const row of existingProducts) {
    const match = /-(\d{4,})$/.exec(row.id);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxExistingSeq) {
        maxExistingSeq = n;
      }
    }
  }

  let nextSeq = Math.max(storedSeq, maxExistingSeq) + 1;
  let candidate = "";
  while (true) {
    candidate = formatProductId({
      brandName: params.brandName,
      categoryName: params.categoryName,
      subcategoryName: params.subcategoryName,
      sequence: nextSeq,
    });
    const exists = await tx.product.findUnique({
      where: { id: candidate },
      select: { id: true },
    });
    if (!exists) break;
    nextSeq += 1;
  }

  await tx.appSetting.upsert({
    where: { key: PRODUCT_SEQUENCE_KEY },
    update: { value: { lastSequence: nextSeq } },
    create: { key: PRODUCT_SEQUENCE_KEY, value: { lastSequence: nextSeq } },
  });

  return candidate;
}
