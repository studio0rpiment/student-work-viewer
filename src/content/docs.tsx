import type { ReactNode } from 'react'

/**
 * Course documents: briefs that are read, not filled in (the forms app handles those).
 * Each one is a page at /classes/<course>/<slug>, laid out like the midterm:
 * a contents bar on the left with the due date, the text on the right.
 */
export interface DocSection {
  /** Anchor id, also the contents-bar target. */
  id: string
  heading: string
  /** Shorter label for the contents bar; defaults to the heading. */
  tocLabel?: string
  /** When set, the section's heading is a link to this address, opened in a new tab. */
  headingHref?: string
  body: ReactNode
  /** Short lines shown small, grey and indented under this section's link in the contents bar. */
  outline?: string[]
  /** Sections marked `paired` sit side by side in two columns from 900px up. */
  paired?: boolean
}

/** One tab of a document. A document with a single tab shows no tab bar. */
export interface DocTab {
  /** Also the `?tab=` value in the address. */
  id: string
  label: string
  /** Shown at the top of the contents bar and under the title, e.g. "Tue 17 Nov". */
  due: string
  intro?: ReactNode
  sections: DocSection[]
}

export interface Doc {
  slug: string
  /** The course's term; the back link and the course page find the course by it. */
  term: string
  title: string
  subtitle: string
  tabs: DocTab[]
}

/** Proposals for the Nov 17 crit go here. */
const PROPOSALS_FOLDER = 'https://drive.google.com/drive/folders/1G6hKieEtjEojJDwMYxO-Xuzu0ts0y5pv'

/** Revised proposals go here for Dec 1. */
const REVISED_PROPOSALS_FOLDER = 'https://drive.google.com/drive/folders/123GG_zA0DWBkvMo8rA9VGYYx3nebaqkH'

/** The published web version of For Further Investigation, card view. */
const FURTHER_INVESTIGATION_URL =
  'https://sweltering-walk-e46.notion.site/90cbf4cea80f480b85c59305c5751e4c?v=a31f4b9b5e6b454394b67b9d4e94ec86'

function FurtherInvestigation() {
  return FURTHER_INVESTIGATION_URL ? (
    <a href={FURTHER_INVESTIGATION_URL} target="_blank" rel="noreferrer">
      For Further Investigation
    </a>
  ) : (
    <>For Further Investigation</>
  )
}

/** Final projects go here for Dec 15. */
const FINAL_PROJECTS_FOLDER = 'https://drive.google.com/drive/folders/1v6pO2QcBNQBjQbfc8mJk3izrEwnuq793'

const RELEASE_FORM = '/release?course=experimental-tools-f26&term=F26'

const PROPOSAL_TAB: DocTab = {
  id: 'proposal',
  label: 'Proposal',
  due: 'Tue 17 Nov, 13:00',
  intro: (
    <p>
      The final project is open. You choose the topic, but it has to grow out of something we’ve done in class this
      semester. You might go further with one of our tools or methods, or combine two of them.
    </p>
  ),
  sections: [
    {
      id: 'schedule',
      heading: 'Schedule',
      paired: true,
      outline: [
        'Tue 17 Nov: present your idea for crit',
        'Tue 1 Dec: revised proposal due (no class)',
        'Tue 8 Dec: progress demo and feedback',
        'Tue 15 Dec: final project due',
      ],
      body: (
        <>
          <ul>
            <li>
              <strong>Tuesday, Nov 17:</strong> present your idea in class for crit. Upload your proposal to the{' '}
              <a href={PROPOSALS_FOLDER} target="_blank" rel="noreferrer">
                Final Project Proposals
              </a>{' '}
              folder.
            </li>
            <li>
              <strong>Tuesday, Dec 1:</strong> turn in a revised proposal that responds to the crit. Class doesn’t meet
              that day. Upload it to the{' '}
              <a href={REVISED_PROPOSALS_FOLDER} target="_blank" rel="noreferrer">
                Final Project Revised Proposals
              </a>{' '}
              folder.
            </li>
            <li>
              <strong>Tuesday, Dec 8:</strong> demonstrate your progress in class and get feedback.
            </li>
            <li>
              <strong>Tuesday, Dec 15:</strong> final project due.
            </li>
          </ul>
          <p className="doc__notice">
            <span>
              Projects not turned in by <span className="doc__accent doc__nowrap">Dec 15 at 23:59</span> will receive a 0.
            </span>
          </p>
        </>
      ),
    },
    {
      id: 'directions',
      heading: 'Directions',
      paired: true,
      outline: [
        'A working title',
        'Where it comes from',
        'What you will make',
        'The question or idea driving it',
        'Tools and materials',
        'Bibliography: 3+ from For Further Investigation',
        'Deliverables',
      ],
      body: (
        <ol>
          <li>A working title.</li>
          <li>Where it comes from: which class, assignment or tool it builds on.</li>
          <li>What you will make, in a few sentences.</li>
          <li>The question or idea driving it. What do you want to find out?</li>
          <li>Tools and materials.</li>
          <li>
            A bibliography of at least three articles from <FurtherInvestigation />, our database of readings and
            resources. You can add sources from outside it as well. Use the citations in the database’s Citation field.
          </li>
          <li>What deliverables will best demonstrate your project’s outcomes?</li>
        </ol>
      ),
    },
    {
      id: 'project-ideas',
      heading: 'Possible Project Ideas',
      body: (
        <ul>
          <li>
            <strong>An essay on the ethics of a technology we’ve studied</strong> (Classes 1–3: Surveillance
            Capitalism, Futures Past, Labor and the Self, along with the readings and conversations that carried these
            questions through the rest of the semester). It should be about 4,000 words, with a clear question, real
            research and sources, and close attention to how the technology works.
          </li>
          <li>
            <strong>Information architecture</strong> (Classes 3 and 5: Labor and Information, Organizational
            Structures for Productivity and Agents). Design a novel information system for a specific context. Look past
            the tools themselves to the structures they’re built on, such as kanban boards, Gantt charts, timelines,
            hierarchies and linked notes. What does each structure make visible, and what does it leave out? One example
            is a system for tracking your own student career: what goes in, how it moves, and how you find it again.
            Notion, Obsidian or an agent can be how you build it. Use schematics and diagrams, as well as prose and
            quotes from our sources.
          </li>
          <li>
            <strong>Web design with MCP and skills</strong> (Classes 4–6: GitHub and Vercel, Prompting, Agents and
            Hermes). Build a site or web tool with an agent, using MCP servers and skills you write or configure. Show
            the process as well as the result.
          </li>
          <li>
            <strong>Local models</strong> (Classes 7–9: Running a Local LLM, Weights and Data, Variable Machine). Run,
            adapt or train a model on your own machine, and build something with it: a tool, an installation, an
            experiment. Document how it behaves.
          </li>
          <li>
            <strong>Blender</strong> (Classes 10–11: Animation and 3D, Real-Time Media Tools). Build on Grease Pencil,
            or move into 3D. This could be an animation, a scene or an environment.
          </li>
          <li>
            <strong>TouchDesigner</strong> (Classes 11–12). A real-time or interactive piece that responds to sound,
            video, data or a person.
          </li>
        </ul>
      ),
    },
    {
      id: 'further-investigation',
      heading: 'For Further Investigation | Resources',
      tocLabel: 'For Further Investigation',
      headingHref: FURTHER_INVESTIGATION_URL,
      body: (
        <p>
          <FurtherInvestigation /> is organized by class. Start with the class your project grows out of, and look past
          the assigned readings: most entries are there for exactly this kind of project.
        </p>
      ),
    },
    {
      id: 'format',
      heading: 'Format',
      outline: ['1 page + sketch'],
      body: (
        <p>
          Keep it to about a page, plus a sketch, diagram or screenshot if it helps. Upload it to the{' '}
          <a href={PROPOSALS_FOLDER} target="_blank" rel="noreferrer">
            Final Project Proposals
          </a>{' '}
          folder and bring it to class on Tuesday, November 17, for crit.
        </p>
      ),
    },
  ],
}

/** Decided Tue 8 Dec (Class 14); source: ExperimentalTools_F26_Final_Project_Rubric.md. */
const RUBRIC_TAB: DocTab = {
  id: 'rubric',
  label: 'Rubric',
  due: 'Tue 15 Dec, 23:59',
  intro: (
    <p>
      The final project is 30% of your course grade. It is scored out of 100 points on the syllabus letter bands. Each
      criterion comes from your proposal or the syllabus.
    </p>
  ),
  sections: [
    {
      id: 'deliverables',
      heading: 'Deliverables',
      outline: ['The work itself', 'Process documentation', 'AI record', 'Statement', 'Bibliography'],
      body: (
        <>
          <p>You defined your deliverables in class on Dec 8. Your final submission includes:</p>
          <ol>
            <li>
              <strong>The work itself</strong>, named specifically: a site URL, an .mp4, a .toe file plus a recording,
              a model plus a demo, or an essay of about 4,000 words.
            </li>
            <li>
              <strong>Process documentation</strong>: your iterations, and what changed after the crit and after your
              revised proposal.
            </li>
            <li>
              <strong>AI record</strong>, if you used AI: your thinking before you asked, what the tool proposed, and
              what you kept or rejected and why.
            </li>
            <li>
              <strong>Statement</strong>, 300–500 words: where the project comes from, the question driving it, and
              what you found out.
            </li>
            <li>
              <strong>Bibliography</strong>: at least three articles from <FurtherInvestigation />, cited with their
              Citation field.
            </li>
          </ol>
        </>
      ),
    },
    {
      id: 'rubric',
      heading: 'Rubric (100 points)',
      tocLabel: 'Rubric',
      outline: [
        'Deliverables 20',
        'Tool and technique 25',
        'Question and outcome 15',
        'Process and documentation 15',
        'Research 10',
        'Craft and presentation 15',
      ],
      body: (
        <table className="doc__table">
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Points</th>
              <th>What earns the points</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Deliverables</td>
              <td>20</td>
              <td>You turn in what you defined on Dec 8, complete and working.</td>
            </tr>
            <tr>
              <td>Tool and technique</td>
              <td>25</td>
              <td>You apply a tool or method from class and show how you learned what you didn’t already know.</td>
            </tr>
            <tr>
              <td>Question and outcome</td>
              <td>15</td>
              <td>A clear driving question, and work that shows what you found out, including what didn’t work.</td>
            </tr>
            <tr>
              <td>Process and documentation</td>
              <td>15</td>
              <td>Your iterations, your response to the crit and revised proposal, and your AI record.</td>
            </tr>
            <tr>
              <td>Research</td>
              <td>10</td>
              <td>
                At least three <FurtherInvestigation /> articles, cited and visibly in use in the work, not just
                listed.
              </td>
            </tr>
            <tr>
              <td>Craft and presentation</td>
              <td>15</td>
              <td>Finish, clarity, organized files, and it runs where you say it runs.</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td>100</td>
              <td />
            </tr>
          </tfoot>
        </table>
      ),
    },
    {
      id: 'sources',
      heading: 'Where Each Criterion Comes From',
      tocLabel: 'Where each comes from',
      body: (
        <ul>
          <li>
            <strong>Deliverables:</strong> the proposal question “What deliverables will best demonstrate your
            project’s outcomes?”
          </li>
          <li>
            <strong>Tool and technique:</strong> the proposal’s “Where it comes from” and “Tools and materials.” The
            project grows out of class work.
          </li>
          <li>
            <strong>Question and outcome:</strong> the proposal’s “The question or idea driving it” and “What you will
            make.”
          </li>
          <li>
            <strong>Process and documentation:</strong> the schedule (crit, revised proposal, progress demo) and the
            syllabus standard for documenting AI use.
          </li>
          <li>
            <strong>Research:</strong> the proposal bibliography, at least three <FurtherInvestigation /> articles
            with their Citation field.
          </li>
          <li>
            <strong>Craft and presentation:</strong> the syllabus requirement for formatted digital packages. Grades
            are held until your files are on the course site.
          </li>
        </ul>
      ),
    },
    {
      id: 'letter-bands',
      heading: 'Letter Bands',
      paired: true,
      body: (
        <table className="doc__table">
          <tbody>
            {[
              ['A', '94–100'],
              ['A-', '90–<94'],
              ['B+', '87–<90'],
              ['B', '84–<87'],
              ['B-', '80–<84'],
              ['C+', '77–<80'],
              ['C', '74–<77'],
              ['F', '<60'],
            ].map(([letter, points]) => (
              <tr key={letter}>
                <td>{letter}</td>
                <td>{points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
    },
    {
      id: 'submission',
      heading: 'Submission',
      paired: true,
      body: (
        <>
          <p>
            Upload everything to the{' '}
            <a href={FINAL_PROJECTS_FOLDER} target="_blank" rel="noreferrer">
              Final Projects
            </a>{' '}
            folder.
          </p>
          <p>
            To let your work be shown on this site, fill in the <a href={RELEASE_FORM}>release form</a>. It covers all
            your work from the course, has no effect on your grade, and you can revoke it.
          </p>
          <p className="doc__notice">
            <span>
              Projects not turned in by <span className="doc__accent doc__nowrap">Dec 15 at 23:59</span> will receive a 0.
            </span>
          </p>
        </>
      ),
    },
  ],
}

const FINAL_PROPOSAL: Doc = {
  slug: 'final-proposal',
  term: 'F26',
  title: 'Final Project',
  subtitle: 'CIXD/CDES 3110/6110 Experimental Tools and Technology, Fall 2026.',
  tabs: [PROPOSAL_TAB, RUBRIC_TAB],
}

export const DOCS: Doc[] = [FINAL_PROPOSAL]

export function findDoc(slug: string): Doc | undefined {
  return DOCS.find((d) => d.slug === slug)
}
