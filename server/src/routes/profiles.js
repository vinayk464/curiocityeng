import express from 'express'
import { getProfileById, saveProfile } from '../data/store.js'

const router = express.Router()

router.post('/', async (req, res, next) => {
  try {
    const { profileId, profile } = req.body
    if (!profile) {
      return res.status(400).json({ error: 'Profile is required.' })
    }
    const saved = await saveProfile(profile, profileId)
    return res.json({ profile: saved })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const profile = await getProfileById(req.params.id)
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' })
    }
    return res.json({ profile })
  } catch (error) {
    return next(error)
  }
})

export default router