import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestNow } from "@/lib/time";
import { PLATFORM_FEE_PERCENT } from "@/lib/config";
import { formatDate, formatPrice } from "@/lib/format";
import { Badge, EmptyState, Notice, PageHeader, Section } from "@/components/ui";
import { ConfirmSubmit } from "@/components/form-controls";
import { disconnectMercadoPago } from "./actions";

export const metadata = { title: "Recebimentos" };

const results: Record<string, { tone: "success" | "error" | "info"; text: string }> = {
  conectado: { tone: "success", text: "Conta Mercado Pago conectada! As vendas dos seus cursos já caem nela." },
  cancelado: { tone: "info", text: "A conexão foi cancelada. Nada mudou." },
  erro: { tone: "error", text: "Não foi possível conectar a conta Mercado Pago. Tente de novo." },
  indisponivel: { tone: "error", text: "Os pagamentos ainda não foram ativados na plataforma." },
};

export default async function PayoutsPage({ searchParams }: PageProps<"/recebimentos">) {
  const { mp } = await searchParams;
  const viewer = await requireTeacher();
  const supabase = await createClient();
  const [{ data: account }, { data: sales }] = await Promise.all([
    // Os tokens ficam só no servidor; aqui lemos apenas se está conectado.
    createAdminClient()
      .from("mercadopago_accounts")
      .select("mp_user_id, connected_at, live_mode")
      .eq("teacher_id", viewer.id)
      .maybeSingle(),
    supabase
      .from("sales")
      .select("id, course_title, payment_method, value_cents, mp_fee_cents, platform_cents, teacher_cents, status, paid_at")
      .eq("teacher_id", viewer.id)
      .order("paid_at", { ascending: false })
      .limit(200),
  ]);

  const now = new Date(await requestNow());
  const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const paid = (sales ?? []).filter((s) => s.status === "paid");
  const thisMonth = paid.filter((s) => monthKey(new Date(s.paid_at)) === monthKey(now));
  const sum = (rows: typeof paid) => rows.reduce((t, s) => t + s.teacher_cents, 0);
  const result = results[String(mp ?? "")];

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Recebimentos"
        description={`As vendas dos seus cursos caem direto na sua conta Mercado Pago. A plataforma fica com ${PLATFORM_FEE_PERCENT}% do preço e o Mercado Pago desconta a taxa dele da sua parte.`}
      />

      {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
      {!account && !result ? (
        <Notice tone="error">
          Conecte sua conta Mercado Pago. Enquanto ela não estiver conectada, seus cursos pagos não podem ser comprados.
        </Notice>
      ) : null}

      <div className="mb-10 grid gap-4 sm:grid-cols-3">
        <Stat label="Você recebeu este mês" value={formatPrice(sum(thisMonth))} />
        <Stat label="Vendas este mês" value={String(thisMonth.length)} />
        <Stat label="Total recebido" value={formatPrice(sum(paid))} />
      </div>

      <Section title="Conta de recebimento">
        <div className="card flex flex-wrap items-center gap-4 p-5">
          <div className="min-w-0 flex-1">
            {account ? (
              <>
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  Mercado Pago conectado <Badge tone="accent">Ativo</Badge>
                  {account.live_mode === false ? <Badge tone="warning">Conta de teste</Badge> : null}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Conta nº {account.mp_user_id} · conectada em {formatDate(account.connected_at)}
                </p>
              </>
            ) : (
              <>
                <p className="font-medium">Conecte sua conta Mercado Pago</p>
                <p className="mt-1 text-sm text-muted">
                  Você entra na sua conta (ou cria uma, é grátis) e autoriza a plataforma a vender seus cursos. Não
                  precisa copiar nenhum código.
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Link comum (não <Link>): sai do site e vai para o Mercado Pago. */}
            <a href="/api/mercadopago/conectar" className={account ? "btn btn-secondary" : "btn btn-primary"}>
              {account ? "Conectar outra conta" : "Conectar Mercado Pago"}
            </a>
            {account ? (
              <form action={disconnectMercadoPago}>
                <ConfirmSubmit message="Desconectar o Mercado Pago? Seus cursos pagos param de vender até você conectar de novo.">
                  Desconectar
                </ConfirmSubmit>
              </form>
            ) : null}
          </div>
        </div>
      </Section>

      <Section title="Vendas">
        {(sales ?? []).length === 0 ? (
          <EmptyState title="Nenhuma venda ainda" description="As vendas dos seus cursos aparecem aqui assim que o pagamento é aprovado." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2.5 font-medium">Data</th>
                  <th className="px-4 py-2.5 font-medium">Curso</th>
                  <th className="px-4 py-2.5 font-medium">Forma</th>
                  <th className="px-4 py-2.5 text-right font-medium">Preço</th>
                  <th className="px-4 py-2.5 text-right font-medium">Taxas</th>
                  <th className="px-4 py-2.5 text-right font-medium">Você recebe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(sales ?? []).map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(s.paid_at)}</td>
                    <td className="px-4 py-3">
                      <span className="mr-2">{s.course_title}</span>
                      {s.status === "refunded" ? <Badge tone="warning">Estornada</Badge> : null}
                    </td>
                    <td className="px-4 py-3 text-muted">{s.payment_method}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{formatPrice(s.value_cents)}</td>
                    <td
                      className="px-4 py-3 text-right whitespace-nowrap text-muted"
                      title={`Mercado Pago ${formatPrice(s.mp_fee_cents)} + plataforma ${formatPrice(s.platform_cents)}`}
                    >
                      {formatPrice(s.mp_fee_cents + s.platform_cents)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                      {s.status === "refunded" ? "—" : formatPrice(s.teacher_cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
