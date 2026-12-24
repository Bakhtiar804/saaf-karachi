import { NextRequest, NextResponse } from "next/server";

/**
 * OWNER: Person 1 (shared with Mobile App)
 * Plug in @google/genai + process.env.GEMINI_API_KEY here to analyze uploaded pile photos.
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const hasImage = Boolean(body?.imageBase64 || body?.photoUrl);

  return NextResponse.json({
    analyzed: hasImage,
    summary:
      "Detected recyclable PET/HDPE plastic, cardboard, and organic food waste.",
    totalEstimatedValuePkr: 4800,
    recyclableItems: [
      {
        material: "PET / HDPE Plastic",
        estimatedPercent: 35,
        recyclable: true,
        suggestedConversion: "Mechanical Recycling (Flakes & Pellets)",
        estimatedValuePkr: 3200,
      },
      {
        material: "Food & Organic Waste",
        estimatedPercent: 50,
        recyclable: true,
        suggestedConversion: "Anaerobic Digestion (Biogas & Fertilizer)",
        estimatedValuePkr: 1600,
      },
    ],
  });
}
