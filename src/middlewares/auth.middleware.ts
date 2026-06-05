// // src/middlewares/auth.middleware.ts
// import type { Request, Response, NextFunction } from "express";
// // auth.middleware.ts
// import { prisma } from "../config/db";
// import { verifyToken } from "../utils/jwt";
// import { Role } from "@prisma/client";


// export const requireAuth = async (req, res, next) => {
//   try {
//     const authHeader = req.headers.authorization;
//     if (!authHeader?.startsWith("Bearer ")) {
//       return res.status(401).json({ success: false, message: "Unauthorized" });
//     }

//     const token = authHeader.split(" ")[1];
//     const payload = await verifyToken(token);

//     console.log("🔐 JWT PAYLOAD", payload);

//     if (!payload?.userId || !payload?.role) {
//       return res.status(401).json({ success: false, message: "Invalid token" });
//     }

//     // 🔐 SOURCE OF TRUTH
//     const user = await prisma.user.findUnique({
//       where: { id: payload.userId },
//       select: {
//         id: true,
//         role: true,
//         orgId: true,
//         status: true,
//         org: {
//           select: {
//             status: true,
//           },
//         },
//       },
//     });

//     console.log("🧑 DB USER ROLE", {
//       userId: user?.id,
//       role: user?.role,
//       orgId: user?.orgId,
//     });

//     if (!user) {
//       return res.status(401).json({ success: false, message: "Unauthorized" });
//     }

//     if (user.status !== "ACTIVE" && user.role !== "SUPER_ADMIN") {
//       return res.status(403).json({
//         success: false,
//         message: "User not active",
//       });
//     }

//     if (
//       user.role !== "SUPER_ADMIN" &&
//       user.orgId &&
//       user.org?.status === "DISABLED"
//     ) {
//       return res.status(403).json({
//         success: false,
//         message: "Organization is disabled",
//       });
//     }



//     req.user = {
//       userId: user.id,
//       role: user.role,
//       orgId: user.orgId ?? null,
//       isPlatformAdmin: user.role === "SUPER_ADMIN",
//     };

//     next();
//   } catch {
//     return res.status(401).json({ success: false, message: "Unauthorized" });
//   }
// };

// /* ─────────────────────────────────────────────
//    AUTHORIZATION — ARE YOU ALLOWED?
// ───────────────────────────────────────────── */
// export const requireRole =

//   (...roles: Role[]) =>
//     (req: Request, res: Response, next: NextFunction) => {
//       if (!req.user) {
//         return res.status(401).json({
//           success: false,
//           message: "Unauthorized",
//         });
//       }

//       // 🔴 PLACE THE LOG RIGHT HERE
//       if (!roles.includes(req.user.role)) {
//         console.log("⛔ ROLE CHECK FAILED", {
//           required: roles,
//           actual: req.user.role,
//           userId: req.user.userId,
//           orgId: req.user.orgId,
//           path: req.originalUrl,
//           method: req.method,
//         });

//         return res.status(403).json({
//           success: false,
//           message: "Forbidden",
//         });
//       }

//       next();
//     };



import type { Request, Response, NextFunction } from "express";
import { prisma } from "../config/db.js";
import { verifyToken } from "../utils/jwt.js";
import { Role } from "@prisma/client";

/* ─────────────────────────────────────────────
   AUTHENTICATION — WHO ARE YOU?
───────────────────────────────────────────── */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const token = authHeader.split(" ")[1];
    const payload = await verifyToken(token);

    if (!payload?.userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    // 🔐 SOURCE OF TRUTH (single DB query)
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        role: true,
        orgId: true,
        status: true,
        org: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    /* ─────────────
       USER STATUS CHECK
    ───────────── */
    if (user.role !== "SUPER_ADMIN" && user.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "User is not active",
      });
    }

    /* ─────────────
       ORG STATUS CHECK
    ───────────── */
    if (user.role !== "SUPER_ADMIN") {
      if (!user.org) {
        return res.status(403).json({
          success: false,
          message: "Organization not found",
        });
      }

      if (user.org.status === "DISABLED") {
        return res.status(403).json({
          success: false,
          message: "Organization is disabled",
        });
      }
    }

    /* ─────────────
       ATTACH USER CONTEXT
    ───────────── */
    req.user = {
      userId: user.id,
      role: user.role,
      orgId: user.orgId ?? null,
      isPlatformAdmin: user.role === "SUPER_ADMIN",
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }
};

/* ─────────────────────────────────────────────
   AUTHORIZATION — ARE YOU ALLOWED?
───────────────────────────────────────────── */
export const requireRole =
  (...roles: Role[]) =>
    (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden",
        });
      }

      next();
    };
