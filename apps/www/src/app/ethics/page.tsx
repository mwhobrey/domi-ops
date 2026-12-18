import {
  EthicsStatement,
  MarketingShell,
  resolveMarketingUrls,
} from "@domi-ops/marketing-ui";
import { ETHICS_METADATA } from "@/lib/page-metadata";

export const metadata = ETHICS_METADATA;
export const dynamic = "force-dynamic";

export default function EthicsPage() {
  const urls = resolveMarketingUrls();

  return (
    <MarketingShell urls={urls}>
      <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <EthicsStatement />
      </article>
    </MarketingShell>
  );
}
