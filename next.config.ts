import type { NextConfig } from "next"
const config: NextConfig = {
  outputFileTracingIncludes: { "/assets/*": ["./content/**/*"] },
}
export default config
