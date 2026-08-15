CREATE TYPE "ClickDeviceType" AS ENUM ('UNKNOWN', 'DESKTOP', 'MOBILE', 'TABLET', 'BOT');

ALTER TABLE "ClickEvent"
  DROP COLUMN "referrer",
  DROP COLUMN "userAgent",
  DROP COLUMN "ipHash",
  ADD COLUMN "countryCode" VARCHAR(2),
  ADD COLUMN "regionCode" VARCHAR(32),
  ADD COLUMN "deviceType" "ClickDeviceType" NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN "osFamily" VARCHAR(32),
  ADD COLUMN "browserFamily" VARCHAR(32),
  ADD COLUMN "referrerHost" VARCHAR(253),
  ADD COLUMN "language" VARCHAR(16),
  ADD COLUMN "utmSource" VARCHAR(100),
  ADD COLUMN "utmMedium" VARCHAR(100),
  ADD COLUMN "utmCampaign" VARCHAR(100),
  ADD COLUMN "utmContent" VARCHAR(100),
  ADD COLUMN "isBot" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "visitorDayHash" VARCHAR(64);

CREATE INDEX "ClickEvent_shortLinkId_countryCode_idx" ON "ClickEvent"("shortLinkId", "countryCode");
CREATE INDEX "ClickEvent_shortLinkId_deviceType_idx" ON "ClickEvent"("shortLinkId", "deviceType");
CREATE INDEX "ClickEvent_shortLinkId_visitorDayHash_idx" ON "ClickEvent"("shortLinkId", "visitorDayHash");
