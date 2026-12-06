import type { NextRequest } from "next/server"
import { authorize } from "./lib/auth"
export function proxy(request: NextRequest) {
  return authorize(request)
}
export const config = { matcher: "/:path*" }
