import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  return NextResponse.json({
    id,
    status: body.status || "claimed",
    claimedBy: body.claimedBy || "Volunteer",
    afterPhotoUrl: body.afterPhotoUrl,
    updatedAt: new Date().toISOString(),
  });
}
