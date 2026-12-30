import { apiRequest } from './api'
import { emptyProfile, type Profile } from '../types/profile'

const LEGACY_PROFILE_KEY = 'applyforge_profile'
const TEMPLATE_KEY = 'applyforge_resume_template'

let saveQueue: Promise<void> = Promise.resolve()

function hasProfileContent(profile: Profile): boolean {
  return Boolean(
    profile.fullName.trim() ||
    profile.email.trim() ||
    profile.phone.trim() ||
    profile.location.trim() ||
    profile.headline.trim() ||
    profile.summary.trim() ||
    profile.linkedin.trim() ||
    profile.github.trim() ||
    profile.portfolio.trim() ||
    profile.skills.trim() ||
    profile.achievements.trim() ||
    profile.education.length ||
    profile.projects.length ||
    profile.experience.length,
  )
}

function normalizeProfile(data: Partial<Profile>): Profile {
  return {
    ...emptyProfile,
    ...data,
    education: data.education ?? [],
    projects: data.projects ?? [],
    experience: data.experience ?? [],
  }
}

export async function getProfile(): Promise<Profile> {
  const serverProfile = await apiRequest<Profile>('/api/profile')

  const normalizedServerProfile = normalizeProfile(serverProfile)

  // Migrate an existing browser-saved profile if the backend is empty.
  if (!hasProfileContent(normalizedServerProfile)) {
    try {
      const legacyData = localStorage.getItem(LEGACY_PROFILE_KEY)

      if (legacyData) {
        const legacyProfile = normalizeProfile(JSON.parse(legacyData))

        if (hasProfileContent(legacyProfile)) {
          const migratedProfile = await apiRequest<Profile>(
            '/api/profile',
            {
              method: 'PUT',
              body: JSON.stringify(legacyProfile),
            },
          )

          localStorage.removeItem(LEGACY_PROFILE_KEY)

          return normalizeProfile(migratedProfile)
        }
      }
    } catch (error) {
      // Keep the legacy copy if migration fails.
      console.error('Profile migration failed:', error)
    }
  }

  return normalizedServerProfile
}

export function saveProfile(profile: Profile): Promise<void> {
  const saveOperation = saveQueue.then(async () => {
    await apiRequest<Profile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    })
  })

  // Keep the queue usable even if one save fails.
  saveQueue = saveOperation.catch(() => undefined)

  return saveOperation
}

export function getTemplate(): string {
  return localStorage.getItem(TEMPLATE_KEY) || 'classic'
}

export function saveTemplate(template: string) {
  localStorage.setItem(TEMPLATE_KEY, template)
}