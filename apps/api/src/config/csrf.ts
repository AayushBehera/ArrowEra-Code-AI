import { doubleCsrf } from "csrf-csrf";
import { Request, Response, NextFunction } from "express";

const CSRF_SECRET = process.env.JWT_SECRET || "arrowera_secure_csrf_secret_32_bytes_min";

export const {
  invalidCsrfTokenError,
  generateToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => CSRF_SECRET,
  cookieName: "x-csrf-token",
  cookieOptions: {
    sameSite: "lax",
    path: "/",
    secure: false, // set to false so it works across dev HTTP and Cloud Run reverse proxy
    httpOnly: true,
  },
  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],
  getCsrfTokenFromRequest: (req: Request) => req.headers["x-csrf-token"] as string,
} as any) as any;

// Middleware to expose CSRF token retrieval endpoint
export function csrfTokenHandler(req: Request, res: Response) {
  const csrfToken = generateToken(req, res);
  return res.json({ csrfToken });
}

// Error handling middleware for CSRF validation failures
export function handleCsrfError(err: any, req: Request, res: Response, next: NextFunction) {
  if (err === invalidCsrfTokenError || err?.code === "EBADCSRFTOKEN") {
    return res.status(403).json({
      error: "Invalid or missing CSRF token. Please fetch a valid token from /api/csrf-token and pass it in the 'x-csrf-token' header.",
    });
  }
  return next(err);
}
