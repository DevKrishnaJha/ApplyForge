import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Check,
  FileText,
} from 'lucide-react'
import { getProfile, saveProfile } from '../lib/profileStorage'
import {
  createId,
  emptyProfile,
  type Profile,
  type EducationEntry,
  type ProjectEntry,
  type ExperienceEntry,
} from '../types/profile'

const steps = [
  { title: 'Personal details', description: 'Start with the basics.' },
  { title: 'Education', description: 'Your academic background.' },
  { title: 'Projects', description: 'Show what you have built.' },
  { title: 'Experience', description: 'Work, volunteering and leadership.' },
  { title: 'Skills & achievements', description: 'The things you bring to the table.' },
]

type SaveStatus = 'saved' | 'saving' | 'error'

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  required?: boolean
}) {
  return (
    <label className="af-field">
      <span>{label}{required && <span className="af-required"> *</span>}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </label>
  )
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <label className="af-field">
      <span>{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
      />
    </label>
  )
}

function SectionHeading({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="af-section-heading">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

function ProfileBuilderPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const returnTo =
  (location.state as { returnTo?: string } | null)?.returnTo

  const [profile, setProfile] = useState<Profile>(emptyProfile)
  const [step, setStep] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [loadError, setLoadError] = useState('')

  // Load the profile from the backend when the page opens.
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

  // Automatically save changes after the user pauses typing.
  useEffect(() => {
    if (!loaded) return

    let active = true

    const timeout = window.setTimeout(async () => {
      try {
        await saveProfile(profile)

        if (active) {
          setSaveStatus('saved')
        }
      } catch (error) {
        console.error('Profile save failed:', error)

        if (active) {
          setSaveStatus('error')
        }
      }
    }, 600)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [profile, loaded])

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((previous) => ({ ...previous, [key]: value }))
    setSaveStatus('saving')
  }

  function updateEducation(
    id: string,
    key: keyof EducationEntry,
    value: string | boolean,
  ) {
    update(
      'education',
      profile.education.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    )
  }

  function updateProject(
    id: string,
    key: keyof ProjectEntry,
    value: string,
  ) {
    update(
      'projects',
      profile.projects.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    )
  }

  function updateExperience(
    id: string,
    key: keyof ExperienceEntry,
    value: string | boolean,
  ) {
    update(
      'experience',
      profile.experience.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    )
  }

  function addEducation() {
    update('education', [
      ...profile.education,
      {
        id: createId(),
        institution: '',
        qualification: '',
        field: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        details: '',
      },
    ])
  }

  function addProject() {
    update('projects', [
      ...profile.projects,
      {
        id: createId(),
        name: '',
        role: '',
        description: '',
        technologies: '',
        outcome: '',
        link: '',
      },
    ])
  }

  function addExperience() {
    update('experience', [
      ...profile.experience,
      {
        id: createId(),
        organization: '',
        role: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        description: '',
      },
    ])
  }

  function removeEntry(
    key: 'education' | 'projects' | 'experience',
    id: string,
  ) {
    update(key, profile[key].filter((item) => item.id !== id) as never)
  }

  async function next() {
    if (step === 0 && !profile.fullName.trim()) {
      window.alert('Please enter your name before continuing.')
      return
    }

    if (step < steps.length - 1) {
      setStep((current) => current + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    try {
      setSaveStatus('saving')
      await saveProfile(profile)
      setSaveStatus('saved')
      navigate('/resume/preview', {
      state: returnTo ? { returnTo } : undefined,
    })
    } catch (error) {
      console.error('Profile save failed:', error)
      setSaveStatus('error')
      window.alert('Your profile could not be saved. Please try again.')
    }
  }

  if (!loaded) {
    return (
      <main className="af-builder">
        <div className="af-preview-empty">
          {loadError ? (
            <>
              <h1>We couldn't load your profile.</h1>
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
              <h1>Preparing your workspace.</h1>
              <p>Connecting to your ApplyForge profile...</p>
            </>
          )}
        </div>
      </main>
    )
  }

  return (
    <main className="af-builder">
      <div className="af-builder-top">
        <Link
          to={returnTo === '/interview/setup' ? '/interview' : '/start'}
          className="af-back-link"
        >
          <ArrowLeft size={16} /> Back
        </Link>

        <span className="af-save-status" aria-live="polite">
          <span className={`af-save-dot ${saveStatus === 'saved' ? 'is-saved' : ''}`} />
          {saveStatus === 'saved'
            ? 'Draft saved'
            : saveStatus === 'error'
              ? 'Save failed'
              : 'Saving...'}
        </span>
      </div>

      <div className="af-builder-layout">
        <aside className="af-builder-sidebar">
          <span className="af-eyebrow">YOUR PROFILE</span>
          <h1>Build your foundation.</h1>
          <p className="af-sidebar-copy">
            Put your experience in one place. You can use it to create resumes
            and prepare for interviews later.
          </p>

          <div className="af-step-list">
            {steps.map((item, index) => (
              <button
                key={item.title}
                type="button"
                className={`af-step-item ${step === index ? 'active' : ''} ${step > index ? 'completed' : ''}`}
                onClick={() => {
                  if (index <= step) setStep(index)
                }}
                disabled={index > step}
              >
                <span className="af-step-number">
                  {step > index ? <Check size={15} /> : `0${index + 1}`}
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>
              </button>
            ))}
          </div>

          <div className="af-sidebar-note">
            <FileText size={17} />
            <p>Your information stays editable. Nothing is final until you choose to use it.</p>
          </div>
        </aside>

        <section className="af-builder-content">
          <div className="af-progress-meta">
            <span>STEP {step + 1} OF {steps.length}</span>
            <span>{Math.round(((step + 1) / steps.length) * 100)}%</span>
          </div>

          <div className="af-progress-track">
            <div style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>

          {step === 0 && (
            <>
              <SectionHeading
                title="Let's start with you."
                description="Add the details someone would need to identify and contact you."
              />

              <div className="af-form-grid">
                <Field label="Full name" value={profile.fullName} onChange={(v) => update('fullName', v)} placeholder="Your full name" required />
                <Field label="Professional headline" value={profile.headline} onChange={(v) => update('headline', v)} placeholder="e.g. Computer Science Student" />
                <Field label="Email address" value={profile.email} onChange={(v) => update('email', v)} placeholder="you@example.com" type="email" />
                <Field label="Phone number" value={profile.phone} onChange={(v) => update('phone', v)} placeholder="+91 ..." />
                <Field label="Location" value={profile.location} onChange={(v) => update('location', v)} placeholder="City, Country" />
                <Field label="LinkedIn" value={profile.linkedin} onChange={(v) => update('linkedin', v)} placeholder="linkedin.com/in/..." />
                <Field label="GitHub" value={profile.github} onChange={(v) => update('github', v)} placeholder="github.com/..." />
                <Field label="Portfolio or website" value={profile.portfolio} onChange={(v) => update('portfolio', v)} placeholder="yourwebsite.com" />
              </div>

              <div className="af-form-full">
                <TextArea
                  label="A short introduction"
                  value={profile.summary}
                  onChange={(v) => update('summary', v)}
                  placeholder="Describe what you study, what interests you, and the kind of work you enjoy."
                />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <SectionHeading
                title="Your education."
                description="Include your current studies and any relevant academic background. You can add more than one entry."
              />

              {profile.education.map((item, index) => (
                <div className="af-entry" key={item.id}>
                  <div className="af-entry-top">
                    <span>EDUCATION {index + 1}</span>
                    <button type="button" className="af-remove" onClick={() => removeEntry('education', item.id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>

                  <div className="af-form-grid">
                    <Field label="School / institution" value={item.institution} onChange={(v) => updateEducation(item.id, 'institution', v)} placeholder="Institution name" />
                    <Field label="Qualification" value={item.qualification} onChange={(v) => updateEducation(item.id, 'qualification', v)} placeholder="e.g. Higher Secondary" />
                    <Field label="Field of study" value={item.field} onChange={(v) => updateEducation(item.id, 'field', v)} placeholder="e.g. Science" />
                    <Field label="Location" value={item.location} onChange={(v) => updateEducation(item.id, 'location', v)} placeholder="City, Country" />
                    <Field label="Start date" value={item.startDate} onChange={(v) => updateEducation(item.id, 'startDate', v)} placeholder="e.g. 2024" />
                    <Field label="End date" value={item.endDate} onChange={(v) => updateEducation(item.id, 'endDate', v)} placeholder="e.g. 2027" />
                  </div>

                  <label className="af-check">
                    <input type="checkbox" checked={item.current} onChange={(e) => updateEducation(item.id, 'current', e.target.checked)} />
                    I am currently studying here
                  </label>

                  <TextArea label="Additional details" value={item.details} onChange={(v) => updateEducation(item.id, 'details', v)} placeholder="Relevant coursework, academic distinctions, or other context." rows={3} />
                </div>
              ))}

              <button type="button" className="af-add-button" onClick={addEducation}>
                <Plus size={17} /> Add education
              </button>

              {profile.education.length === 0 && <p className="af-empty-note">No education added yet. You can skip this section and return later.</p>}
            </>
          )}

          {step === 2 && (
            <>
              <SectionHeading
                title="What have you built?"
                description="Projects can demonstrate practical skills even when you have little or no formal work experience."
              />

              {profile.projects.map((item, index) => (
                <div className="af-entry" key={item.id}>
                  <div className="af-entry-top">
                    <span>PROJECT {index + 1}</span>
                    <button type="button" className="af-remove" onClick={() => removeEntry('projects', item.id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>

                  <div className="af-form-grid">
                    <Field label="Project name" value={item.name} onChange={(v) => updateProject(item.id, 'name', v)} placeholder="Project name" />
                    <Field label="Your role" value={item.role} onChange={(v) => updateProject(item.id, 'role', v)} placeholder="e.g. Developer, Designer" />
                    <Field label="Technologies used" value={item.technologies} onChange={(v) => updateProject(item.id, 'technologies', v)} placeholder="React, Python, Figma..." />
                    <Field label="Project link" value={item.link} onChange={(v) => updateProject(item.id, 'link', v)} placeholder="https://..." />
                  </div>

                  <TextArea label="What did you do?" value={item.description} onChange={(v) => updateProject(item.id, 'description', v)} placeholder="Explain the problem, your contribution, and how you approached it." />
                  <TextArea label="Outcome or impact" value={item.outcome} onChange={(v) => updateProject(item.id, 'outcome', v)} placeholder="What changed or what did you achieve? Use real results where possible." rows={3} />
                </div>
              ))}

              <button type="button" className="af-add-button" onClick={addProject}>
                <Plus size={17} /> Add project
              </button>

              {profile.projects.length === 0 && <p className="af-empty-note">No projects yet? Skip this section. You can add them later.</p>}
            </>
          )}

          {step === 3 && (
            <>
              <SectionHeading
                title="Experience beyond the classroom."
                description="Internships, part-time work, volunteering, clubs, competitions and leadership roles all count."
              />

              {profile.experience.map((item, index) => (
                <div className="af-entry" key={item.id}>
                  <div className="af-entry-top">
                    <span>EXPERIENCE {index + 1}</span>
                    <button type="button" className="af-remove" onClick={() => removeEntry('experience', item.id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>

                  <div className="af-form-grid">
                    <Field label="Organization" value={item.organization} onChange={(v) => updateExperience(item.id, 'organization', v)} placeholder="Organization or group" />
                    <Field label="Role" value={item.role} onChange={(v) => updateExperience(item.id, 'role', v)} placeholder="Your role" />
                    <Field label="Location" value={item.location} onChange={(v) => updateExperience(item.id, 'location', v)} placeholder="City or remote" />
                    <Field label="Start date" value={item.startDate} onChange={(v) => updateExperience(item.id, 'startDate', v)} placeholder="e.g. Jan 2025" />
                    <Field label="End date" value={item.endDate} onChange={(v) => updateExperience(item.id, 'endDate', v)} placeholder="e.g. Mar 2025" />
                  </div>

                  <label className="af-check">
                    <input type="checkbox" checked={item.current} onChange={(e) => updateExperience(item.id, 'current', e.target.checked)} />
                    I am currently doing this
                  </label>

                  <TextArea label="What were your responsibilities and contributions?" value={item.description} onChange={(v) => updateExperience(item.id, 'description', v)} placeholder="Describe what you actually did and the responsibilities you held." />
                </div>
              ))}

              <button type="button" className="af-add-button" onClick={addExperience}>
                <Plus size={17} /> Add experience
              </button>

              {profile.experience.length === 0 && <p className="af-empty-note">No formal experience is required. Add volunteering, school activities or leadership roles if relevant.</p>}
            </>
          )}

          {step === 4 && (
            <>
              <SectionHeading
                title="Round out your profile."
                description="Add skills and achievements that help complete the picture."
              />

              <TextArea
                label="Skills"
                value={profile.skills}
                onChange={(v) => update('skills', v)}
                placeholder="Separate skills with commas. For example: Python, public speaking, research, teamwork..."
                rows={5}
              />

              <div className="af-form-spacer" />

              <TextArea
                label="Achievements, awards and certifications"
                value={profile.achievements}
                onChange={(v) => update('achievements', v)}
                placeholder="Add competitions, awards, certifications or other accomplishments. Include dates or context where useful."
                rows={5}
              />

              <div className="af-final-note">
                <Check size={18} />
                <p>You can leave sections blank. Your resume will only show information you provide.</p>
              </div>
            </>
          )}

          <div className="af-builder-actions">
            <button
              type="button"
              className="af-secondary-button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0}
            >
              <ArrowLeft size={16} /> Previous
            </button>

            <button
              type="button"
              className="af-primary-button"
              onClick={() => void next()}
            >
              {step === steps.length - 1 ? 'Review my resume' : 'Continue'}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}

export default ProfileBuilderPage