import { MARKETING_SCREENSHOTS } from "@domi-ops/marketing-ui";
import { AudiencePage } from "@/components/AudiencePage";
import { FAQ_ITEMS } from "@/lib/faq";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "ChatGPT for Household Shopping & Chores | Domi Ops",
  description: "Connect Domi Ops Cloud to ChatGPT for a read-only household shopping and chores briefing. Review what's on your list and which chores need attention.",
  path: "/chatgpt",
});
export const dynamic = "force-dynamic";

export default function ChatGPTPage() {
  return <AudiencePage
    eyebrow="Domi Ops in ChatGPT"
    headline={<>Ask about your shopping and chores <span className="text-gradient">in ChatGPT.</span></>}
    lead="Domi Ops Cloud households can connect the public read-only ChatGPT plugin to review household shopping and chores. Ask what's on the shopping list or which chores need attention, using the records your connection is allowed to read."
    hero={{ shot: MARKETING_SCREENSHOTS.shopping, alt: "Sample household shopping list in Domi Ops, one of the sources available to the ChatGPT connection" }}
    heroCaption="The shopping list in Domi Ops. This is the source app, not a ChatGPT conversation."
    pillars={[
      { title: "A briefing from your household records", body: "Ask ChatGPT to summarize your shopping list and chores before a store trip or a household check-in. The connection reads saved Domi Ops records; it does not need you to paste the list into a chat." },
      { title: "Connect your Cloud account", body: "Open the Domi Ops listing in ChatGPT, connect your Domi Ops Cloud account, and review the permissions you are granting. The connection respects the member's access and consent." },
      { title: "A clear read-only scope", body: "The public listing covers shopping and chores. It does not add or complete items, and it does not expose Health, calendar, School, or notes. Manage the underlying records in Domi Ops." },
      { title: "Self-hosting has its own setup", body: "The public Cloud listing does not connect to a self-hosted server. Self-host operators configure their own connection using the repository's MCP setup documentation." },
    ]}
    gallery={[]}
    notYet={{ title: "Choose what you share", body: "Connecting an assistant shares the permitted records with that provider to answer your request. Review both Domi Ops permissions and the provider's data settings. The public ChatGPT listing is a read-only shopping and chores connection; other integrations and capabilities have their own setup and availability." }}
    faq={FAQ_ITEMS.filter((i) => ["Can ChatGPT connect to Domi Ops?", "Do you sell or share my data?"].includes(i.q))}
    related={[
      { href: "https://chatgpt.com/plugins/plugin_asdk_app_6ae0aba26a6481919c67125a963fa4f9", label: "Open Domi Ops in ChatGPT" },
      { href: "https://github.com/mwhobrey/domi-ops/blob/main/docs/MCP_SETUP.md", label: "Self-host connection setup" },
    ]}
    closing={{ title: "See the household app first", body: "Explore shopping and chores in the sample-data demo, then connect your own Cloud household from the ChatGPT listing." }}
  />;
}
