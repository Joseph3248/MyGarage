import { ImageResponse } from "next/og";

const SIZES: Record<string, { px: number; maskable: boolean }> = {
  "180": { px: 180, maskable: false },
  "192": { px: 192, maskable: false },
  "512": { px: 512, maskable: false },
  "512-maskable": { px: 512, maskable: true },
};

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const s = SIZES[size];
  if (!s) return new Response("Not found", { status: 404 });
  // Ícono "maskable": el símbolo ocupa la zona segura central (80 %)
  const glyph = Math.round(s.px * (s.maskable ? 0.45 : 0.56));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg,#0a84ff,#0050c8)", borderRadius: s.maskable ? 0 : Math.round(s.px * 0.22), fontSize: glyph }}>
        🔧
      </div>
    ),
    { width: s.px, height: s.px },
  );
}
