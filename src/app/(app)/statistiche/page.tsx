import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/core/components/PageHeader";
import { Loading } from "@/core/components/Loading";
import { getStats } from "@/modules/stats/queries";
import { StatsView } from "@/modules/stats/components/StatsView";

export const metadata: Metadata = { title: "Statistiche" };

async function Stats() {
  return <StatsView stats={await getStats()} />;
}

export default function StatsPage() {
  return (
    <>
      <PageHeader title="Le tue statistiche" />
      <Suspense fallback={<Loading />}>
        <Stats />
      </Suspense>
    </>
  );
}
