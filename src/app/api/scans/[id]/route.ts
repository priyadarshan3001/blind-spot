import { NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import type { ScanReport } from "@/lib/types/report";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const docSnap = await db.collection("scans").doc(params.id).get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: "Scan not found." }, { status: 404 });
    }

    const data = docSnap.data()!;
    const createdAtStr =
      typeof data.createdAt === "string"
        ? data.createdAt
        : data.createdAt?.toDate
        ? data.createdAt.toDate().toISOString()
        : new Date().toISOString();

    const report =
      typeof data.results === "string"
        ? JSON.parse(data.results)
        : data.results;

    return NextResponse.json({
      id: data.id || docSnap.id,
      url: data.url,
      score: data.score,
      createdAt: createdAtStr,
      report: report as ScanReport,
    });
  } catch (error) {
    console.error("Failed to fetch scan by ID from Firestore:", error);
    return NextResponse.json({ error: "Scan not found." }, { status: 404 });
  }
}
