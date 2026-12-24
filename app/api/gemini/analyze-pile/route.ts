import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function detectMimeFromBuffer(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  // GIF: GIF8
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38
  ) {
    return "image/gif";
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function extractJson(text: string) {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imageBase64 = body?.imageBase64 as string | undefined;
    const title = (body?.title as string | undefined) || "Uploaded photo";

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Please upload an image to analyze." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Gemini AI is not configured (GEMINI_API_KEY missing in server .env).",
        },
        { status: 503 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;
    const imageBuffer = Buffer.from(base64Data, "base64");
    const detectedMime = detectMimeFromBuffer(imageBuffer);
    const mimeMatch = imageBase64.match(
      /^data:(image\/[a-zA-Z0-9+.-]+);base64,/
    );
    const mimeType = detectedMime || (mimeMatch ? mimeMatch[1] : "");

    if (!detectedMime || !SUPPORTED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        {
          error:
            "Unsupported or corrupted image format. Please upload a valid JPG, PNG, or WebP photo.",
        },
        { status: 400 }
      );
    }

    const prompt = `You are Saaf Karachi's waste verification & circular-economy AI.
Carefully inspect the uploaded image (user title: "${title}").

FIRST, determine if this image actually shows real garbage, litter, dumped waste, overflowing bin, construction debris, sewage/drain blockage, or recyclable waste materials (plastic bottles, scrap metal, cardboard, e-waste, food waste, tyres, etc.).

- If it does NOT show garbage/waste (for example: a QR code, screenshot, meme, document, selfie, empty clean street, logo, food plate being served, animal, car, etc.):
  Set "isGarbage": false, set "detectedSubject" to what the image actually shows, write a clear 1-sentence "summary" explaining why it was rejected, "hazardWarning": null, and "recyclableItems": [].

- If it DOES show garbage/waste:
  Set "isGarbage": true, set "detectedSubject" to a short label (e.g. "Mixed street garbage pile"), identify the visible materials with approximate percentage share (summing near 100%), whether each is recyclable, and the suggested circular conversion pathway. Do NOT estimate money or PKR prices from a photo.

Return ONLY valid JSON matching this exact shape:
{
  "isGarbage": boolean,
  "detectedSubject": "short description of what is actually in the photo",
  "summary": "1 concise sentence describing the photo or rejection reason",
  "hazardWarning": "optional short warning if medical/e-waste/blocked drain, else null",
  "recyclableItems": [
    {
      "material": "e.g. PET / HDPE Plastic",
      "estimatedPercent": number,
      "recyclable": boolean,
      "suggestedConversion": "e.g. Mechanical Recycling (Flakes & Pellets)"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: base64Data } },
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try another photo." },
        { status: 502 }
      );
    }

    const parsed = extractJson(text);
    const isGarbage = Boolean(parsed?.isGarbage);

    return NextResponse.json({
      analyzed: true,
      provider: GEMINI_MODEL,
      isGarbage,
      detectedSubject:
        typeof parsed?.detectedSubject === "string"
          ? parsed.detectedSubject
          : isGarbage
            ? "Garbage pile"
            : "Non-waste image",
      summary:
        typeof parsed?.summary === "string"
          ? parsed.summary
          : isGarbage
            ? "Garbage waste detected in image."
            : "This image does not appear to contain garbage or recyclable waste.",
      hazardWarning:
        typeof parsed?.hazardWarning === "string" ? parsed.hazardWarning : null,
      recyclableItems:
        isGarbage && Array.isArray(parsed?.recyclableItems)
          ? parsed.recyclableItems.map(
              (item: {
                material?: string;
                estimatedPercent?: number;
                recyclable?: boolean;
                suggestedConversion?: string;
              }) => ({
                material: String(item?.material || "Mixed Waste"),
                estimatedPercent: Number(item?.estimatedPercent) || 0,
                recyclable: Boolean(item?.recyclable),
                suggestedConversion: String(
                  item?.suggestedConversion || "Hub Sorting"
                ),
                estimatedValuePkr: 0,
              })
            )
          : [],
      totalEstimatedValuePkr: 0,
    });
  } catch (err) {
    console.error("Gemini vision error:", err);
    const rawMessage =
      err instanceof Error ? err.message : "Unexpected Gemini API error";
    const friendlyMessage = rawMessage.includes("Unable to process input image")
      ? "Gemini could not read this image. Please upload a clear JPG, PNG, or WebP photo."
      : rawMessage;
    return NextResponse.json(
      {
        error: `Gemini AI scan failed: ${friendlyMessage}`,
      },
      { status: 502 }
    );
  }
}
