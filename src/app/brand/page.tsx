import type { Metadata } from "next";

import { Gallery } from "@/app/brand/Gallery";
import { SiteNav } from "@/app/SiteNav";

export const metadata: Metadata = { title: "Brand" };

export default function BrandPage() {
  return (
    <>
      <SiteNav current="Brand" />
      <Gallery />
    </>
  );
}
