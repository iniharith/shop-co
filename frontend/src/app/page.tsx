/**
 * Coded by Harith
 * Kampungcetak ®
 */
"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

import Hero from "@/components/page-sections/home/hero";
import ProductSctions from "@/components/page-sections/home/productSctions";
import Categorys from "@/components/page-sections/home/categorys";
import Testimonials from "@/components/page-sections/home/testimonials";
import { testimonials } from "@/constants/data";
import { useProducts } from "@/hooks/useProducts";

const features = [
  { en: ["Clear pricing", "Know what your print order costs before you commit"], ms: ["Harga yang jelas", "Ketahui kos cetakan sebelum membuat tempahan"] },
  { en: ["Reliable turnaround", "Plan ahead with clear production timelines"], ms: ["Tempoh siap yang jelas", "Rancang tempahan dengan jadual pengeluaran yang jelas"] },
  { en: ["Artwork support", "Get help checking your artwork before it goes to print"], ms: ["Bantuan reka bentuk", "Dapatkan bantuan menyemak reka bentuk sebelum dicetak"] },
  { en: ["Materials for the job", "Choose a material and finish that suit your order"], ms: ["Bahan yang sesuai", "Pilih bahan dan kemasan yang sesuai untuk tempahan anda"] },
];

export default function Home() {
  const { data, isPending } = useProducts();
  const { locale } = useLanguage();
  const isMalay = locale === "ms";
  const featuredTypes = new Set<string>();
  const products = data?.products || [];
  const featuredProducts = products.filter(product => {
    const type = String(product.category || product.sections?.[0] || "uncategorized");
    if (featuredTypes.has(type)) return false;
    featuredTypes.add(type);
    return true;
  });
  const featuredSet = new Set(featuredProducts);
  const moreProducts = products.filter(product => !featuredSet.has(product)).slice(0, 12);

  return (
    <>
      <Hero />
      <section className="border-b border-border bg-background py-8 sm:py-10" aria-label="Why Kampung Cetak">
        <div className="mx-auto grid w-full max-w-[1480px] grid-cols-1 gap-0 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {features.map(feature => {
            const [title, description] = isMalay ? feature.ms : feature.en;
            return (
              <div key={feature.en[0]} className="border-b border-border py-5 last:border-b-0 sm:px-6 sm:even:border-l md:py-6 lg:border-b-0 lg:border-l lg:first:border-l-0">
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </div>
            );
          })}
        </div>
      </section>
      <ProductSctions
        isLoading={isPending}
        id="featured-section"
        title={isMalay ? "Produk pilihan" : "Featured products"}
        products={featuredProducts}
      />
      <Categorys />
      {moreProducts.length > 0 && (
        <ProductSctions
          isLoading={false}
          title={isMalay ? "Lebih banyak produk cetakan" : "More print products"}
          products={moreProducts}
        />
      )}
      <Testimonials title="What Our Customers Say" testimonials={testimonials} />
    </>
  );
}
