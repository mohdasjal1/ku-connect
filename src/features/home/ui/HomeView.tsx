import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { initials } from "@/components/ui/Identity";
import { Notice } from "@/components/ui/Notice";
import { plainDepartment } from "@/features/admin/ui/format";
import { ago, matesLine, requestsLine } from "../format";
import { RouteMap } from "./RouteMap";
import type { HomeBatch, HomePost, HomeRequests, HomeTrip, Section } from "../types";

// S05 Home, presentational (T-13, redesigned at the owner's request, D-219).
// Layout: a hero (date, greeting, three live numbers, quick actions), the requests banner, then a
// bento grid: batch feed (tall) | trip, batchmates · department wall | First things first.
// Phone: one column in DOM order. Every card has loading, empty, error (notice + Retry) and success.

export type SectionKey = "batch" | "requests" | "batchPosts" | "deptPosts" | "trip";

export type HomeViewProps = {
  /** "Good evening, Hira"; null while the session loads. */
  heading: string | null;
  /** "Saturday, 19 December"; null while the session loads. */
  dateLine: string | null;
  /** Days until classes start (Q-05); null hides that stat. */
  daysToClasses: number | null;
  batch: Section<HomeBatch | null>;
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
  // No department card (empty wall): First things first moves under the batch card to keep the columns even.
  const deptEmpty = p.deptPosts.status === "ready" && p.deptPosts.data.length === 0;
  return (
    <div className="kc-page kc-home">
      <Hero {...p} />

      {p.requests.status === "ready" && requestCount > 0 && <RequestsBanner requests={p.requests.data} />}
      {p.requests.status === "error" && (
        <div className="kc-home-notice">
          <ErrorNotice what="your message requests" onRetry={() => p.onRetry("requests")} />
        </div>
      )}

      {/* Two independent columns on desktop (no row coupling, so no blank gaps); on phones the columns
          dissolve (display: contents) and CSS `order` puts trip right after the batch feed. */}
      <div className="kc-home-bento">
        <div className="kc-home-col kc-home-col-main">
          <BatchCard batch={p.batch} posts={p.batchPosts} onRetry={p.onRetry} now={p.now} />
          <DepartmentCard batch={p.batch} posts={p.deptPosts} onRetry={() => p.onRetry("deptPosts")} now={p.now} />
          {deptEmpty && <FirstThingsTile />}
        </div>
        <div className="kc-home-col kc-home-col-side">
          <TripCard trip={p.trip} onRetry={() => p.onRetry("trip")} />
          {p.requests.status === "ready" && requestCount === 0 && newAccount ? <NoRequestsCard /> : <MatesCard batch={p.batch} />}
          {!deptEmpty && <FirstThingsTile />}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- hero */

const QUICK: { href: string; icon: IconName; label: string }[] = [
  { href: "/batch", icon: "walls", label: "Ask your batch" },
  { href: "/trip", icon: "trip", label: "Plan my trip" },
  { href: "/discover", icon: "search", label: "Find students" },
  { href: "/guide", icon: "book", label: "First things first" },
];

function Hero(p: HomeViewProps) {
  const members = p.batch.status === "ready" ? (p.batch.data?.info.memberCount ?? null) : p.batch.status === "loading" ? undefined : null;
  const requests = p.requests.status === "ready" ? p.requests.data.count : p.requests.status === "loading" ? undefined : null;
  return (
    <section className="kc-home-hero" aria-labelledby="home-h1">
      <div className="kc-home-hero-top">
        <div className="kc-home-hero-text">
          <p className="kc-home-date">{p.dateLine ?? "\u00a0"}</p>
          <h1 id="home-h1" className="kc-home-h1">
            {p.heading ?? (
              <>
                <span className="kc-skel kc-home-skel-h1" aria-hidden="true" />
                <span className="kc-sr-only">Home</span>
              </>
            )}
          </h1>
          <p className="kc-home-hero-lede">Here is what is happening in your batch today.</p>
        </div>
        <dl className="kc-home-stats">
          {p.daysToClasses !== null && p.daysToClasses >= 0 && <Stat value={p.daysToClasses} label={p.daysToClasses === 1 ? "day to classes" : "days to classes"} />}
          {members !== null && <Stat value={members === undefined ? undefined : Math.max(0, members - 1)} label="batchmates here" />}
          {requests !== null && <Stat value={requests} label={requests === 1 ? "request waiting" : "requests waiting"} />}
        </dl>
      </div>
      <nav className="kc-home-quick" aria-label="Quick actions">
        {QUICK.map((q) => (
          <Link key={q.href} href={q.href} className="kc-home-quick-link">
            <Icon name={q.icon} size={18} />
            {q.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <div className="kc-home-stat">
      <dt>{label}</dt>
      <dd>{value === undefined ? <span className="kc-skel kc-home-skel-stat" aria-label="Loading" /> : value}</dd>
    </div>
  );
}

/* ---------------------------------------------------------------- requests */

function RequestsBanner({ requests }: { requests: HomeRequests }) {
  const label = `${requests.count} message ${requests.count === 1 ? "request" : "requests"}`;
  return (
    <section className="kc-home-requests" aria-label="Message requests">
      <span className="kc-home-avatars" aria-hidden="true">
        {requests.people.slice(0, 2).map((p) => (
          <span key={p.name} className="kc-home-avatar">
            {initials(p.name)}
          </span>
        ))}
        {requests.count > 2 && <span className="kc-home-avatar kc-home-avatar-more">+{requests.count - 2}</span>}
      </span>
      <div className="kc-home-requests-text">
        <h2>{label}</h2>
        <p>{requestsLine(requests)}</p>
      </div>
      <Link href="/messages/requests" className="kc-btn kc-btn-primary kc-home-requests-link" aria-label={`Review ${label}`}>
        Review
      </Link>
    </section>
  );
}

/* ---------------------------------------------------------------- cards */

function Card({ area, label, labelledBy, children, className = "" }: { area: string; label?: string; labelledBy?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`kc-card kc-home-card kc-home-${area} ${className}`} aria-label={label} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}

function CardHead({ kicker, title, titleId, action }: { kicker: string; title: ReactNode; titleId: string; action?: ReactNode }) {
  return (
    <div className="kc-home-head">
      <div>
        <p className="kc-batch-kicker">{kicker}</p>
        <h2 id={titleId} className="kc-home-title">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

function BatchCard({ batch, posts, onRetry, now }: { batch: Section<HomeBatch | null>; posts: Section<HomePost[]>; onRetry: HomeViewProps["onRetry"]; now?: Date }) {
  if (batch.status === "loading") return <SkeletonCard area="batch" label="Loading your batch" rows={3} />;
  if (batch.status === "error")
    return (
      <Card area="batch" label="My batch">
        <p className="kc-batch-kicker">My batch</p>
        <ErrorNotice what="your batch" onRetry={() => onRetry("batch")} />
      </Card>
    );
  if (!batch.data) return null; // An account without a batch (admin) has no batch card.
  const b = batch.data.info;
  return (
    <Card area="batch" labelledBy="home-batch-title">
      <CardHead
        kicker="My batch"
        titleId="home-batch-title"
        title={
          <span className="kc-home-batch-title">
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
          <>
            <PostRows posts={posts.data} now={now} />
            <Link href="/batch" className="kc-home-ask">
              <span className="kc-home-ask-input">Ask your batch something…</span>
              <span className="kc-btn kc-btn-primary kc-btn-sm">New post</span>
            </Link>
          </>
        ) : (
          <div className="kc-home-empty">
            <span className="kc-home-empty-icon" aria-hidden="true">
              <Icon name="walls" size={24} />
            </span>
            <h3>Nobody has posted yet.</h3>
            <p>{b.memberCount > 1 ? `You're one of the first ${b.memberCount}.` : "You're the first one here."} Say hi and tell people where you&apos;re from.</p>
            <Link href="/batch" className="kc-btn kc-btn-primary">
              Write the first post
            </Link>
          </div>
        ))}
    </Card>
  );
}

function DepartmentCard({ batch, posts, onRetry, now }: { batch: Section<HomeBatch | null>; posts: Section<HomePost[]>; onRetry: () => void; now?: Date }) {
  if (batch.status !== "ready" || !batch.data) return batch.status === "loading" ? <SkeletonCard area="dept" label="Loading department wall" rows={2} /> : null;
  if (posts.status === "loading") return <SkeletonCard area="dept" label="Loading department wall" rows={2} />;
  // New account: nothing on the department wall yet, so the card is not drawn (S05 empty reference).
  if (posts.status === "ready" && posts.data.length === 0) return null;
  return (
    <Card area="dept" labelledBy="home-dept-title">
      <CardHead
        kicker="Department wall"
        titleId="home-dept-title"
        title={plainDepartment(batch.data.info.departmentName)}
        action={
          <Link href="/walls" className="kc-btn kc-btn-sm kc-home-open" aria-label="Open department wall">
            Open
          </Link>
        }
      />
      {posts.status === "error" ? <ErrorNotice what="department posts" onRetry={onRetry} /> : <PostRows posts={posts.data} now={now} />}
    </Card>
  );
}

function PostRows({ posts, now }: { posts: HomePost[]; now?: Date }) {
  return (
    <ul className="kc-home-posts">
      {posts.map((post) => (
        <li key={post.id}>
          <Link href={`/posts/${post.id}`} className="kc-home-post">
            <span className="kc-home-avatar" aria-hidden="true">
              {initials(post.authorName)}
            </span>
            <span className="kc-home-post-body">
              <span className="kc-home-post-title">{post.title}</span>
              <span className="kc-home-post-meta">
                {post.authorName} · {ago(post.createdAt, now)}
                {post.answered && (
                  <span className="kc-home-answered">
                    <Icon name="check" size={12} strokeWidth={2.5} />
                    Answered
                  </span>
                )}
              </span>
            </span>
            <span className="kc-home-replies" aria-label={`${post.replyCount} ${post.replyCount === 1 ? "reply" : "replies"}`}>
              <Icon name="msg" size={14} />
              {post.replyCount}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TripCard({ trip, onRetry }: { trip: Section<HomeTrip | null>; onRetry: () => void }) {
  if (trip.status === "loading") return <SkeletonCard area="trip" label="Loading your trip" rows={2} />;
  if (trip.status === "error")
    return (
      <Card area="trip" label="My trip to KU">
        <p className="kc-batch-kicker">My trip to KU</p>
        <ErrorNotice what="your saved trip" onRetry={onRetry} />
      </Card>
    );
  const t = trip.data;
  if (!t)
    return (
      <Card area="trip" labelledBy="home-trip-title" className="kc-home-trip-prompt">
        <span className="kc-home-tile-icon" aria-hidden="true">
          <Icon name="pin" size={22} />
        </span>
        <p className="kc-batch-kicker">My trip to KU</p>
        <h2 id="home-trip-title" className="kc-home-subtitle">
          Where are you coming from?
        </h2>
        <p className="kc-home-line">Add your area once. We&apos;ll plan chingchi, bus, point and the walk from the gate.</p>
        <Link href="/trip" className="kc-btn kc-btn-primary">
          <Icon name="pin" size={18} />
          Plan my trip
        </Link>
      </Card>
    );
  return (
    <Card area="trip" labelledBy="home-trip-title">
      <div className="kc-home-head">
        <p className="kc-batch-kicker">My trip to KU</p>
        <Link href="/trip" className="kc-link" aria-label="Change my trip">
          Change
        </Link>
      </div>
      <div className="kc-home-trip-top">
        <h2 id="home-trip-title" className="kc-home-subtitle">
          {t.fromLabel} to {t.toLabel}
        </h2>
        <p className="kc-home-trip-total">
          <span className="kc-home-trip-min">{t.totalMinutes}</span> min
        </p>
      </div>
      <p className="kc-home-line kc-home-trip-facts">
        {t.fareRs !== null ? `About Rs ${t.fareRs} · ` : ""}
        {t.legs.length} {t.legs.length === 1 ? "leg" : "legs"}
        {t.legs.some((l) => l.mode === "point") ? " · point pickup 7:15–7:45 AM" : ""}
      </p>
      <RouteMap trip={t} />
      <ol className="kc-home-legs" aria-label="Legs">
        {t.legs.map((leg, i) => (
          <li key={i} style={{ flexGrow: leg.minutes }}>
            <span className={`kc-plate kc-plate-${leg.mode}`}>{leg.label}</span>
            <span className="kc-home-leg-min">{leg.minutes} min</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function MatesCard({ batch }: { batch: Section<HomeBatch | null> }) {
  if (batch.status === "loading") return <SkeletonCard area="mates" label="Loading batchmates" rows={1} />;
  if (batch.status !== "ready" || !batch.data) return null;
  const others = batch.data.info.memberCount - 1;
  if (others < 1) return null;
  const shown = batch.data.mates;
  return (
    <Card area="mates" labelledBy="home-mates-title">
      <p className="kc-batch-kicker">Your batchmates</p>
      <h2 id="home-mates-title" className="kc-home-subtitle">
        {others} {others === 1 ? "is" : "are"} already here
      </h2>
      <div className="kc-home-mates-row">
        <span className="kc-home-avatars" aria-hidden="true">
          {shown.slice(0, 5).map((n, i) => (
            <span key={`${n}-${i}`} className="kc-home-avatar">
              {initials(n)}
            </span>
          ))}
          {others > 5 && <span className="kc-home-avatar kc-home-avatar-more">+{others - Math.min(5, shown.length)}</span>}
        </span>
        <p className="kc-home-line">{matesLine(shown, others)}</p>
      </div>
      <Link href="/batch/members" className="kc-btn">
        <Icon name="batch" size={18} />
        Say hi to your batch
      </Link>
    </Card>
  );
}

function FirstThingsTile() {
  return (
    <Link href="/guide" className="kc-home-ftf">
      <span className="kc-home-ftf-icon" aria-hidden="true">
        <Icon name="book" size={26} />
      </span>
      <span className="kc-home-ftf-text">
        <b>First things first</b>
        <span>Gate to department, canteens, day-one basics.</span>
      </span>
      <Icon name="chevron" size={22} />
    </Link>
  );
}

function NoRequestsCard() {
  return (
    <Card area="mates" labelledBy="home-req-title">
      <p className="kc-batch-kicker">Message requests</p>
      <h2 id="home-req-title" className="kc-home-subtitle">
        No requests yet
      </h2>
      <p className="kc-home-line">Find people from your area or department.</p>
      <Link href="/discover" className="kc-btn">
        <Icon name="search" size={18} />
        Discover students
      </Link>
    </Card>
  );
}

/* ---------------------------------------------------------------- states */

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
      {[0, 1, 2].map((i) => (
        <span key={i} className="kc-home-skel-row">
          <span className="kc-skel kc-skel-circle kc-home-skel-avatar" />
          <span className="kc-home-skel-lines">
            <span className="kc-skel" style={{ width: "85%" }} />
            <span className="kc-skel" style={{ width: "45%" }} />
          </span>
        </span>
      ))}
    </div>
  );
}

function SkeletonCard({ area, label, rows }: { area: string; label: string; rows: number }) {
  return (
    <div className={`kc-card kc-home-card kc-home-${area} kc-home-skel`} role="status" aria-label={label}>
      <span className="kc-skel" style={{ width: "30%" }} />
      <span className="kc-skel kc-home-skel-title" />
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="kc-skel" style={{ width: i % 2 ? "70%" : "100%" }} />
      ))}
    </div>
  );
}
