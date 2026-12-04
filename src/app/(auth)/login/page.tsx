import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AuthShell from "@/components/auth-shell";
import LoginForm from "@/components/login-form";

export const metadata: Metadata = { title: "Masuk — Timesheet App" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <AuthShell
      title="Selamat datang kembali"
      subtitle="Masuk untuk mengelola timesheet Anda."
      footer={
        <>
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Daftar sekarang
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
