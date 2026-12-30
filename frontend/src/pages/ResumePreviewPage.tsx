import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useState,
} from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, Edit3 } from 'lucide-react'
import { getProfile, getTemplate, saveTemplate } from '../lib/profileStorage'
import { emptyProfile, type Profile } from '../types/profile'

const templates = [
  { id: 'classic', name: 'Classic', description: 'Formal, refined, single-column.' },
  { id: 'modern', name: 'Modern', description: 'Editorial, two-column, distinctive.' },
  { id: 'compact', name: 'Compact', description: 'Dense, efficient, information-first.' },
]

const fontSizes = [
  { id: 'normal', label: 'Normal', delta: 0, ptDelta: 0, h1Delta: 0 },
  { id: 'large', label: 'Large', delta: 1.5, ptDelta: 1, h1Delta: 2 },
  { id: 'xl', label: 'XL', delta: 3, ptDelta: 2, h1Delta: 4 },
] as const

type FontSize = (typeof fontSizes)[number]['id']
type Density = 'sparse' | 'balanced' | 'dense'

function getDensity(profile: Profile): Density {
  const text = [
    profile.fullName,
    profile.headline,
    profile.summary,
    profile.email,
    profile.phone,
    profile.location,
    profile.linkedin,
    profile.github,
    profile.portfolio,
    profile.skills,
    profile.achievements,
    ...profile.education.flatMap((item) => [
      item.institution,
      item.qualification,
      item.field,
      item.location,
      item.details,
    ]),
    ...profile.projects.flatMap((item) => [
      item.name,
      item.role,
      item.description,
      item.technologies,
      item.outcome,
      item.link,
    ]),
    ...profile.experience.flatMap((item) => [
      item.organization,
      item.role,
      item.location,
      item.description,
    ]),
  ].filter(Boolean).join(' ')

  const words = text.trim().split(/\s+/).filter(Boolean).length
  const entries =
    profile.education.length +
    profile.projects.length +
    profile.experience.length

  if (words < 125 && entries < 4) return 'sparse'
  if (words < 350 && entries < 9) return 'balanced'
  return 'dense'
}

function ResumeSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="af-resume-section">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function ContactDetails({ profile }: { profile: Profile }) {
  const contacts = [
    profile.email,
    profile.phone,
    profile.location,
    profile.linkedin,
    profile.github,
    profile.portfolio,
  ].filter(Boolean)

  if (!contacts.length) return null

  return (
    <div className="af-resume-contact-list">
      {contacts.map((contact, index) => (
        <div key={`${contact}-${index}`}>{contact}</div>
      ))}
    </div>
  )
}

function Education({ profile }: { profile: Profile }) {
  if (!profile.education.length) return null

  return (
    <ResumeSection title="Education">
      {profile.education.map((item) => (
        <div className="af-resume-entry" key={item.id}>
          <div className="af-resume-entry-heading">
            <strong>{item.institution}</strong>
            <span>
              {item.startDate}
              {item.startDate && (item.endDate || item.current) ? ' – ' : ''}
              {item.current ? 'Present' : item.endDate}
            </span>
          </div>

          {(item.qualification || item.field) && (
            <p>{[item.qualification, item.field].filter(Boolean).join(' · ')}</p>
          )}

          {item.location && <p>{item.location}</p>}
          {item.details && <p>{item.details}</p>}
        </div>
      ))}
    </ResumeSection>
  )
}

function Projects({ profile }: { profile: Profile }) {
  if (!profile.projects.length) return null

  return (
    <ResumeSection title="Selected Projects">
      {profile.projects.map((item) => (
        <div className="af-resume-entry" key={item.id}>
          <div className="af-resume-entry-heading">
            <strong>{item.name}</strong>
            {item.role && <span>{item.role}</span>}
          </div>

          {item.description && <p>{item.description}</p>}
          {item.technologies && <p><strong>Tools:</strong> {item.technologies}</p>}
          {item.outcome && <p>{item.outcome}</p>}
          {item.link && <p>{item.link}</p>}
        </div>
      ))}
    </ResumeSection>
  )
}

function Experience({ profile }: { profile: Profile }) {
  if (!profile.experience.length) return null

  return (
    <ResumeSection title="Experience & Activities">
      {profile.experience.map((item) => (
        <div className="af-resume-entry" key={item.id}>
          <div className="af-resume-entry-heading">
            <strong>{[item.role, item.organization].filter(Boolean).join(' · ')}</strong>
            <span>
              {item.startDate}
              {item.startDate && (item.endDate || item.current) ? ' – ' : ''}
              {item.current ? 'Present' : item.endDate}
            </span>
          </div>

          {item.location && <p>{item.location}</p>}
          {item.description && <p>{item.description}</p>}
        </div>
      ))}
    </ResumeSection>
  )
}

function Skills({ profile }: { profile: Profile }) {
  const skills = profile.skills
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  if (!skills.length) return null

  return (
    <ResumeSection title="Skills">
      <div className="af-resume-skills">
        {skills.map((skill, index) => (
          <span key={`${skill}-${index}`}>{skill}</span>
        ))}
      </div>
    </ResumeSection>
  )
}

function Achievements({ profile }: { profile: Profile }) {
  if (!profile.achievements.trim()) return null

  return (
    <ResumeSection title="Achievements & Certifications">
      <p>{profile.achievements}</p>
    </ResumeSection>
  )
}

function ResumeDocument({
  profile,
  template,
  fontSize,
}: {
  profile: Profile
  template: string
  fontSize: FontSize
}) {
  const density = getDensity(profile)

  const skills = profile.skills
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const fontConfig =
    fontSizes.find((item) => item.id === fontSize) ?? fontSizes[0]

  const fontVariables = {
    '--font-scale': `${fontConfig.delta}px`,
    '--font-scale-pt': `${fontConfig.ptDelta}pt`,
    '--heading-scale': `${fontConfig.h1Delta}px`,
  } as CSSProperties

  const paperClass = `af-resume-paper af-density-${density} af-font-${fontSize}`

  if (template === 'modern') {
    return (
      <article
        className={`${paperClass} af-resume-modern`}
        style={fontVariables}
      >
        <aside className="af-modern-sidebar">
          <div className="af-modern-monogram">
            {profile.fullName
              .split(' ')
              .filter(Boolean)
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
              .toUpperCase() || 'AF'}
          </div>

          <h1>{profile.fullName || 'Your Name'}</h1>

          {profile.headline && (
            <p className="af-modern-headline">{profile.headline}</p>
          )}

          <div className="af-modern-side-section">
            <h2>CONTACT</h2>
            <ContactDetails profile={profile} />
          </div>

          {skills.length > 0 && (
            <div className="af-modern-side-section">
              <h2>SKILLS</h2>
              <ul>
                {skills.map((skill, index) => (
                  <li key={`${skill}-${index}`}>{skill}</li>
                ))}
              </ul>
            </div>
          )}

          {profile.achievements.trim() && (
            <div className="af-modern-side-section">
              <h2>ACHIEVEMENTS</h2>
              <p>{profile.achievements}</p>
            </div>
          )}
        </aside>

        <div className="af-modern-main">
          {profile.summary && (
            <ResumeSection title="About">
              <p>{profile.summary}</p>
            </ResumeSection>
          )}

          <Experience profile={profile} />
          <Projects profile={profile} />
          <Education profile={profile} />
        </div>
      </article>
    )
  }

  if (template === 'compact') {
    return (
      <article
        className={`${paperClass} af-resume-compact`}
        style={fontVariables}
      >
        <header className="af-compact-header">
          <div>
            <h1>{profile.fullName || 'Your Name'}</h1>
            {profile.headline && <p>{profile.headline}</p>}
          </div>

          <ContactDetails profile={profile} />
        </header>

        {profile.summary && (
          <div className="af-compact-summary">{profile.summary}</div>
        )}

        <div className="af-compact-columns">
          <div className="af-compact-primary">
            <Experience profile={profile} />
            <Projects profile={profile} />
          </div>

          <aside className="af-compact-secondary">
            <Education profile={profile} />
            <Skills profile={profile} />
            <Achievements profile={profile} />
          </aside>
        </div>
      </article>
    )
  }

  return (
    <article
      className={`${paperClass} af-resume-classic`}
      style={fontVariables}
    >
      <header className="af-classic-header">
        <h1>{profile.fullName || 'Your Name'}</h1>

        {profile.headline && (
          <p className="af-classic-headline">{profile.headline}</p>
        )}

        <ContactDetails profile={profile} />
      </header>

      {profile.summary && (
        <ResumeSection title="Professional Profile">
          <p>{profile.summary}</p>
        </ResumeSection>
      )}

      <Education profile={profile} />
      <Experience profile={profile} />
      <Projects profile={profile} />
      <Skills profile={profile} />
      <Achievements profile={profile} />
    </article>
  )
}

function ResumePreviewPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const returnTo =
  (location.state as { returnTo?: string } | null)?.returnTo
  const [profile, setProfile] = useState<Profile>(emptyProfile)
  const [template, setTemplate] = useState(getTemplate())
  const [fontSize, setFontSize] = useState<FontSize>('normal')
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getProfile()

        if (active) {
          setProfile(data)
          setLoaded(true)
          setLoadError('')
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Could not load your profile.',
          )
        }
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  const hasContent = Boolean(
    profile.fullName.trim() ||
    profile.headline.trim() ||
    profile.summary.trim() ||
    profile.email.trim() ||
    profile.phone.trim() ||
    profile.location.trim() ||
    profile.linkedin.trim() ||
    profile.github.trim() ||
    profile.portfolio.trim() ||
    profile.skills.trim() ||
    profile.achievements.trim() ||
    profile.education.length ||
    profile.projects.length ||
    profile.experience.length
  )

  function chooseTemplate(id: string) {
    setTemplate(id)
    saveTemplate(id)
  }

  if (!loaded) {
    return (
      <main className="af-preview-page">
        <div className="af-preview-empty">
          {loadError ? (
            <>
              <h1>Your resume couldn't be loaded.</h1>
              <p>{loadError}</p>
              <button
                type="button"
                className="af-primary-button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </>
          ) : (
            <>
              <h1>Preparing your resume.</h1>
              <p>Retrieving your saved profile...</p>
            </>
          )}
        </div>
      </main>
    )
  }

  if (!hasContent) {
    return (
      <main className="af-preview-page">
        <div className="af-preview-empty">
          <h1>Your resume is waiting for its content.</h1>
          <p>Start by adding some information to your profile.</p>
          <Link to="/resume/build" className="af-primary-button">
            Build your profile
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="af-preview-page">
      <header className="af-preview-toolbar">
        <Link to="/resume/build" className="af-back-link">
          <ArrowLeft size={16} />
          Edit profile
        </Link>

        <div className="af-preview-toolbar-actions">
          { returnTo && (
  <button
    type="button"
    className="af-secondary-button"
    onClick={() => navigate(returnTo)}
  >
    Continue to interview
    <ArrowLeft size={16} />
  </button>
)}
          <Link to="/resume/build" className="af-secondary-button">
            <Edit3 size={16} />
            Edit details
          </Link>

          <button
            type="button"
            className="af-primary-button"
            onClick={() => window.print()}
          >
            <Download size={16} />
            Save as PDF
          </button>
        </div>
      </header>

      <div className="af-template-picker">
        <div>
          <span className="af-eyebrow">RESUME DESIGN</span>
          <h1>Choose your presentation.</h1>
        </div>

        <div className="af-template-options">
          {templates.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`af-template-option ${template === item.id ? 'selected' : ''}`}
              onClick={() => chooseTemplate(item.id)}
            >
              <strong>{item.name}</strong>
              <small>{item.description}</small>
            </button>
          ))}
        </div>

        <div className="af-font-size-picker">
          <span className="af-eyebrow">FONT SIZE</span>

          <div
            className="af-font-size-control"
            role="group"
            aria-label="Resume font size"
          >
            {fontSizes.map((item) => (
              <button
                type="button"
                key={item.id}
                className={fontSize === item.id ? 'selected' : ''}
                aria-pressed={fontSize === item.id}
                onClick={() => setFontSize(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResumeDocument
        profile={profile}
        template={template}
        fontSize={fontSize}
      />
    </main>
  )
}

export default ResumePreviewPage