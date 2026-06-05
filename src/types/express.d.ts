import { Role } from "@prisma/client";
import "express-serve-static-core";

declare module "express-serve-static-core" {
  interface Request {
    user?: {
      userId: string;
      orgId: string | null;
      role: Role;
      isPlatformAdmin: boolean;
    };
    orgId?: string;
  }
}