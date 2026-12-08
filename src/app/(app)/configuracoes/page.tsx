import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Section } from "@/components/ui";
import { FeaturesForm, PasswordForm, ProfileForm } from "./settings-forms";
import { isUsernameAccount, USERNAME_EMAIL_DOMAIN } from "@/lib/usernames";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name, bio").eq("id", viewer.id).maybeSingle();

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Configurações"
        description={
          viewer.isTeacher
            ? "Escolha as funcionalidades que você vai usar. O menu e as telas mostram só o que estiver ativado."
            : "Seus dados na plataforma."
        }
      />
      {viewer.isTeacher ? (
        <Section title="Funcionalidades">
          <FeaturesForm enabled={viewer.enabledFeatures} />
        </Section>
      ) : null}
      <Section title="Perfil">
        <ProfileForm fullName={profile?.full_name ?? viewer.fullName} bio={profile?.bio ?? ""} />
      </Section>
      <Section title="Senha">
        <PasswordForm
          login={isUsernameAccount(viewer.email) ? viewer.email.replace(`@${USERNAME_EMAIL_DOMAIN}`, "") : viewer.email}
        />
      </Section>
    </div>
  );
}
