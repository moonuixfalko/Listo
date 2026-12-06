import CollectionView from "@/components/CollectionView";
import FeaturedShowcase from "@/components/FeaturedShowcase";
import Hero from "@/components/Hero";
import SummaryBar from "@/components/SummaryBar";

export default function HomePage() {
  return (
    <main>
      <Hero />
      <FeaturedShowcase />

      <div className="mx-auto w-full max-w-[1440px] px-6 pb-24 md:px-14 md:pb-32">
        <SummaryBar />
        <CollectionView />
      </div>
    </main>
  );
}
