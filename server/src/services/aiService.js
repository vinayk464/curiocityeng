import { SYSTEM_PROMPT, ideasPrompt, refinePrompt, guidancePrompt, careerPrompt } from './promptTemplates.js'

const provider =
  process.env.AI_PROVIDER || (process.env.GROQ_API_KEY ? 'groq' : 'openrouter')
const model =
  process.env.AI_MODEL ||
  (provider === 'groq' ? 'llama-3.3-70b-versatile' : 'openrouter/free')
const baseUrl = process.env.AI_BASE_URL || 'https://openrouter.ai/api/v1/chat/completions'
const apiKey = process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || ''
const groqKey = process.env.GROQ_API_KEY || ''
const allowMock = (process.env.AI_ALLOW_MOCK || 'true').toLowerCase() === 'true'
const appName = process.env.AI_APP_NAME || 'Curiosity Engine'
const siteUrl = process.env.AI_SITE_URL || 'http://localhost:5173'

function extractJson(text) {
  if (!text) return null
  const fenced = text.match(/```(?:json)?\n([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1] : text
  const first = candidate.indexOf('{')
  const last = candidate.lastIndexOf('}')
  if (first === -1 || last === -1) return null
  return candidate.slice(first, last + 1)
}

function safeParseJson(text) {
  try {
    const extracted = extractJson(text)
    if (!extracted) return null
    return JSON.parse(extracted)
  } catch {
    return null
  }
}

function buildSearchLink(base, query) {
  if (!query) return null
  return `${base}${encodeURIComponent(query)}`
}

function buildResourceLinks(resources) {
  const youtubeQueries = resources?.youtubeQueries || []
  const courseTopics = resources?.courseTopics || []
  const websiteQueries = [...courseTopics, ...youtubeQueries].filter(Boolean)

  return {
    youtube: youtubeQueries
      .map((query) => buildSearchLink('https://www.youtube.com/results?search_query=', query))
      .filter(Boolean),
    websites: websiteQueries
      .map((query) => buildSearchLink('https://www.google.com/search?q=', query))
      .filter(Boolean),
  }
}

function isValidLink(value) {
  return typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))
}

function pickFrom(list, seed = 0) {
  if (!Array.isArray(list) || list.length === 0) return null
  return list[seed % list.length]
}

function shortText(text, maxWords = 8) {
  if (!text) return ''
  const words = text.split(/\s+/).filter(Boolean)
  return words.slice(0, maxWords).join(' ')
}

function uniqueList(...lists) {
  const set = new Set()
  lists.flat().forEach((item) => {
    if (!item) return
    const cleaned = String(item).trim()
    if (cleaned) set.add(cleaned)
  })
  return Array.from(set)
}

function toTopicSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

const TECH_KEYWORDS = [
  'ai',
  'robot',
  'physics',
  'chemistry',
  'math',
  'data',
  'code',
  'software',
  'hardware',
  'computer',
  'machine',
  'vision',
  'sensor',
  'quantum',
  'particle',
  'bio',
  'genomics',
  'informatics',
  'programming',
  'engineering',
  'energy',
  'climate',
  'simulation',
  'algorithm',
]

function isTechTerm(text) {
  if (!text) return false
  const lowered = text.toLowerCase()
  return TECH_KEYWORDS.some((keyword) => lowered.includes(keyword))
}

function buildResourceQueries(profile, idea, guidance) {
  const categories = profile?.categories || []
  const categoryNames = categories.map((category) => category.name).filter(Boolean)
  const subtopics = categories.flatMap((category) => category.subtopics || [])
  const guidanceTopics = uniqueList(
    guidance?.knowledgeNeeded || [],
    guidance?.beginnerRoadmap?.coreConcepts || [],
    (guidance?.deepUnderstanding || []).map((item) => item?.topic),
  )
  const phrases = uniqueList([idea?.title, idea?.interdisciplinaryBlend], subtopics, categoryNames, guidanceTopics)

  const youtubeQueries = uniqueList(
    phrases.slice(0, 4).map((item) => `${shortText(item, 6)} tutorial`),
    subtopics.slice(0, 3).map((item) => `learn ${shortText(item, 5)}`),
    categoryNames.slice(0, 2).map((item) => `${item} beginner project`),
  ).slice(0, 6)

  const courseTopics = uniqueList(
    categoryNames.slice(0, 3).map((item) => `${item} fundamentals`),
    subtopics.slice(0, 3).map((item) => `${shortText(item, 5)} foundations`),
  ).slice(0, 5)

  const reddits = uniqueList(
    categoryNames.slice(0, 2).map((item) => `Search: ${shortText(item, 3)} reddit`),
    subtopics.slice(0, 2).map((item) => `Search: ${shortText(item, 4)} reddit`),
  ).slice(0, 4)

  const forums = uniqueList(
    categoryNames.slice(0, 2).map((item) => `Search: ${shortText(item, 3)} forum`),
    subtopics.slice(0, 2).map((item) => `Search: ${shortText(item, 4)} community`),
  ).slice(0, 4)

  const githubRepos = uniqueList(
    categoryNames.filter(isTechTerm).slice(0, 3).map((item) => `topic:${toTopicSlug(item)}`),
    subtopics.filter(isTechTerm).slice(0, 3).map((item) => `topic:${toTopicSlug(item)}`),
  ).slice(0, 4)

  return { youtubeQueries, courseTopics, reddits, forums, githubRepos }
}

function pickPrimaryTopic(profile, idea) {
  if (idea?.focusCategory) {
    return { label: idea.focusCategory, subtopic: null }
  }
  const firstCategory = profile?.categories?.[0]
  const subtopic = (firstCategory?.subtopics || [])[0] || null
  return { label: firstCategory?.name || 'this topic', subtopic }
}

function buildLearningProjects(profile, idea) {
  const focus = pickPrimaryTopic(profile, idea)
  const rawTitle = idea?.title || 'Your project'
  const shortTitle = shortText(rawTitle, 6) || rawTitle
  const focusLabel = focus.subtopic || focus.label || 'this topic'
  return {
    experimentalMiniProject: {
      title: `Mini experiment: ${shortTitle}`,
      goal: `Test one small piece of ${focusLabel} in under 2 hours.`,
      steps: ['Pick one tiny question', 'Build a quick demo or sketch', 'Collect 3 observations', 'Write 3 takeaways'],
      deliverable: 'A one-page summary or a 2-minute demo.',
    },
    mainProject: {
      title: `Main project: ${shortTitle}`,
      goal: `Build the full version of ${rawTitle} with a clear user outcome.`,
      milestones: ['Define the audience and success metric', 'Build v1 with core features', 'Test with 3-5 people', 'Polish and publish'],
      deliverable: 'A shareable prototype plus a short write-up.',
    },
    bridge: {
      whyMiniHelps: ['Shows if the idea is fun or useful', 'Reveals missing knowledge early', 'Keeps the main scope realistic'],
      transferSkills: ['Scoping a small goal', 'Explaining the idea clearly', 'Basic prototyping'],
    },
  }
}

const CATEGORY_OUTPUTS = {
  'Design and Art': ['style study', 'new art style', 'animation loop', 'visual series', 'poster system'],
  'Writing and Literature': ['short story', 'novel outline', 'micro fiction set', 'screenplay beat sheet', 'character dossier'],
  'Film and Media': ['short film concept', 'storyboard sequence', 'director moodboard', 'editing style reel'],
  'Travel and Culture': ['travel vlog plan', 'photo journal', 'audio travel log', 'local culture guide'],
  'Physics and Space': ['visual physics demo', 'space explainer', 'hands-on experiment', 'concept storyboard'],
  'Chemistry and Materials': ['safe experiment kit', 'materials test', 'reaction demo', 'lab log'],
  'Biology and Health': ['health habit tracker', 'bio explainer', 'wellness guide', 'simple research poster'],
  'Business and Entrepreneurship': ['mini business plan', 'value proposition canvas', 'startup one‑pager', 'pricing sketch'],
  'Psychology and Mind': ['behavior experiment', 'habit plan', 'focus guide', 'decision map'],
  Mathematics: ['math visualization', 'simulation demo', 'problem set', 'concept cheat‑sheet'],
  'Robotics and Hardware': ['robot prototype', 'sensor demo', 'mechanical sketch', 'control flow chart'],
  'Music and Sound': ['soundscape', 'beat pack', 'audio experiment', 'music theory map'],
  'Climate and Energy': ['impact dashboard', 'energy plan', 'climate data story', 'sustainability checklist'],
  'Learning and Education': ['lesson plan', 'learning roadmap', 'practice kit', 'micro course outline'],
  'Politics and Society': ['civic issue explainer', 'policy brief', 'debate guide', 'community survey'],
  'History and Heritage': ['timeline exhibit', 'artifact story', 'historic method study', 'oral history kit'],
  'Fashion and Style': ['lookbook', 'fabric test', 'style guide', 'sustainable wardrobe plan'],
  'Food and Culinary': ['recipe series', 'flavor pairing chart', 'food science demo', 'menu concept'],
  'Sports and Performance': ['training plan', 'performance tracker', 'mobility routine', 'coaching checklist'],
  'Languages and Communication': ['language practice kit', 'speech outline', 'translation mini‑project', 'storytelling script'],
  'Artificial Intelligence': ['AI prototype', 'prompt workflow', 'mini agent', 'evaluation checklist'],
}

const CREATIVE_CONSTRAINTS = [
  'use only everyday materials',
  'explain it in 3 minutes',
  'fit everything on one page',
  'teach it to a 12‑year‑old',
  'use only 3 colors',
  'no‑code tools only',
  'tell it as a story',
  'turn it into a simple game',
]

const PATH_TEMPLATES = [
  ['Pick a tiny goal', 'Research 3 examples', 'Prototype a version', 'Test and improve'],
  ['Choose a subtopic', 'Sketch the idea', 'Build a simple demo', 'Share for feedback'],
  ['Define the audience', 'Write a 1‑page plan', 'Create a prototype', 'Iterate'],
  ['Collect materials', 'Build a small model', 'Explain how it works', 'Publish a short walkthrough'],
]

function describeCategory(category, seed = 0) {
  const subtopic = pickFrom(category.subtopics || [], seed) || category.name
  const love = shortText(category.loves || '', 6)
  return {
    name: category.name,
    subtopic,
    love,
    output: pickFrom(CATEGORY_OUTPUTS[category.name] || ['mini project'], seed),
  }
}

function buildSingleIdea(category, seed = 0) {
  const desc = describeCategory(category, seed)
  const constraint = pickFrom(CREATIVE_CONSTRAINTS, seed + 1)
  const path = pickFrom(PATH_TEMPLATES, seed + 2)

  return {
    title: `${category.name}: ${desc.output}`,
    focusCategory: category.name,
    interdisciplinaryBlend: `Create a ${desc.output} that helps beginners explore ${desc.subtopic}.`,
    mysteryAngle: `What is the smallest version of ${desc.subtopic} that still feels powerful?`,
    creativeChallenge: `Make it ${constraint}.`,
    technicalPath: path,
  }
}

function buildCombinedIdea(catA, catB, seed = 0) {
  const a = describeCategory(catA, seed)
  const b = describeCategory(catB, seed + 1)
  const constraint = pickFrom(CREATIVE_CONSTRAINTS, seed + 2)
  const path = pickFrom(PATH_TEMPLATES, seed + 3)
  const title = `${a.subtopic} × ${b.subtopic}`
  return {
    title,
    interdisciplinaryBlend: `Combine ${a.subtopic} (${a.name}) with ${b.subtopic} (${b.name}) to create a ${a.output}.`,
    mysteryAngle: `How can ${b.subtopic} make ${a.subtopic} easier to understand or build?`,
    creativeChallenge: `Make it ${constraint}.`,
    technicalPath: path,
  }
}

function mockIdeas(profile) {
  const selected = profile?.categories || []
  const categorySet = new Set(selected.map((item) => item.name))
  const combinedIdeas = []

  if (categorySet.has('Design and Art') && categorySet.has('History and Heritage')) {
    combinedIdeas.push({
      title: 'Historic Atelier Study',
      interdisciplinaryBlend: 'Learn how old painters worked and recreate one classic technique today.',
      mysteryAngle: 'How did historic painters build depth, light, and texture with limited tools?',
      creativeChallenge: 'Recreate one technique and film a 2‑minute process demo.',
      technicalPath: ['Pick a painter', 'Study materials', 'Recreate a small study', 'Document the process'],
    })
  }

  if (categorySet.has('Physics and Space')) {
    const physics = selected.find((item) => item.name === 'Physics and Space')
    const hasQuantum = (physics?.subtopics || []).some((item) => /quantum|particle/i.test(item))
    if (hasQuantum) {
      combinedIdeas.push({
        title: 'Kitchen‑Table Atom Smasher',
        interdisciplinaryBlend: 'Explain particle collisions using a simple physical or animated demo.',
        mysteryAngle: 'What does “colliding particles” look like in a tiny model?',
        creativeChallenge: 'Build a playful collider simulator using balls, lights, or animation.',
        technicalPath: ['Learn collision basics', 'Design a simple model', 'Build a visual demo', 'Explain it simply'],
      })
    }
  }

  if (categorySet.has('Writing and Literature') && (categorySet.has('Design and Art') || categorySet.has('Film and Media'))) {
    combinedIdeas.push({
      title: 'Photo‑Story to Film Pitch',
      interdisciplinaryBlend: 'Blend narrative writing with photography to pitch a short film concept.',
      mysteryAngle: 'How can a small photo sequence carry a full story arc?',
      creativeChallenge: 'Direct a 6‑frame story and turn it into a film pitch deck.',
      technicalPath: ['Write a short script', 'Storyboard 6 frames', 'Shoot photos', 'Pitch the film'],
    })
  }

  const pairs = []
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      pairs.push([selected[i], selected[j]])
    }
  }

  let pairIndex = 0
  while (combinedIdeas.length < 3 && pairs.length > 0) {
    const [a, b] = pairs[pairIndex % pairs.length]
    combinedIdeas.push(buildCombinedIdea(a, b, combinedIdeas.length))
    pairIndex += 1
  }

  while (combinedIdeas.length < 3 && selected.length > 0) {
    const fallbackCategory = selected[combinedIdeas.length % selected.length]
    combinedIdeas.push(buildSingleIdea(fallbackCategory, combinedIdeas.length))
  }

  return {
    combinedIdeas: combinedIdeas.slice(0, 3),
    singleTopicIdeas: selected.slice(0, 4).map((category, index) => buildSingleIdea(category, index)),
    meta: { source: 'mock' },
  }
}

function mockGuidance(profile, idea) {
  const focus = profile?.focus || 'interdisciplinary projects'
  const knowledgeNeeded = [
    'Project scoping and hypothesis framing',
    'Rapid prototyping and iteration',
    'User feedback loops',
  ]
  const beginnerRoadmap = {
    coreConcepts: ['Project scoping', 'Rapid prototyping', 'User feedback loops'],
    freeLearningPath: [
      `Search: ${focus} basics`,
      'Search: rapid prototyping workshop',
      'Search: user interview methods',
    ],
  }
  const deepUnderstanding = [
    { topic: 'Systems thinking', explanation: 'Learn how components influence each other and create feedback loops.' },
    { topic: 'Data provenance', explanation: 'Track where data comes from, how it is cleaned, and its limitations.' },
  ]
  const resources = buildResourceQueries(profile, idea, { knowledgeNeeded, beginnerRoadmap, deepUnderstanding })
  return {
    learningProjects: buildLearningProjects(profile, idea),
    knowledgeNeeded,
    additionalKnowledge: [
      'Basic research methods',
      'Simple data handling',
      'Presenting your work clearly',
    ],
    beginnerRoadmap,
    deepUnderstanding,
    resources,
    resourceLinks: buildResourceLinks(resources),
    buildPaths: {
      apiApproach: ['Use a hosted LLM API', 'Wire up a lightweight UI', 'Ship a guided demo'],
      diyApproach: ['Collect your own dataset', 'Build a small model', 'Deploy with a minimal backend'],
      budgetAlternatives: ['Use open datasets', 'Use free tiers', 'Borrow hardware or simulate'],
    },
    career: {
      publishWhere: ['Personal blog', 'Dev.to', 'Medium'],
      companies: ['Open-source labs', 'Research studios', 'Product R&D teams'],
      roles: ['Product prototyper', 'Research engineer', 'Creative technologist'],
      approachTips: ['Share weekly progress', 'Ask for feedback early', 'Show measurable impact'],
      portfolioTips: ['Show process snapshots', 'Highlight constraints', 'Include demo links'],
    },
    meta: { source: 'mock' },
  }
}

function isNonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0
}

function pickArray(fallback, candidate) {
  return isNonEmptyArray(candidate) ? candidate : fallback
}

function normalizeGuidance(parsed, profile, idea) {
  const base = mockGuidance(profile, idea)
  const parsedResourceLinks = parsed?.resourceLinks || {}
  const youtubeLinks = (parsedResourceLinks.youtube || []).filter(isValidLink)
  const websiteLinks = (parsedResourceLinks.websites || []).filter(isValidLink)
  const parsedLearning = parsed?.learningProjects || {}
  const baseLearning = base.learningProjects || {}
  const baseMini = baseLearning.experimentalMiniProject || {}
  const baseMain = baseLearning.mainProject || {}
  const baseBridge = baseLearning.bridge || {}
  const mergedResources = {
    youtubeQueries: uniqueList(parsed?.resources?.youtubeQueries || [], base.resources.youtubeQueries || []).slice(0, 6),
    courseTopics: uniqueList(parsed?.resources?.courseTopics || [], base.resources.courseTopics || []).slice(0, 5),
    reddits: uniqueList(parsed?.resources?.reddits || [], base.resources.reddits || []).slice(0, 4),
    forums: uniqueList(parsed?.resources?.forums || [], base.resources.forums || []).slice(0, 4),
    githubRepos: uniqueList(parsed?.resources?.githubRepos || [], base.resources.githubRepos || []).slice(0, 4),
  }
  const baseResourceLinks = buildResourceLinks(mergedResources)
  return {
    learningProjects: {
      experimentalMiniProject: {
        title: parsedLearning.experimentalMiniProject?.title || baseMini.title,
        goal: parsedLearning.experimentalMiniProject?.goal || baseMini.goal,
        steps: pickArray(baseMini.steps || [], parsedLearning.experimentalMiniProject?.steps),
        deliverable: parsedLearning.experimentalMiniProject?.deliverable || baseMini.deliverable,
      },
      mainProject: {
        title: parsedLearning.mainProject?.title || baseMain.title,
        goal: parsedLearning.mainProject?.goal || baseMain.goal,
        milestones: pickArray(baseMain.milestones || [], parsedLearning.mainProject?.milestones),
        deliverable: parsedLearning.mainProject?.deliverable || baseMain.deliverable,
      },
      bridge: {
        whyMiniHelps: pickArray(baseBridge.whyMiniHelps || [], parsedLearning.bridge?.whyMiniHelps),
        transferSkills: pickArray(baseBridge.transferSkills || [], parsedLearning.bridge?.transferSkills),
      },
    },
    knowledgeNeeded: pickArray(base.knowledgeNeeded, parsed?.knowledgeNeeded),
    additionalKnowledge: pickArray(base.additionalKnowledge, parsed?.additionalKnowledge),
    beginnerRoadmap: {
      coreConcepts: pickArray(base.beginnerRoadmap.coreConcepts, parsed?.beginnerRoadmap?.coreConcepts),
      freeLearningPath: pickArray(base.beginnerRoadmap.freeLearningPath, parsed?.beginnerRoadmap?.freeLearningPath),
    },
    deepUnderstanding: pickArray(base.deepUnderstanding, parsed?.deepUnderstanding),
    resources: mergedResources,
    resourceLinks: {
      youtube: isNonEmptyArray(youtubeLinks) ? youtubeLinks : baseResourceLinks.youtube,
      websites: isNonEmptyArray(websiteLinks) ? websiteLinks : baseResourceLinks.websites,
    },
    buildPaths: {
      apiApproach: pickArray(base.buildPaths.apiApproach, parsed?.buildPaths?.apiApproach),
      diyApproach: pickArray(base.buildPaths.diyApproach, parsed?.buildPaths?.diyApproach),
      budgetAlternatives: pickArray(base.buildPaths.budgetAlternatives, parsed?.buildPaths?.budgetAlternatives),
    },
    career: {
      publishWhere: pickArray(base.career.publishWhere, parsed?.career?.publishWhere),
      companies: pickArray(base.career.companies, parsed?.career?.companies),
      roles: pickArray(base.career.roles, parsed?.career?.roles),
      approachTips: pickArray(base.career.approachTips, parsed?.career?.approachTips),
      portfolioTips: pickArray(base.career.portfolioTips, parsed?.career?.portfolioTips),
    },
  }
}

async function callOpenRouter(messages, temperature = 0.7) {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': siteUrl,
      'X-Title': appName,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    const error = new Error(`AI request failed: ${response.status} ${text}`)
    error.status = response.status
    throw error
  }

  const data = await response.json()
  return data?.choices?.[0]?.message?.content || ''
}

async function callGroq(messages, temperature = 0.7) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    const error = new Error(`AI request failed: ${response.status} ${text}`)
    error.status = response.status
    throw error
  }

  const data = await response.json()
  return data?.choices?.[0]?.message?.content || ''
}

async function callLLM(messages, temperature = 0.7) {
  if ((!apiKey && !groqKey) || provider === 'mock') {
    if (!allowMock) {
      const error = new Error('AI key missing and mock responses disabled.')
      error.status = 400
      throw error
    }
    return null
  }

  if (provider === 'openrouter') {
    return callOpenRouter(messages, temperature)
  }

  if (provider === 'groq') {
    return callGroq(messages, temperature)
  }

  const error = new Error(`Unknown AI provider: ${provider}`)
  error.status = 400
  throw error
}

export async function generateIdeas(profile) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: ideasPrompt(profile) },
  ]

  const content = await callLLM(messages, 0.9)
  if (!content) return mockIdeas(profile)

  const parsed = safeParseJson(content)
  if (!parsed?.combinedIdeas && !parsed?.singleTopicIdeas && !parsed?.ideas) {
    return { ...mockIdeas(profile), meta: { source: 'fallback', raw: content } }
  }

  const combinedIdeas = parsed.combinedIdeas || parsed.ideas || []
  const singleTopicIdeas = parsed.singleTopicIdeas || []
  if (!isNonEmptyArray(combinedIdeas) && !isNonEmptyArray(singleTopicIdeas)) {
    return { ...mockIdeas(profile), meta: { source: 'fallback', raw: content } }
  }

  return {
    combinedIdeas,
    singleTopicIdeas,
    meta: { source: 'ai' },
  }
}

export async function refineIdea({ profile, idea, note }) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: refinePrompt({ profile, idea, note }) },
  ]

  const content = await callLLM(messages, 0.7)
  if (!content) {
    return { idea: { ...idea, creativeChallenge: `${idea.creativeChallenge} (refined)` }, meta: { source: 'mock' } }
  }

  const parsed = safeParseJson(content)
  if (!parsed?.idea) {
    return { idea, meta: { source: 'fallback', raw: content } }
  }

  return { ...parsed, meta: { source: 'ai' } }
}

export async function generateGuidance({ profile, idea }) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: guidancePrompt({ profile, idea }) },
  ]

  const content = await callLLM(messages, 0.65)
  if (!content) return mockGuidance(profile, idea)

  const parsed = safeParseJson(content)
  if (!parsed?.beginnerRoadmap) {
    return { ...mockGuidance(profile, idea), meta: { source: 'fallback', raw: content } }
  }

  const normalized = normalizeGuidance(parsed, profile, idea)
  return { ...normalized, meta: { source: 'ai' } }
}

export async function generateCareer({ profile, idea }) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: careerPrompt({ profile, idea }) },
  ]

  const content = await callLLM(messages, 0.6)
  if (!content) {
    return {
      publishWhere: ['Personal blog', 'Project demo site'],
      companies: ['R&D labs', 'Creative tech studios'],
      roles: ['Creative technologist', 'Research engineer'],
      approachTips: ['Share prototypes', 'Ask for mentors'],
      portfolioTips: ['Show process', 'Include outcomes'],
      meta: { source: 'mock' },
    }
  }

  const parsed = safeParseJson(content)
  if (!parsed?.publishWhere) {
    return {
      publishWhere: ['Personal blog', 'Project demo site'],
      companies: ['R&D labs', 'Creative tech studios'],
      roles: ['Creative technologist', 'Research engineer'],
      approachTips: ['Share prototypes', 'Ask for mentors'],
      portfolioTips: ['Show process', 'Include outcomes'],
      meta: { source: 'fallback', raw: content },
    }
  }

  return { ...parsed, meta: { source: 'ai' } }
}
