// PROTOTIPO DA BUTTARE: tre varianti di "Oggi", con ?variant=A|B|C. Solo dati di esempio, niente viene salvato.
import React from "react";
import Variants from "./Variants";

export default async function Page({ searchParams }: { searchParams: Promise<{ variant?: string }> }) {
  const { variant } = await searchParams;
  return <Variants variant={variant === "B" || variant === "C" ? variant : "A"} />;
}
