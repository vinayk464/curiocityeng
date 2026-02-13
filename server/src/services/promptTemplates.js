export const SYSTEM_PROMPT = `You are Curiosity Engine, an interdisciplinary idea generator.
Return clean JSON only. Do not wrap in markdown. Avoid trailing commas.`

export function ideasPrompt(profile) {
  return `Use the interest profile below to generate:
A) 3 interdisciplinary ideas that combine 2-3 categories.
B) Single-topic ideas that focus on one category only (one per category, max 4 total).

Keep ideas simple, concrete, and beginner-friendly.
If the profile includes:
- Art + History: suggest learning historic art techniques (old painters, materials, methods).
- Quantum/Particle physics: suggest a simple "atom smasher" demo or visualization.
- Writing + Photography: suggest creative director / film director style projects.
If subtopics include animation, politics, travel vlogging, novel writing/genres, art styles, black holes, atoms, or chemistry, reflect that in the title or mystery angle.

Each idea must include:
- title
- interdisciplinaryBlend (short description)
- mysteryAngle (research question or unknown)
- creativeChallenge (artistic or playful twist)
- technicalPath (array of 3-5 steps)
- focusCategory (only for single-topic ideas)

Profile JSON:\n${JSON.stringify(profile, null, 2)}\n
Return JSON with this shape:
{
  "combinedIdeas": [
    {
      "title": "",
      "interdisciplinaryBlend": "",
      "mysteryAngle": "",
      "creativeChallenge": "",
      "technicalPath": ["", ""]
    }
  ],
  "singleTopicIdeas": [
    {
      "title": "",
      "focusCategory": "",
      "interdisciplinaryBlend": "",
      "mysteryAngle": "",
      "creativeChallenge": "",
      "technicalPath": ["", ""]
    }
  ]
}
`
}

export function refinePrompt({ profile, idea, note }) {
  return `Refine the project idea using the profile and user note.
Keep it practical and interdisciplinary.

Profile JSON:\n${JSON.stringify(profile, null, 2)}\n
Idea JSON:\n${JSON.stringify(idea, null, 2)}\n
User note:\n${note || 'None'}\n
Return JSON with this shape:
{
  "idea": {
    "title": "",
    "interdisciplinaryBlend": "",
    "mysteryAngle": "",
    "creativeChallenge": "",
    "technicalPath": ["", ""]
  }
}
`
}

export function guidancePrompt({ profile, idea }) {
  return `Generate learning guidance for the project idea.
Use simple language that a beginner can understand.
Include a 3-layer learning plan:
1) Experimental mini project (tiny test to learn fast)
2) Main project (full build)
3) Why the mini project helps the main project (transferable skills + insights)
Make resource suggestions specific to the categories, subtopics, and the mini/main project.
Also include beginner roadmap, deep understanding, resources, build paths, and a light career section.

Profile JSON:\n${JSON.stringify(profile, null, 2)}\n
Idea JSON:\n${JSON.stringify(idea, null, 2)}\n
Return JSON with this shape:
{
  "learningProjects": {
    "experimentalMiniProject": {
      "title": "",
      "goal": "",
      "steps": ["", ""],
      "deliverable": ""
    },
    "mainProject": {
      "title": "",
      "goal": "",
      "milestones": ["", ""],
      "deliverable": ""
    },
    "bridge": {
      "whyMiniHelps": ["", ""],
      "transferSkills": ["", ""]
    }
  },
  "knowledgeNeeded": ["", ""],
  "additionalKnowledge": ["", ""],
  "beginnerRoadmap": {
    "coreConcepts": ["", ""],
    "freeLearningPath": ["", ""]
  },
  "deepUnderstanding": [
    { "topic": "", "explanation": "" }
  ],
  "resources": {
    "youtubeQueries": ["", ""],
    "courseTopics": ["", ""],
    "reddits": ["", ""],
    "forums": ["", ""],
    "githubRepos": ["", ""]
  },
  "resourceLinks": {
    "youtube": ["https://..."],
    "websites": ["https://..."]
  },
  "buildPaths": {
    "apiApproach": ["", ""],
    "diyApproach": ["", ""],
    "budgetAlternatives": ["", ""]
  },
  "career": {
    "publishWhere": ["", ""],
    "companies": ["", ""],
    "roles": ["", ""],
    "approachTips": ["", ""],
    "portfolioTips": ["", ""]
  }
}
`
}

export function careerPrompt({ profile, idea }) {
  return `Generate career and publishing guidance only.

Profile JSON:\n${JSON.stringify(profile, null, 2)}\n
Idea JSON:\n${JSON.stringify(idea, null, 2)}\n
Return JSON with this shape:
{
  "publishWhere": ["", ""],
  "companies": ["", ""],
  "roles": ["", ""],
  "approachTips": ["", ""],
  "portfolioTips": ["", ""]
}
`
}
