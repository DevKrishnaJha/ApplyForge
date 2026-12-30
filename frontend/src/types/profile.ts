
export type EducationEntry = {
  id: string
  institution: string
  qualification: string
  field: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  details: string
}

export type ProjectEntry = {
  id: string
  name: string
  role: string
  description: string
  technologies: string
  outcome: string
  link: string
}

export type ExperienceEntry = {
  id: string
  organization: string
  role: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: string
}

export type Profile = {
  fullName: string
  email: string
  phone: string
  location: string
  headline: string
  summary: string
  linkedin: string
  github: string
  portfolio: string
  education: EducationEntry[]
  projects: ProjectEntry[]
  experience: ExperienceEntry[]
  skills: string
  achievements: string
}

export const emptyProfile: Profile = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  headline: '',
  summary: '',
  linkedin: '',
  github: '',
  portfolio: '',
  education: [],
  projects: [],
  experience: [],
  skills: '',
  achievements: '',
}

export function createId() {
  return crypto.randomUUID()
}
