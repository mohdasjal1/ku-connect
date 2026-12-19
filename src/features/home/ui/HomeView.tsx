import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { plainDepartment } from "@/features/admin/ui/format";
import type { BatchInfo } from "@/features/people/types";
import { postMeta, requestsLine } from "../format";
import type { HomePost, HomeRequests, HomeTrip, Section } from "../types";

// S05 Home, presentational. Every card handles loading (skeleton), empty, error (notice + Retry) and
// success. Desktop: two columns; phone: one column in the order requests, batch, first things first,
// trip, department wall (design/screens/S05-home).

export type SectionKey = "batch" | "requests" | "batchPosts" | "deptPosts" | "trip";

export type HomeViewProps = {
  /** "Good evening, Hira"; null while the session loads. */
  heading: string | null;
  /** Countdown and batchmates sentences joined; null hides the line. */
  lede: string | null;
  batch: Section<BatchInfo | null>;
  requests: Section<HomeRequests>;
  batchPosts: Section<HomePost[]>;
  deptPosts: Section<HomePost[]>;
  trip: Section<HomeTrip | null>;
  onRetry: (key: SectionKey) => void;
  now?: Date;
};

export function HomeView(p: HomeViewProps) {
  const newAccount = p.batchPosts.status === "ready" && p.batchPosts.data.length === 0;
  const requestCount = p.requests.status === "ready" ? p.requests.data.count : 0;
  return (
    <div className="kc-page kc-home">
      <h1 className="kc-page-h1 kc-page-h1-tight">
        {p.heading ?? (
          <>
            <span className="kc-skel kc-home-skel-h1" aria-hidden="true" />
            <span className="kc-sr-only">Home</span>
          </>
        )}
      </h1>
      {p.lede && <p className="kc-page-lede">{p.lede}</p>}

      {p.requests.status === "ready" && requestCount > 0 && <RequestsBanner requests={p.requests.data} />}
      {p.requests.status === "error" && (
        <div className="kc-home-notice">
          <ErrorNotice what="your message requests" onRetry={() => p.onRetry("requests")} />
        </div>
      )}

      <div className="kc-home-grid">
        <div className="kc-home-col">
          <BatchCard batch={p.batch} posts={p.batchPosts} onRetry={p.onRetry} now={p.now} />
          {p.batch.status === "loading" ? <SkeletonCard label="Loading" /> : <FirstThingsTeaser />}
        </div>
        <div className="kc-home-col">
          <TripCard trip={p.trip} onRetry={() => p.onRetry("trip")} />
          {p.requests.status === "ready" && requestCount === 0 && newAccount && <NoRequestsCard />}
          <DepartmentCard batch={p.batch} posts={p.deptPosts} onRetry={() => p.onRetry("deptPosts")} now={p.now} />
        </div>
      </div>
    </div>
  );
}

function RequestsBanner({ requests }: { requests: HomeRequests }) {
  const label = `${requests.count} message ${requests.count === 1 ? "request" : "requests"}`;
  return (
    <section className="kc-home-requests" aria-label="Message requests">
      <span className="kc-icon-btn kc-home-requests-icon" aria-hidden="true">
        <Icon name="msg" size={20} />
        <span className="kc-badge">{requests.count}</span>
      </span>
      <div className="kc-home-requests-text">
        <h2>{label}</h2>
        <p>{requestsLine(requests)}</p>
      </div>
      <Link href="/messages/requests" className="kc-link kc-home-requests-link" aria-label={`Review ${label}`}>
        Review
      </Link>
    </section>
  );
}

function CardHead({ kicker, title, action }: { kicker: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="kc-home-head">
      <div>
        <p className="kc-batch-kicker">{kicker}</p>
        <h2 className="kc-home-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function BatchCard({ batch, posts, onRetry, now }: { batch: Section<BatchInfo | null>; posts: Section<HomePost[]>; onRetry: HomeViewProps["onRetry"]; now?: Date }) {
  if (batch.status === "loading") return <SkeletonCard label="Loading your batch" />;
  if (batch.status === "error")
    return (
      <section className="kc-card kc-home-card" aria-label="My batch">
        <ErrorNotice what="your batch" onRetry={() => onRetry("batch")} />
      </section>
    );
  const b = batch.data;
  if (!b) return null; // An account without a batch (admin) has no batch card.
  return (
    <section className="kc-card kc-home-card" aria-labelledby="home-batch-title">
      <CardHead
        kicker="My batch"
        title={
          <span id="home-batch-title" className="kc-home-batch-title">
            {b.departmentShortName} · {b.code} <span className="kc-stamp">{b.intakeYear}</span>
          </span>
        }
        action={
          <Link href="/batch" className="kc-btn kc-btn-sm kc-home-open">
            Open wall
          </Link>
        }
      />
      {posts.status === "loading" && <SkeletonRows />}
      {posts.status === "error" && <ErrorNotice what="batch posts" onRetry={() => onRetry("batchPosts")} />}
      {posts.status === "ready" &&
        (posts.data.length > 0 ? (
          <PostRows posts={posts.data} now={now} />
        ) : (
          <div className="kc-home-empty">
            <h3>Nobody has posted yet.</h3>
            <p>
              {b.memberCount > 1 ? `You're one of the first ${b.memberCount}.` : "You're the first one here."} Say hi and tell people where you&apos;re
              from.
            </p>
            <Link href="/batch" className="kc-btn kc-btn-primary">
              Write the first post
            </Link>
          </div>
        ))}
    </section>
  );
}

function DepartmentCard({ batch, posts, onRetry, now }: { batch: Section<BatchInfo | null>; posts: Section<HomePost[]>; onRetry: () => void; now?: Date }) {
  if (batch.status !== "ready" || !batch.data) return batch.status === "loading" ? <SkeletonCard label="Loading department wall" /> : null;
  if (posts.status === "loading") return <SkeletonCard label="Loading department wall" />;
  // New account: nothing on the department wall yet, so the card is not drawn (S05 empty reference).
  if (posts.status === "ready" && posts.data.length === 0) return null;
  return (
    <section className="kc-card kc-home-card" aria-labelledby="home-dept-title">
      <CardHead
        kicker="Department wall"
        title={<span id="home-dept-title">{plainDepartment(batch.data.departmentName)}</span>}
        action={
          <Link href="/walls" className="kc-btn kc-btn-sm kc-home-open" aria-label="Open department wall">
            Open
          </Link>
        }
      />
      {posts.status === "error" ? <ErrorNotice what="department posts" onRetry={onRetry} /> : <PostRows posts={posts.data} now={now} />}
    </section>
  );
}

function PostRows({ posts, now }: { posts: HomePost[]; now?: Date }) {
  return (
    <ul className="kc-home-posts">
      {posts.map((post) => (
        <li key={post.id}>
          <Link href={`/posts/${post.id}`} className="kc-home-post">
            <h3>{post.title}</h3>
            <p className="kc-meta">{postMeta(post, now)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TripCard({ trip, onRetry }: { trip: Section<HomeTrip | null>; onRetry: () => void }) {
  if (trip.status === "loading") return <SkeletonCard label="Loading your trip" />;
  if (trip.status === "error")
    return (
      <section className="kc-card kc-home-card" aria-label="My trip to KU">
        <p className="kc-batch-kicker">My trip to KU</p>
        <ErrorNotice what="your saved trip" onRetry={onRetry} />
      </section>
    );
  const t = trip.data;
  if (!t)
    return (
      <section className="kc-card kc-home-card" aria-labelledby="home-trip-title">
        <p className="kc-batch-kicker">My trip to KU</p>
        <h2 id="home-trip-title" className="kc-home-subtitle">
          Where are you coming from?
        </h2>
        <p className="kc-home-line">Add your area once. We&apos;ll plan chingchi, bus, point and the walk from the gate.</p>
        <Link href="/trip" className="kc-btn kc-btn-primary">
          <Icon name="pin" size={18} />
          Plan my trip
        </Link>
      </section>
    );
  return (
    <section className="kc-card kc-home-card" aria-labelledby="home-trip-title">
      <div className="kc-home-head">
        <p className="kc-batch-kicker">My trip to KU</p>
        <Link href="/trip" className="kc-link" aria-label="Change my trip">
          Change
        </Link>
      </div>
      <h2 id="home-trip-title" className="kc-home-subtitle">
        {t.fromLabel} to {t.toLabel}
      </h2>
      <p className="kc-home-line">
        About {t.totalMinutes} min{t.fareRs !== null ? ` · about Rs ${t.fareRs}` : ""} · {t.legs.length} {t.legs.length === 1 ? "leg" : "legs"}
      </p>
      <ol className="kc-home-legs" aria-label="Legs">
        {t.legs.map((leg, i) => (
          <li key={i} className={`kc-plate kc-plate-${leg.mode}`} style={{ flexGrow: leg.minutes }}>
            {leg.label}
          </li>
        ))}
      </ol>
    </section>
  );
}

function FirstThingsTeaser() {
  return (
    <Link href="/guide" className="kc-home-ftf">
      <Icon name="book" size={28} />
      <span>
        <b>First things first</b>
        <span>Gate to department, canteens, day-one basics.</span>
      </span>
      <Icon name="chevron" size={22} />
    </Link>
  );
}

function NoRequestsCard() {
  return (
    <section className="kc-card kc-home-card" aria-labelledby="home-req-title">
      <h2 id="home-req-title" className="kc-batch-kicker">
        Message requests
      </h2>
      <p className="kc-home-line">No requests yet. Find people from your area or department.</p>
      <Link href="/discover" className="kc-btn">
        <Icon name="search" size={18} />
        Discover students
      </Link>
    </section>
  );
}

function ErrorNotice({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div className="kc-home-error">
      <Notice tone="error" title={`We couldn't load ${what}.`}>
        <button type="button" className="kc-btn kc-btn-sm kc-home-retry" onClick={onRetry}>
          Retry
        </button>
      </Notice>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="kc-home-skel" role="status" aria-label="Loading posts">
      <span className="kc-skel" style={{ width: "100%" }} />
      <span className="kc-skel" style={{ width: "70%" }} />
    </div>
  );
}

function SkeletonCard({ label }: { label: string }) {
  return (
    <div className="kc-card kc-home-card kc-home-skel" role="status" aria-label={label}>
      <span className="kc-skel" style={{ width: "30%" }} />
      <span className="kc-skel kc-home-skel-title" />
      <span className="kc-skel" style={{ width: "100%" }} />
      <span className="kc-skel" style={{ width: "70%" }} />
    </div>
  );
}
