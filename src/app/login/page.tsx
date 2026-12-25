import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth";
import { LoginView } from "@/views/auth/LoginView";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (!isAuthEnabled()) {
    redirect("/");
  }
  const params = await searchParams;
  return <LoginView nextPath={params.next || "/"} />;
}
