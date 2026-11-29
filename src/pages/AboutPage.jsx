import { Link } from 'react-router-dom'
import { Button, Card } from '../components/ui.jsx'

const Section = ({ title, children }) => (
  <Card>
    <h2 className="text-[15px] font-semibold text-ink mb-2">{title}</h2>
    <div className="text-sm text-muted space-y-2 [&_b]:text-ink">{children}</div>
  </Card>
)

export default function AboutPage() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-4">
        <div>
          <h1 className="text-3xl font-semibold text-ink tracking-tight">Safer journeys, stronger communities</h1>
          <p className="text-muted mt-2">
            SENTRA turns everyday observations about streets into a public, time-stamped queue that institutions are accountable for.
          </p>
          <div className="flex gap-2 mt-4">
            <Link to="/map"><Button>Open the map</Button></Link>
            <Link to="/dashboard"><Button variant="ghost">Institution dashboard</Button></Link>
          </div>
        </div>

        <Section title="The problem">
          <p>Women and gender-diverse people decide every day which lane to take at 9 pm, with no reliable information about lighting, footpaths or where help is. Existing apps wait for an emergency and offer a panic button. They do nothing for the ordinary walk, and nothing fixes the street.</p>
          <p>Report-only apps fade because nothing visibly happens with the report. We close that loop.</p>
          <p><b>Who this is for.</b> Women students at Cummins, SNDT, MIT-WPU and Fergusson, women commuters on PMPML and the metro, night-shift workers, and gender-diverse people who make the same calculation every evening. Campuses and ward offices are the second user: they are the ones who have to fix the street.</p>
        </Section>

        <Section title="How it works">
          <ol className="list-decimal pl-5 space-y-1">
            <li><b>Report</b> a route condition: poor lighting, broken footpath, isolated stretch, or a help point. Tap the map, pick a category, done. No account.</li>
            <li><b>Confirm</b> others' reports with "I saw this too". Verified reports rise to the top.</li>
            <li><b>Compare routes</b> between two places. Walking alternatives from OpenStreetMap are scored by open reports within 100 m, filtered by what matters to you.</li>
            <li><b>Institutions act.</b> Campuses, PMC ward offices and transport operators see repeat hazard cells, acknowledge, and mark fixed. The clock is public.</li>
            <li><b>Citizens close the loop.</b> A report marked fixed stays grey on the map until people confirm. Two "still broken" taps reopen it and add to a public reopened counter.</li>
          </ol>
        </Section>

        <Section title="Why Pune, why now">
          <p>After the October 2025 Bopdev Ghat assault, Pune Police listed 274 isolated spots and asked PMC for lighting and CCTV. Reports since say two dozen sensitive locations are still dark, and residents allege PMC Care complaints are closed without action. Emergency response exists (112, Buddy Cop). What is missing is everyday information and visible accountability.</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><b>Night-aware routing:</b> lighting and isolation reports only count after 18:30, so a daytime route is not penalised for a problem that only exists at night.</li>
            <li><b>Closed-without-action guard:</b> institutions cannot self-certify a fix. Citizens confirm or reopen.</li>
            <li><b>Escalate to PMC:</b> one tap turns a repeat hazard cell into a structured complaint for PMC Care's public channel, with confirmation counts and days open.</li>
          </ul>
        </Section>

        <Section title="Privacy by design">
          <ul className="list-disc pl-5 space-y-1">
            <li>No accounts, no device IDs, no raw GPS. Every report is snapped to a ~100 m grid cell before it is stored.</li>
            <li>Notes are limited to 140 characters and the UI asks for no names or personal details.</li>
            <li>Every report expires (7, 30 or 90 days). Nothing is kept forever.</li>
            <li>We prioritise fixable infrastructure categories over labelling neighbourhoods.</li>
            <li>The app never says a route is safe. It says "fewer reported issues".</li>
          </ul>
        </Section>

        <Section title="Impact we measure">
          <ul className="list-disc pl-5 space-y-1">
            <li><b>Verified reports resolved</b>: resolved reports confirmed by 2 or more people.</li>
            <li><b>Median time to action</b>: days from report to resolution.</li>
            <li><b>Repeat hazard cells addressed</b>: cells with 2+ reports that reached resolved.</li>
            <li><b>User-reported confidence</b>: an optional one-tap question after choosing a route (roadmap).</li>
          </ul>
          <p>Not measured: downloads, screen time, sessions.</p>
        </Section>

        <Section title="Who pays, who uses it free">
          <p>Free for individuals, always. Institutions subscribe to the dashboard: colleges in the Kothrud–Deccan cluster (Cummins, MIT-WPU, SNDT, Fergusson, Garware), employers, PMC ward offices, PMPML and Maha-Metro. They already pay for safety audits; this gives them a live, prioritised, measurable queue.</p>
        </Section>

        <Section title="What is real in this prototype">
          <p><b>Working:</b> reporting with moderation, confirmations and flags, grid-level storage, live OSRM routing, a 0–100 Condition Score with day/night weights and time decay, institution dashboard with an approval queue, status loop, time-to-action metric, public scoreboard, accessibility drawer with text size, contrast, reduced motion, step-free filter and spoken routes, three languages, Quick Hide, a verified help-points directory, and a journey companion with check-ins and a consent-gated share link.</p>
          <p><b>Simulated:</b> the sample reports in the Kothrud–Karve Nagar–Deccan corridor, a single institution, no login.</p>
          <p><b>Next:</b> pilot with one campus, moderation queue, Marathi UI, PWA offline mode, trusted-contact sharing with explicit consent and auto-delete, institution logins.</p>
        </Section>
      </div>
    </div>
  )
}
