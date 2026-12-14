import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import {
  readExcelFileBuffer,
  workbookToCoinzData,
  writeCoinzData,
} from "@/lib/storage";

export async function GET() {
  try {
    const buffer = await readExcelFileBuffer();
    const today = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="coinz-data-${today}.xlsx"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("Failed to read Excel file:", err);
    return NextResponse.json(
      { error: "Unable to read data/coinz-data.xlsx" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No .xlsx file uploaded" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
    const parsed = workbookToCoinzData(wb);
    const saved = await writeCoinzData(parsed);

    return NextResponse.json(saved, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.error("Failed to import Excel file:", err);
    return NextResponse.json(
      { error: "Invalid .xlsx Excel file" },
      { status: 400 }
    );
  }
}
