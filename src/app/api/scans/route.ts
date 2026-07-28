import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import type { ScanReport, SeverityCounts } from "@/lib/types/report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const urlFilter = request.nextUrl.searchParams.get("url");

    let query: FirebaseFirestore.Query = db.collection("scans");

    if (urlFilter) {
      query = query.where("url", "==", urlFilter);
    }

    query = query.orderBy("createdAt", "desc");

    const snapshot = await query.get();

    const summaries = snapshot.docs.map((doc) => {
      const data = doc.data();
      const results = (typeof data.results === "string" ? JSON.parse(data.results) : data.results) as ScanReport;
      const severityCounts: SeverityCounts = results?.severityCounts ?? {
        critical: 0,
        warning: 0,
        notice: 0,
      };

      const createdAtStr =
        typeof data.createdAt === "string"
          ? data.createdAt
          : data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString();

      return {
        id: data.id || doc.id,
        url: data.url,
        score: data.score,
        createdAt: createdAtStr,
        severityCounts,
      };
    });

    return NextResponse.json({ scans: summaries });
  } catch (error) {
    console.error("Failed to fetch scans from Firestore:", error);
    return NextResponse.json({ scans: [] });
  }
}
