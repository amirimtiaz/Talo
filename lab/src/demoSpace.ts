import {
  snapshot,
  today,
  type Person,
  type Profile,
  type RecordItem,
  type StageCRM,
  type Application,
} from './records'
import { exampleFor } from './model'
import { shift } from './pipeline'
export const sampleKey = 'talo:tour:v1'
const companies = [
  'Figma',
  'Stripe',
  'Google',
  'Notion',
  'Spotify',
  'Linear',
  'Microsoft',
  'Airbnb',
  'Apple',
  'Dropbox',
  'Nvidia',
  'Adobe',
  'DoorDash',
  'Shopify',
  'Databricks',
  'Netflix',
  'Uber',
  'Vercel',
  'Visa',
  'Zoom',
  'GitHub',
  'Meta',
  'Pinterest',
  'Twilio',
  'OpenAI',
  'Amazon',
  'Slack',
  'Discord',
  'Asana',
  'PayPal',
  'Tesla',
  'Cloudflare',
  'Cisco',
  'Atlassian',
  'Salesforce',
  'Reddit',
]
const roles = [
  'Product Designer',
  'Product Manager',
  'Product Manager, Cloud',
  'Growth Product Manager',
  'Senior Product Manager',
  'Product Lead',
  'Product Manager II',
  'Product Manager, Growth',
]
const milestones = [
  'Interview',
  'Applied',
  'Offer',
  'Interview',
  'Applied',
  'Saved',
  'Interview',
  'Offer',
  'Interview',
  'Applied',
  'Interview',
  'Offer',
  'Interview',
  'Closed',
  'Interview',
]
const nextSteps = [
  'Prepare for the portfolio review',
  'Follow up with Jordan',
  'Review the offer with Riley',
  'Send a thank-you note',
  '',
  'Tailor resume for Linear',
  'Read the product brief',
]
const people = ['Alex Kim', 'Jordan Lee', 'Riley Park', 'Sam Walker', '', '', 'Jamie Wilson']
export function sampleJobs(day = today()): Application[] {
  return companies.map((company, i) => {
    const stage = (milestones[i] || (i >= 29 ? 'Saved' : i >= 23 ? 'Closed' : 'Applied')) as StageCRM
    const age = [0, 0, 1, 1, 2, 3, 3, 4][i] ?? i - 3
    const applied = stage === 'Saved' ? '' : shift(day, -age)
    const due = nextSteps[i] ? shift(day, [0, -1, 2, 1, 0, 4, 5][i]) : ''
    return {
      kind: 'job',
      id: 'tour-' + i,
      rev: 1,
      updated: shift(day, -Math.floor(i / 2)) + 'T' + String(17 - (i % 2)).padStart(2, '0') + ':00:00Z',
      data: {
        company,
        role: roles[i % roles.length],
        location: ['San Francisco, CA', 'Remote', 'New York, NY', 'Seattle, WA'][i % 4],
        url: '',
        added: shift(day, -age - 1),
        applied,
        interviewed: stage === 'Interview' || stage === 'Offer' || i === 13 ? applied : '',
        offered: stage === 'Offer' ? applied : '',
        outcome: stage === 'Closed' ? 'Rejected' : '',
        email: people[i] ? people[i].split(' ')[0].toLowerCase() + '@example.com' : '',
        contact: people[i] || '',
        stage,
        next: nextSteps[i] || '',
        due,
        notes: i === 0 ? 'Walk through the onboarding redesign and how it affected activation.' : '',
        resumeId: i < 3 ? 'tour-resume-' + i : '',
        description:
          i === 0
            ? 'Own the onboarding experience. Collaborate with product designers and engineering, conduct user research, prototype changes, and measure adoption with SQL and A/B tests.'
            : '',
      },
    }
  })
}
export function demoRecords(day = today()): RecordItem[] {
  const updated = new Date().toISOString()
  const person: Person = {
    id: 'tour-contact',
    rev: 1,
    updated,
    kind: 'contact',
    data: {
      name: 'Taylor Chen',
      company: 'Adobe',
      role: 'Design lead',
      email: 'taylor@example.com',
      url: '',
      next: 'Ask about the team',
      due: shift(day, 7),
      notes: 'Met at a product roundtable.',
    },
  }
  const profile: Profile = {
    id: 'profile',
    rev: 1,
    updated,
    kind: 'profile',
    data: {
      name: 'Maya Chen',
      stage: 'professional',
      goal: 10,
      field: 'product',
      target: 'Product Manager',
    },
  }
  const versions = ['Figma · Design', 'Stripe · Product', 'Google · Cloud'].map((name, i) => {
    const doc = exampleFor('Simple', 'professional')
    doc.title = name
    if (i === 0) doc.style.template = 'Simple'
    return { ...snapshot(name, doc), id: 'tour-resume-' + i, rev: 1, updated }
  })
  return [profile, ...sampleJobs(day), person, ...versions]
}
export function startDemo() {
  const k = sampleKey + ':records'
  if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, JSON.stringify(demoRecords()))
}
