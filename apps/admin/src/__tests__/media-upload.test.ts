import { describe, expect, it } from "vitest";
import {
  computeCompressionPercent,
  formatBytes,
  validateImageFile,
} from "@/shared/components/media/image-compression";
import { IMAGE_GUIDELINES } from "@/shared/components/media/image-guidelines";
import { resolveAbsoluteMediaUrl } from "@/shared/utils/media-url";

describe("Image Compression & Media Guidelines", () => {
  it("formats byte sizes cleanly across KB, MB, and GB", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(150 * 1024)).toBe("150.0 KB");
    expect(formatBytes(10 * 1024 * 1024)).toBe("10.00 MB");
    expect(formatBytes(1024 * 1024 * 1024)).toBe("1.00 GB");
  });

  it("computes compression savings percentage", () => {
    expect(computeCompressionPercent(1000 * 1024, 150 * 1024)).toBe(85);
    expect(computeCompressionPercent(100, 100)).toBe(0);
  });

  it("validates supported formats and large file limits safely", () => {
    const validWebp = { name: "photo.webp", type: "image/webp", size: 1024 * 1024 } as File;
    const validLarge = { name: "huge.png", type: "image/png", size: 100 * 1024 * 1024 } as File;
    const invalidPdf = { name: "doc.pdf", type: "application/pdf", size: 1024 } as File;
    const tooLarge = { name: "over.jpg", type: "image/jpeg", size: 1025 * 1024 * 1024 } as File;

    expect(validateImageFile(validWebp, 1024)).toBeNull();
    expect(validateImageFile(validLarge, 1024)).toBeNull();
    expect(validateImageFile(invalidPdf, 1024)).toContain("JPG, JPEG, PNG, or WebP");
    expect(validateImageFile(tooLarge, 1024)).toContain("exceeds");
  });

  it("exposes exact recommended dimensions for every admin preset", () => {
    expect(IMAGE_GUIDELINES.banner).toMatchObject({ width: 1920, height: 920, aspectRatio: "1920:920 (~2:1)" });
    expect(IMAGE_GUIDELINES.mobile_banner).toMatchObject({ width: 750, height: 900, aspectRatio: "5:6" });
    expect(IMAGE_GUIDELINES.product).toMatchObject({ width: 1000, height: 1000, aspectRatio: "1:1" });
    expect(IMAGE_GUIDELINES.category).toMatchObject({ width: 500, height: 500, aspectRatio: "1:1" });
    expect(IMAGE_GUIDELINES.brand).toMatchObject({ width: 500, height: 500, aspectRatio: "1:1" });
    expect(IMAGE_GUIDELINES.subcategory).toMatchObject({ width: 500, height: 500, aspectRatio: "1:1" });
    expect(IMAGE_GUIDELINES.promo).toMatchObject({ width: 1200, height: 1200, aspectRatio: "1:1" });
    expect(IMAGE_GUIDELINES.profile).toMatchObject({ width: 500, height: 500, aspectRatio: "1:1" });
  });

  it("resolves relative /api/media paths to absolute URLs for mobile clients", () => {
    expect(
      resolveAbsoluteMediaUrl(
        "/api/media/product/item.webp",
        "https://admin.vrmall.in/api/mobile/home"
      )
    ).toBe("https://admin.vrmall.in/api/media/product/item.webp");
    expect(
      resolveAbsoluteMediaUrl(
        "https://cdn.example.com/a.webp",
        "https://admin.vrmall.in/api/mobile/home"
      )
    ).toBe("https://cdn.example.com/a.webp");
  });
});
