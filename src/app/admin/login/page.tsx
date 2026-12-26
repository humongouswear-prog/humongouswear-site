import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Hippo } from "@/components/brand/Hippo";
import { LoginForm } from "@/components/admin/LoginForm";
import { LanguageToggle } from "@/components/admin/AdminNav";
import { devSignIn } from "@/lib/admin/actions";
import { devSignInAllowed, firstAdminEmail, getAdminEmail, supabaseAuth } from "@/lib/admin/auth";
import { supabaseEnv } from "@/lib/supabase-env";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdminEmail()) redirect("/admin");
  const t = await getTranslations("admin.login");
  const { error } = await searchParams;
  const devEmail = devSignInAllowed ? await firstAdminEmail() : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center px-6 py-16">
      <div className="w-fit overflow-hidden" aria-hidden="true">
        <Hippo variant="purple" className="block h-12 w-auto" />
      </div>
      <hr className="waterline" />
      <h1 className="mt-8 text-h2 font-extralight">{t("title")}</h1>
      {error && <p className="mt-4 bg-mist px-4 py-3 text-meta" role="alert">{t("linkFailed")}</p>}

      {supabaseAuth && (
        <>
          <p className="mt-3 text-stone">{t("body")}</p>
          <LoginForm />
        </>
      )}

      {/* Without Supabase's address and public key there is no way to sign in: say so instead of a blank page. */}
      {!supabaseAuth && !devSignInAllowed && (
        <div className="mt-4 bg-mist px-4 py-3" role="status">
          <p>{t("notSetUp")}</p>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-meta">
            {supabaseEnv.problems.map((p) => (
              <li key={p}>{t(`problems.${p}`)}</li>
            ))}
          </ul>
        </div>
      )}

      {devSignInAllowed && (
        <section className="mt-8 border-s-[3px] border-hippo ps-5">
          <h2 className="font-medium">{t("devTitle")}</h2>
          <p className="mt-2 text-meta text-stone">{t("devBody")}</p>
          {devEmail ? (
            <form action={devSignIn} className="mt-4">
              <p className="mb-3 break-all text-meta" dir="ltr" style={{ textAlign: "start" }}>{devEmail}</p>
              <button type="submit" className="btn btn-primary">
                {t("devButton")}
              </button>
            </form>
          ) : (
            <p className="mt-4 text-meta">{t("noAdmins")}</p>
          )}
        </section>
      )}
      <div className="mt-10">
        <LanguageToggle />
      </div>
    </main>
  );
}
