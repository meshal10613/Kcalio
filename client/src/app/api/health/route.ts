import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { status: "ok", service: "kcalio-client" },
    { status: 200 }
  );
}
