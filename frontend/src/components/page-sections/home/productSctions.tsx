/**
 * Coded by Harith
 * Kampungcetak ®
 */
import React from "react";
import ProductCarousel from "../../global/product-carousel";
import { IProduct } from "@/types";

interface ProductSctionsProps {
  id?: string;
  title: string;
  products: IProduct[];
  isLoading: boolean;
}

const ProductSctions = ({ id, title, products, isLoading }: ProductSctionsProps) => {
  return (
    <section id={id} className="flex w-full flex-col items-center gap-8 border-b border-border bg-background px-4 py-16 sm:px-8 sm:py-24">
      <div className="flex w-full max-w-[1480px] items-end justify-between gap-4 px-1">
        <h2 className="store-page-title text-left text-3xl font-semibold sm:text-5xl">{title}</h2>
      </div>
      <ProductCarousel products={products} isLoading={isLoading} />
    </section>
  );
};

export default ProductSctions;
