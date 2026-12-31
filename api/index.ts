import { handle } from '../server/app.js'

// Vercel sends every /api/… address here (vercel.json), with the rest of the path in ?path=.
const run = (req: Request) => handle(req, new URL(req.url).searchParams.get('path') ?? '')

export const GET = run
export const POST = run
export const PATCH = run
export const DELETE = run
