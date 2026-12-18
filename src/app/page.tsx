import type { Metadata } from "next";
import Link from "next/link";
import { VisitorHeader } from "@/components/shell/AppShell";
import { Icon, type IconName } from "@/components/ui/Icon";

// S01 Landing (FR-001; T-04). Static. Signed-in users are redirected to their home by src/proxy.ts.
// The batch and trip cards are ILLUSTRATIONS from the approved design (MOCK content, not data): they show
// what the product does. The "42 batchmates have joined" line is left out (no such data, Q-34).
export const metadata: Metadata = {
  title: "KU Connect · Meet your batch before day one",
};

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "batch",
    title: "Your batch, before orientation",
    body: "Land in your batch the moment you sign up. Post on the batch wall, see who has joined, and send a message request to anyone.",
  },
  {
    icon: "walls",
    title: "Ask seniors anything",
    body: "The general wall is open to every KU student. Your department wall is only for your department. Upvote the best answers.",
  },
  {
    icon: "trip",
    title: "Home to your department",
    body: "Chingchi, bus, KU point, then the walk from the gate. One plan, every leg, with where each fact came from.",
  },
];

// MOCK illustration from the approved S01 design (not real route data; T-10/T-11 own the real data).
const SAMPLE_LEGS = [
  { plate: "kc-plate-chingchi", mode: "Chingchi", code: "Blk 13", what: "Chingchi to Gulshan Chowrangi", src: "Team survey, Dec 2026 · about Rs 60", min: "10m" },
  { plate: "kc-plate-bus", mode: "Bus", code: "W-11", what: "W-11 to NIPA Chowrangi", src: "DAR Lab dataset, Oct 2024", stale: true, min: "14m" },
  { plate: "kc-plate-point", mode: "Point", code: "9", what: "Point 9, NIPA to Silver Jubilee Gate", src: "KU point list, June 2025", min: "22m" },
  { plate: "kc-plate-walk", mode: "Walk", code: "18 min", what: "Silver Jubilee Gate to UBIT", src: "Team-measured, Dec 2026", min: "18m" },
];

export default function LandingPage() {
  return (
    <div className="kc-public kc-landing">
      <VisitorHeader />

      <main id="main">
        <section className="kc-land-hero">
          <div className="kc-land-inner kc-land-split">
            <div>
              <span className="kc-tag-stamp">Admissions 2027 are open</span>
              <h1 className="kc-land-h1">Meet your batch before day one.</h1>
              <p className="kc-land-lede">
                KU Connect is where new University of Karachi students find their batchmates, ask seniors anything, and work out
                exactly how to get from home to their department.
              </p>
              <div className="kc-land-ctas">
                <Link href="/signup" className="kc-btn kc-btn-primary kc-btn-lg">
                  Find my batch
                </Link>
                <Link href="/trip" className="kc-btn kc-btn-lg">
                  Plan my trip to KU
                </Link>
              </div>
              <p className="kc-meta">Free for every KU student. Sign up with your admission fee voucher.</p>
            </div>

            <figure className="kc-card kc-land-preview" aria-label="Example of a batch page">
              <div className="kc-land-preview-head">
                <div>
                  <p className="kc-land-kicker">My batch</p>
                  <p className="kc-land-preview-title">UBIT · BSCS</p>
                </div>
                <span className="kc-stamp">2027</span>
              </div>
              <div className="kc-land-person">
                <span className="kc-initials">HK</span>
                <span>
                  <b>Hira Khan</b>
                  <span className="kc-id-sub">UBIT · BSCS 2027</span>
                </span>
                <span className="kc-new">New</span>
              </div>
              <div className="kc-land-person">
                <span className="kc-initials">MA</span>
                <span>
                  <b>Muhammad Ali Shah</b>
                  <span className="kc-id-sub">UBIT · BSCS 2027</span>
                </span>
              </div>
              <div className="kc-land-question">
                <b>Who&apos;s coming from Gulshan on the 7th?</b>
                <span className="kc-id-sub">Ayesha Siddiqui · 14 replies</span>
              </div>
            </figure>
          </div>
        </section>

        <section className="kc-land-band" aria-labelledby="kc-land-features">
          <h2 id="kc-land-features" className="kc-sr-only">
            What you can do
          </h2>
          <ul className="kc-land-inner kc-land-features">
            {FEATURES.map((f) => (
              <li key={f.title} className="kc-card kc-land-feature">
                <Icon name={f.icon} size={28} />
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="kc-land-inner kc-land-split kc-land-trip" aria-labelledby="kc-land-trip">
          <div>
            <p className="kc-land-kicker">Trip planner</p>
            <h2 id="kc-land-trip" className="kc-land-h2">
              Silver Jubilee Gate is not the end of the trip.
            </h2>
            <p className="kc-land-lede">
              Most commuters arrive at the main gate, and some departments are an 18 minute walk from there. KU Connect plans the
              whole route, door to department.
            </p>
            <Link href="/trip" className="kc-btn kc-btn-primary">
              Try the trip planner
            </Link>
          </div>
          <figure className="kc-card kc-land-route" aria-label="Example trip from Gulshan Block 13 to UBIT">
            <div className="kc-land-route-head">
              <b>Gulshan Block 13 to UBIT</b>
              <span className="kc-meta">About 64 min · about Rs 100</span>
            </div>
            <ol className="kc-land-legs">
              {SAMPLE_LEGS.map((l) => (
                <li key={l.what} className="kc-leg">
                  <span className={`kc-plate ${l.plate}`}>
                    <small>{l.mode}</small>
                    {l.code}
                  </span>
                  <span>
                    <span className="kc-leg-what">{l.what}</span>
                    <span className="kc-leg-src" style={{ display: "block" }}>
                      {l.src}
                      {l.stale && <span className="kc-stale"> · may have changed</span>}
                    </span>
                  </span>
                  <span className="kc-leg-min">{l.min}</span>
                </li>
              ))}
            </ol>
          </figure>
        </section>

        <section className="kc-land-guide" aria-labelledby="kc-land-guide">
          <div className="kc-land-inner kc-land-guide-inner">
            <div>
              <h2 id="kc-land-guide" className="kc-land-h2">
                First things first
              </h2>
              <p>
                How to walk from the gate to your department, which canteen to try first, and the day-one basics nobody tells you.
                Written by seniors, free to read.
              </p>
            </div>
            <Link href="/guide" className="kc-btn kc-btn-lg kc-btn-highlight">
              Read the fresher guide
            </Link>
          </div>
        </section>
      </main>

      <footer className="kc-public-foot">
        <div className="kc-public-inner">
          <span>A student project, not an official University of Karachi service.</span>
          <span className="kc-land-made">Made by UBIT final-year students · 2026</span>
        </div>
      </footer>
    </div>
  );
}
