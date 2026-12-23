-- Lets a listing keep its area and town off the public site.
ALTER TABLE "Property" ADD COLUMN "hideLocation" BOOLEAN NOT NULL DEFAULT false;
