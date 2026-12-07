import { MARKETING_SCREENSHOTS } from "@domi-ops/marketing-ui";
import { AudiencePage } from "@/components/AudiencePage";
import { FAQ_ITEMS } from "@/lib/faq";
import { pageSocial } from "@/lib/og";

const TITLE = "Homeschool Attendance Tracker: Days & Hours | Domi Ops";
const DESCRIPTION =
  "Track homeschool attendance, school days and instruction hours in one place. See progress toward your goal, keep student records, and try the sample-data demo.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/homeschool" },
  ...pageSocial({ title: TITLE, description: DESCRIPTION, path: "/homeschool" }),
};

// Reads NEXT_PUBLIC_* env vars at render time; see app/page.tsx.
export const dynamic = "force-dynamic";

const FAQ_KEYS = [
  "Can my kids have their own logins?",
  "Does it track attendance, hours, or produce transcripts?",
  "Can I use my own grading scale?",
  "Which homeschool curriculum does it work with?",
  "Can I use it without the homeschool stuff?",
];

export default function HomeschoolPage() {
  return (
    <AudiencePage
      eyebrow="Homeschool attendance tracking"
      headline={
        <>
          Track homeschool days and hours <span className="text-gradient">in one place.</span>
        </>
      }
      lead="Tap the days school happened, log instruction hours for each student, and see progress toward your school-year goal. Keep your homeschool attendance record alongside classes, grades, and the family calendar."
      demoLabel="Try the attendance demo"
      demoPath="/school/records"
      heroCaption="Actual Domi Ops tracker with sample data: 18 school days, 46.5 hours logged, and progress toward a family-selected 180-day goal."
      heroZoomLabel="View the tracker screenshot at full size"
      hero={{
        shot: MARKETING_SCREENSHOTS.schoolRecords,
        alt: "Homeschool attendance tracker with a school-days calendar, 18 days of instruction and 46.5 hours logged for a sample student",
      }}
      pillars={[
        {
          title: "A homeschool attendance tracker for days and hours",
          body: "Mark school days for one child or all of them. Logging instruction hours also counts that date as a school day, so you do not have to enter it twice. Choose your own days-of-instruction goal and review totals for a date range.",
        },
        {
          title: "Parent and student views",
          body: "Each kid logs in and sees their own assignments and grades. You see the whole class, grade the work, and leave feedback.",
        },
        {
          title: "A gradebook that follows your rules",
          body: "Weighted categories for tests, homework, and projects, tracked across the whole year.",
        },
        {
          title: "Tests with automatic scoring and teacher review",
          body: "Choice and short-answer questions can score automatically. Review written answers yourself and adjust any score before finalizing the gradebook.",
        },
        {
          title: "Instruction hours with context",
          body: "Record the date, hours, and what you worked on. Tie an entry to a class when useful, or leave it separate for reading, field trips, or co-op activities. Each student's records stay together.",
        },
        {
          title: "Transcripts on your grading scale",
          body: "Print courses by term with credits, grades, GPA, days, and hours. Use a preset scale or set your own cutoffs, labels, and GPA points. The transcript says which scale it used.",
        },
        {
          title: "School fits into the week",
          body: "Assignments sit on the same calendar as everything else, and worksheets and finished work live in Household Drive with the class. Assign a Google Doc and each student gets their own copy; the original freezes at first submission.",
        },
      ]}
      gallery={[
        {
          shot: MARKETING_SCREENSHOTS.schoolGradebook,
          alt: "Domi Ops gradebook showing grades by class and category",
          caption: "Keep attendance records alongside a gradebook that uses your own categories.",
        },
        {
          shot: MARKETING_SCREENSHOTS.schoolTranscript,
          alt: "Domi Ops printable academic transcript with courses, credits, grades, GPA, days, and hours",
          caption: "A printable transcript that names the grading scale it used.",
        },
        {
          shot: MARKETING_SCREENSHOTS.school,
          alt: "Domi Ops school module showing classes and assignments",
          caption: "Classes and assignments, with each student's status at a glance.",
        },
        {
          shot: MARKETING_SCREENSHOTS.heroCalendarWeek,
          alt: "Domi Ops calendar week view with school assignment overlays",
          caption: "Assignments sit on the family calendar next to everything else.",
        },
      ]}
      notYet={{
        title: "What to know",
        body: "State requirements vary, so check yours. Domi Ops keeps the records (days, hours, grades, transcripts); it doesn't file anything for you or replace your umbrella school. Transcripts are prepared by you, not official district documents, and GPA is unweighted (no honors or AP weighting).",
      }}
      faq={FAQ_ITEMS.filter((i) => FAQ_KEYS.includes(i.q))}
      related={[{ href: "/blog/how-to-track-homeschool-days-and-hours-without-a-spreadsheet", label: "How to track homeschool days and hours without a spreadsheet" }]}
      closing={{
        title: "See it with a real-looking week",
        body: "The demo is a sample household with classes, grades, and a calendar already filled in. No setup, no card.",
      }}
    />
  );
}
