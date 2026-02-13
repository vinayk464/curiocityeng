import express from 'express'
import { deleteProject, getProjects, saveProject } from '../data/store.js'

const router = express.Router()

router.get('/', async (req, res, next) => {
  try {
    const projects = await getProjects()
    return res.json({ projects })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const { project } = req.body
    if (!project) {
      return res.status(400).json({ error: 'Project payload is required.' })
    }
    const saved = await saveProject(project)
    return res.status(201).json({ project: saved })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteProject(req.params.id)
    if (!deleted) {
      return res.status(404).json({ error: 'Project not found.' })
    }
    return res.json({ ok: true })
  } catch (error) {
    return next(error)
  }
})

export default router