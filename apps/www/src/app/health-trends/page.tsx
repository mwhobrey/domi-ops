import { AudiencePage } from "@/components/AudiencePage";
import { FAQ_ITEMS } from "@/lib/faq";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "Health Trends & Medication Comparison Tracker | Domi Ops",
  description: "Compare blood pressure, sleep, activity, pain and other tracked health trends alongside medication history. Review date ranges and same-day or next-day patterns.",
  path: "/health-trends",
});
export const dynamic = "force-dynamic";

export default function HealthTrendsPage() {
  return <AudiencePage
    eyebrow="Health trend comparisons"
    headline={<>See your health records <span className="text-gradient">alongside each other.</span></>}
    lead="Put blood pressure, sleep, activity, pain, nutrition, and medication history on a shared timeline. Review what changed in a date range and bring clearer questions to your next appointment."
    hero={{ shot: { priority: "p1", id: "health-trends", suffix: "desktop", width: 1280, height: 800 }, alt: "Domi Ops Health Trends screen with sample blood pressure readings over time" }}
    heroCaption="Health Trends with sample household data. Available comparisons depend on the records you log or import."
    pillars={[
      { title: "Choose the records to compare", body: "Select a person and a tracked metric, then compare it against another series. Available series include vitals, sleep, watch activity, exercise, pain, nutrition, scheduled medication adherence, and as-needed dose counts." },
      { title: "Put medication history in view", body: "Filter medications by name, group, schedule, or changes in the selected range. Show one medication or several so you can review the recorded timeline alongside your measurements." },
      { title: "Look at the same day or the next day", body: "The explorer summarizes correlation across overlapping daily records, with a same-day or next-day comparison. Missing or sparse records limit what the summary can tell you." },
      { title: "Review a useful date range", body: "Use date presets from a week to a year and before-and-after comparisons to inspect the records around a change. Compatible Withings devices can supply readings, activity, and sleep data when connected." },
    ]}
    gallery={[]}
    notYet={{ title: "Patterns are questions, not diagnoses", body: "Correlation does not show that a medication or activity caused a change. These are recorded household data, not controlled clinical evidence. Do not change medication based on a chart; discuss treatment questions with your clinician. Domi Ops is not a medical device." }}
    faq={FAQ_ITEMS.filter((i) => ["Does it work with a Withings blood pressure cuff?", "Who can see and edit a family member's health records?", "Is the health module HIPAA-compliant?"].includes(i.q))}
    related={[{ href: "/health", label: "Family medication and health tracking" }, { href: "/pill-organizer", label: "Pill organizer and refill tracking" }]}
    closing={{ title: "Explore the sample health records", body: "Open Health → Trends in the demo. Use fictional information in this shared sandbox." }}
  />;
}
