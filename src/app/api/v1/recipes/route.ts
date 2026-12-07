import { createRecipe, getOwnRecipe, listRecipes, recipeDto, recipeSchema } from '@/modules/recipes/service'
import { withUser } from '@/server/api'
import { body, json, route } from '@/server/http'

export const GET = route(async (req) => {
  const { db, user } = await withUser(req)
  return json({ items: await listRecipes(db, user.id) })
})

export const POST = route(async (req) => {
  const { db, user } = await withUser(req)
  const r = await createRecipe(db, user.id, await body(req, recipeSchema))
  const full = await getOwnRecipe(db, user.id, r.id)
  return json({ recipe: recipeDto(full.recipe, full.ingredients) }, { status: 201 })
})
