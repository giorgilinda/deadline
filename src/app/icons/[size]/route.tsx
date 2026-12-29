import React from "react";
import { ImageResponse } from "next/og";

// Icone richieste da Android per installare l'app.
export const dynamicParams = false;
export const generateStaticParams = () => [{ size: "192" }, { size: "512" }];

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#23252c", color: "#fff", fontSize: size * 0.55, fontWeight: 700 }}>
        D
      </div>
    ),
    { width: size, height: size },
  );
}
