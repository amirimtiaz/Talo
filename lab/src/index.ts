import './index.css'
export * from './model'
export { ResumeLab, type ResumeLabProps } from './ResumeLab'
export {
  analyze,
  inspect,
  metricChanges,
  type Finding,
  type ReviewBullet,
  type Advice,
  type Report,
} from './feedback'
export { typeset, fitOnePage, type Layout } from './layout'
export { renderPdf } from './pdf'
export { matchJob, type JobTerm } from './jobMatch'
export { parseResume, type Imported } from './parseResume'
export { extractResume, ImportError } from './files'
export { groupSkills } from './skills'

import './features.css'
export { recommend, recommendedTemplate, industries, type QuizAnswers } from './quiz'
export {
  reviewText,
  scanResume,
  searchTerms,
  type RecruiterReport,
  type SearchProfile,
} from './recruiter'
import './workspace.css'
import './talo.css'
export { TaloApp } from './Talo'
export type { Identity } from './Landing'
export { funnel, weekly, atStage, scheduled } from './pipeline'
export {
  type SaveMode,
  type Job,
  type Application,
  type Snapshot,
  type StageCRM,
  stagesCRM,
  newJob,
} from './records'
export { pdfFile, backupFile } from './Save'
