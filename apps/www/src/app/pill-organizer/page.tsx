import { MARKETING_SCREENSHOTS } from "@domi-ops/marketing-ui";
import { AudiencePage } from "@/components/AudiencePage";
import { FAQ_ITEMS } from "@/lib/faq";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "Pill Organizer & Medication Refill Tracker | Domi Ops",
  description: "Plan pill organizer fills by person and compartment, work through each bottle, and track medication refill requests with a supply estimate you confirm.",
  path: "/pill-organizer",
});
export const dynamic = "force-dynamic";

export default function PillOrganizerPage() {
  return <AudiencePage
    eyebrow="Pill organizer and refill tracking"
    headline={<>Know what goes in each compartment, <span className="text-gradient">one bottle at a time.</span></>}
    lead="Set up each person's pill organizer, map dose times to compartments, and follow a filling session through the bottles. Keep the next fill and refill requests in the same household record."
    hero={{ shot: MARKETING_SCREENSHOTS.health, alt: "Domi Ops Health overview with sample household medications and dose groups" }}
    heroCaption="The sample household's Health overview. Organizer plans and supply tracking live on the Medications tab."
    pillars={[
      { title: "Set up the organizer you use", body: "Choose how often to fill, how many days a fill covers, and names for compartments such as Morning and Night. Map scheduled dose times to those compartments for each person." },
      { title: "Fill by bottle", body: "A filling session shows which pills go in which compartments and how many days you are filling. Save one medication and move on to the next. If a bottle runs short, fill fewer days and finish later." },
      { title: "Keep a supply estimate you can correct", body: "Enter the amount outside the organizer in pills for supported fixed-dose medications, or days for other medications. Domi Ops combines it with organizer coverage to estimate when supply runs out. Confirm the estimate when your supply changes." },
      { title: "Follow refills from requested to received", body: "Choose a refill lead time, see what needs attention by pharmacy, then record when you have requested and received a refill. Marking a request records your action; it does not contact the pharmacy for you." },
    ]}
    gallery={[]}
    notYet={{ title: "Filling and taking are separate records", body: "Filling an organizer never marks doses as taken. Supply is an estimate, not live inventory, and dose logs do not change it. Follow the medication instructions from your clinician or pharmacist; Domi Ops is a household tool, not a medical device or prescribing service." }}
    faq={FAQ_ITEMS.filter((i) => ["Can it help me fill a pill organizer and remember refills?", "Does it know how many pills are left?", "Who can see and edit a family member's health records?"].includes(i.q))}
    related={[{ href: "/health", label: "Family medication and health tracking" }, { href: "/health-trends", label: "Compare health trends" }]}
    closing={{ title: "Explore Health with sample data", body: "Try the shared demo before setting up your household. Use fictional information in the sandbox." }}
  />;
}
