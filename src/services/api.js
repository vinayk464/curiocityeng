const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '')

function normalizePath(path) {
  return path.startsWith('/') ? path : `/${path}`
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${normalizePath(path)}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null

  if (!response.ok) {
    const message = data?.error || `Request failed: ${response.status}`
    throw new Error(message)
  }

  return data
}

export async function saveProfile(profile, profileId) {
  return request('/profile', {
    method: 'POST',
    body: JSON.stringify({ profile, profileId }),
  })
}

export async function generateIdeas(payload) {
  return request('/ideas/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function refineIdea(payload) {
  return request('/ideas/refine', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function generateGuidance(payload) {
  return request('/guidance', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function getProjects() {
  return request('/projects')
}

export async function saveProject(project) {
  return request('/projects', {
    method: 'POST',
    body: JSON.stringify({ project }),
  })
}

export async function deleteProject(id) {
  return request(`/projects/${id}`, { method: 'DELETE' })
}

export async function generateCareer(payload) {
  return request('/career', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
