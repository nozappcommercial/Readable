import { AppNav } from "@/core/components/AppNav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <main className="mx-auto max-w-2xl px-4 pb-28 pt-8">{children}</main>
      <AppNav />
    </>
  );
}
