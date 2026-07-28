import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";

export const runtime = "nodejs";

function getScoreColor(score: number): string {
  if (score >= 90) return "#10b981"; // emerald-500
  if (score >= 70) return "#f59e0b"; // amber-500
  return "#ef4444"; // red-500
}

function generateSvg(score: number): string {
  const color = getScoreColor(score);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="28" role="img" aria-label="Accessibility Score: ${score}">
  <title>Accessibility Score: ${score}</title>
  <clipPath id="r">
    <rect width="120" height="28" rx="4" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="80" height="28" fill="#555"/>
    <rect x="80" width="40" height="28" fill="${color}"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="110" font-weight="bold">
    <text x="400" y="190" transform="scale(.1)" textLength="600">A11Y SCORE</text>
    <text x="1000" y="190" transform="scale(.1)" textLength="200">${score}</text>
  </g>
</svg>`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { siteId: string } }
) {
  try {
    const siteId = params.siteId;
    let score: number | null = null;

    // First try to find by ID
    const docSnap = await db.collection("scans").doc(siteId).get();
    if (docSnap.exists) {
      score = docSnap.data()?.score ?? null;
    } else {
      // If not found, try to find the latest scan by exact URL
      const decodedUrl = decodeURIComponent(siteId);
      const querySnap = await db
        .collection("scans")
        .where("url", "==", decodedUrl)
        .orderBy("createdAt", "desc")
        .limit(1)
        .get();

      if (!querySnap.empty) {
        score = querySnap.docs[0].data()?.score ?? null;
      }
    }

    if (score === null || score === undefined) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const svg = generateSvg(score);

    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error) {
    console.error("Badge generation failed:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
