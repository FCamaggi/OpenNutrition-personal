import { z } from 'zod'
import { foodDto, searchExternal } from '@/modules/foods/service'
import { withUser } from '@/server/api'
import { body, json, limit, route } from '@/server/http'
import { LIMITS } from '@/server/ratelimit'

/** Search a live provider on explicit request (a button, never per keystroke). */
export const POST = route(async (req) => {
  const { db, user } = await withUser(req)
  const input = await body(req, z.object({ provider: z.enum(['off', 'usda']), q: z.string().trim().min(2).max(120) }))
  limit('external-search', user.id, LIMITS.externalSearch)
  const items = await searchExternal(db, user.id, input.provider, input.q)
  return json({ items: items.map(foodDto) })
})
