import { env } from 'cloudflare:workers'
import { workspace } from '../../../db/service'
export const dynamic = 'force-dynamic'
export function GET(request: Request) {
  return workspace(request, env.DB)
}
export function POST(request: Request) {
  return workspace(request, env.DB)
}
