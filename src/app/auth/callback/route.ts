import { NextResponse, type NextRequest } from "next/server";

/** Retire old OAuth callback links without exchanging or reflecting auth codes. */
export function GET(request: NextRequest) {
  const destination = new URL("/", request.url);
  destination.search = "";
  destination.hash = "";
  return NextResponse.redirect(destination, 303);
}
