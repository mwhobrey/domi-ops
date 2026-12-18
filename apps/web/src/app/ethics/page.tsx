import Link from "next/link";
import { EthicsStatement } from "@domi-ops/marketing-ui";
import { assistantConsentQuery } from "../../lib/mcp";

export const metadata = {
  title: "Ethics | Domi Ops",
};

export default async function EthicsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const consentQuery = assistantConsentQuery(await searchParams);

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <EthicsStatement />
      <p className="mt-10 text-sm">
        <Link
          href={consentQuery ? `/login?${consentQuery}` : "/login"}
          className="text-[var(--color-accent)] underline hover:text-[var(--color-text)]"
        >
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
