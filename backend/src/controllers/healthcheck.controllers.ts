import { Request, Response } from "express";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const healthCheck = asyncHandler(async (_req: Request, res: Response) => {
  return res.status(200).json(new ApiResponse(200, "OK", "HealthCheck Passed"));
});

export { healthCheck };
