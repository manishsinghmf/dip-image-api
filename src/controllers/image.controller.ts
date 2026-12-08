
import type { Request, Response, NextFunction } from "express";
import { unlink } from "node:fs/promises";
import path from "node:path";
import prisma from "../config/prisma.js";

export async function uploadImage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required",
      });
    }

    const file = req.file;

    const originalRustfsKey = `originals/${file.filename}`;

    try {
      const imageJob = await prisma.imageJob.create({
        data: {
          originalFilename: file.originalname,
          originalRustfsKey,
          mimeType: file.mimetype,
          sizeBytes: file.size,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Image uploaded successfully",
        data: {
          id: imageJob.id,
          originalFilename: imageJob.originalFilename,
          status: imageJob.status,
          createdAt: imageJob.createdAt,
        },
      });
    } catch (error) {
      // Remove the uploaded file if database insertion fails.
      await unlink(file.path).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    next(error);
  }
}

export async function getImageJob(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid image job ID",
      });
    }
    const imageJob = await prisma.imageJob.findUnique({
      where: { id },
    });

    if (!imageJob) {
      return res.status(404).json({
        success: false,
        message: "Image job not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: imageJob,
    });
  } catch (error) {
    next(error);
  }
}
