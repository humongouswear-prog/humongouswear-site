import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin/auth";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const email = await requireAdmin();
  return (
    <div className="flex min-h-dvh">
      <AdminNav email={email} />
      <main className="min-w-0 flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-16">
        <div className="mx-auto max-w-[1040px]">{children}</div>
      </main>
    </div>
  );
}
