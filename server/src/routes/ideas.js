import express from 'express'
import { generateIdeas, refineIdea } from '../services/aiService.js'
import { getProfileById, saveProfile } from '../data/store.js'

const router = express.Router()

async function resolveProfile(payload) {
  if (payload?.profile) {
    const saved = await saveProfile(payload.profile, payload.profileId)
    return saved
  }
  if (payload?.profileId) {
    const found = await getProfileById(payload.profileId)
    if (!found) {
      const error = new Error('Profile not found.')
      error.status = 404
      throw error
    }
    return found
  }
  const error = new Error('Profile data or profileId is required.')
  error.status = 400
  throw error
}

router.post('/generate', async (req, res, next) => {
  try {
    const profile = await resolveProfile(req.body)
    const result = await generateIdeas(profile)
    return res.json({
      profileId: profile.id,
      combinedIdeas: result.combinedIdeas || [],
      singleTopicIdeas: result.singleTopicIdeas || [],
      meta: result.meta,
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/refine', async (req, res, next) => {
  try {
    const { idea, note } = req.body
    if (!idea) {
      return res.status(400).json({ error: 'Idea is required.' })
    }
    const profile = await resolveProfile(req.body)
    const result = await refineIdea({ profile, idea, note })
    return res.json({ idea: result.idea, meta: result.meta })
  } catch (error) {
    return next(error)
  }
})

export default router
