import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  Save,
  X,
} from 'lucide-react'
import {
  correctInsight,
  generateInsights,
  getInsights,
  updateInsightStatus,
} from '../lib/api'
import type {
  Insight,
  InsightConfidence,
  InsightStatus,
} from '../types/insight'

function confidenceLabel(confidence: InsightConfidence) {
  switch (confidence) {
    case 'strong':
      return 'Strong evidence'
    case 'moderate':
      return 'Moderate evidence'
    default:
      return 'Emerging evidence'
  }
}

function statusLabel(status: InsightStatus) {
  switch (status) {
    case 'confirmed':
      return 'Confirmed'
    case 'rejected':
      return 'Not accurate'
    default:
      return 'Potential insight'
  }
}

function sourceLabel(source: string) {
  switch (source) {
    case 'profile':
      return 'Profile'
    case 'project':
      return 'Project'
    case 'experience':
      return 'Experience'
    case 'education':
      return 'Education'
    case 'achievement':
      return 'Achievement'
    case 'interview_answer':
      return 'Interview answer'
    default:
      return 'Source'
  }
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function InsightCard({
  insight,
  onStatusChange,
  onCorrection,
}: {
  insight: Insight
  onStatusChange: (id: number, status: InsightStatus) => Promise<void>
  onCorrection: (id: number, description: string) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [description, setDescription] = useState(insight.description)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')

  async function handleCorrection() {
    if (description.trim().length < 5) {
      setActionError('Please enter at least 5 characters.')
      return
    }

    setSaving(true)
    setActionError('')

    try {
      await onCorrection(insight.id, description.trim())
      setEditing(false)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not save your correction.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleStatus(status: InsightStatus) {
    setSaving(true)
    setActionError('')

    try {
      await onStatusChange(insight.id, status)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Could not update this insight.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="af-insight-card">
      <div className="af-insight-card-top">
        <div>
          <div className="af-insight-meta">
            <span className="af-insight-confidence">
              {confidenceLabel(insight.confidence)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="af-insight-status">
              {statusLabel(insight.status)}
            </span>
          </div>

          <h2 className="af-insight-skill">{insight.skill}</h2>
        </div>

        <span className="af-insight-date">
          Updated {formatDate(insight.updated_at)}
        </span>
      </div>

      {editing ? (
        <div className="af-insight-edit">
          <label htmlFor={`insight-description-${insight.id}`}>
            Correct the description
          </label>
          <textarea
            id={`insight-description-${insight.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            maxLength={2000}
          />
          <div className="af-insight-actions">
            <button
              type="button"
              className="af-btn af-btn-primary"
              disabled={saving}
              onClick={() => void handleCorrection()}
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save correction'}
            </button>
            <button
              type="button"
              className="af-btn"
              disabled={saving}
              onClick={() => {
                setDescription(insight.description)
                setEditing(false)
                setActionError('')
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="af-insight-desc">{insight.description}</p>
      )}

      {insight.evidence.length > 0 && (
        <div className="af-insight-block">
          <h3 className="af-insight-block-label">Supporting evidence</h3>

          <div className="af-evidence-stack">
            {insight.evidence.map((item, index) => (
              <div
                key={`${item.source_type}-${item.source_id}-${index}`}
                className="af-evidence-card"
              >
                <div className="af-evidence-source">
                  {sourceLabel(item.source_type)}
                  {item.source_id ? ` · ${item.source_id}` : ''}
                </div>
                <p className="af-evidence-quote">“{item.excerpt}”</p>
                {item.context && (
                  <p className="af-evidence-context">{item.context}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {insight.suggested_improvement && (
        <div className="af-insight-block">
          <h3 className="af-insight-block-label">How to develop this further</h3>
          <p className="af-insight-muted">{insight.suggested_improvement}</p>
        </div>
      )}

      {actionError && (
        <p role="alert" className="af-insight-error">
          {actionError}
        </p>
      )}

      <div className="af-insight-actions">
        {!editing && (
          <button
            type="button"
            className="af-btn"
            disabled={saving}
            onClick={() => {
              setDescription(insight.description)
              setEditing(true)
            }}
          >
            Correct description
          </button>
        )}

        {insight.status === 'potential' && (
          <>
            <button
              type="button"
              className="af-btn af-btn-confirm"
              disabled={saving || editing}
              onClick={() => void handleStatus('confirmed')}
            >
              <Check size={14} />
              Confirm insight
            </button>
            <button
              type="button"
              className="af-btn af-btn-reject"
              disabled={saving || editing}
              onClick={() => void handleStatus('rejected')}
            >
              <X size={14} />
              Not accurate
            </button>
          </>
        )}
      </div>
    </article>
  )
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  async function loadInsights() {
    setLoading(true)
    setError('')

    try {
      const result = await getInsights()
      setInsights(result)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load your insights.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadInsights()
  }, [])

  async function handleGenerate() {
    setGenerating(true)
    setError('')

    try {
      const result = await generateInsights()
      setInsights(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate insights. Please try again.',
      )
    } finally {
      setGenerating(false)
    }
  }

  async function handleStatusChange(
    id: number,
    status: InsightStatus,
  ) {
    const updated = await updateInsightStatus(id, status)

    setInsights((current) =>
      current.map((item) => (item.id === id ? updated : item)),
    )
  }

  async function handleCorrection(id: number, description: string) {
    const updated = await correctInsight(id, description)

    setInsights((current) =>
      current.map((item) => (item.id === id ? updated : item)),
    )
  }

  const potentialInsights = insights.filter(
    (item) => item.status === 'potential',
  )
  const confirmedInsights = insights.filter(
    (item) => item.status === 'confirmed',
  )
  const rejectedInsights = insights.filter(
    (item) => item.status === 'rejected',
  )

  return (
    <main className="af-insights-page">
      <div className="af-insights-inner">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} />
          Back to ApplyForge
        </Link>

        <header className="af-insights-header">
          <div>
            <span className="eyebrow">Your evidence, your strengths</span>
            <h1 className="af-insights-title">Hidden Insights.</h1>
            <p className="af-insights-lead">
              Explore strengths suggested by your actual experiences.
              Every insight should have evidence you can inspect and
              correct.
            </p>
          </div>

          <button
            type="button"
            className="af-btn af-btn-primary"
            onClick={() => void handleGenerate()}
            disabled={generating || loading}
          >
            <RefreshCw
              size={14}
              style={{
                animation: generating ? 'af-spin 1s linear infinite' : 'none',
              }}
            />
            {generating ? 'Analysing evidence...' : 'Generate insights'}
          </button>
        </header>

        <div className="af-insights-stats">
          <span>
            <strong>{insights.length}</strong> total
          </span>
          <span>
            <strong>{potentialInsights.length}</strong> potential
          </span>
          <span>
            <strong>{confirmedInsights.length}</strong> confirmed
          </span>
        </div>

        {error && (
          <div role="alert" className="af-insight-banner-error">
            <strong>Something went wrong.</strong>
            <p style={{ margin: '5px 0 10px' }}>{error}</p>
            {error.toLowerCase().includes('profile') && (
              <Link
                to="/resume/build"
                className="text-link"
              >
                Create your profile <ArrowRight size={14} />
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadInsights()}
              className="af-btn"
              style={{ marginTop: 12 }}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <p className="af-insight-muted" style={{ padding: '35px 0' }}>
            Loading your insights...
          </p>
        ) : insights.length === 0 ? (
          <section className="af-insight-empty">
            <span className="eyebrow">A blank page is a starting point</span>
            <h2>Your experiences have more to tell.</h2>
            <p className="af-insight-muted" style={{ maxWidth: 520 }}>
              Save or import your profile first. Then generate insights
              to identify patterns in your projects, education and
              experience. You can also generate again after completing
              interviews.
            </p>
            <div className="af-insight-actions">
              <Link to="/resume/build" className="af-btn af-btn-primary">
                Create your profile <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                className="af-btn"
                onClick={() => void handleGenerate()}
                disabled={generating}
              >
                {generating ? 'Analysing...' : 'Generate insights'}
              </button>
            </div>
          </section>
        ) : (
          <div>
            <section className="af-insights-section">
              <div className="af-insights-section-head">
                <span className="eyebrow">Under consideration</span>
                <h2>Potential insights ({potentialInsights.length})</h2>
              </div>

              {potentialInsights.length === 0 ? (
                <p className="af-insight-muted">
                  No potential insights waiting for review.
                </p>
              ) : (
                potentialInsights.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    onStatusChange={handleStatusChange}
                    onCorrection={handleCorrection}
                  />
                ))
              )}
            </section>

            {confirmedInsights.length > 0 && (
              <section className="af-insights-section">
                <div className="af-insights-section-head">
                  <span className="eyebrow">Recognised by you</span>
                  <h2>Confirmed ({confirmedInsights.length})</h2>
                </div>
                {confirmedInsights.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    onStatusChange={handleStatusChange}
                    onCorrection={handleCorrection}
                  />
                ))}
              </section>
            )}

            {rejectedInsights.length > 0 && (
              <section className="af-insights-section">
                <div className="af-insights-section-head">
                  <span className="eyebrow">Kept for context</span>
                  <h2>Not accurate ({rejectedInsights.length})</h2>
                </div>
                <p className="af-insight-muted">
                  These are retained so the system can avoid presenting
                  the same rejected interpretation as new.
                </p>
                {rejectedInsights.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    onStatusChange={handleStatusChange}
                    onCorrection={handleCorrection}
                  />
                ))}
              </section>
            )}
          </div>
        )}

        <footer className="af-insights-footer">
          Insights are suggestions based on supplied evidence, not
          psychological assessments or guarantees of ability.
        </footer>
      </div>
    </main>
  )
}