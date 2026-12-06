import CategoryManager from "@/components/CategoryManager";
import TopNav from "@/components/TopNav";

export default function CategoryPage() {
  return (
    <main>
      <TopNav tone="paper" />

      <div className="mx-auto w-full max-w-[1440px] px-6 py-12 md:px-14 md:py-16">
        <CategoryManager />
      </div>
    </main>
  );
}
