-- Add separate occupancy counters
ALTER TABLE "SiteCrowdState"
ADD COLUMN "manualOccupancy" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "qrOccupancy" INTEGER NOT NULL DEFAULT 0;

-- Preserve existing occupancy as manual occupancy
UPDATE "SiteCrowdState"
SET
    "manualOccupancy" = COALESCE("currentOccupancy", 0),
    "qrOccupancy" = 0;