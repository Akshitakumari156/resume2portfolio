import { z } from 'zod';

/**
 * The single source of truth for the structured profile.
 *
 * Both parsers (AI and heuristic) must produce this shape, and the portfolio
 * template only ever reads this shape. Every field is nullable / may be an
 * empty array so that "not present in the resume" is representable — we
 * never invent data to fill a gap.
 *
 * The schema is intentionally simple (no min/max/regex constraints) so it is
 * compatible with Claude's structured-output JSON-schema subset.
 */
const str = () => z.string().nullable();

export const LinkSchema = z.object({
  label: z.string(),
  url: z.string(),
});

export const ContactSchema = z.object({
  email: str(),
  phone: str(),
  location: str(),
  website: str(),
  linkedin: str(),
  github: str(),
  others: z.array(LinkSchema),
});

export const EducationSchema = z.object({
  institution: z.string(),
  degree: str(),
  field: str(),
  startDate: str(),
  endDate: str(),
  score: str(),
  location: str(),
  highlights: z.array(z.string()),
});

export const ExperienceSchema = z.object({
  role: z.string(),
  company: str(),
  employmentType: str(), // e.g. "Internship", "Full-time"
  location: str(),
  startDate: str(),
  endDate: str(),
  highlights: z.array(z.string()),
});

export const SkillGroupSchema = z.object({
  category: z.string(),
  items: z.array(z.string()),
});

export const ProjectSchema = z.object({
  name: z.string(),
  description: str(),
  technologies: z.array(z.string()),
  link: str(),
  date: str(),
  highlights: z.array(z.string()),
});

export const CertificationSchema = z.object({
  name: z.string(),
  issuer: str(),
  date: str(),
  link: str(),
});

export const ProfileSchema = z.object({
  name: str(),
  headline: str(),
  summary: str(),
  contact: ContactSchema,
  education: z.array(EducationSchema),
  experience: z.array(ExperienceSchema),
  skills: z.array(SkillGroupSchema),
  projects: z.array(ProjectSchema),
  certifications: z.array(CertificationSchema),
  achievements: z.array(z.string()),
});

/** An empty profile — useful as a base for the heuristic parser. */
export const emptyProfile = () => ({
  name: null,
  headline: null,
  summary: null,
  contact: { email: null, phone: null, location: null, website: null, linkedin: null, github: null, others: [] },
  education: [],
  experience: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
});
