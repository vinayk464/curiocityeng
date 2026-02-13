import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES } from './data/catalog'
import {
  deleteProject,
  generateCareer,
  generateGuidance,
  generateIdeas,
  getProjects,
  refineIdea,
  saveProject,
} from './services/api'

function buildProfile(selectedCategoryIds, selectedSubtopics, loves) {
  const categories = selectedCategoryIds
    .map((id) => CATEGORIES.find((category) => category.id === id))
    .filter(Boolean)
    .map((category) => ({
      id: category.id,
      name: category.name,
      subtopics: selectedSubtopics[category.id] || [],
      loves: loves[category.id] || '',
    }))

  return {
    categories,
    focus: categories.map((category) => category.name).join(' + '),
    createdBy: 'curiosity-engine',
  }
}

const CATEGORY_SUGGESTIONS = {
  'Design and Art': [
    'Invent a new art style',
    'Study a classic art style',
    'Animate a 10-second loop',
    'Make a poster series',
  ],
  'Writing and Literature': [
    'Outline a novel',
    'Write a novel opening chapter',
    'Write a 3-scene story',
    'Draft a micro-fiction set',
    'Create a character diary',
  ],
  'Film and Media': ['Create a short film concept', 'Build a director moodboard', 'Storyboard a 30-second clip'],
  'History and Heritage': ['Recreate a historic technique', 'Build a timeline exhibit', 'Tell an artifact story'],
  'Physics and Space': ['Build a black hole explainer', 'Make a particle collision demo', 'Visualize gravity'],
  'Chemistry and Materials': ['Design a safe reaction demo', 'Test material properties', 'Build a lab-style log'],
  'Robotics and Hardware': ['Build a robotic arm', 'Prototype a sensor demo', 'Sketch a control system'],
  'Business and Entrepreneurship': ['Create a one-page business plan', 'Draft a value proposition', 'Sketch pricing ideas'],
  'Travel and Culture': ['Plan a travel vlog episode', 'Create a photo journal', 'Record a soundscape'],
  'Music and Sound': ['Compose a short soundscape', 'Build a beat pack', 'Design a sound experiment'],
  'Politics and Society': ['Draft a policy brief', 'Design a civic explainer', 'Create a community survey'],
  'Biology and Health': ['Design a health habit tracker', 'Create a bio explainer', 'Build a wellness guide'],
  'Learning and Education': ['Create a lesson plan', 'Build a study kit', 'Outline a mini course'],
}

function suggestionFromSubtopic(subtopic) {
  const text = subtopic.toLowerCase()
  if (text.includes('animation')) return `Animate a short ${subtopic} loop`
  if (text.includes('art style') || text.includes('artstyle') || text.includes('style studies')) {
    return `Learn and recreate the ${subtopic} style`
  }
  if (text.includes('film') || text.includes('cinema')) return `Create a short film about ${subtopic}`
  if (text.includes('photography')) return `Shoot a ${subtopic} photo series`
  if (text.includes('quantum') || text.includes('particle') || text.includes('black hole')) {
    return `Build a simple ${subtopic} demo`
  }
  if (text.includes('travel') || text.includes('vlog')) return `Plan a ${subtopic} vlog episode`
  if (text.includes('writing') || text.includes('novel') || text.includes('story') || text.includes('plot')) {
    return `Write a short piece about ${subtopic}`
  }
  if (text.includes('robot') || text.includes('sensor')) return `Prototype a ${subtopic} build`
  return `Make a mini project about ${subtopic}`
}

const CATEGORY_NAME_TO_ID = CATEGORIES.reduce((acc, category) => {
  acc[category.name] = category.id
  return acc
}, {})

const TOPIC_ART = {
  ai: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="M8 6h8M7 8l4 8M17 8l-4 8" />
    </svg>
  ),
  math: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6h12M6 12h12M6 18h12" />
      <path d="M9 6l6 12" />
    </svg>
  ),
  bio: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6c6 2 6 10 12 12" />
      <path d="M18 6c-6 2-6 10-12 12" />
      <path d="M8 10h8M9 14h6" />
    </svg>
  ),
  psych: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="10" r="5" />
      <path d="M9 18h6" />
      <path d="M10 10h4M12 8v4" />
    </svg>
  ),
  design: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 18l7-7 4 4-7 7H4z" />
      <path d="M12 5l7 7" />
    </svg>
  ),
  writing: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  ),
  film: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M10 10l4 2-4 2z" />
      <path d="M7 6v12M17 6v12" />
    </svg>
  ),
  politics: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 4v16" />
      <path d="M6 5h9l-2 4 2 4H6" />
    </svg>
  ),
  history: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 20h12" />
      <path d="M7 20V8l5-4 5 4v12" />
      <path d="M9 12h2M13 12h2M9 16h2M13 16h2" />
    </svg>
  ),
  business: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 18V10M12 18V6M18 18V13" />
      <path d="M4 18h16" />
    </svg>
  ),
  travel: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <path d="M5 12h14M12 5v14" />
    </svg>
  ),
  physics: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="2" />
      <ellipse cx="12" cy="12" rx="8" ry="4" />
      <ellipse cx="12" cy="12" rx="4" ry="8" />
    </svg>
  ),
  chemistry: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 4h6" />
      <path d="M10 4v6l-4 7a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-7V4" />
      <path d="M9 15h6" />
    </svg>
  ),
  food: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4v8M12 4v8M16 4v8" />
      <path d="M6 12h12" />
      <path d="M12 12v8" />
    </svg>
  ),
  fashion: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 6l4-2 4 2 2 6-4 2v8H10v-8l-4-2z" />
      <path d="M10 10h4" />
    </svg>
  ),
  sports: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="6" />
      <path d="M8 8l8 8M16 8l-8 8" />
    </svg>
  ),
  robotics: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="8" width="12" height="10" rx="2" />
      <circle cx="10" cy="13" r="1.5" />
      <circle cx="14" cy="13" r="1.5" />
      <path d="M12 8V4" />
    </svg>
  ),
  climate: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4c4 2 6 6 6 9a6 6 0 0 1-12 0c0-3 2-7 6-9z" />
      <path d="M12 10v6" />
    </svg>
  ),
  learning: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 8l8-4 8 4-8 4z" />
      <path d="M6 12v6l6 2 6-2v-6" />
    </svg>
  ),
  sound: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 10v4M10 8v8M14 6v12M18 10v4" />
    </svg>
  ),
  impact: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20s-6-4-6-9a4 4 0 0 1 6-3 4 4 0 0 1 6 3c0 5-6 9-6 9z" />
    </svg>
  ),
  language: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 6h10v7H9l-4 3z" />
      <path d="M13 14h6v5h-3l-3 2z" />
    </svg>
  ),
}

const DEFAULT_TOPIC_ART = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="5" width="14" height="14" rx="2" />
    <path d="M9 9h6M9 13h6M9 17h4" />
  </svg>
)

function TopicArt({ id, label, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'topic-art--sm' : ''
  const idClass = id ? `topic-art--${id}` : ''
  const art = TOPIC_ART[id] || DEFAULT_TOPIC_ART
  return (
    <div className={`topic-art ${sizeClass} ${idClass}`} role="img" aria-label={label || id || 'topic art'}>
      {art}
    </div>
  )
}

function inferIdeaCategoryIds(idea, selectedCategories) {
  if (idea?.focusCategory) {
    const focusId = CATEGORY_NAME_TO_ID[idea.focusCategory]
    return focusId ? [focusId] : []
  }

  const text = `${idea?.title || ''} ${idea?.interdisciplinaryBlend || ''}`.toLowerCase()
  const matches = selectedCategories
    .filter((category) => text.includes(category.name.toLowerCase()))
    .map((category) => category.id)

  if (matches.length > 0) return matches.slice(0, 2)
  return selectedCategories.slice(0, 2).map((category) => category.id)
}

function App() {
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([])
  const [selectedSubtopics, setSelectedSubtopics] = useState({})
  const [loves, setLoves] = useState({})
  const [profileId, setProfileId] = useState(() => localStorage.getItem('ce_profile_id') || '')
  const [combinedIdeas, setCombinedIdeas] = useState([])
  const [singleIdeas, setSingleIdeas] = useState([])
  const [guidance, setGuidance] = useState(null)
  const [career, setCareer] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [savedProjects, setSavedProjects] = useState([])
  const [activeSuggestionByIdea, setActiveSuggestionByIdea] = useState({})
  const [loading, setLoading] = useState({ ideas: false, refine: null, guidance: null, save: null, career: null })
  const [error, setError] = useState('')
  const [customIdea, setCustomIdea] = useState('')
  const [customNote, setCustomNote] = useState('')
  const [editingIdeaId, setEditingIdeaId] = useState(null)
  const [activeStep, setActiveStep] = useState(1)
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0)
  const guidanceRef = useRef(null)
  const careerRef = useRef(null)
  const createId = () =>
    globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`

  const fallbackIdeas = (currentProfile) => {
    const categories = currentProfile?.categories?.map((item) => item.name) || []
    const interests = categories.slice(0, 3).join(' + ') || 'curiosity'
    return {
      combinedIdeas: [
        {
          title: `Field Notes of ${interests}`,
          interdisciplinaryBlend: 'Blend storytelling, data visualization, and a light AI layer.',
          mysteryAngle: 'What hidden patterns appear when you track your inputs over time?',
          creativeChallenge: 'Turn raw data into a narrative map people can explore.',
          technicalPath: ['Collect signals', 'Normalize data', 'Create visual narrative', 'Prototype UI'],
        },
        {
          title: 'Pocket Research Companion',
          interdisciplinaryBlend: 'Combine behavioral science, UX design, and LLM prompting.',
          mysteryAngle: 'Which questions unlock the deepest insights fastest?',
          creativeChallenge: 'Design an interview ritual that feels playful, not clinical.',
          technicalPath: ['Define interview flow', 'Design prompt stack', 'Build chat UI', 'Test with users'],
        },
        {
          title: 'Curiosity Fusion Lab',
          interdisciplinaryBlend: 'Mix rapid prototyping, open data, and creative computation.',
          mysteryAngle: 'How do two distant fields create a new hypothesis?',
          creativeChallenge: 'Create a weekly experiment anyone can try.',
          technicalPath: ['Pick two fields', 'Source open data', 'Prototype experiment', 'Share results'],
        },
      ],
      singleTopicIdeas: categories.slice(0, 4).map((category) => ({
        title: `${category} Solo Sprint`,
        focusCategory: category,
        interdisciplinaryBlend: `A focused build sprint exploring ${category} with a clear user outcome.`,
        mysteryAngle: `What is the smallest experiment that proves value in ${category}?`,
        creativeChallenge: 'Design a playful constraint that makes the experiment memorable.',
        technicalPath: ['Pick one small problem', 'Prototype a single feature', 'Test with 3 users', 'Share learnings'],
      })),
    }
  }

  const normalizeIdeasResponse = (data, currentProfile) => {
    const combinedIdeas = Array.isArray(data?.combinedIdeas)
      ? data.combinedIdeas
      : Array.isArray(data?.ideas)
        ? data.ideas
        : []
    const singleTopicIdeas = Array.isArray(data?.singleTopicIdeas) ? data.singleTopicIdeas : []
    if (combinedIdeas.length === 0 && singleTopicIdeas.length === 0) {
      return fallbackIdeas(currentProfile)
    }
    return { combinedIdeas, singleTopicIdeas }
  }

  const selectedCategories = useMemo(
    () => selectedCategoryIds.map((id) => CATEGORIES.find((category) => category.id === id)).filter(Boolean),
    [selectedCategoryIds],
  )

  const profile = useMemo(
    () => buildProfile(selectedCategoryIds, selectedSubtopics, loves),
    [selectedCategoryIds, selectedSubtopics, loves],
  )

  const totalIdeas = combinedIdeas.length + singleIdeas.length
  const learningProjects = guidance?.learningProjects || {}
  const miniProject = learningProjects.experimentalMiniProject || {}
  const mainProject = learningProjects.mainProject || {}
  const learningBridge = learningProjects.bridge || {}
  const refineSuggestions = useMemo(() => {
    const suggestionSet = new Set()

    selectedCategoryIds.forEach((id) => {
      const category = CATEGORIES.find((item) => item.id === id)
      if (!category) return

      const baseSuggestions = CATEGORY_SUGGESTIONS[category.name] || [`Make a ${category.name} mini project`]
      baseSuggestions.forEach((suggestion) => suggestionSet.add(suggestion))

      const subtopics = selectedSubtopics[id] || []
      subtopics.forEach((subtopic) => suggestionSet.add(suggestionFromSubtopic(subtopic)))

      const love = loves[id]
      if (love) {
        const trimmed = love.split(/\s+/).slice(0, 6).join(' ')
        if (trimmed) {
          suggestionSet.add(`Focus on ${trimmed.toLowerCase()}`)
        }
      }
    })

    if (suggestionSet.size === 0) {
      suggestionSet.add('Surprise me with a bold twist')
      suggestionSet.add('Make it simple and beginner-friendly')
    }

    return Array.from(suggestionSet).slice(0, 9)
  }, [selectedCategoryIds, selectedSubtopics, loves])
  const currentCategory = selectedCategories[currentCategoryIndex]
  const hasCategories = selectedCategoryIds.length > 0

  useEffect(() => {
    if (profileId) {
      localStorage.setItem('ce_profile_id', profileId)
    }
  }, [profileId])

  useEffect(() => {
    getProjects()
      .then((data) => setSavedProjects(data.projects || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (selectedCategoryIds.length === 0) {
      setActiveStep(1)
      setCurrentCategoryIndex(0)
    } else if (currentCategoryIndex >= selectedCategoryIds.length) {
      setCurrentCategoryIndex(0)
    }
  }, [selectedCategoryIds, currentCategoryIndex])

  const clearGenerated = () => {
    setCombinedIdeas([])
    setSingleIdeas([])
    setGuidance(null)
    setCareer(null)
    setActiveSuggestionByIdea({})
  }

  const resetAll = () => {
    setSelectedCategoryIds([])
    setSelectedSubtopics({})
    setLoves({})
    clearGenerated()
    setActiveStep(1)
    setCurrentCategoryIndex(0)
  }

  const toggleCategory = (id) => {
    clearGenerated()
    setSelectedCategoryIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id)
        setSelectedSubtopics((current) => {
          const updated = { ...current }
          delete updated[id]
          return updated
        })
        setLoves((current) => {
          const updated = { ...current }
          delete updated[id]
          return updated
        })
        return next
      }
      return [...prev, id]
    })
  }

  const toggleSubtopic = (categoryId, subtopic) => {
    setSelectedSubtopics((prev) => {
      const current = prev[categoryId] || []
      const exists = current.includes(subtopic)
      const next = exists ? current.filter((item) => item !== subtopic) : [...current, subtopic]
      return { ...prev, [categoryId]: next }
    })
  }

  const updateLove = (categoryId, value) => {
    setLoves((prev) => ({ ...prev, [categoryId]: value }))
  }

  const getIdeasForList = (listType) => (listType === 'combined' ? combinedIdeas : singleIdeas)
  const setIdeasForList = (listType, updater) => {
    if (listType === 'combined') {
      setCombinedIdeas(updater)
    } else {
      setSingleIdeas(updater)
    }
  }

  const updateIdeaField = (listType, index, field, value) => {
    setIdeasForList(listType, (prev) =>
      prev.map((idea, ideaIndex) => {
        if (ideaIndex !== index) return idea
        return { ...idea, [field]: value }
      }),
    )
  }

  const updateIdeaPath = (listType, index, value) => {
    const path = value
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
    updateIdeaField(listType, index, 'technicalPath', path)
  }

  const handleGenerateIdeas = async () => {
    setError('')
    setLoading((prev) => ({ ...prev, ideas: true }))
    try {
      const data = await generateIdeas({ profile, profileId })
      const normalized = normalizeIdeasResponse(data, profile)
      const combined = (normalized.combinedIdeas || []).map((idea) => ({
        ...idea,
        ideaType: 'combined',
        localId: createId(),
      }))
      const single = (normalized.singleTopicIdeas || []).map((idea) => ({
        ...idea,
        ideaType: 'single',
        localId: createId(),
      }))
      setCombinedIdeas(combined)
      setSingleIdeas(single)
      setActiveSuggestionByIdea({})
      setProfileId(data.profileId)
      setGuidance(null)
      setCareer(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, ideas: false }))
    }
  }

  const handleRefineIdea = async (listType, index, overrideNote) => {
    const list = getIdeasForList(listType)
    const idea = list[index]
    if (!idea) return
    const note = overrideNote || 'Make it bolder, more concrete, and creative.'
    setError('')
    if (overrideNote) {
      setActiveSuggestionByIdea((prev) => ({ ...prev, [idea.localId]: overrideNote }))
    }
    setLoading((prev) => ({ ...prev, refine: idea.localId }))
    try {
      const data = await refineIdea({ profile, profileId, idea, note })
      setIdeasForList(listType, (prev) =>
        prev.map((item, idx) => (idx === index ? { ...data.idea, localId: item.localId, ideaType: item.ideaType } : item)),
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, refine: null }))
    }
  }

  const handleGenerateGuidance = async (listType, index) => {
    const idea = getIdeasForList(listType)[index]
    if (!idea) return
    setError('')
    setLoading((prev) => ({ ...prev, guidance: idea.localId }))
    try {
      const data = await generateGuidance({ profile, profileId, idea })
      setGuidance({ idea, ...data.guidance })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, guidance: null }))
    }
  }

  const jumpToGuidance = (listType, index) => {
    const idea = getIdeasForList(listType)[index]
    if (!idea) return
    setSelectedProject({ idea, listType, index })
    setActiveStep(4)
    setGuidance(null)
    handleGenerateGuidance(listType, index)
    requestAnimationFrame(() => {
      guidanceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const handleCareer = async (listType, index) => {
    const idea = getIdeasForList(listType)[index]
    if (!idea) return
    setError('')
    setLoading((prev) => ({ ...prev, career: idea.localId }))
    try {
      const data = await generateCareer({ profile, profileId, idea })
      setCareer({ idea, ...data.career })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, career: null }))
    }
  }

  const jumpToCareer = (listType, index) => {
    const idea = getIdeasForList(listType)[index]
    if (!idea) return
    setSelectedProject({ idea, listType, index })
    setActiveStep(5)
    setCareer(null)
    handleCareer(listType, index)
    requestAnimationFrame(() => {
      careerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const handleSaveProject = async (listType, index) => {
    const idea = getIdeasForList(listType)[index]
    if (!idea) return
    setError('')
    setLoading((prev) => ({ ...prev, save: idea.localId }))
    try {
      const data = await saveProject({
        idea: { ...idea, ideaType: idea.ideaType || listType },
        profileSnapshot: profile,
        guidance: guidance?.idea?.localId === idea.localId ? guidance : null,
      })
      setSavedProjects((prev) => [data.project, ...prev])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, save: null }))
    }
  }

  const handleDeleteProject = async (id) => {
    setError('')
    try {
      await deleteProject(id)
      setSavedProjects((prev) => prev.filter((project) => project.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCustomRefine = async () => {
    if (!customIdea.trim()) return
    setError('')
    setLoading((prev) => ({ ...prev, refine: 'custom' }))
    try {
      const data = await refineIdea({
        profile,
        profileId,
        idea: {
          title: customIdea,
          interdisciplinaryBlend: customIdea,
          mysteryAngle: 'TBD',
          creativeChallenge: 'TBD',
          technicalPath: [],
          ideaType: 'custom',
        },
        note: customNote,
      })
      setCombinedIdeas((prev) => [{ ...data.idea, localId: createId(), ideaType: 'custom' }, ...prev])
      setCustomIdea('')
      setCustomNote('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading((prev) => ({ ...prev, refine: null }))
    }
  }

  const renderIdeaList = (listType, title, subtitle, ideas) => (
    <div className="grid gap-6">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      {ideas.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
          No ideas yet. Generate ideas to populate this layer.
        </div>
      ) : (
        ideas.map((idea, index) => {
          const ideaCategoryIds = inferIdeaCategoryIds(idea, selectedCategories)
          const ideaCategoryNodes = (ideaCategoryIds.length ? ideaCategoryIds : ['default']).map((id, idx) => {
            const category = CATEGORIES.find((item) => item.id === id)
            return (
              <TopicArt
                key={`${idea.localId}-${id || idx}`}
                id={id === 'default' ? undefined : id}
                label={category?.name || idea.title}
                size="sm"
              />
            )
          })

          return (
            <div key={idea.localId} className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="idea-art-row">
                  <div className="idea-art-stack">{ideaCategoryNodes}</div>
                </div>
                {editingIdeaId === idea.localId ? (
                  <input
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-lg font-semibold text-ink"
                    value={idea.title}
                    onChange={(event) => updateIdeaField(listType, index, 'title', event.target.value)}
                  />
                ) : (
                  <h4 className="text-xl font-semibold text-ink">{idea.title}</h4>
                )}
                {idea.focusCategory ? (
                  <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">
                    {idea.focusCategory}
                  </span>
                ) : null}
                <p className="text-sm text-slate-500">{idea.interdisciplinaryBlend}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingIdeaId(editingIdeaId === idea.localId ? null : idea.localId)}
                >
                  {editingIdeaId === idea.localId ? 'Done editing' : 'Modify idea'}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleSaveProject(listType, index)}
                  disabled={loading.save === idea.localId}
                >
                  {loading.save === idea.localId ? 'Saving...' : 'Save idea'}
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Mystery angle</p>
                {editingIdeaId === idea.localId ? (
                  <textarea
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                    rows={3}
                    value={idea.mysteryAngle}
                    onChange={(event) => updateIdeaField(listType, index, 'mysteryAngle', event.target.value)}
                  />
                ) : (
                  <p className="mt-2 text-sm text-slate-600">{idea.mysteryAngle}</p>
                )}
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Creative challenge</p>
                {editingIdeaId === idea.localId ? (
                  <textarea
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                    rows={3}
                    value={idea.creativeChallenge}
                    onChange={(event) => updateIdeaField(listType, index, 'creativeChallenge', event.target.value)}
                  />
                ) : (
                  <p className="mt-2 text-sm text-slate-600">{idea.creativeChallenge}</p>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Technical path</p>
              {editingIdeaId === idea.localId ? (
                <textarea
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
                  rows={4}
                  value={(idea.technicalPath || []).join('\n')}
                  onChange={(event) => updateIdeaPath(listType, index, event.target.value)}
                />
              ) : (
                <ol className="mt-2 grid gap-2 text-sm text-slate-600">
                  {(idea.technicalPath || []).map((step, stepIndex) => (
                    <li key={stepIndex} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      {step}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mt-4">
              <p className="text-sm font-medium text-slate-600">Quick creative directions</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {refineSuggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className={`chip ${activeSuggestionByIdea[idea.localId] === prompt ? 'chip-active' : ''}`}
                    onClick={() => handleRefineIdea(listType, index, prompt)}
                    disabled={loading.refine === idea.localId}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => jumpToGuidance(listType, index)}
                disabled={loading.guidance === idea.localId}
              >
                {loading.guidance === idea.localId ? 'Generating guidance...' : 'Generate learning guidance'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => jumpToCareer(listType, index)}
                disabled={loading.career === idea.localId}
              >
                {loading.career === idea.localId ? 'Generating career paths...' : 'Generate career pathways'}
              </button>
            </div>
          </div>
          )
        })
      )}
    </div>
  )

  const steps = [
    { id: 1, label: 'Select categories' },
    { id: 2, label: 'Pick subtopics' },
    { id: 3, label: 'Generate ideas' },
    { id: 4, label: 'Learning guidance' },
    { id: 5, label: 'Career pathways' },
  ]

  return (
    <div className="studio-shell text-ink">
      <aside className="studio-rail">
        <div className="rail-logo">CE</div>
        <div className="rail-stack">
          {steps.map((step) => (
            <span
              key={step.id}
              className={`rail-dot ${activeStep === step.id ? 'rail-dot-active' : ''}`}
            >
              {step.id}
            </span>
          ))}
        </div>
        <div className="rail-footer">2026</div>
      </aside>

      <main className="studio-main">
        <div className="studio-card">
          <header className="panel hero">
            <p className="text-sm uppercase tracking-[0.3em] text-amber-500">Curiosity Engine</p>
            <h1 className="mt-4 font-display text-4xl leading-tight text-ink md:text-5xl">
              Build interdisciplinary projects one layer at a time.
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Peel back your interests, generate bold ideas, and unlock learning roadmaps with free resources and
              career pathways.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="badge">Layered onboarding</span>
              <span className="badge">Single-topic sparks</span>
              <span className="badge">Interdisciplinary blends</span>
              <span className="badge">Local saves</span>
            </div>
          </header>

          {error ? <div className="panel-error px-4 py-3 text-sm">{error}</div> : null}

        {activeStep === 1 ? (
          <section className="rounded-3xl bg-white/90 p-8 shadow-soft">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Layer 1</p>
                <h2 className="mt-2 font-display text-2xl text-ink">Choose your main categories</h2>
                <p className="mt-2 text-sm text-slate-500">Select the topics you want to explore first.</p>
              </div>
              <button className="btn-secondary" type="button" onClick={resetAll}>
                Reset
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {CATEGORIES.map((category) => {
                const isSelected = selectedCategoryIds.includes(category.id)
                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`group rounded-2xl border p-5 text-left transition ${
                      isSelected ? 'border-amber-400 bg-amber-50' : 'border-slate-200 hover:border-amber-200'
                    }`}
                    onClick={() => toggleCategory(category.id)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <TopicArt id={category.id} label={category.name} size="sm" />
                        <h3 className="font-semibold text-ink">{category.name}</h3>
                      </div>
                      <span
                        className={`text-xs uppercase tracking-[0.2em] ${
                          isSelected ? 'text-amber-600' : 'text-slate-400'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Tap'}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-500">{category.subtopics.slice(0, 4).join(', ')}...</p>
                  </button>
                )
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                className="btn-primary"
                type="button"
                onClick={() => {
                  if (hasCategories) {
                    setActiveStep(2)
                    setCurrentCategoryIndex(0)
                  }
                }}
                disabled={!hasCategories}
              >
                {hasCategories ? 'Continue to subtopics' : 'Select at least one category'}
              </button>
              <p className="text-sm text-slate-500">Selected: {selectedCategoryIds.length} categories</p>
            </div>
          </section>
        ) : null}

        {activeStep === 2 ? (
          <section className="rounded-3xl bg-white/90 p-8 shadow-soft">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-600">
                  Layer 2 · {currentCategoryIndex + 1} of {selectedCategories.length}
                </p>
                <h2 className="mt-2 font-display text-2xl text-ink">Deepen your interests</h2>
                <p className="mt-2 text-sm text-slate-500">Pick subtopics and describe what you love most.</p>
              </div>
              <button className="btn-secondary" type="button" onClick={resetAll}>
                Reset
              </button>
            </div>

            {!currentCategory ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                Choose at least one category to continue.
              </div>
            ) : (
              <div className="mt-6 grid gap-6">
                <div className="rounded-2xl border border-slate-200 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-ink">{currentCategory.name} subtopics</h3>
                    <span className="text-xs text-slate-400">Pick as many as you like</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {currentCategory.subtopics.map((subtopic) => {
                      const selected = selectedSubtopics[currentCategory.id] || []
                      const active = selected.includes(subtopic)
                      return (
                        <button
                          key={subtopic}
                          type="button"
                          className={`chip ${active ? 'chip-active' : ''}`}
                          onClick={() => toggleSubtopic(currentCategory.id, subtopic)}
                        >
                          {subtopic}
                        </button>
                      )
                    })}
                  </div>
                  <label className="mt-4 block text-sm font-medium text-slate-600">
                    What do you love about {currentCategory.name}?
                  </label>
                  <textarea
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
                    rows={3}
                    value={loves[currentCategory.id] || ''}
                    onChange={(event) => updateLove(currentCategory.id, event.target.value)}
                    placeholder="Describe the specific angles that excite you."
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (currentCategoryIndex === 0) {
                        setActiveStep(1)
                      } else {
                        setCurrentCategoryIndex((prev) => Math.max(prev - 1, 0))
                      }
                    }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (currentCategoryIndex < selectedCategories.length - 1) {
                        setCurrentCategoryIndex((prev) => prev + 1)
                      } else {
                        setActiveStep(3)
                      }
                    }}
                  >
                    {currentCategoryIndex < selectedCategories.length - 1 ? 'Next layer' : 'Finish onboarding'}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : null}

        {activeStep === 3 ? (
          <section className="rounded-3xl bg-white/90 p-8 shadow-soft">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Layer 3</p>
              <h2 className="mt-2 font-display text-2xl text-ink">AI project generator</h2>
              <p className="mt-2 text-sm text-slate-500">
                Generate combined ideas plus single-topic sparks. Refine any idea with custom notes.
              </p>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/50 p-5">
                <h3 className="font-semibold text-ink">Custom idea refinement</h3>
                <textarea
                  className="mt-3 w-full rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-700 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
                  rows={3}
                  value={customIdea}
                  onChange={(event) => setCustomIdea(event.target.value)}
                  placeholder="Paste an idea or a rough concept you want improved."
                />
                <input
                  className="mt-3 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
                  value={customNote}
                  onChange={(event) => setCustomNote(event.target.value)}
                  placeholder="Optional: constraints or goals"
                />
                <button
                  className="btn-secondary mt-3"
                  type="button"
                  onClick={handleCustomRefine}
                  disabled={loading.refine === 'custom'}
                >
                  {loading.refine === 'custom' ? 'Refining...' : 'Refine custom idea'}
                </button>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold text-ink">Tips for stronger blends</h3>
                <ul className="mt-3 list-disc pl-5 text-sm text-slate-600">
                  <li>Pair one technical field with one human-centered field.</li>
                  <li>Ask what data, sensors, or behavior you could observe.</li>
                  <li>Ship a prototype in two weeks and learn fast.</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                className="btn-primary"
                type="button"
                onClick={handleGenerateIdeas}
                disabled={!hasCategories || loading.ideas}
              >
                {loading.ideas ? 'Generating ideas...' : 'Generate project ideas'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setActiveStep(2)}>
                Back to onboarding
              </button>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              {renderIdeaList(
                'combined',
                'Interdisciplinary blends',
                'Ideas that mix multiple categories into one concept.',
                combinedIdeas,
              )}
              {renderIdeaList(
                'single',
                'Single-topic sparks',
                'Focused ideas that go deep on one category.',
                singleIdeas,
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">Total ideas generated: {totalIdeas}</p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setActiveStep(4)}
                disabled={totalIdeas === 0}
              >
                Continue to learning guidance
              </button>
            </div>
          </section>
        ) : null}

        {activeStep >= 4 ? (
          <>
            <section ref={guidanceRef} className="rounded-3xl bg-white/90 p-8 shadow-soft">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Layer 4</p>
                <h2 className="mt-2 font-display text-2xl text-ink">Learning guidance engine</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Generate a learning roadmap for any idea to unlock beginner and deep learning modes.
                </p>
              </div>

              {!guidance ? (
                <div className="mt-6 grid gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                    Generate guidance from a single selected project to view the learning roadmap here.
                  </div>
                  {selectedProject ? (
                    <div className="rounded-2xl border border-slate-200 bg-white/80 p-5">
                      <p className="text-sm text-slate-500">Selected project</p>
                      <p className="mt-2 text-lg font-semibold text-ink">{selectedProject.idea.title}</p>
                      <button
                        type="button"
                        className="btn-primary mt-4"
                        onClick={() => handleGenerateGuidance(selectedProject.listType, selectedProject.index)}
                        disabled={loading.guidance === selectedProject.idea.localId}
                      >
                        {loading.guidance === selectedProject.idea.localId
                          ? 'Generating guidance...'
                          : 'Generate learning guidance'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn-secondary" onClick={() => setActiveStep(3)}>
                      Pick a project from ideas
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-6 grid gap-6">
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
                    <h3 className="font-semibold text-ink">{guidance.idea.title}</h3>
                    <p className="mt-2 text-sm text-slate-600">{guidance.idea.interdisciplinaryBlend}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-semibold text-ink">3-layer learning plan</h4>
                    <div className="mt-4 grid gap-4 lg:grid-cols-3">
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Experimental mini project</p>
                        <p className="mt-2 text-sm font-semibold text-ink">
                          {miniProject.title || 'Experimental mini project'}
                        </p>
                        {miniProject.goal ? <p className="mt-2 text-sm text-slate-600">{miniProject.goal}</p> : null}
                        {Array.isArray(miniProject.steps) && miniProject.steps.length > 0 ? (
                          <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                            {miniProject.steps.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : null}
                        {miniProject.deliverable ? (
                          <p className="mt-2 text-xs text-slate-500">Deliverable: {miniProject.deliverable}</p>
                        ) : null}
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Main project</p>
                        <p className="mt-2 text-sm font-semibold text-ink">
                          {mainProject.title || 'Main project'}
                        </p>
                        {mainProject.goal ? <p className="mt-2 text-sm text-slate-600">{mainProject.goal}</p> : null}
                        {Array.isArray(mainProject.milestones) && mainProject.milestones.length > 0 ? (
                          <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                            {mainProject.milestones.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : null}
                        {mainProject.deliverable ? (
                          <p className="mt-2 text-xs text-slate-500">Deliverable: {mainProject.deliverable}</p>
                        ) : null}
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Why the mini helps</p>
                        {Array.isArray(learningBridge.whyMiniHelps) && learningBridge.whyMiniHelps.length > 0 ? (
                          <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                            {learningBridge.whyMiniHelps.map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : null}
                        {Array.isArray(learningBridge.transferSkills) && learningBridge.transferSkills.length > 0 ? (
                          <>
                            <p className="mt-3 text-xs uppercase tracking-[0.2em] text-slate-400">Skills you transfer</p>
                            <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                              {learningBridge.transferSkills.map((item, index) => (
                                <li key={index}>{item}</li>
                              ))}
                            </ul>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-semibold text-ink">Knowledge needed</h4>
                    <ul className="mt-3 list-disc pl-5 text-sm text-slate-600">
                      {(guidance.knowledgeNeeded || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-semibold text-ink">Additional knowledge</h4>
                    <ul className="mt-3 list-disc pl-5 text-sm text-slate-600">
                      {(guidance.additionalKnowledge || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 p-5">
                      <h4 className="font-semibold text-ink">Beginner roadmap</h4>
                      <p className="mt-3 text-sm text-slate-500">Core concepts</p>
                      <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                        {(guidance.beginnerRoadmap?.coreConcepts || []).map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                      <p className="mt-4 text-sm text-slate-500">Free learning path</p>
                      <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                        {(guidance.beginnerRoadmap?.freeLearningPath || []).map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-slate-200 p-5">
                      <h4 className="font-semibold text-ink">Deep understanding</h4>
                      <div className="mt-3 grid gap-3 text-sm text-slate-600">
                        {(guidance.deepUnderstanding || []).map((item, index) => (
                          <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <p className="font-semibold text-ink">{item.topic}</p>
                            <p className="mt-1 text-slate-600">{item.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 p-5">
                      <h4 className="font-semibold text-ink">Resource suggestions</h4>
                      <div className="mt-3 grid gap-3 text-sm text-slate-600">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">YouTube search queries</p>
                          <ul className="mt-2 list-disc pl-5">
                            {(guidance.resources?.youtubeQueries || []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">YouTube links</p>
                          <ul className="mt-2 grid gap-2">
                            {(guidance.resourceLinks?.youtube || []).map((link, index) => (
                              <li key={index}>
                                <a
                                  className="text-amber-400 hover:underline"
                                  href={link}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Watch video {index + 1}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Course topics</p>
                          <ul className="mt-2 list-disc pl-5">
                            {(guidance.resources?.courseTopics || []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Learning websites</p>
                          <ul className="mt-2 grid gap-2">
                            {(guidance.resourceLinks?.websites || []).map((link, index) => (
                              <li key={index}>
                                <a
                                  className="text-amber-400 hover:underline"
                                  href={link}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Explore resource {index + 1}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Communities</p>
                          <ul className="mt-2 list-disc pl-5">
                            {(guidance.resources?.reddits || []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                          <ul className="mt-2 list-disc pl-5">
                            {(guidance.resources?.forums || []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">GitHub repo topics</p>
                          <ul className="mt-2 list-disc pl-5">
                            {(guidance.resources?.githubRepos || []).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 p-5">
                      <h4 className="font-semibold text-ink">Build paths</h4>
                      <p className="mt-3 text-sm text-slate-500">API approach (easy mode)</p>
                      <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                        {(guidance.buildPaths?.apiApproach || []).map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                      <p className="mt-4 text-sm text-slate-500">DIY deep build (hard mode)</p>
                      <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                        {(guidance.buildPaths?.diyApproach || []).map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                      <p className="mt-4 text-sm text-slate-500">Budget alternatives</p>
                      <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                        {(guidance.buildPaths?.budgetAlternatives || []).map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section ref={careerRef} className="rounded-3xl bg-white/90 p-8 shadow-soft">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Layer 5</p>
                <h2 className="mt-2 font-display text-2xl text-ink">Career and publishing</h2>
                <p className="mt-2 text-sm text-slate-500">Scaffolded outputs for where to share and how to position.</p>
              </div>

              {!career ? (
                <div className="mt-6 grid gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                    Generate career pathways from the single selected project.
                  </div>
                  {selectedProject ? (
                    <div className="rounded-2xl border border-slate-200 bg-white/80 p-5">
                      <p className="text-sm text-slate-500">Selected project</p>
                      <p className="mt-2 text-lg font-semibold text-ink">{selectedProject.idea.title}</p>
                      <button
                        type="button"
                        className="btn-primary mt-4"
                        onClick={() => handleCareer(selectedProject.listType, selectedProject.index)}
                        disabled={loading.career === selectedProject.idea.localId}
                      >
                        {loading.career === selectedProject.idea.localId
                          ? 'Generating career paths...'
                          : 'Generate career pathways'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="btn-secondary" onClick={() => setActiveStep(3)}>
                      Pick a project from ideas
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-6 grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-semibold text-ink">Where to publish</h4>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                      {(career.publishWhere || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                    <h4 className="mt-4 font-semibold text-ink">Companies to watch</h4>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                      {(career.companies || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-semibold text-ink">Suggested roles</h4>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                      {(career.roles || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                    <h4 className="mt-4 font-semibold text-ink">Approach and portfolio tips</h4>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                      {(career.approachTips || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                      {(career.portfolioTips || []).map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-white/90 p-8 shadow-soft">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Local vault</p>
                <h2 className="mt-2 font-display text-2xl text-ink">Saved projects</h2>
                <p className="mt-2 text-sm text-slate-500">Stored locally in a JSON file for the MVP.</p>
              </div>

              {savedProjects.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                  Save an idea to see it in your vault.
                </div>
              ) : (
                <div className="mt-6 grid gap-4">
                  {savedProjects.map((project) => (
                    <div key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-ink">{project.idea?.title || 'Untitled idea'}</h3>
                          <p className="mt-1 text-sm text-slate-500">{project.idea?.interdisciplinaryBlend}</p>
                        </div>
                        <button type="button" className="btn-secondary" onClick={() => handleDeleteProject(project.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
        </div>
      </main>

      <aside className="studio-side">
        <div className="panel panel-glow">
          <h2 className="text-lg font-semibold text-ink">Session Pulse</h2>
          <div className="mt-6 grid gap-4">
            <div className="panel-soft flex items-center justify-between px-4 py-3">
              <span className="text-sm text-slate-500">Selected categories</span>
              <span className="text-lg font-semibold text-ink">{selectedCategoryIds.length}</span>
            </div>
            <div className="panel-soft flex items-center justify-between px-4 py-3">
              <span className="text-sm text-slate-500">Generated ideas</span>
              <span className="text-lg font-semibold text-ink">{totalIdeas}</span>
            </div>
            <div className="panel-soft flex items-center justify-between px-4 py-3">
              <span className="text-sm text-slate-500">Saved projects</span>
              <span className="text-lg font-semibold text-ink">{savedProjects.length}</span>
            </div>
          </div>
          <p className="mt-6 text-sm text-slate-500">
            Tip: move one layer at a time. Focus first, then combine.
          </p>
        </div>

        <div className="panel-soft mt-6">
          <h3 className="text-sm uppercase tracking-[0.3em] text-amber-500">Layer Guide</h3>
          <ul className="mt-4 grid gap-3 text-sm text-slate-500">
            {steps.map((step) => (
              <li
                key={step.id}
                className={`step-pill ${activeStep === step.id ? 'step-pill-active' : ''}`}
              >
                <span className="step-index">{step.id}</span>
                <span>{step.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

export default App

