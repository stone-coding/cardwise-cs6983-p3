-- #22 admin catalog editor: soft archive plus "who changed it" audit field.
-- AlterTable
ALTER TABLE "CardProduct" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "updatedById" TEXT;

-- AddForeignKey
ALTER TABLE "CardProduct" ADD CONSTRAINT "CardProduct_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
