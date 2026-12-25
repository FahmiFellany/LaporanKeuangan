import { subWalletModel } from "@/models/SubWalletModel";
import { SubWalletsView } from "@/views/sub-wallets/SubWalletsView";

export const dynamic = "force-dynamic";

export default async function SubWalletsPage() {
  const initialItems = await subWalletModel.findAll();
  return <SubWalletsView initialItems={initialItems} />;
}
