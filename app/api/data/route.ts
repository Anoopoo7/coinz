import { NextResponse } from "next/server";
import { readCoinzData, validateCoinzData, writeCoinzData } from "@/lib/storage";

export async function GET() {
  try {
    const data = await readCoinzData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("Failed to read JSON store:", err);
    return NextResponse.json(
      { error: "Unable to read data/coinz-data.json" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!validateCoinzData(body)) {
      return NextResponse.json(
        { error: "Invalid Coinz JSON payload" },
        { status: 400 }
      );
    }
    const saved = await writeCoinzData(body);
    return NextResponse.json(saved, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("Failed to write JSON store:", err);
    return NextResponse.json(
      { error: "Unable to write data/coinz-data.json" },
      { status: 500 }
    );
  }
}
