import { NextRequest, NextResponse } from "next/server";
import { uploadImageToCloudinary } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const image = body?.image as string | undefined;
    const folder = (body?.folder as string | undefined) || "saaf-karachi/piles";

    if (!image) {
      return NextResponse.json(
        { error: "Missing image payload" },
        { status: 400 }
      );
    }

    const result = await uploadImageToCloudinary(image, folder);
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}
