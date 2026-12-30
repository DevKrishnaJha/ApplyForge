
import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Upload,
  PenLine,
  BriefcaseBusiness,
  ShieldCheck,
} from 'lucide-react'
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import ProfileBuilderPage from './pages/ProfileBuilderPage'
import ResumePreviewPage from './pages/ResumePreviewPage'
import { apiUpload } from './lib/api'
import { saveProfile } from './lib/profileStorage'
import type { Profile } from './types/profile'
import ResumeImportReview from './components/ResumeImportReview'
import InterviewWorkspacePage from './pages/InterviewWorkspacePage'
import { apiRequest } from './lib/api'
import InsightsPage from './pages/InsightsPage'

function Logo() {
  return (
    <Link to="/" className="wordmark" aria-label="ApplyForge home">
      ApplyForge<span className="wordmark-dot">.</span>
    </Link>
  )
}

function Header() {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Logo />
        <nav className="nav-links" aria-label="Main navigation">
          <a href="/#how-it-works">How it works</a>
          <a href="/#hidden-insights">Hidden Insights</a>
          <Link to="/insights">Your Insights</Link>
        </nav>
        <Link to="/start" className="nav-action">
          Get started <ArrowUpRight size={15} />
        </Link>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <Logo />
        <span className="footer-copy">
          Prepare better. Present yourself honestly.
        </span>
        <span className="footer-copy">© 2026 ApplyForge</span>
      </div>
    </footer>
  )
}

function HomePage() {
  return (
    <div className="site-shell">
      <Header />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">Your next opportunity starts here</span>
              <h1>
                Your experience.
                <br />
                Your potential.
                <br />
                <em>Own both.</em>
              </h1>
              <p className="hero-description">
                Build a resume that represents you. Prepare for the
                opportunities ahead. Discover strengths you might not
                have recognised in yourself.
              </p>
              <div className="hero-actions">
                <Link to="/start" className="primary-button">
                  Get started <ArrowRight size={16} />
                </Link>
                <a href="#how-it-works" className="text-link">
                  Explore ApplyForge <ArrowRight size={15} />
                </a>
              </div>
              <div className="hero-note">
                <ShieldCheck size={15} />
                No account required to get started
              </div>
            </div>

            <div className="hero-art" aria-label="Example of an evidence-based strength insight">
              <div className="art-backdrop" />
              <div className="insight-paper">
                <div className="paper-top">
                  <span>ApplyForge / Insights</span>
                  <span className="paper-status">
                    <span className="status-dot" />
                    Evidence found
                  </span>
                </div>
                <div className="paper-label">A potential strength</div>
                <h2 className="paper-title">Initiative</h2>
                <p className="paper-description">
                  Your experiences suggest a pattern of taking action
                  without waiting for direction.
                </p>
                <div className="evidence-list">
                  <div className="evidence-item">
                    <Check size={14} className="evidence-check" />
                    <span>Independently developed a personal project.</span>
                  </div>
                  <div className="evidence-item">
                    <Check size={14} className="evidence-check" />
                    <span>Identified an issue and implemented a solution.</span>
                  </div>
                  <div className="evidence-item">
                    <Check size={14} className="evidence-check" />
                    <span>Supported by examples from your interview.</span>
                  </div>
                </div>
                <div className="paper-footer">
                  Explore the evidence behind this insight →
                </div>
              </div>
              <div className="art-caption">
                More than just interview practice.
              </div>
            </div>
          </div>
        </section>

        <div className="section-divider" />

        <section className="entry-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Start where you are</span>
                <h2>What brings you here?</h2>
              </div>
              <p>
                Whether you're building your first resume or preparing
                for an opportunity, we'll help you take the next step.
              </p>
            </div>

            <div className="entry-grid">
              <Link to="/resume/build" className="entry-panel">
                <span className="entry-number">01 / BUILD YOUR PROFILE</span>
                <h3>Create your resume</h3>
                <p>
                  Turn your education, projects and experiences into
                  a resume that communicates your value.
                </p>
                <span className="entry-link">
                  Get started <ArrowRight size={15} />
                </span>
              </Link>

              <Link to="/interview" className="entry-panel">
                <span className="entry-number">02 / PREPARE FOR WHAT'S NEXT</span>
                <h3>Prepare for an interview</h3>
                <p>
                  Practise against the role you're targeting and
                  understand how to communicate your experience.
                </p>
                <span className="entry-link">
                  Start preparing <ArrowRight size={15} />
                </span>
              </Link>
            </div>
          </div>
        </section>

        <section className="insights-section" id="hidden-insights">
          <div className="container insights-grid">
            <div className="insights-copy">
              <span className="eyebrow">A different kind of feedback</span>
              <h2>
                You might be better than you <em>think.</em>
              </h2>
              <p>
                Your projects and experiences can reveal strengths
                that never made it onto your resume. ApplyForge looks
                for patterns, connects the evidence and helps you
                recognise what you can genuinely demonstrate.
              </p>
              <p>
                No invented personality labels. No arbitrary claims.
                Just meaningful observations backed by your own
                experiences.
              </p>
              <a href="#how-it-works" className="text-link">
                Discover how it works <ArrowRight size={15} />
              </a>
            </div>

            <div className="insight-example">
              <div className="insight-example-top">
                <span>Inside Hidden Insights</span>
                <span>01 / 02</span>
              </div>
              <h3>Problem-solving</h3>
              <p>
                A potential strength identified through your
                demonstrated experiences.
              </p>
              <div className="example-evidence">
                <strong>What supports this observation?</strong>
                <span>
                  You described identifying a usability issue in a
                  project, evaluating alternatives and changing your
                  original approach.
                </span>
              </div>
              <div className="paper-footer">
                Based on supporting evidence, not assumptions.
              </div>
            </div>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="container">
            <span className="eyebrow">The process</span>
            <div className="section-heading">
              <h2>Less guesswork. More clarity.</h2>
              <p>
                A straightforward journey from understanding your
                experience to communicating it with confidence.
              </p>
            </div>
            <div className="steps-grid">
              <div className="step">
                <span className="step-number">01</span>
                <h3>Build your foundation</h3>
                <p>
                  Bring together your education, projects and
                  experiences in one place.
                </p>
              </div>
              <div className="step">
                <span className="step-number">02</span>
                <h3>Prepare for the opportunity</h3>
                <p>
                  Practise through personalised interviews shaped
                  around the position you're pursuing.
                </p>
              </div>
              <div className="step">
                <span className="step-number">03</span>
                <h3>Understand your strengths</h3>
                <p>
                  Explore meaningful feedback and evidence-backed
                  insights that grow with your experience.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

function StartPage() {
  return (
    <div className="site-shell">
      <Header />
      <main className="container entry-page">
        <div className="entry-page-content">
          <Link to="/" className="back-link">
            <ArrowLeft size={15} /> Back to home
          </Link>
          <span className="eyebrow">Your journey begins</span>
          <h1>
            Let's make your
            <br />
            next move count.
          </h1>
          <p className="entry-page-description">
            Choose what you'd like to work on. You can create a resume
            independently or prepare for a specific opportunity.
          </p>
          <div className="choice-list">
            <Link to="/resume/build" className="choice-button">
              <span className="choice-icon">
                <FileText size={21} />
              </span>
              <span className="choice-text">
                <strong>Create a resume</strong>
                <span>Build one from scratch or upload an existing resume.</span>
              </span>
              <ArrowRight size={18} className="choice-arrow" />
            </Link>

            <Link to="/interview" className="choice-button">
              <span className="choice-icon">
                <BriefcaseBusiness size={21} />
              </span>
              <span className="choice-text">
                <strong>Prepare for an interview</strong>
                <span>Choose an opportunity and practise with AI.</span>
              </span>
              <ArrowRight size={18} className="choice-arrow" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}


type ResumeImportResponse = {
  profile: Profile
  warnings: string[]
}

function ResumePage() {
  const [mode, setMode] = useState<'choose' | 'upload' | 'review'>('choose')
  const [file, setFile] = useState<File | null>(null)
  const [consent, setConsent] = useState(false)
  const [importedProfile, setImportedProfile] = useState<Profile | null>(null)
  const [importWarnings, setImportWarnings] = useState<string[]>([])
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)

  const fileInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const returnTo =
  (location.state as { returnTo?: string } | null)?.returnTo
  ?? '/resume/build'

  function handleFile(selectedFile?: File) {
    if (!selectedFile) return

    const validExtension = /\.(pdf|docx)$/i.test(selectedFile.name)

    if (!validExtension) {
      setFile(null)
      setError('Please select a PDF or DOCX file.')
      return
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setFile(null)
      setError('The maximum file size is 5 MB.')
      return
    }

    setFile(selectedFile)
    setError('')
  }

  async function handleImport() {
    if (!file) {
      setError('Please select a resume first.')
      return
    }

    if (!consent) {
      setError('Please confirm that you consent to AI processing.')
      return
    }

    setProcessing(true)
    setError('')

    try {
      const result = await apiUpload<ResumeImportResponse>(
        '/api/profile/import',
        file,
        consent,
      )

      setImportedProfile(result.profile)
      setImportWarnings(result.warnings ?? [])
      setMode('review')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Resume extraction failed. Please try again.',
      )
    } finally {
      setProcessing(false)
    }
  }

  async function handleSaveImportedProfile(profile: Profile) {
  setSaving(true)
  setError('')

  try {
    await saveProfile(profile)
    navigate(returnTo)
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not save the extracted profile.',
    )
  } finally {
    setSaving(false)
  }
}

  const entryCount = importedProfile
    ? importedProfile.education.length +
      importedProfile.projects.length +
      importedProfile.experience.length
    : 0

  return (
    <div className="site-shell">
      <Header />

      <main className="container entry-page">
        <div className="entry-page-content">
          <Link
            to={returnTo === '/interview/setup' ? '/interview' : '/start'}
            className="back-link"
          >
            <ArrowLeft size={15} /> Back
          </Link>

          <span className="eyebrow">Build your foundation</span>

          {mode !== 'review' ? (
            <>
              <h1>Create a resume that represents you.</h1>

              <p className="entry-page-description">
                Start with the information you already have. Build
                your profile manually or import an existing resume.
              </p>

              {mode === 'choose' && (
                <div className="choice-list">
                  <button
                    className="choice-button"
                    onClick={() =>
                      navigate('/resume/build', {
                        state: { returnTo },
                      })
                    }
                    type="button"
                  >
                    <span className="choice-icon">
                      <PenLine size={21} />
                    </span>

                    <span className="choice-text">
                      <strong>Build from scratch</strong>
                      <span>
                        Tell us about yourself, your education and
                        your experiences.
                      </span>
                    </span>

                    <ArrowRight size={18} className="choice-arrow" />
                  </button>

                  <button
                    className="choice-button"
                    onClick={() => setMode('upload')}
                    type="button"
                  >
                    <span className="choice-icon">
                      <Upload size={21} />
                    </span>

                    <span className="choice-text">
                      <strong>Upload an existing resume</strong>
                      <span>
                        Import information from a PDF or DOCX document.
                      </span>
                    </span>

                    <ArrowRight size={18} className="choice-arrow" />
                  </button>
                </div>
              )}

              {mode === 'upload' && (
                <div className="form-stack">
                  <div className="form-field">
                    <label htmlFor="resume-file">
                      Choose your resume
                    </label>

                    <input
                      ref={fileInput}
                      id="resume-file"
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(event) =>
                        handleFile(event.target.files?.[0])
                      }
                    />

                    <p className="field-hint">
                      PDF or DOCX. Maximum file size: 5 MB.
                    </p>
                  </div>

                  {file && (
                    <div className="upload-status">
                      <strong>{file.name}</strong>
                      <p>
                        {(file.size / 1024).toFixed(0)} KB selected.
                      </p>
                    </div>
                  )}

                  <label className="af-check">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) =>
                        setConsent(event.target.checked)
                      }
                    />
                    I understand that my resume text will be sent to
                    Groq's AI service for extraction. I consent to this
                    processing.
                  </label>

                  <p className="field-hint">
                    ApplyForge does not store the original uploaded
                    document. Avoid uploading information you do not
                    want processed by the AI provider.
                  </p>

                  {error && (
                    <div className="upload-status" role="alert">
                      {error}
                    </div>
                  )}

                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => void handleImport()}
                    disabled={!file || !consent || processing}
                  >
                    {processing ? 'Extracting information...' : 'Extract resume'}
                    {!processing && <ArrowRight size={16} />}
                  </button>

                  <button
                    className="text-link"
                    type="button"
                    onClick={() => {
                      setMode('choose')
                      setFile(null)
                      setError('')
                    }}
                  >
                    <ArrowLeft size={14} /> Choose another method
                  </button>
                </div>
              )}
            </>
        ) : importedProfile ? (
            <ResumeImportReview
            profile={importedProfile}
            warnings={importWarnings}
            saving={saving}
            error={error}
            onConfirm={handleSaveImportedProfile}
            onBack={() => {
            setMode('upload')
            setError('')
            }}
            />
          ) : null}
        </div>
      </main>
      <Footer />
    </div>
  )
}


function InterviewPage() {
  const navigate = useNavigate()

  return (
    <div className="site-shell">
      <Header />

      <main className="container entry-page">
        <div className="entry-page-content">
          <Link to="/start" className="back-link">
            <ArrowLeft size={15} /> Back
          </Link>

          <span className="eyebrow">Prepare for an opportunity</span>

          <h1>Let's start with your experience.</h1>

          <p className="entry-page-description">
            Before preparing for an interview, give ApplyForge some
            context about you. Choose how you'd like to provide
            your resume.
          </p>

          <div className="choice-list">
            <button
              type="button"
              className="choice-button"
              onClick={() =>
                navigate('/resume', {
                  state: { returnTo: '/interview/setup' },
                })
              }
            >
              <span className="choice-icon">
                <Upload size={21} />
              </span>

              <span className="choice-text">
                <strong>Upload an existing resume</strong>
                <span>
                  Import your PDF or DOCX and review the
                  information extracted by AI.
                </span>
              </span>

              <ArrowRight size={18} className="choice-arrow" />
            </button>

            <button
              type="button"
              className="choice-button"
              onClick={() =>
                navigate('/resume/build', {
                  state: { returnTo: '/interview/setup' },
                })
              }
            >
              <span className="choice-icon">
                <PenLine size={21} />
              </span>

              <span className="choice-text">
                <strong>Create a new resume</strong>
                <span>
                  Build your profile using our guided
                  resume builder.
                </span>
              </span>

              <ArrowRight size={18} className="choice-arrow" />
            </button>
          </div>

          <p className="field-hint">
            Your profile will be used to personalise your
            interview preparation.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function InterviewSetupPage() {
  const navigate = useNavigate()

  const [role, setRole] = useState('')
  const [company, setCompany] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!role.trim() || description.trim().length < 20) {
      setError('Enter a position and a job description of at least 20 characters.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await apiRequest<{
        id: number
        status: string
        question: string
        question_number: number
        question_limit: number
      }>('/api/interviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: role.trim(),
          company: company.trim(),
          description: description.trim(),
          question_limit: 6,
        }),
      })

      navigate(`/interview/${result.id}`, {
        state: { interview: result },
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start your interview. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="site-shell">
      <Header />

      <main className="container entry-page">
        <div className="entry-page-content">
          <Link to="/interview" className="back-link">
            <ArrowLeft size={15} /> Back
          </Link>

          <span className="eyebrow">Prepare for an opportunity</span>

          <h1>What are you preparing for?</h1>

          <p className="entry-page-description">
            Tell us about the position you're targeting. ApplyForge
            will use your saved profile and this opportunity to
            prepare your interview.
          </p>

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="role">Job position *</label>
              <input
                id="role"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="e.g. Software Engineering Intern"
                maxLength={200}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="company">Company (optional)</label>
              <input
                id="company"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                placeholder="e.g. Company name"
                maxLength={200}
              />
            </div>

            <div className="form-field">
              <label htmlFor="description">Job description *</label>
              <textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Paste the job description here..."
                rows={7}
                minLength={20}
                maxLength={12000}
                required
              />
              <p className="field-hint">
                Include responsibilities, requirements and useful role details.
              </p>
            </div>

            {error && (
              <div className="upload-status" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading ? 'Preparing your interview...' : 'Start interview'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function NotFound() {
  return (
    <div className="site-shell">
      <Header />
      <main className="container entry-page">
        <span className="eyebrow">404 / Not found</span>
        <h1>This page doesn't exist.</h1>
        <Link to="/" className="primary-button">
          Return home <ArrowRight size={15} />
        </Link>
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/start" element={<StartPage />} />
      <Route path="/resume" element={<ResumePage />} />
      <Route path="/resume/build" element={<ProfileBuilderPage />} />
      <Route path="/resume/preview" element={<ResumePreviewPage />} />
      <Route path="/interview" element={<InterviewPage />} />
      <Route path="/interview/setup" element={<InterviewSetupPage />} />
      <Route path="/insights" element={<InsightsPage />} />
      <Route path="*" element={<NotFound />} />
      <Route
      path="/interview/:interviewId"
      element={<InterviewWorkspacePage />}
      />
    </Routes>
  )
}

export default App
