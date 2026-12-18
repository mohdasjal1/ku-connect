import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StateBlock } from "@/components/shell/StateBlock";
import { SOON_FEATURES, soonFeature } from "@/features/shell/nav";

// S19 Coming soon (AC25), one page per unbuilt module. Unknown slug → 404 (S23).
type Props = { params: Promise<{ feature: string }> };

export function generateStaticParams() {
  return SOON_FEATURES.map((f) => ({ feature: f.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = soonFeature((await params).feature);
  return { title: f ? `${f.title} · KU Connect` : "KU Connect" };
}

export default async function SoonPage({ params }: Props) {
  const feature = soonFeature((await params).feature);
  if (!feature) notFound();
  return (
    <div>
      <p className="kc-center-text">
        <span className="kc-tag-stamp">Coming soon</span>
      </p>
      <StateBlock
        icon={feature.icon}
        title={feature.title}
        line={`${feature.description} We're building this after the first release.`}
        actions={
          <>
            <Link href="/more" className="kc-btn">
              Back to More
            </Link>
            {/* Recommendation (S19 spec): suggestions go to the general wall (T-06 builds its composer). */}
            <Link href="/walls" className="kc-btn kc-btn-primary">
              Suggest a feature on the wall
            </Link>
          </>
        }
      />
    </div>
  );
}
