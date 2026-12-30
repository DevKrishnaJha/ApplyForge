import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { apiRequest } from "../lib/api";

type Evaluation = {
  scores?: Record<string, number>;
  feedback?: string;
  strengths?: string[] | string;
  improvements?: string[] | string;
  strength?: string;
  improvement?: string;
  [key: string]: unknown;
};

type FinalFeedback = {
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  next_steps?: string[];
};

type InterviewResponse = {
  id: number;
  status: string;
  current_question?: string;
  question_number?: number;
  question_limit?: number;
  feedback?: FinalFeedback | null;
};

type StartInterviewResponse = {
  id: number;
  status: string;
  question: string;
  question_number: number;
  question_limit: number;
};

type AnswerResponse = {
  type: string;
  evaluation: Evaluation;
  question?: string;
  question_number: number;
  question_limit: number;
  is_complete: boolean;
};

type CompleteInterviewResponse = {
  id: number;
  status: string;
  feedback: FinalFeedback;
};

function displayList(value?: string[] | string) {
  if (Array.isArray(value)) return value;
  return typeof value === "string" && value.trim() ? [value] : [];
}

function InterviewWorkspacePage() {
  const { interviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const initialInterview = (
    location.state as { interview?: StartInterviewResponse } | null
  )?.interview;

  const [question, setQuestion] = useState(initialInterview?.question ?? "");
  const [questionNumber, setQuestionNumber] = useState(
    initialInterview?.question_number ?? 1,
  );
  const [questionLimit, setQuestionLimit] = useState(
    initialInterview?.question_limit ?? 6,
  );
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [feedback, setFeedback] = useState<FinalFeedback | null>(null);
  const [loading, setLoading] = useState(!initialInterview);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [readyToComplete, setReadyToComplete] = useState(false);
  const [error, setError] = useState("");

  async function completeInterview() {
    if (!interviewId || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const result = await apiRequest<CompleteInterviewResponse>(
        `/api/interviews/${interviewId}/complete`,
        { method: "POST" },
      );

      if (!result.feedback) {
        throw new Error("The interview report was empty. Please try again.");
      }

      setFeedback(result.feedback);
      setCompleted(true);
      setReadyToComplete(false);
      setQuestion("");
      setAnswer("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate your interview report.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!interviewId) {
      navigate("/interview/setup", { replace: true });
      return;
    }

    if (initialInterview) return;

    let active = true;

    async function loadInterview() {
      try {
        const result = await apiRequest<InterviewResponse>(
          `/api/interviews/${interviewId}`,
        );

        if (!active) return;

        setQuestion(result.current_question ?? "");
        setQuestionNumber(result.question_number ?? 1);
        setQuestionLimit(result.question_limit ?? 6);

        if (result.status === "completed") {
          if (!result.feedback) {
            throw new Error(
              "This interview is marked as completed, but its report could not be found.",
            );
          }

          setFeedback(result.feedback);
          setCompleted(true);
          setReadyToComplete(false);
          return;
        }

        if (result.status === "ready_to_complete") {
          setReadyToComplete(true);
          setQuestion("");

          const completion = await apiRequest<CompleteInterviewResponse>(
            `/api/interviews/${interviewId}/complete`,
            { method: "POST" },
          );

          if (!active) return;

          if (!completion.feedback) {
            throw new Error("The interview report could not be generated.");
          }

          setFeedback(completion.feedback);
          setCompleted(true);
          setReadyToComplete(false);
          return;
        }

        if (!result.current_question?.trim()) {
          throw new Error(
            "This interview has no active question. Please return to setup and start a new interview.",
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load this interview.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInterview();

    return () => {
      active = false;
    };
  }, [interviewId, initialInterview, navigate]);

  async function submitAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !interviewId ||
      !answer.trim() ||
      submitting ||
      readyToComplete ||
      completed
    ) {
      return;
    }

    setSubmitting(true);
    setError("");
    setEvaluation(null);

    try {
      const result = await apiRequest<AnswerResponse>(
        `/api/interviews/${interviewId}/answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ answer: answer.trim() }),
        },
      );

      setEvaluation(result.evaluation);
      setAnswer("");

      if (result.is_complete || result.type === "complete") {
        setReadyToComplete(true);
        setQuestion("");
        await completeInterview();
        return;
      }

      if (!result.question?.trim()) {
        throw new Error(
          "The next question could not be loaded. Your answer was saved. Please refresh the page to continue.",
        );
      }

      setQuestion(result.question);
      setQuestionNumber(result.question_number);
      setQuestionLimit(result.question_limit);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Your answer could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="container entry-page">
        <p>Loading your interview...</p>
      </main>
    );
  }

  if (error && !question && !completed && !readyToComplete) {
    return (
      <main className="container entry-page">
        <div className="entry-page-content">
          <Link to="/interview/setup" className="back-link">
            <ArrowLeft size={15} /> Back to setup
          </Link>

          <h1>Interview unavailable.</h1>
          <p role="alert">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="wordmark">
            ApplyForge<span className="wordmark-dot">.</span>
          </Link>

          <span className="footer-copy">Interview practice</span>
        </div>
      </header>

      <main className="container entry-page">
        <div className="entry-page-content" style={{ maxWidth: 760 }}>
          <Link to="/start" className="back-link">
            <ArrowLeft size={15} /> Exit interview
          </Link>

          {readyToComplete && !completed ? (
            <section>
              <span className="eyebrow">Answers saved</span>

              <h1>Your interview is complete.</h1>

              <p className="entry-page-description">
                Your answers have been saved. The report could not be generated
                just now. You can retry without answering the questions again.
              </p>

              {error && (
                <p role="alert" className="upload-status">
                  {error}
                </p>
              )}

              <button
                type="button"
                className="primary-button"
                onClick={completeInterview}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={16} />
                    Generating report...
                  </>
                ) : (
                  <>
                    Retry report generation
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </section>
          ) : !completed ? (
            <>
              <span className="eyebrow">
                Question {questionNumber} of {questionLimit}
              </span>

              <div
                style={{
                  height: 3,
                  background: "#e5e1d9",
                  margin: "16px 0 30px",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(
                      100,
                      (questionNumber / questionLimit) * 100,
                    )}%`,
                    background: "#A96642",
                    transition: "width 200ms ease",
                  }}
                />
              </div>

              <h1
                style={{
                  fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
                }}
              >
                {question}
              </h1>

              <p className="entry-page-description">
                Take your time. Give a clear answer and use real examples from
                your experience wherever possible.
              </p>

              {evaluation && (
                <section className="upload-status" aria-live="polite">
                  <strong>Feedback on your previous answer</strong>

                  {evaluation.feedback && <p>{evaluation.feedback}</p>}

                  {evaluation.scores && (
                    <div style={{ marginTop: 12 }}>
                      {Object.entries(evaluation.scores).map(
                        ([name, score]) => (
                          <p key={name}>
                            <strong>{name.replaceAll("_", " ")}:</strong>{" "}
                            {score}/4
                          </p>
                        ),
                      )}
                    </div>
                  )}

                  {displayList(evaluation.strengths).map((item, index) => (
                    <p key={`strength-${index}`}>
                      <strong>Strength:</strong> {item}
                    </p>
                  ))}

                  {displayList(evaluation.improvements).map((item, index) => (
                    <p key={`improvement-${index}`}>
                      <strong>To improve:</strong> {item}
                    </p>
                  ))}

                  {evaluation.strength && (
                    <p>
                      <strong>Strength:</strong> {evaluation.strength}
                    </p>
                  )}

                  {evaluation.improvement && (
                    <p>
                      <strong>To improve:</strong> {evaluation.improvement}
                    </p>
                  )}
                </section>
              )}

              <form className="form-stack" onSubmit={submitAnswer}>
                <div className="form-field">
                  <label htmlFor="interview-answer">Your answer</label>

                  <textarea
                    id="interview-answer"
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    placeholder="Write your answer here..."
                    rows={8}
                    maxLength={1500}
                    required
                    disabled={submitting}
                  />

                  <p className="field-hint">{answer.length}/1500 characters</p>
                </div>

                {error && (
                  <p role="alert" className="upload-status">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={!answer.trim() || submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} />
                      Evaluating...
                    </>
                  ) : (
                    <>
                      Submit answer
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <section>
              <span className="eyebrow">Interview completed</span>

              <h1>Your interview report.</h1>

              <p className="entry-page-description">
                Review what you demonstrated and where you can improve. This
                feedback is based on your answers in this session.
              </p>

              {feedback?.summary && (
                <section className="upload-status">
                  <h2>Overall feedback</h2>
                  <p>{feedback.summary}</p>
                </section>
              )}

              {feedback?.strengths?.length ? (
                <section className="upload-status">
                  <h2>Demonstrated strengths</h2>

                  {feedback.strengths.map((item, index) => (
                    <p key={index}>• {item}</p>
                  ))}
                </section>
              ) : null}

              {feedback?.improvements?.length ? (
                <section className="upload-status">
                  <h2>Areas to improve</h2>

                  {feedback.improvements.map((item, index) => (
                    <p key={index}>• {item}</p>
                  ))}
                </section>
              ) : null}

              {feedback?.next_steps?.length ? (
                <section className="upload-status">
                  <h2>Suggested next steps</h2>

                  {feedback.next_steps.map((item, index) => (
                    <p key={index}>• {item}</p>
                  ))}
                </section>
              ) : null}

              <div style={{ marginTop: 32 }}>
                <section
                  style={{
                    padding: "24px",
                    marginBottom: 24,
                    background: "#f4eee7",
                    border: "1px solid #e5d8ca",
                    borderRadius: 8,
                  }}
                >
                  <span className="eyebrow">Beyond this interview</span>

                  <h2 style={{ marginTop: 10 }}>
                    Discover your Hidden Insights.
                  </h2>

                  <p className="entry-page-description">
                    Your interview is one source of evidence. Explore the skills
                    and strengths ApplyForge has identified across your profile
                    and completed interviews.
                  </p>

                  <Link to="/insights" className="primary-button">
                    Explore Your Insights
                    <ArrowRight size={16} />
                  </Link>
                </section>

                <p>
                  <CheckCircle2
                    size={17}
                    style={{
                      display: "inline",
                      marginRight: 8,
                    }}
                  />
                  Your interview report has been saved.
                </p>

                <Link to="/start" className="primary-button">
                  Return to ApplyForge
                  <ArrowRight size={16} />
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default InterviewWorkspacePage;
