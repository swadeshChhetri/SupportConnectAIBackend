-- CreateEnum
CREATE TYPE "OrgStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'SUPER_ADMIN';

-- AlterTable
ALTER TABLE "Org" ADD COLUMN     "status" "OrgStatus" NOT NULL DEFAULT 'ACTIVE';
