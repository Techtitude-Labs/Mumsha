import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/shop/logo";
import { getAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  const { shopName, logoUrl } = await getSettings();
  return (
    <main className="flex flex-1 items-center justify-center bg-black px-4 py-12">
      <div className="w-full max-w-sm bg-white">
        <div className="flex justify-center bg-black px-6 py-5">
          <Logo shopName={shopName} logoUrl={logoUrl} className="h-20 max-w-full" />
        </div>
        <div className="p-6">
          <h1 className="mb-5 text-xl font-bold uppercase">Admin sign in</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
