import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const uploadRoot = path.resolve(process.cwd(), env.uploadDir);

function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

export function getStorageStatus() {
  return {
    provider: isCloudinaryConfigured() ? "cloudinary" : "local",
    configured: isCloudinaryConfigured(),
  };
}

export function resolveStoredPath(filename) {
  return path.join(uploadRoot, path.basename(filename));
}

export async function saveUploadedFile(file) {
  const ext = path.extname(file.originalname).toLowerCase();
  const uniqueName = `${crypto.randomUUID()}${ext}`;

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "raw",
          folder: "neuraldesk",
          public_id: uniqueName,
        },
        (error, res) => (error ? reject(error) : resolve(res))
      );
      stream.end(file.buffer);
    });
    return { storagePath: result.secure_url };
  }

  await fs.mkdir(uploadRoot, { recursive: true });
  await fs.writeFile(resolveStoredPath(uniqueName), file.buffer);
  return { storagePath: uniqueName };
}

export async function readStoredFileBuffer(storagePath) {
  if (storagePath.startsWith("http://") || storagePath.startsWith("https://")) {
    let res = await fetch(storagePath);
    if (res.status === 401 && isCloudinaryConfigured()) {
      configureCloudinary();
      const match = storagePath.match(/\/neuraldesk\/([^/?#]+)/);
      if (match) {
        const signedUrl = cloudinary.utils.private_download_url(
          `neuraldesk/${match[1]}`,
          "",
          { resource_type: "raw", type: "upload" }
        );
        res = await fetch(signedUrl);
      }
    }
    if (!res.ok) {
      throw new Error(`Failed to fetch stored document (${res.status}).`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  return fs.readFile(resolveStoredPath(storagePath));
}

export async function deleteStoredFile(storagePath) {
  if (!storagePath) return;

  if (
    (storagePath.startsWith("http://") || storagePath.startsWith("https://")) &&
    isCloudinaryConfigured()
  ) {
    try {
      configureCloudinary();
      const match = storagePath.match(/\/neuraldesk\/([^/?#]+)/);
      if (match) {
        await cloudinary.uploader.destroy(`neuraldesk/${match[1]}`, {
          resource_type: "raw",
        });
      }
    } catch (err) {
      console.warn("[Cloudinary] Failed to delete file:", err.message);
    }
    return;
  }

  try {
    await fs.unlink(resolveStoredPath(storagePath));
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.warn("[Storage] Failed to delete file:", err.message);
    }
  }
}
