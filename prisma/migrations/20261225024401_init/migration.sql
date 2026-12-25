-- CreateTable
CREATE TABLE "CashIn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME,
    "isInitialBalance" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,
    "sourceAccount" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CashOut" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transactionDate" DATETIME NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "adminFee" INTEGER NOT NULL DEFAULT 0,
    "includeAdminInTotal" BOOLEAN NOT NULL DEFAULT true,
    "totalAmount" INTEGER NOT NULL,
    "notes" TEXT,
    "receiptId" TEXT,
    "subWalletId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CashOut_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "Receipt" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CashOut_subWalletId_fkey" FOREIGN KEY ("subWalletId") REFERENCES "SubWallet" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "receiptNumber" INTEGER,
    "transactionType" TEXT NOT NULL,
    "merchantName" TEXT NOT NULL,
    "merchantLocation" TEXT,
    "sourceAccount" TEXT NOT NULL,
    "referenceNo" TEXT,
    "qrisRefNo" TEXT,
    "itemsJson" TEXT,
    "fileUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SubWallet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "allocatedAmount" INTEGER NOT NULL DEFAULT 0,
    "usedAmount" INTEGER NOT NULL DEFAULT 0,
    "adminFeeAmount" INTEGER NOT NULL DEFAULT 0,
    "refundedAmount" INTEGER NOT NULL DEFAULT 0,
    "remainingBalance" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Aktif',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "CashOut_receiptId_key" ON "CashOut"("receiptId");
