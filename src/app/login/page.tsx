import { authCallbackUrl } from "@/lib/site-url";
import LoginButton from "./login-button";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const redirectTo = authCallbackUrl();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <h1 className="font-serif text-5xl">Chisa</h1>
      <div className="h-px w-24 bg-thread" />
      <p className="text-mute">Masuk untuk bertemu Chisa.</p>
      {error && <p role="alert" className="text-thread">Login gagal atau dibatalkan. Coba lagi.</p>}
      <LoginButton redirectTo={redirectTo} />
    </main>
  );
}
