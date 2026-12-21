import networks from './networks-tokens-embeddings.entries.json'
import anatomy from './anatomy-of-an-ai-system.entries.json'
import fourPrompts from './four-prompts.entries.json'
import fiveLevels from './five-levels.entries.json'
import handDrawn from './hand-drawn.entries.json'
import variableMachine from './variable-machine.entries.json'
import greasePencil from './grease-pencil.entries.json'
import finalProjects from './final-projects.entries.json'
import type { LevelsEntry, MediaEntry, PathEntry, ProjectEntry, PromptsEntry, QuestionsEntry, Writing } from './types'

/**
 * Written assignments. Briefs are condensed from Lecture Materials F26 in Notion;
 * entries come from the students' Drive submissions (first names only).
 */
export const WRITINGS: Writing[] = [
  {
    slug: 'networks-tokens-embeddings',
    title: 'Networks, Tokens, Embeddings',
    term: 'F26',
    due_date: '2026-09-15',
    summary: 'Three browser tools that make the numbers inside a language model visible.',
    layout: 'questions',
    brief: [
      { p: 'An in-class read-along in three browser tools: TensorFlow Playground, the Tokenizer Playground, and the Embedding Projector.' },
      { h: 'Record' },
      {
        list: [
          'Networks: "When I changed ___, the output boundary ___."',
          'Tokens: starting from "A command line can connect tools.", "I changed ___. The tokenizer changed ___."',
          'Embeddings: two nearby terms, two distant terms, one possible relationship.',
        ],
      },
      { q: 'What did the TensorFlow Playground make visible about training that was not visible in the 3Blue1Brown video?' },
    ],
    entries: networks as QuestionsEntry[],
  },
  {
    slug: 'anatomy-of-an-ai-system',
    title: 'Anatomy of an AI System',
    term: 'F26',
    due_date: '2026-09-15',
    summary: 'One path outward from the Amazon Echo through Crawford and Joler’s map.',
    layout: 'path',
    brief: [
      { p: 'Open Anatomy of an AI System by Kate Crawford and Vladan Joler. Select one path through the map beginning with the Amazon Echo and follow it outward through at least three connected elements: one material or environmental system, one form of human labour, and one computing, data, or network system. Pick the path you know least about.' },
      { p: 'Submit the path, labels for the three elements, a 40–75 word caption for each, and a 150–250 word response:' },
      { q: 'How does tracing this path change the description of an AI system from “a model that processes information” to “a physical infrastructure”?' },
    ],
    entries: anatomy as PathEntry[],
  },
  {
    slug: 'four-prompts',
    title: 'Four Prompts',
    term: 'F26',
    due_date: '2026-09-15',
    summary: 'One prompt, run unchanged in four assistants.',
    layout: 'prompts',
    brief: [
      { p: 'In pairs. Write one prompt related to a current project and run it, unchanged, in four different assistants. Record for each: what it assumed without asking, what it refused or hedged, whether it searched, what format it chose on its own, and how long the answer was.' },
      { p: 'Then a second pass on one of them: tell it that its answer was wrong and watch what it does.' },
      { q: 'We are not ranking them. We are building a description of four different defaults, and a default is a design decision somebody made on your behalf.' },
      { p: 'Deliverable: the prompt, the four responses summarized, and two sentences on which one you would use and why.' },
    ],
    entries: fourPrompts as PromptsEntry[],
  },
  {
    slug: 'five-levels',
    title: 'Five Levels of Agentic Software',
    term: 'F26',
    due_date: '2026-10-06',
    summary: 'What changes as a system moves from answering to acting.',
    layout: 'levels',
    brief: [
      { p: 'When a system only answers, the design object is the screen. When a system acts, the design object becomes delegation, legibility, and recovery.' },
      {
        list: [
          'Walk the levels: one use case for each level of agentic use, from the Hermes user stories.',
          'Classify: track one commercial product that promises agentic teams from prompt to task completion. Anything novel?',
          'Visualize: how would you show users what these agents do — how they move, and how to represent time?',
        ],
      },
      { p: 'Deliverable: one product classified, with a paragraph on the design obligations attaching at its level and whether the product meets them.' },
    ],
    entries: fiveLevels as LevelsEntry[],
  },
  {
    slug: 'variable-machine',
    title: 'Variable Machine',
    term: 'F26',
    due_date: '2026-10-27',
    summary: 'An exploration of Variable Machine, an instrument for changing small models on your own Mac.',
    layout: 'packed',
    brief: [
      { p: 'Variable Machine is a small instrument that runs on your own Mac, at localhost. It lets you change a model rather than only use one: it trains, blends and exports small models on an ordinary Apple Silicon laptop. Every button echoes the real command into a terminal on the same page, so nothing happens that you can’t read.' },
      { p: 'An exploration in groups: open Variable Machine, try its demos (hand gestures through the camera, speech through the microphone, and the others), and record what it does. You can also train it on your own data: record your own examples and the model learns them.' },
    ],
    entries: variableMachine as MediaEntry[],
  },
  {
    slug: 'hand-drawn',
    title: 'Hand Drawn: Logo Set or Alphabet',
    term: 'F26',
    due_date: '2026-10-27',
    summary: 'Drawn by hand, photographed, and turned into clean marks or a working typeface.',
    layout: 'media',
    brief: [
      { p: 'Draw by hand, photograph the sheets, and use the Hand Drawn app to turn the drawings into clean SVG marks or a working typeface. There are no models or machine learning in the app.' },
      { p: 'Make either a logo set or an alphabet.' },
    ],
    entries: handDrawn as MediaEntry[],
  },
  {
    slug: 'grease-pencil',
    title: 'Grease Pencil: Flipbook Animation',
    term: 'F26',
    due_date: '2026-11-10',
    summary: 'A short animation drawn frame by frame with Grease Pencil in Blender.',
    layout: 'packed',
    shuffled: true,
    draggable: true,
    brief: [
      { p: 'Draw a short flipbook animation in Blender with Grease Pencil, frame by frame, and export it as a video.' },
    ],
    entries: greasePencil as MediaEntry[],
  },
  {
    // Only students whose release allows it, credited by first name. Kevin decides on work that uses
    // other people's film, news or music.
    slug: 'final-projects',
    title: 'Final Projects: Student Work',
    term: 'F26',
    due_date: '2026-12-15',
    summary: 'The projects, each with the student’s own words about it.',
    layout: 'projects',
    brief: [
      { p: 'Make a project that grows out of the course: a class, an assignment or a tool. Define the work and the question driving it in a proposal, revise the proposal after the crit, and make the work.' },
      { p: 'Turn in the work itself, documentation of the process, a record of any AI use, a short statement and a bibliography.' },
    ],
    entries: finalProjects as ProjectEntry[],
  },
]

export function findWriting(slug: string): Writing | undefined {
  return WRITINGS.find((w) => w.slug === slug)
}
