import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import httpError from "../utils/httpError.js";

const getConfiguredCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw httpError(503, "Verification document storage is not configured.");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
};

export const uploadVerificationDocument = (file) =>
  new Promise((resolve, reject) => {
    const client = getConfiguredCloudinary();
    const folder = process.env.CLOUDINARY_VERIFICATION_FOLDER || "rekindly/verification";
    const extension = file.mimetype === "application/pdf"
      ? "pdf"
      : file.mimetype === "image/png"
        ? "png"
        : "jpg";

    client.uploader.upload_stream(
      {
        folder,
        public_id: `${randomUUID()}.${extension}`,
        resource_type: "raw",
        type: "private",
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve({
          publicId: result.public_id,
          format: result.format || extension,
        });
      },
    ).end(file.buffer);
  });

export const deleteVerificationDocument = async (publicId) => {
  const client = getConfiguredCloudinary();
  const result = await client.uploader.destroy(publicId, {
    resource_type: "raw",
    type: "private",
    invalidate: true,
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary did not confirm verification document deletion.");
  }
};

export const createVerificationDocumentUrl = (document) => {
  const client = getConfiguredCloudinary();
  return client.utils.private_download_url(document.publicId, document.format, {
    resource_type: "raw",
    type: "private",
    expires_at: Math.floor(Date.now() / 1000) + 300,
    attachment: true,
  });
};
