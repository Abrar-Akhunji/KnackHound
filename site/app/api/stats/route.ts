import { serveKit } from "@/lib/kit-server";
export const dynamic = "force-dynamic";
export const GET = serveKit;
export const POST = serveKit; // answered 405 by the shared handler
