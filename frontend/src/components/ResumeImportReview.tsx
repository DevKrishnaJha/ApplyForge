
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  createId,
  type EducationEntry,
  type ExperienceEntry,
  type Profile,
  type ProjectEntry,
} from '../types/profile'

type Props = {
  profile: Profile
  warnings: string[]
  saving: boolean
  error: string
  onConfirm: (profile: Profile) => void
  onBack: () => void
}

export default function ResumeImportReview({
  profile,
  warnings,
  saving,
  error,
  onConfirm,
  onBack,
}: Props) {
  const [draft, setDraft] = useState<Profile>(() =>
    structuredClone(profile),
  )

  function updateProfile<K extends keyof Profile>(
    key: K,
    value: Profile[K],
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function updateEducation<K extends keyof EducationEntry>(
    id: string,
    key: K,
    value: EducationEntry[K],
  ) {
    setDraft((current) => ({
      ...current,
      education: current.education.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }))
  }

  function updateProject<K extends keyof ProjectEntry>(
    id: string,
    key: K,
    value: ProjectEntry[K],
  ) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }))
  }

  function updateExperience<K extends keyof ExperienceEntry>(
    id: string,
    key: K,
    value: ExperienceEntry[K],
  ) {
    setDraft((current) => ({
      ...current,
      experience: current.experience.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }))
  }

  function addEducation() {
    const entry: EducationEntry = {
      id: createId(),
      institution: '',
      qualification: '',
      field: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      details: '',
    }

    setDraft((current) => ({
      ...current,
      education: [...current.education, entry],
    }))
  }

  function addProject() {
    const entry: ProjectEntry = {
      id: createId(),
      name: '',
      role: '',
      description: '',
      technologies: '',
      outcome: '',
      link: '',
    }

    setDraft((current) => ({
      ...current,
      projects: [...current.projects, entry],
    }))
  }

  function addExperience() {
    const entry: ExperienceEntry = {
      id: createId(),
      organization: '',
      role: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    }

    setDraft((current) => ({
      ...current,
      experience: [...current.experience, entry],
    }))
  }

  function removeEntry(
    section: 'education' | 'projects' | 'experience',
    id: string,
  ) {
    setDraft((current) => ({
      ...current,
      [section]: current[section].filter((item) => item.id !== id),
    }))
  }

  function Field({
    label,
    value,
    onChange,
    placeholder,
    type = 'text',
  }: {
    label: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    type?: string
  }) {
    return (
      <div className="form-field">
        <label>{label}</label>
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    )
  }

  function TextField({
    label,
    value,
    onChange,
    placeholder,
  }: {
    label: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
  }) {
    return (
      <div className="form-field">
        <label>{label}</label>
        <textarea
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    )
  }

  function SectionHeading({
    number,
    title,
    description,
  }: {
    number: string
    title: string
    description: string
  }) {
    return (
      <div className="section-heading">
        <span className="eyebrow">{number} / REVIEW EXTRACTED DATA</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    )
  }

  return (
    <div className="form-stack resume-import-review">
      <button
        type="button"
        className="text-link"
        onClick={onBack}
        style={{ alignSelf: 'flex-start' }}
      >
        <ArrowLeft size={14} /> Back to upload
      </button>

      <div>
        <span className="eyebrow">AI extraction / Review</span>
        <h1>Check your information.</h1>
        <p className="entry-page-description">
          We've extracted information from your resume. Review every
          section and correct anything that needs attention before
          importing it.
        </p>
      </div>

      {warnings.length > 0 && (
        <div className="upload-status" role="status">
          <strong>Some information needs attention</strong>
          {warnings.map((warning, index) => (
            <p key={`${index}-${warning}`}>{warning}</p>
          ))}
        </div>
      )}

      <section className="form-stack">
        <SectionHeading
          number="01"
          title="Personal information"
          description="Check your name and contact details."
        />

        <Field
          label="Full name"
          value={draft.fullName}
          onChange={(value) => updateProfile('fullName', value)}
        />

        <Field
          label="Professional headline"
          value={draft.headline}
          onChange={(value) => updateProfile('headline', value)}
          placeholder="e.g. Computer Science Student"
        />

        <div className="form-grid">
          <Field
            label="Email"
            value={draft.email}
            onChange={(value) => updateProfile('email', value)}
            type="email"
          />

          <Field
            label="Phone"
            value={draft.phone}
            onChange={(value) => updateProfile('phone', value)}
          />

          <Field
            label="Location"
            value={draft.location}
            onChange={(value) => updateProfile('location', value)}
          />

          <Field
            label="LinkedIn"
            value={draft.linkedin}
            onChange={(value) => updateProfile('linkedin', value)}
          />

          <Field
            label="GitHub"
            value={draft.github}
            onChange={(value) => updateProfile('github', value)}
          />

          <Field
            label="Portfolio"
            value={draft.portfolio}
            onChange={(value) => updateProfile('portfolio', value)}
          />
        </div>
      </section>

      <section className="form-stack">
        <SectionHeading
          number="02"
          title="Professional summary"
          description="Edit how your experience and interests are presented."
        />

        <TextField
          label="Summary"
          value={draft.summary}
          onChange={(value) => updateProfile('summary', value)}
          placeholder="A short summary of your experience..."
        />
      </section>

      <section className="form-stack">
        <SectionHeading
          number="03"
          title="Education"
          description="Review your academic background."
        />

        {draft.education.map((item, index) => (
          <div className="upload-status" key={item.id}>
            <div className="section-heading">
              <strong>Education {index + 1}</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => removeEntry('education', item.id)}
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>

            <Field
              label="Institution"
              value={item.institution}
              onChange={(value) =>
                updateEducation(item.id, 'institution', value)
              }
            />

            <Field
              label="Qualification"
              value={item.qualification}
              onChange={(value) =>
                updateEducation(item.id, 'qualification', value)
              }
            />

            <Field
              label="Field of study"
              value={item.field}
              onChange={(value) =>
                updateEducation(item.id, 'field', value)
              }
            />

            <Field
              label="Location"
              value={item.location}
              onChange={(value) =>
                updateEducation(item.id, 'location', value)
              }
            />

            <div className="form-grid">
              <Field
                label="Start date"
                value={item.startDate}
                type="text"
                placeholder="e.g. 2023"
                onChange={(value) =>
                  updateEducation(item.id, 'startDate', value)
                }
              />

              <Field
                label="End date"
                value={item.endDate}
                placeholder="e.g. 2027"
                onChange={(value) =>
                  updateEducation(item.id, 'endDate', value)
                }
              />
            </div>

            <label className="af-check">
              <input
                type="checkbox"
                checked={item.current}
                onChange={(event) =>
                  updateEducation(
                    item.id,
                    'current',
                    event.target.checked,
                  )
                }
              />
              Currently studying here
            </label>

            <TextField
              label="Additional details"
              value={item.details}
              onChange={(value) =>
                updateEducation(item.id, 'details', value)
              }
            />
          </div>
        ))}

        <button
          type="button"
          className="text-link"
          onClick={addEducation}
        >
          <Plus size={15} /> Add education
        </button>
      </section>

      <section className="form-stack">
        <SectionHeading
          number="04"
          title="Projects"
          description="Check your projects, contributions and outcomes."
        />

        {draft.projects.map((item, index) => (
          <div className="upload-status" key={item.id}>
            <div className="section-heading">
              <strong>Project {index + 1}</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => removeEntry('projects', item.id)}
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>

            <Field
              label="Project name"
              value={item.name}
              onChange={(value) =>
                updateProject(item.id, 'name', value)
              }
            />

            <Field
              label="Your role"
              value={item.role}
              onChange={(value) =>
                updateProject(item.id, 'role', value)
              }
            />

            <TextField
              label="Description"
              value={item.description}
              onChange={(value) =>
                updateProject(item.id, 'description', value)
              }
            />

            <Field
              label="Technologies"
              value={item.technologies}
              onChange={(value) =>
                updateProject(item.id, 'technologies', value)
              }
            />

            <TextField
              label="Outcome"
              value={item.outcome}
              onChange={(value) =>
                updateProject(item.id, 'outcome', value)
              }
            />

            <Field
              label="Project link"
              value={item.link}
              onChange={(value) =>
                updateProject(item.id, 'link', value)
              }
            />
          </div>
        ))}

        <button
          type="button"
          className="text-link"
          onClick={addProject}
        >
          <Plus size={15} /> Add project
        </button>
      </section>

      <section className="form-stack">
        <SectionHeading
          number="05"
          title="Experience"
          description="Review your work, internships and other experience."
        />

        {draft.experience.map((item, index) => (
          <div className="upload-status" key={item.id}>
            <div className="section-heading">
              <strong>Experience {index + 1}</strong>
              <button
                type="button"
                className="text-link"
                onClick={() => removeEntry('experience', item.id)}
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>

            <Field
              label="Organization"
              value={item.organization}
              onChange={(value) =>
                updateExperience(item.id, 'organization', value)
              }
            />

            <Field
              label="Role"
              value={item.role}
              onChange={(value) =>
                updateExperience(item.id, 'role', value)
              }
            />

            <Field
              label="Location"
              value={item.location}
              onChange={(value) =>
                updateExperience(item.id, 'location', value)
              }
            />

            <div className="form-grid">
              <Field
                label="Start date"
                value={item.startDate}
                onChange={(value) =>
                  updateExperience(item.id, 'startDate', value)
                }
              />

              <Field
                label="End date"
                value={item.endDate}
                onChange={(value) =>
                  updateExperience(item.id, 'endDate', value)
                }
              />
            </div>

            <label className="af-check">
              <input
                type="checkbox"
                checked={item.current}
                onChange={(event) =>
                  updateExperience(
                    item.id,
                    'current',
                    event.target.checked,
                  )
                }
              />
              Currently working here
            </label>

            <TextField
              label="Description"
              value={item.description}
              onChange={(value) =>
                updateExperience(item.id, 'description', value)
              }
            />
          </div>
        ))}

        <button
          type="button"
          className="text-link"
          onClick={addExperience}
        >
          <Plus size={15} /> Add experience
        </button>
      </section>

      <section className="form-stack">
        <SectionHeading
          number="06"
          title="Skills and achievements"
          description="Keep only information that accurately represents you."
        />

        <TextField
          label="Skills"
          value={draft.skills}
          onChange={(value) => updateProfile('skills', value)}
          placeholder="e.g. React, Python, Communication..."
        />

        <TextField
          label="Achievements"
          value={draft.achievements}
          onChange={(value) => updateProfile('achievements', value)}
        />
      </section>

      <div className="upload-status">
        <strong>Before you import</strong>
        <p>
          Your edited information will replace your current saved
          profile. Check that everything is accurate.
        </p>
      </div>

      {error && (
        <div className="upload-status" role="alert">
          {error}
        </div>
      )}

      <div className="hero-actions">
        <button
          type="button"
          className="primary-button"
          disabled={saving}
          onClick={() => onConfirm(draft)}
        >
          {saving ? 'Saving profile...' : 'Confirm and import'}
          {!saving && <ArrowRight size={16} />}
        </button>

        <button
          type="button"
          className="text-link"
          onClick={onBack}
          disabled={saving}
        >
          <ArrowLeft size={14} /> Go back
        </button>
      </div>
    </div>
  )
}
