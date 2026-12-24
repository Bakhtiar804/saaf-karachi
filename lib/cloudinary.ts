import { v2 as cloudinary } from "cloudinary";

const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadImageToCloudinary(
  dataUriOrUrl: string,
  folder = "saaf-karachi"
): Promise<{ url: string; provider: "cloudinary" | "inline" }> {
  if (!isConfigured) {
    return { url: dataUriOrUrl, provider: "inline" };
  }

  const res = await cloudinary.uploader.upload(dataUriOrUrl, {
    folder,
    resource_type: "image",
  });

  return { url: res.secure_url, provider: "cloudinary" };
}
