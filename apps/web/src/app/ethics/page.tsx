import Link from "next/link";
import { EthicsStatement } from "@domi-ops/marketing-ui";

export const metadata = {
  title: "Ethics | Domi Ops",
};

export default function EthicsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <EthicsStatement />
      <p className="mt-10 text-sm">
        <Link href="/login" className="text-[var(--color-accent)] underline hover:text-[var(--color-text)]">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
