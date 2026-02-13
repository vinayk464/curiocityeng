import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const profilesFile = path.join(__dirname, 'profiles.json')
const projectsFile = path.join(__dirname, 'projects.json')

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(raw)
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.writeFile(filePath, JSON.stringify(fallback, null, 2))
      return fallback
    }
    throw error
  }
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2))
}

export async function getProfiles() {
  return readJson(profilesFile, [])
}

export async function getProfileById(profileId) {
  const profiles = await getProfiles()
  return profiles.find((profile) => profile.id === profileId)
}

export async function saveProfile(profile, profileId = null) {
  const profiles = await getProfiles()
  const now = new Date().toISOString()
  if (profileId) {
    const index = profiles.findIndex((item) => item.id === profileId)
    if (index >= 0) {
      const updated = { ...profiles[index], ...profile, updatedAt: now }
      profiles[index] = updated
      await writeJson(profilesFile, profiles)
      return updated
    }
  }

  const created = {
    id: profileId || crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...profile,
  }
  profiles.unshift(created)
  await writeJson(profilesFile, profiles)
  return created
}

export async function getProjects() {
  return readJson(projectsFile, [])
}

export async function saveProject(project) {
  const projects = await getProjects()
  const now = new Date().toISOString()
  const created = {
    id: crypto.randomUUID(),
    savedAt: now,
    ...project,
  }
  projects.unshift(created)
  await writeJson(projectsFile, projects)
  return created
}

export async function deleteProject(projectId) {
  const projects = await getProjects()
  const filtered = projects.filter((project) => project.id !== projectId)
  await writeJson(projectsFile, filtered)
  return projects.length !== filtered.length
}