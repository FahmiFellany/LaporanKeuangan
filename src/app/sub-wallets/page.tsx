import { prisma } from "@/lib/prisma";
import { SubWalletsClient } from "@/components/SubWalletsClient";

export const dynamic = "force-dynamic";

export default async function SubWalletsPage() {
  const rows = await prisma.subWallet.findMany({
    include: {
      _count: { select: { cashOuts: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  const initialItems = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return <SubWalletsClient initialItems={initialItems} />;
}
