-- CreateTable
CREATE TABLE "ApiAuditLog" (
    "id" UUID NOT NULL,
    "requestId" TEXT NOT NULL,
    "apiKeyId" UUID,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ApiAuditLog_requestId_key" ON "ApiAuditLog"("requestId");

-- CreateIndex
CREATE INDEX "ApiAuditLog_apiKeyId_createdAt_idx" ON "ApiAuditLog"("apiKeyId", "createdAt");

-- CreateIndex
CREATE INDEX "ApiAuditLog_createdAt_idx" ON "ApiAuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "ApiAuditLog" ADD CONSTRAINT "ApiAuditLog_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "ApiKey"("id") ON DELETE SET NULL ON UPDATE CASCADE;
