import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Accedi" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-2 font-serif text-3xl font-semibold">La tua libreria</h1>
      <p className="mb-8 text-stone-600 dark:text-stone-400">Accedi per ritrovare i tuoi libri.</p>
      <LoginForm />
    </main>
  );
}
