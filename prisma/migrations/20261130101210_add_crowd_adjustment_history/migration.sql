-- CreateTable
CREATE TABLE "CrowdAdjustment" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "change" INTEGER NOT NULL,
    "manualOccupancyAfter" INTEGER NOT NULL,
    "totalOccupancyAfter" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CrowdAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CrowdAdjustment_siteId_createdAt_idx" ON "CrowdAdjustment"("siteId", "createdAt");

-- CreateIndex
CREATE INDEX "CrowdAdjustment_staffId_createdAt_idx" ON "CrowdAdjustment"("staffId", "createdAt");

-- AddForeignKey
ALTER TABLE "CrowdAdjustment" ADD CONSTRAINT "CrowdAdjustment_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "HeritageSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrowdAdjustment" ADD CONSTRAINT "CrowdAdjustment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
