export type InsightConfidence = 'emerging' | 'moderate' | 'strong'

export type InsightStatus = 'potential' | 'confirmed' | 'rejected'

export type EvidenceSource =
  | 'profile'
  | 'project'
  | 'experience'
  | 'education'
  | 'achievement'
  | 'interview_answer'

export type InsightEvidence = {
  source_type: EvidenceSource
  source_id: string
  excerpt: string
  context: string
}

export type Insight = {
  id: number
  skill: string
  description: string
  evidence: InsightEvidence[]
  confidence: InsightConfidence
  status: InsightStatus
  suggested_improvement: string
  created_at: string
  updated_at: string
}