import {
  defaults,
  ordered,
  stageOf,
  stageSections,
  formatDates,
  experienceTitle,
  type CareerStage,
  entry,
  legacyMaya,
  section,
  skillTitle,
  type Entry,
  type Resume,
  type Section,
  type Template,
  type Style,
} from './schema'

export const profiles: Record<Template, { field: string; suited: string; categories: string[] }> = {
  Custom: {
    field: 'Your style',
    suited: 'Personal portfolios, creative roles and cross-disciplinary careers',
    categories: ['Design', 'Research', 'Tools', 'Languages'],
  },
  Standard: {
    field: 'Programs',
    suited: 'Technical program management, business analysis and operations',
    categories: ['Program management', 'Analytics', 'Platforms', 'Certifications'],
  },
  Simple: {
    field: 'Product',
    suited: 'Product management, growth and product design',
    categories: ['Product', 'Research', 'Analytics', 'Design & delivery'],
  },
  'Jake’s': {
    field: 'Engineering',
    suited: 'Software engineering, AI/ML and cloud infrastructure',
    categories: ['Programming', 'AI/ML', 'Frameworks', 'Toolkit'],
  },
  Versatile: {
    field: 'Data',
    suited: 'Data analytics, data engineering, statistics and research',
    categories: ['Programming', 'Statistics', 'Data & ML', 'Tools'],
  },
  Modern: {
    field: 'Operations',
    suited: 'Business operations, process improvement and financial planning',
    categories: ['Technical Skills', 'Business Skills', 'Languages', 'Interests'],
  },
  'All-Rounder': {
    field: 'Generalist',
    suited: 'Technology and business roles, interdisciplinary internships and rotational programs',
    categories: ['Programming', 'Frameworks & Libraries', 'Databases', 'Developer Tools', 'Business'],
  },
  Business: {
    field: 'Finance',
    suited: 'Investment banking, management consulting and private equity',
    categories: ['Technical', 'Business', 'Languages', 'Certifications', 'Interests'],
  },
  Elegant: {
    field: 'Strategy',
    suited: 'Corporate strategy, consulting and strategic finance',
    categories: ['Technical', 'Business', 'Languages', 'Certifications', 'Interests'],
  },
}
function skills(t: Template, values: string[]) {
  const rows = profiles[t].categories.map((label, i) => label + ': ' + values[i])
  return section('skills', skillTitle(t), [], 'text', rows.join('\n'))
}
const education = (...items: Entry[]) => section('education', 'Education', items)
const work = (...items: Entry[]) => section('experience', 'Work Experience', items)
const projects = (...items: Entry[]) => section('projects', 'Projects', items)
const leadership = (...items: Entry[]) => section('leadership', 'Leadership', items)
function example(t: Template, name: string, title: string, phone: string, sections: Section[]): Resume {
  const personId = name.toLowerCase().replaceAll(' ', '.')
  return {
    version: 1,
    title,
    style: { ...defaults[t] },
    target: '',
    sections,
    person: {
      name,
      headline: '',
      contacts: [
        { label: phone, url: '' },
        { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
        { label: personId + '@example.com', url: '' },
        { label: 'Website', url: 'https://example.com/' },
      ],
    },
  }
}

const standard = example(
  'Standard',
  'Ethan Williams',
  'Senior Technical Program Manager',
  '206-555-0142',
  [
    work(
      entry(
        'microsoft',
        'Microsoft',
        'Senior Technical Program Manager, Azure Compute',
        'Redmond, WA',
        'Mar 2023 - Present',
        [
          'Led the rollout of automated capacity planning across 14 Azure regions, reducing the time to approve new server allocations from five days to two.',
          'Coordinated 9 engineering teams through a hardware migration affecting 2,400 production clusters. All clusters moved within their scheduled maintenance windows.',
          'Built a supply tracker that flagged a six-week delay and let the launch team switch vendors in time.',
          'Negotiated a phased rollout with finance and infrastructure leads that deferred $3.2M in hardware spend without delaying customer deployments.',
          'Set release criteria with reliability engineers and regional directors. Two test failures triggered a staged rollback that protected 340 customer workloads.',
        ],
      ),
      entry(
        'amazon',
        'Amazon',
        'Technical Program Manager, Fulfillment Systems',
        'Seattle, WA',
        'Jul 2019 - Feb 2023',
        [
          'Launched routing software at 38 fulfillment centers that cut repeat sorting by 17%.',
          'Tested route changes against 12 million past shipments with a replay tool built alongside the platform team.',
          'Introduced a single escalation process for site incidents, cutting median recovery time from 54 to 31 minutes during peak season.',
          'Trained 60 site managers to interpret capacity alerts and reroute orders before backlogs reached the loading dock.',
          'Owned the annual planning cycle for an $8M technology portfolio. Moved funding from a low-use reporting tool to scanner upgrades at the ten busiest sites.',
        ],
      ),
      entry(
        'capital',
        'Capital One',
        'Business Analyst, Card Operations',
        'McLean, VA',
        'Aug 2016 - Jun 2019',
        [
          'Analyzed 1.8 million dispute records in SQL and identified a duplicate review step that added two days to routine claims.',
          'Tested a new triage rule with 40 agents, reducing repeat customer calls by 11% while keeping the existing review controls.',
          'Built a Tableau dashboard that let operations leads compare case volume, resolution time and staffing needs across five offices.',
        ],
      ),
    ),
    leadership(
      entry(
        'mentors',
        'Seattle Technical Mentoring Network',
        'Program Lead',
        'Seattle, WA',
        'Apr 2022 - Present',
        [
          'Paired 46 early-career analysts with technical mentors and organized monthly architecture reviews. Eight participants moved into program management roles over the last two years.',
        ],
      ),
    ),
    education(
      entry(
        'virginia',
        'University of Virginia',
        'B.S. in Systems Engineering, Minor in Business',
        'Charlottesville, VA',
        'May 2016',
      ),
    ),
    skills('Standard', [
      'Portfolio planning, risk management, dependency tracking, incident response, Scrum',
      'SQL, Python, Tableau, Power BI, Excel, capacity forecasting, experiment design',
      'Azure, AWS, Jira, Confluence, Azure DevOps, Datadog, ServiceNow',
      'Project Management Professional (PMP), AWS Certified Solutions Architect – Associate',
    ]),
  ],
)
const product: Resume = {
  ...structuredClone(legacyMaya),
  sections: [
    ...structuredClone(legacyMaya.sections.slice(0, 4)),
    skills('Simple', [
      'Product discovery, roadmapping, prioritization, pricing, activation and retention',
      'User interviews, usability testing, experiment design, A/B testing',
      'SQL, Python, Amplitude, Looker, Tableau, Google Analytics',
      'Figma, Jira, Notion, Git, product requirements, release planning',
    ]),
  ],
}

const engineering = example('Jake’s', 'Sofia Reyes', 'Software Engineer', '415-555-0127', [
  work(
    entry(
      'stripe',
      'Stripe',
      'Software Engineer, Risk Infrastructure',
      'San Francisco, CA',
      'Jul 2023 - Present',
      [
        'Built a Go service that scores payment events before authorization, cutting p95 fraud-check latency from 86 ms to 51 ms across 18,000 requests per second.',
        'Migrated 240 million feature records from a nightly batch job to Kafka streams, reducing the age of the data used by fraud models from 24 hours to under five minutes.',
        'Designed a shadow deployment pipeline that compared new models with production decisions and caught three regressions before release.',
        'Wrote a replay tool that lets on-call engineers reproduce failed requests locally using redacted event payloads.',
      ],
    ),
    entry(
      'dropbox',
      'Dropbox',
      'Software Engineer, Developer Productivity',
      'Seattle, WA',
      'Aug 2021 - Jun 2023',
      [
        'Implemented dependency-aware test selection in Python, reducing median pull request build time from 21 minutes to 12 for 350 engineers.',
        'Replaced a shared staging database with isolated test environments, cutting intermittent integration test failures by 38%.',
        'Published a TypeScript client for the build service and helped six teams migrate their release tools to the new API.',
      ],
    ),
    entry(
      'adobe',
      'Adobe',
      'Software Engineering Intern, Document Cloud',
      'San Jose, CA',
      'May 2020 - Aug 2020',
      [
        'Added keyboard navigation and screen reader support to a React document viewer used by three product teams.',
        'Created automated accessibility checks for 24 shared components and added them to the continuous integration pipeline.',
      ],
    ),
  ),
  projects(
    entry('trace', 'TraceLens', 'Python, PyTorch, FastAPI, Postgres', '', '2025 - Present', [
      'Trained a compact classifier on 42,000 labeled stack traces to group related errors. It matched 89% of duplicate incidents on a held-out test set.',
      'Shipped a command-line tool and a GitHub Action that posts the closest matching issue on new bug reports.',
    ]),
    entry('queue', 'QueueBench', 'Go, Redis, Docker', '', '2024', [
      'Built an open-source load tester for message queues that measures throughput and tail latency under simulated consumer failures.',
    ]),
  ),
  education(
    entry(
      'washington',
      'University of Washington',
      'B.S. in Computer Science',
      'Seattle, WA',
      'Jun 2021',
    ),
  ),
  skills('Jake’s', [
    'Go, Python, TypeScript, Java, SQL, C++',
    'PyTorch, scikit-learn, feature engineering, model evaluation, embeddings',
    'React, Node.js, FastAPI, gRPC, Spring Boot',
    'PostgreSQL, Redis, Kafka, AWS, Kubernetes, Docker, GitHub Actions, Linux',
  ]),
])

const data = example('Versatile', 'Arjun Patel', 'Data Science Intern', '312-555-0138', [
  education(
    entry(
      'uiuc',
      'University of Illinois Urbana-Champaign',
      'B.S. in Statistics & Computer Science, GPA 3.87/4.00',
      'Champaign, IL',
      'Expected May 2027',
      [
        'Coursework in statistical learning, database systems, algorithms and experimental design.',
        'Received the department’s undergraduate research award for a study of late-night transit access.',
      ],
    ),
  ),
  work(
    entry(
      'united',
      'United Airlines',
      'Data Science Intern, Network Planning',
      'Chicago, IL',
      'May 2026 - Aug 2026',
      [
        'Joined 8.6 million flight and weather records in SQL to identify when tight connections were most likely to cause missed flights at three major hubs.',
        'Improved recall for missed connections by 14 percentage points at a fixed false positive rate.',
        'Built a dashboard for 12 network planners to compare schedules by airport and departure time.',
      ],
    ),
    entry(
      'lab',
      'Illinois Data Science Institute',
      'Undergraduate Research Assistant',
      'Champaign, IL',
      'Sep 2025 - Present',
      [
        'Mapped bus access for 1,300 census blocks using GTFS schedules and OpenStreetMap.',
        'Presented transit staff with a model of shift workers’ travel times under a new evening route.',
        'Published reproducible Python notebooks and validation tests for four semesters of passenger count data.',
      ],
    ),
    entry(
      'abbott',
      'Abbott',
      'Business Analytics Intern, Supply Chain',
      'Abbott Park, IL',
      'Jun 2025 - Aug 2025',
      [
        'Automated inventory reconciliation for 18 warehouses, reducing the time analysts spent preparing the weekly shortage report from four hours to 25 minutes.',
        'Worked with procurement leads to trace 31 recurring stock discrepancies to inconsistent unit conversions.',
      ],
    ),
  ),
  projects(
    entry('civic', 'Civic Signal', 'Python, DuckDB, GeoPandas, Streamlit', '', 'Fall 2026', [
      'Analyzed 2.1 million Chicago service requests to compare neighborhood response times after adjusting for request type and seasonality.',
      'Deployed an interactive map that lets residents compare median wait times for 24 city services.',
    ]),
    entry('court', 'Fourth Quarter', 'R, XGBoost, ggplot2', '', 'Spring 2026', [
      'Simulated 10,000 late-game possessions to compare fouling strategies in college basketball.',
    ]),
  ),
  leadership(
    entry('data-club', 'Data Science Club', 'Workshop Lead', 'Champaign, IL', 'Aug 2025 - Present', [
      'Led eight SQL and statistical modeling workshops for 90 students and matched beginners with mentors.',
    ]),
  ),
  skills('Versatile', [
    'Python, SQL, R, Java, Bash',
    'Regression, hypothesis testing, causal inference, time series, Monte Carlo simulation',
    'pandas, NumPy, scikit-learn, XGBoost, GeoPandas, DuckDB, PostgreSQL',
    'Git, Tableau, Power BI, Jupyter, Streamlit, AWS',
  ]),
])

const business = example('Business', 'Roy Mustang', 'Investment Banking Associate', '212-555-0164', [
  education(
    entry(
      'wharton',
      'University of Pennsylvania – The Wharton School',
      'B.S. in Economics, Concentrations in Finance and Accounting',
      'Philadelphia, PA',
      'May 2021',
      [
        'Graduated magna cum laude with a 3.84/4.00 GPA. Received the Joseph Wharton Scholars research award.',
        'Led the industrials group of the student investment fund and presented three equity recommendations to the investment committee.',
      ],
    ),
  ),
  work(
    entry(
      'morgan',
      'Morgan Stanley',
      'Investment Banking Associate, Industrials',
      'New York, NY',
      'Jul 2025 - Present',
      [
        'Managed the sale process for a $740M specialty chemicals manufacturer, coordinating diligence requests from 14 bidders and preparing management for six buyer meetings.',
        'Built a leveraged buyout model to compare sponsor bids under alternative debt structures, working capital assumptions and exit multiples.',
        'Reviewed operating models prepared by two analysts and presented the valuation range to the client’s CFO ahead of final negotiations.',
      ],
    ),
    entry(
      'ms-analyst',
      'Morgan Stanley',
      'Investment Banking Analyst, Industrials',
      'New York, NY',
      'Jul 2023 - Jun 2025',
      [
        'Modeled the acquisition of a $1.2B packaging company, including purchase accounting, financing scenarios and the effect on earnings per share.',
        'Analyzed 48 precedent transactions and 16 public peers to establish a valuation range for a family-owned distribution business.',
        'Prepared lender materials for a $350M refinancing and tracked commitments through closing.',
      ],
    ),
    entry('bain', 'Bain & Company', 'Associate Consultant', 'Boston, MA', 'Sep 2021 - Jun 2023', [
      'Led customer research for a private equity client evaluating a specialty distributor. Interviewed 32 buyers and identified two segments with limited pricing power.',
      'Rebuilt the target’s market forecast using shipment data from seven regions, reducing the estimated addressable market by 18%.',
      'Designed a branch consolidation plan for a national supplier that identified $8.6M in annual savings while maintaining next-day service for 96% of customers.',
    ]),
    entry(
      'gs',
      'Goldman Sachs',
      'Investment Banking Summer Analyst, Global Industrials',
      'New York, NY',
      'Jun 2020 - Aug 2020',
      [
        'Prepared trading comparables and a discounted cash flow analysis for a building products company considering a sale.',
        'Reconciled segment disclosures across 12 public filings to compare margins and capital spending with industry peers.',
      ],
    ),
  ),
  leadership(
    entry(
      'youth-running',
      'Queens Youth Running Club',
      'Volunteer Treasurer',
      'Queens, NY',
      'Jan 2024 - Present',
      [
        'Manage a $95,000 annual budget for six youth running programs and report spending to the board each quarter.',
        'Secured three local sponsors to cover race fees and running shoes for 80 middle school students.',
      ],
    ),
  ),
  skills('Business', [
    'Excel, PowerPoint, Capital IQ, Bloomberg, FactSet, PitchBook',
    'DCF and LBO modeling, merger analysis, valuation, commercial due diligence',
    'English (native), Spanish (professional working proficiency)',
    'FINRA Series 79 and Series 63',
    'Distance running, jazz piano, architectural photography',
  ]),
])

const elegant = example('Elegant', 'Nadia Brooks', 'Corporate Strategy Manager', '312-555-0119', [
  education(
    entry(
      'kellogg',
      'Northwestern University, Kellogg School of Management',
      'Master of Business Administration, Strategy and Finance',
      'Evanston, IL',
      'Jun 2022',
      [
        'Co-chaired the Healthcare Club and led a consulting practicum with a community hospital network.',
      ],
    ),
    entry(
      'umich',
      'University of Michigan',
      'B.B.A., Finance and Business Analytics, with High Distinction',
      'Ann Arbor, MI',
      'May 2016',
    ),
  ),
  work(
    entry('abbvie', 'AbbVie', 'Manager, Corporate Strategy', 'North Chicago, IL', 'Jul 2024 - Present', [
      'Led the annual portfolio review for three specialty care franchises, comparing 17 investment proposals against clinical milestones, funding needs and commercial risk.',
      'Built a five-year demand forecast with finance and market access teams that guided the allocation of a $42M launch budget across six markets.',
      'Negotiated a pilot with two health systems to simplify patient enrollment, reducing the median time from referral to treatment by nine days.',
      'Presented the investment case for a diagnostics partnership to the executive committee and secured funding for a 12-month trial.',
    ]),
    entry(
      'bcg',
      'Boston Consulting Group',
      'Consultant, Health Care',
      'Chicago, IL',
      'Sep 2022 - Jun 2024',
      [
        'Advised a regional health system on where to open outpatient clinics. Used referral patterns and travel times to identify five underserved neighborhoods.',
        'Piloted new staffing schedules at 28 clinics, cutting overtime costs by 13% without reducing appointment availability.',
        'Interviewed 45 physicians and procurement leads to assess adoption barriers for a medical device company entering the U.S. market.',
      ],
    ),
    entry(
      'baxter',
      'Baxter International',
      'Senior Financial Analyst, Global Operations',
      'Deerfield, IL',
      'Jul 2018 - Jul 2020',
      [
        'Managed the quarterly forecast for a $180M manufacturing budget and worked with plant managers to explain changes in labor and material costs.',
        'Identified $2.4M in annual freight savings by comparing shipping routes and renegotiating minimum volume commitments with three carriers.',
      ],
    ),
    entry(
      'baxter-rotation',
      'Baxter International',
      'Financial Development Program Analyst',
      'Deerfield, IL',
      'Jul 2016 - Jun 2018',
      [
        'Completed rotations in treasury, commercial finance and manufacturing. Automated monthly reporting for 14 product lines and shortened the close by one day.',
      ],
    ),
  ),
  leadership(
    entry(
      'board',
      'Chicago Community Health Network',
      'Volunteer Finance Committee Member',
      'Chicago, IL',
      'Jan 2023 - Present',
      [
        'Helped two free clinics budget for evening appointments serving 600 additional patients each year.',
      ],
    ),
  ),
  skills('Elegant', [
    'Excel, Power BI, SQL, Tableau, Capital IQ',
    'Market sizing, portfolio strategy, scenario planning, financial forecasting, partnership evaluation',
    'English (native), French (professional proficiency)',
    'Certified Management Accountant (CMA)',
    'Community health, long-distance cycling, chamber music',
  ]),
])

// Preserve exact content matches for unedited v0.5 examples. A single text edit keeps the draft.
const precedingExamples = [standard, product, engineering, data, business, elegant, legacyMaya]

const campus = (
  school: string,
  degree: string,
  city: string,
  graduation: string,
  honors: string,
  courses: string,
  gpa = '',
) =>
  education(
    entry('campus', school, degree, city, graduation, [
      ...(gpa ? ['GPA: ' + gpa] : []),
      'Honors & Awards: ' + honors,
      'Relevant Coursework: ' + courses,
    ]),
  )

const studentPrograms = example(
  'Standard',
  'Zoe Martinez',
  'Technical Program Management Intern',
  '512-555-0124',
  [
    campus(
      'The University of Texas at Austin',
      'B.S. in Informatics, Minor in Business – GPA 3.84/4.00',
      'Austin, TX',
      'Expected May 2027',
      'Presidential Scholars Award, University Honors (five semesters)',
      'Database Management, Systems Analysis, Statistics, Operations Management',
    ),
    work(
      entry(
        'dell',
        'Dell Technologies',
        'Technical Program Management Intern, Client Solutions',
        'Round Rock, TX',
        'May 2026 - Aug 2026',
        [
          'Coordinated a pilot of a laptop diagnostics tool across four support teams. Collected feedback from 62 agents and prioritized the five issues blocking a wider release.',
          'Combined launch schedules for firmware, engineering and support in Jira so team leads could review dependencies in one place.',
          'Built a Power BI dashboard that flagged unresolved defects before each build, cutting the weekly status meeting from 45 minutes to 20.',
          'Wrote a rollout checklist that two additional hardware teams adopted for their fall releases.',
        ],
      ),
      entry(
        'it',
        'UT Austin Information Technology Services',
        'Student Business Analyst',
        'Austin, TX',
        'Sep 2024 - Present',
        [
          'Analyzed 8,400 help desk tickets in SQL and found that a third of repeat requests came from students switching phones.',
          'Tested a new account recovery guide with 24 students. Successful setup without staff assistance rose from 58% to 83%.',
          'Mapped the intake process for campus software requests and helped remove a duplicate approval step.',
        ],
      ),
      entry(
        'heb',
        'H-E-B',
        'Operations Intern, Digital Fulfillment',
        'San Antonio, TX',
        'Jun 2025 - Aug 2025',
        [
          'Compared pickup delays across 12 stores and identified two afternoon periods with more orders than available curbside staff.',
          'Worked with four store leads to test revised shifts, cutting average customer wait time by six minutes.',
        ],
      ),
    ),
    leadership(
      entry(
        'women',
        'Women in Information Technology',
        'Program Chair',
        'Austin, TX',
        'Jan 2025 - Present',
        [
          'Organized ten career workshops with engineers and product managers for 180 students.',
          'Matched 35 first-year students with peer mentors and tracked attendance across two semesters.',
        ],
      ),
      entry(
        'austin',
        'Austin Digital Inclusion Network',
        'Volunteer Instructor',
        'Austin, TX',
        'Oct 2024 - Present',
        [
          'Taught bilingual workshops on email and online job applications at three neighborhood libraries.',
        ],
      ),
    ),
    skills('Standard', [
      'Release planning, dependency tracking, stakeholder interviews, process mapping, Scrum',
      'SQL, Python, Power BI, Excel, Tableau, experiment design',
      'Jira, Confluence, GitHub, Smartsheet, Microsoft Project, Figma',
      'Certified ScrumMaster (CSM), Google Data Analytics Certificate',
    ]),
  ],
)
const studentProduct = example('Simple', 'Jordan Park', 'Product Management Intern', '408-555-0148', [
  campus(
    'University of California, San Diego',
    'B.S. in Cognitive Science, Design and Interaction – GPA 3.79/4.00',
    'San Diego, CA',
    'Expected Jun 2027',
    'Regents Scholarship, Design for Good Challenge winner',
    'Human-Computer Interaction, Product Design, Data Science, Behavioral Economics',
  ),
  work(
    entry(
      'intuit',
      'Intuit',
      'Product Management Intern, QuickBooks',
      'San Diego, CA',
      'Jun 2026 - Sep 2026',
      [
        'Interviewed 19 freelancers and traced incomplete first invoices to a confusing tax setup screen.',
        'Prototyped a shorter setup flow with a designer and tested it with 12 business owners before engineering began.',
        'Partnered with two engineers to launch an experiment for 6,400 accounts. First invoice completion rose from 63% to 71%.',
      ],
    ),
    entry(
      'lab',
      'UC San Diego Design Lab',
      'Undergraduate UX Researcher',
      'San Diego, CA',
      'Sep 2025 - Present',
      [
        'Ran 26 usability sessions with students navigating the campus shuttle app and identified four barriers for screen reader users.',
        'Tested clearer stop labels and departure times, reducing route selection errors by 32% in a follow-up study.',
      ],
    ),
    entry('guild', 'Common Table', 'Product Operations Intern', 'Oakland, CA', 'Jun 2025 - Aug 2025', [
      'Reviewed 950 support tickets and flagged missing order alerts as the top issue for the product team.',
      'Piloted a new merchant checklist with 15 restaurants and reduced setup time from five days to three.',
    ]),
  ),
  projects(
    entry('shelf', 'ShelfShare', 'Co-founder & Product Lead', '', 'Jan 2026 - Present', [
      'Launched a textbook exchange with three campus organizations. Students listed 1,200 books and completed 460 exchanges in two quarters.',
      'Added course filters after five student interviews, increasing the share of listings that received a message by 21%.',
    ]),
    entry('studio', 'Studio Hours', 'Product Designer', '', 'Fall 2025', [
      'Designed a booking tool for the campus makerspace and tested it with 40 members before handing it to the student staff.',
    ]),
  ),
  leadership(
    entry('design', 'Design Co', 'Product Studio Lead', 'San Diego, CA', 'Mar 2025 - Present', [
      'Coached six project teams through user interviews, prototype reviews and demos for local nonprofits.',
    ]),
  ),
  skills('Simple', [
    'Roadmaps, prioritization, pricing, activation, retention, product requirements',
    'Customer interviews, usability testing, surveys, journey mapping, A/B testing',
    'SQL, Python, Amplitude, Mixpanel, Looker Studio, Excel',
    'Figma, FigJam, Jira, Linear, Notion, GitHub',
  ]),
])
const studentEngineering = example('Jake’s', 'Noah Kim', 'Software Engineering Intern', '469-555-0126', [
  campus(
    'The University of Texas at Dallas — GPA 3.91/4.00',
    'B.S. in Computer Science, Minor in Mathematics',
    'Richardson, TX',
    'Expected May 2027',
    'Academic Excellence Scholarship, Dean’s List (five semesters), HackUTD finalist',
    'Data Structures, Algorithms, Operating Systems, Computer Networks, Machine Learning',
  ),
  work(
    entry(
      'cloud',
      'Cloudflare',
      'Software Engineering Intern, Edge Systems',
      'Austin, TX',
      'May 2026 - Aug 2026',
      [
        'Built a Go service that replays sampled traffic against new cache rules before deployment, catching 17 configuration errors during the pilot.',
        'Replaced full log scans with a time index in ClickHouse, cutting median lookup time from 14 seconds to 1.8 seconds across 80 million daily records.',
        'Added a Grafana dashboard and alerts for replay failures so on-call engineers could identify the affected region without digging through logs.',
        'Documented the rollout procedure and trained six engineers to investigate discrepancies between production and replay results.',
        'Wrote 46 integration tests covering stale responses, partial network failures and invalid cache keys.',
      ],
    ),
    entry(
      'utd',
      'UT Dallas Intelligent Systems Lab',
      'Undergraduate Research Assistant',
      'Richardson, TX',
      'Sep 2025 - Present',
      [
        'Trained a PyTorch model to classify road hazards in 18,000 dashcam images and improved recall on night scenes by 11 percentage points.',
        'Converted the model to ONNX and reduced inference time from 93 ms to 38 ms on a Jetson Nano.',
        'Published a reproducible evaluation script that three student teams use to compare models on the same test set.',
      ],
    ),
    entry(
      'store',
      'Texas Instruments',
      'Software Engineering Intern, Manufacturing Systems',
      'Dallas, TX',
      'Jun 2025 - Aug 2025',
      [
        'Built a Python pipeline to validate test results from 23 assembly stations before loading them into PostgreSQL.',
        'Created a React dashboard that helped technicians locate failed components in under two minutes.',
        'Automated the nightly regression suite with GitHub Actions and shortened the release checklist by eight manual steps.',
      ],
    ),
  ),
  projects(
    entry('grid', 'ShardMap', 'Go, Raft, gRPC, Docker', '', 'Fall 2026', [
      'Implemented a distributed key-value store with leader election, log replication and snapshot recovery across five nodes.',
      'Simulated network partitions and verified that committed writes survived 1,000 randomized failure tests.',
    ]),
    entry('tree', 'BranchCheck', 'TypeScript, Node.js, GitHub API', '', 'Spring 2026', [
      'Released a GitHub app that flags breaking changes in pull requests. Eleven open-source projects use it to check API compatibility.',
      'Added inline examples of how to migrate affected calls, cutting follow-up questions from maintainers by 30%.',
    ]),
    entry('access', 'ClearRoute', 'Python, FastAPI, PostGIS, React', '', 'Fall 2025', [
      'Mapped accessible campus routes using sidewalk grades and elevator outages. Won a finalist spot at HackUTD.',
    ]),
  ),
  leadership(
    entry(
      'acm',
      'Association for Computing Machinery',
      'Engineering Mentor',
      'Richardson, TX',
      'Aug 2025 - Present',
      [
        'Reviewed code for four student teams and led weekly debugging sessions for 35 first-year developers.',
      ],
    ),
  ),
  skills('Jake’s', [
    'Go, Python, C++, TypeScript, Java, SQL, Bash',
    'PyTorch, scikit-learn, ONNX, OpenCV, NumPy, pandas',
    'React, Node.js, FastAPI, gRPC, Spring Boot',
    'AWS, Docker, Kubernetes, PostgreSQL, Redis, ClickHouse, Git, Linux, Grafana',
  ]),
])
const studentFinance = example(
  'Business',
  'Priya Shah',
  'Investment Banking Summer Analyst',
  '212-555-0183',
  [
    campus(
      'New York University – Stern School of Business',
      'B.S. in Business, Concentrations in Finance and Accounting',
      'New York, NY',
      'Expected May 2027',
      'Stern Honors Program, Dean’s List (all semesters), Women in Finance Scholarship',
      'Corporate Finance, Financial Statement Analysis, Mergers and Acquisitions, Econometrics',
      '3.89/4.00',
    ),
    work(
      entry(
        'bank',
        'Bank of America',
        'Investment Banking Summer Analyst, Consumer & Retail',
        'New York, NY',
        'Jun 2026 - Aug 2026',
        [
          'Updated a three-statement model for a specialty retailer with $620M in sales and tested how store closures would affect cash flow and debt capacity.',
          'Reviewed 35 public filings to compare lease obligations and operating margins across 12 peers for a sell-side pitch.',
          'Prepared a buyer list with 24 strategic and financial sponsors, highlighting prior transactions and geographic overlap.',
          'Built a sensitivity table showing the effect of lower same-store sales on valuation and presented the downside case to the deal team.',
        ],
      ),
      entry(
        'fund',
        'Hudson Street Capital',
        'Private Equity Intern',
        'New York, NY',
        'Jan 2026 - May 2026',
        [
          'Screened 85 founder-owned service companies against the fund’s acquisition criteria and prepared investment briefs on six targets.',
          'Reconciled monthly customer invoices with reported revenue for a facilities services provider, identifying $310K in nonrecurring fees.',
          'Interviewed eight regional operators to assess technician availability and labor costs in three markets.',
        ],
      ),
      entry(
        'finance',
        'American Express',
        'Finance Intern, Merchant Services',
        'New York, NY',
        'Jun 2025 - Aug 2025',
        [
          'Built a monthly revenue forecast for a merchant portfolio and explained the variance between budgeted and actual transaction volume.',
          'Automated six Excel reports with Power Query, saving the finance team five hours per month.',
        ],
      ),
    ),
    leadership(
      entry(
        'sternfund',
        'Stern Investment Analysis Group',
        'Sector Lead, Consumer',
        'New York, NY',
        'Sep 2024 - Present',
        [
          'Led five analysts through a discounted cash flow valuation of a footwear company and pitched the investment to a student fund managing $180K.',
          'Taught eight workshops on accounting, valuation and Excel modeling for 45 new analysts.',
        ],
      ),
      entry(
        'tax',
        'Volunteer Income Tax Assistance',
        'Volunteer Tax Preparer',
        'Brooklyn, NY',
        'Jan 2025 - Apr 2026',
        [
          'Prepared 42 federal and state tax returns for qualifying New York households across two filing seasons.',
        ],
      ),
    ),
    skills('Business', [
      'Excel, PowerPoint, Bloomberg, Capital IQ, FactSet, PitchBook, SQL',
      'Financial modeling, comparable company analysis, DCF valuation, due diligence',
      'English (native), Gujarati (fluent), Spanish (conversational)',
      'Securities Industry Essentials (SIE), Bloomberg Market Concepts',
      'Street photography, classical dance, distance swimming, New York Liberty basketball',
    ]),
  ],
)
const studentStrategy = example(
  'Elegant',
  'Camille Laurent',
  'Strategy Consulting Intern',
  '312-555-0197',
  [
    campus(
      'Northwestern University',
      'B.A. in Economics and Statistics, Certificate in Managerial Analytics',
      'Evanston, IL',
      'Expected Jun 2027',
      'Evanston Scholars Award, Dean’s List (six quarters), Midwest Case Challenge winner',
      'Competitive Strategy, Econometrics, Decision Analysis, Corporate Finance',
      '3.88/4.00',
    ),
    work(
      entry(
        'bcg',
        'Boston Consulting Group',
        'Summer Associate, Consumer Practice',
        'Chicago, IL',
        'Jun 2026 - Aug 2026',
        [
          'Analyzed 1.2 million transactions for a regional grocer and found that stores near college campuses lost repeat shoppers after the first month of term.',
          'Interviewed 16 store managers to test explanations for the decline and proposed a smaller pack size for the five most common student purchases.',
          'Modeled the cost of a new assortment across 32 locations. The client approved a pilot at six stores for the fall semester.',
        ],
      ),
      entry(
        'kellogg',
        'Kellogg School of Management',
        'Research Assistant, Market Strategy',
        'Evanston, IL',
        'Jan 2025 - Present',
        [
          'Built a panel of monthly prices for 340 products across four retail chains to study how private labels affect brand loyalty.',
          'Corrected inconsistent product identifiers in Python, increasing the share of purchases matched across stores from 76% to 94%.',
          'Prepared weekly research notes for two faculty members and documented the matching rules for the next cohort.',
        ],
      ),
      entry(
        'walgreens',
        'Walgreens',
        'Corporate Strategy Intern',
        'Deerfield, IL',
        'Jun 2025 - Aug 2025',
        [
          'Compared appointment capacity, wait times and staffing costs across 47 pharmacies to evaluate expanded weekend service.',
          'Identified 12 locations where shifting one weekday hour to Saturday could serve 320 additional patients per month.',
          'Presented the staffing proposal to three district managers and built a scorecard to track visits, wait times and labor costs during the pilot.',
        ],
      ),
    ),
    leadership(
      entry(
        'bridge',
        'Northwestern Student Consulting Group',
        'Engagement Manager',
        'Evanston, IL',
        'Sep 2024 - Present',
        [
          'Led five students on a pro bono engagement for a food pantry and mapped the travel time of 1,400 households to its distribution sites.',
          'Recommended an evening pickup window that reached 85 additional families during the first month.',
        ],
      ),
      entry(
        'debate',
        'Northwestern Debate Society',
        'Tournament Director',
        'Evanston, IL',
        'Mar 2025 - Mar 2026',
        [
          'Secured $9,000 in sponsorships and managed travel grants for 28 students from public high schools.',
          'Recruited 42 volunteer judges and introduced a new scheduling system that reduced delays between rounds by 25 minutes.',
        ],
      ),
    ),
    skills('Elegant', [
      'Excel, PowerPoint, Tableau, Python, SQL, Stata',
      'Market sizing, customer segmentation, competitor research, pricing, scenario analysis',
      'English (native), French (fluent), Italian (conversational)',
      'Microsoft Office Specialist, Excel Associate',
      'Debate, rowing on Lake Michigan, baking sourdough, French cinema',
    ]),
  ],
)
const studentModern = example('Modern', 'Leah Nguyen', 'Business Analytics Intern', '210-555-0183', [
  campus(
    'The University of Texas at San Antonio',
    'Bachelor of Science in Economics, Minor in Business Analytics',
    'San Antonio, TX',
    'Expected May 2027',
    'Distinguished Presidential Scholarship, Honors College, Dean’s List (four semesters)',
    'Econometrics, Business Statistics, Operations Research, Financial Accounting, Calculus II',
    '3.86/4.00',
  ),
  work(
    entry(
      'jpm',
      'JPMorgan Chase & Co.',
      'Summer Analyst, Global Finance & Business Management',
      'Plano, TX',
      'Jun 2026 - Aug 2026',
      [
        'Built a Tableau report for 18 cost centers that replaced four spreadsheets and saved the planning team nine hours during each monthly close.',
        'Matched contractor invoices with purchase orders in SQL and flagged $84,000 in expenses assigned to the wrong business unit.',
        'Prepared quarterly headcount and expense summaries for three directors and documented the assumptions behind each forecast.',
      ],
    ),
    entry(
      'tamu',
      'UTSA Institute for Economic Development',
      'Research Assistant, Small Business Development',
      'San Antonio, TX',
      'Sep 2025 - Present',
      [
        'Combined survey responses from 740 local businesses with county employment data to study hiring constraints in South Texas.',
        'Built a regional hiring dashboard used by counselors at six small business development centers.',
        'Presented findings on training costs and employee turnover to a roundtable of 22 business owners.',
      ],
    ),
    entry(
      'usaa',
      'USAA',
      'Operations Analytics Intern, Member Services',
      'San Antonio, TX',
      'May 2025 - Aug 2025',
      [
        'Analyzed call transfers across 11 service queues and found that an outdated menu directed 14% of billing calls to the wrong team.',
        'Compared revised prompts in a two-week test and measured a 19% drop in repeat transfers.',
        'Created a weekly staffing report that supervisors used to schedule breaks around peak contact hours.',
      ],
    ),
  ),
  leadership(
    entry(
      'sg',
      'Student Government Association',
      'Finance Committee Chair',
      'San Antonio, TX',
      'Apr 2025 - Present',
      [
        'Reviewed 73 funding requests and helped allocate $125,000 in student activity fees to campus organizations.',
        'Introduced a budget template that reduced incomplete applications by 36% in the next funding cycle.',
      ],
    ),
    entry(
      'econ',
      'Economics Club',
      'Case Competition Captain',
      'San Antonio, TX',
      'Sep 2024 - May 2025',
      [
        'Led a four-person team that placed second in a statewide case competition on regional housing costs.',
        'Presented a rental assistance proposal to judges using a five-year forecast of local housing demand.',
      ],
    ),
  ),
  skills('Modern', [
    'Excel, Power Query, SQL, Tableau, Python, R, Power BI, Microsoft Office',
    'Budgeting, variance analysis, demand forecasting, process improvement, market research',
    'English and Vietnamese (fluent), Spanish (conversational)',
    'Urban economics, volleyball, community gardening, Texas state parks',
  ]),
])
const studentGeneral = example(
  'All-Rounder',
  'Lila Morgan',
  'Technology & Business Co-op',
  '617-555-0122',
  [
    campus(
      'Northeastern University',
      'B.S. in Computer Science and Business Administration, Financial Technology',
      'Boston, MA',
      'Expected May 2028',
      'Honors Program, Dean’s List (four terms), FinTech Challenge first place',
      'Object-Oriented Design, Database Systems, Investments, Probability, Financial Management',
      '3.81/4.00',
    ),
    work(
      entry(
        'fidelity',
        'Fidelity Investments',
        'Software Engineering Co-op, Workplace Investing',
        'Boston, MA',
        'Jan 2026 - Jun 2026',
        [
          'Built a Python service to reconcile retirement plan contributions across three internal systems, reducing manual reviews by 41%.',
          'Added a React dashboard that showed support specialists why a deposit failed and which fields needed correction.',
          'Tested the dashboard with 14 specialists and adjusted the filters to reduce average lookup time from four minutes to 50 seconds.',
        ],
      ),
      entry(
        'sports',
        'Boston Harbor Rowing',
        'Data Analyst, University Practicum',
        'Boston, MA',
        'Sep 2025 - Dec 2025',
        [
          'Combined attendance and boat usage records for 600 members to identify sessions with long waitlists and unused equipment.',
          'Simulated alternative schedules and helped coaches add 28 weekly seats without purchasing another boat.',
        ],
      ),
      entry(
        'ta',
        'Khoury College of Computer Sciences',
        'Teaching Assistant, Fundamentals of Computer Science',
        'Boston, MA',
        'Sep 2026 - Present',
        [
          'Run twice-weekly programming labs and hold office hours for 55 students learning recursion and software testing.',
          'Wrote 38 automated checks that return targeted feedback on common errors before students submit assignments.',
        ],
      ),
    ),
    projects(
      entry('round', 'RoundUp Ledger', 'Python, React, PostgreSQL, AWS', '', 'Fall 2026', [
        'Built a cash flow planner for student clubs that projects the effect of dues, travel and event costs on their semester budgets.',
        'Piloted the tool with 14 treasurers who tracked $92,000 in purchases during the fall term.',
      ]),
      entry('sub', 'FareShare', 'TypeScript, Next.js, Mapbox', '', 'Spring 2026', [
        'Designed a tool that compares commuter pass options against actual trip histories and estimates the break-even date for each rider.',
      ]),
    ),
    leadership(
      entry(
        'nu',
        'Northeastern FinTech Club',
        'Director of Partnerships',
        'Boston, MA',
        'Sep 2025 - Present',
        [
          'Recruited six local companies for a student showcase and secured $7,500 to cover prizes and travel grants.',
        ],
      ),
    ),
    skills('All-Rounder', [
      'Python, Java, JavaScript, TypeScript, SQL, R',
      'React, Next.js, FastAPI, pandas, scikit-learn',
      'PostgreSQL, MySQL, Redis, DynamoDB',
      'Git, Docker, AWS, GitHub Actions, Tableau, Figma',
      'Financial modeling, forecasting, customer interviews, product analytics, Excel',
    ]),
  ],
)
const professionalModern = example(
  'Modern',
  'Marcus Reed',
  'Business Operations Manager',
  '404-555-0141',
  [
    work(
      entry(
        'delta',
        'Delta Air Lines',
        'Manager, Business Operations & Planning',
        'Atlanta, GA',
        'Apr 2023 - Present',
        [
          'Manage the annual staffing plan for 32 airport service teams and present monthly budget and service trends to regional directors.',
          'Used arrival patterns and hourly staffing data to move 140 shifts to peak periods, reducing average baggage claim wait time by nine minutes.',
          'Negotiated changes to an equipment maintenance agreement that lowered annual costs by $1.1M while keeping weekend coverage at all sites.',
          'Introduced a weekly labor forecast that reduced overtime by 16% during the summer travel season.',
        ],
      ),
      entry(
        'depot',
        'The Home Depot',
        'Senior Analyst, Supply Chain Finance',
        'Atlanta, GA',
        'Jul 2020 - Mar 2023',
        [
          'Forecasted $240M in annual transportation costs across 11 distribution centers and explained fuel and volume variances to finance leadership.',
          'Rebuilt a freight cost model using shipment weights and lane histories, improving forecast accuracy from 86% to 95%.',
          'Partnered with procurement to evaluate carrier bids for 60 routes and identified $2.6M in annual savings.',
          'Designed a weekly Power BI report that replaced eight manual workbooks and saved site managers 14 hours each month.',
        ],
      ),
      entry('ups', 'UPS', 'Business Analyst, Network Planning', 'Atlanta, GA', 'Aug 2017 - Jun 2020', [
        'Analyzed sort times for 24 facilities and traced recurring delays to conflicting dispatch windows at four transfer points.',
        'Piloted staggered dispatch schedules at two hubs, increasing the share of on-time transfers by eight percentage points.',
        'Developed SQL checks that caught duplicate shipment records before weekly volume reports reached regional managers.',
      ]),
    ),
    leadership(
      entry(
        'food',
        'Atlanta Community Food Cooperative',
        'Advisory Board Member',
        'Atlanta, GA',
        'Mar 2022 - Present',
        [
          'Helped five partner pantries consolidate purchases and reduce delivery costs by $18,000 a year.',
          'Developed a monthly inventory tracker for 12 volunteers to identify shortages before distribution days.',
        ],
      ),
      entry(
        'mentor',
        'Georgia Tech Alumni Network',
        'Career Mentor',
        'Atlanta, GA',
        'Jan 2019 - Present',
        [
          'Mentor six first-generation students each year on internship applications, analytics interviews and career planning.',
        ],
      ),
    ),
    education(
      entry(
        'tech',
        'Georgia Institute of Technology',
        'B.S. in Industrial Engineering, Minor in Economics',
        'Atlanta, GA',
        'May 2017',
        ['Honors & Awards: Graduated with High Honors, President’s Undergraduate Research Award'],
      ),
    ),
    skills('Modern', [
      'SQL, Python, Tableau, Power BI, Excel, Power Query, SAP, Snowflake',
      'Financial planning, operating budgets, network optimization, contract negotiation, forecasting',
      'English (native), Spanish (professional proficiency)',
      'Atlanta United, youth soccer coaching, Georgia history, woodworking',
    ]),
  ],
)
const professionalData = example('Versatile', 'Lucas Rivera', 'Senior Data Analyst', '303-555-0165', [
  work(
    entry(
      'strava',
      'Strava',
      'Senior Data Analyst, Subscription Growth',
      'Denver, CO',
      'Mar 2023 - Present',
      [
        'Built the retention model used to plan renewal campaigns for 2.3 million subscribers across nine countries.',
        'Designed a randomized trial of annual plan reminders that raised renewals by 4.6% without increasing support requests.',
        'Identified a duplicate event in the subscription pipeline that overstated mobile signups by 8% and corrected 18 months of dashboard history.',
        'Mentor three analysts and lead reviews of experiment design and statistical assumptions before launches.',
      ],
    ),
    entry('dash', 'DoorDash', 'Data Analyst, Logistics', 'San Francisco, CA', 'Aug 2020 - Feb 2023', [
      'Analyzed 14 million delivery records to identify pickup delays tied to restaurant preparation time and driver assignment.',
      'Tested a revised dispatch rule in six markets and measured an 11% drop in driver wait time.',
      'Created a shared set of dbt models for delivery metrics that replaced 22 separate SQL reports.',
    ]),
    entry(
      'rei',
      'REI',
      'Business Intelligence Analyst, Merchandising',
      'Kent, WA',
      'Jul 2018 - Jul 2020',
      [
        'Built demand forecasts for 4,800 seasonal items and helped buyers reduce end-of-season markdowns by $1.4M.',
        'Automated stock alerts for 55 stores so category managers could transfer inventory before weekend demand peaked.',
        'Reconciled store and online returns in SQL to give finance a consistent weekly view of product margins.',
      ],
    ),
  ),
  skills('Versatile', [
    'SQL, Python, R, Bash, JavaScript',
    'Experiment design, causal inference, time series, survival analysis, Bayesian modeling',
    'pandas, scikit-learn, NumPy, BigQuery, Snowflake, dbt, DuckDB',
    'Airflow, Git, Jupyter, Tableau, Looker, Streamlit, Docker',
  ]),
  projects(
    entry('trail', 'Trail Counts', 'Python, GeoPandas, DuckDB, Streamlit', '', '2024 - Present', [
      'Published an interactive trail use map that three park districts use to schedule repairs and plan volunteer shifts.',
      'Validated automated counts against 120 hours of manual observations and documented seasonal sources of error.',
    ]),
    entry('repro', 'Experiment Notebook', 'R, Quarto, GitHub Actions', '', '2023', [
      'Published worked examples of how incomplete data can bias subscription experiments. The notebooks have been used in 14 analytics workshops.',
    ]),
  ),
  leadership(
    entry(
      'datakind',
      'Denver Data Collaborative',
      'Volunteer Analytics Lead',
      'Denver, CO',
      'Jan 2022 - Present',
      [
        'Led a team of six analysts who built a public dashboard showing bus stop access for 83 neighborhoods.',
        'Trained city staff to refresh the map each quarter using public schedule and ridership data.',
      ],
    ),
  ),
  education(
    entry(
      'colo',
      'University of Colorado Boulder',
      'B.A. in Applied Mathematics, Minor in Geography',
      'Boulder, CO',
      'May 2018',
    ),
  ),
])
const professionalGeneral = example(
  'All-Rounder',
  'Samir Gupta',
  'Technology Operations Lead',
  '617-555-0185',
  [
    work(
      entry(
        'toast',
        'Toast',
        'Technology Operations Lead, Merchant Payments',
        'Boston, MA',
        'Feb 2023 - Present',
        [
          'Lead seven engineers and operations analysts responsible for resolving payment discrepancies across 24,000 restaurant locations.',
          'Replaced a manual exception queue with a rules engine that routes missing deposits to the right specialist and cuts resolution time from 19 hours to six.',
          'Redesigned the merchant payout report with input from 28 restaurant owners, reducing payout questions by 27%.',
          'Directed the rollout of a new settlement service to four markets and kept every merchant on its scheduled payment cycle.',
        ],
      ),
      entry(
        'wayfair',
        'Wayfair',
        'Senior Business Systems Analyst, Logistics',
        'Boston, MA',
        'Sep 2020 - Jan 2023',
        [
          'Translated carrier rate agreements into automated invoice checks that recovered $2.2M in overcharges during the first year.',
          'Created a self-service freight dashboard that let 120 operations managers compare costs by carrier, warehouse and route.',
          'Led user testing at three distribution centers and trained 36 supervisors on the updated claims process.',
        ],
      ),
      entry(
        'liberty',
        'Liberty Mutual Insurance',
        'Software Engineer, Claims Technology',
        'Boston, MA',
        'Jul 2017 - Aug 2020',
        [
          'Developed Java APIs for document intake that processed 80,000 monthly claims and reduced duplicate uploads by 34%.',
          'Automated regression testing for 40 policy scenarios, shortening the release cycle from three weeks to ten days.',
          'Joined weekly calls with claims adjusters and fixed a routing issue that caused 1,100 extra reviews each month.',
        ],
      ),
    ),
    projects(
      entry('ledger', 'Market Ledger', 'Python, FastAPI, React, PostgreSQL', '', '2022 - Present', [
        'Built a free inventory and sales tracker for neighborhood markets. More than 75 vendors use it to reconcile cash and card payments.',
        'Trained 12 volunteer organizers to run the service and published setup instructions in English and Spanish.',
      ]),
    ),
    leadership(
      entry(
        'society',
        'Boston Technology Mentors',
        'Volunteer Program Director',
        'Boston, MA',
        'Jan 2021 - Present',
        [
          'Raised $32,000 from local sponsors to fund laptops and transportation for students in the summer program.',
          'Matched 46 community college students with local mentors and organized a paid summer placement program with eight employers.',
        ],
      ),
    ),
    education(
      entry(
        'bu',
        'Boston University',
        'B.S. in Computer Science, Minor in Business Administration',
        'Boston, MA',
        'May 2017',
      ),
    ),
    skills('All-Rounder', [
      'Python, Java, TypeScript, SQL, Bash',
      'React, Spring Boot, FastAPI, pandas, Apache Kafka',
      'PostgreSQL, MySQL, Snowflake, Redis',
      'Docker, AWS, GitHub Actions, Datadog, Tableau, Jira',
      'Process design, vendor management, payment operations, budgeting, financial reconciliation',
    ]),
  ],
)
// The examples are fictional. Keep their links generic and never copy header data from an upload.
function persona(stage: CareerStage, t: Template, source: Resume) {
  const d = structuredClone(source)
  d.stage = stage
  d.style = { ...defaults[t] }
  const tech = ['Jake’s', 'Versatile', 'All-Rounder'].includes(t)
  if (tech) d.person.contacts.splice(3, 0, { label: 'GitHub', url: 'https://github.com/' })
  const job = d.sections.find((s) => s.id === 'experience')!
  const school = d.sections.find((s) => s.id === 'education')!
  if (['Modern', 'All-Rounder', 'Jake’s'].includes(t)) job.title = 'Experience'
  const club = d.sections.find((s) => s.id === 'leadership')
  if (club && (t === 'Modern' || t === 'Jake’s')) club.title = 'Leadership & Extracurricular Activities'
  if (t === 'Simple' && stage === 'professional') {
    d.person.contacts[0].label = '415-555-0161'
    d.person.contacts[2].label = 'maya.chen@example.com'
    job.items[0].bullets[1] =
      'Tested a shorter upgrade flow for small teams and increased paid conversions by 18%.'
    job.items[1].bullets[1] =
      'Analyzed 2,800 failed payments and prioritized three checkout fixes with engineering and design.'
    job.items[2].bullets.push(
      'Tested a shared workspace checklist that improved first-week retention by 9% for new teams.',
    )
    if (club) {
      club.kind = 'entries'
      Object.assign(club.items[0], { location: 'San Francisco, CA', dates: 'Jan 2023 - Present' })
      Object.assign(club.items[1], { location: 'Berkeley, CA', dates: 'Sep 2021 - May 2023' })
    }
    d.sections = [job, d.sections[2], club!, school, d.sections[4]]
  }
  if (t === 'Jake’s' && stage === 'professional') {
    school.items[0].bullets = [
      'Honors & Awards: Dean’s List, Allen School Undergraduate Research Award',
      'Relevant Coursework: Distributed Systems, Computer Architecture, Machine Learning, Databases',
    ]
    d.sections.splice(
      2,
      0,
      leadership(
        entry(
          'mentoring',
          'Bay Area Code Collective',
          'Volunteer Engineering Lead',
          'Oakland, CA',
          'Sep 2022 - Present',
          [
            'Mentor 18 community college students each year through open-source projects and design reviews.',
            'Built a shared development environment that reduced first-day setup time from two hours to 15 minutes.',
          ],
        ),
      ),
    )
  }
  if (t === 'Versatile' && stage === 'student') {
    d.title = 'Data Analytics Intern'
    job.items[0].role = 'Data Analytics Intern, Network Planning'
    job.items[1].title = 'Illinois Transportation Research Lab'
    club!.items[0].title = 'Data Analytics Club'
    school.items[0].bullets = [
      'Relevant Coursework: Statistical Learning, Databases, Algorithms, Experimental Design',
    ]
    d.sections = [school, d.sections[4], job, club!, d.sections[2]]
  }

  if (t === 'All-Rounder' && stage === 'student') job.items.unshift(job.items.pop()!)
  return ordered(d, true)
}
const priorStageExamples: Record<CareerStage, Record<Exclude<Template, 'Custom'>, Resume>> = {
  student: {
    Standard: persona('student', 'Standard', studentPrograms),
    Simple: persona('student', 'Simple', studentProduct),
    'Jake’s': persona('student', 'Jake’s', studentEngineering),
    Versatile: persona('student', 'Versatile', data),
    Business: persona('student', 'Business', studentFinance),
    Elegant: persona('student', 'Elegant', studentStrategy),
    Modern: persona('student', 'Modern', studentModern),
    'All-Rounder': persona('student', 'All-Rounder', studentGeneral),
  },
  professional: {
    Standard: persona('professional', 'Standard', standard),
    Simple: persona('professional', 'Simple', product),
    'Jake’s': persona('professional', 'Jake’s', engineering),
    Versatile: persona('professional', 'Versatile', professionalData),
    Business: persona('professional', 'Business', business),
    Elegant: persona('professional', 'Elegant', elegant),
    Modern: persona('professional', 'Modern', professionalModern),
    'All-Rounder': persona('professional', 'All-Rounder', professionalGeneral),
  },
}
// Editorial order belongs to each sample. Never sort a person's own achievements.
const priority: Record<string, Record<string, number[]>> = {
  'Zoe Martinez': { dell: [2, 0, 1, 3], it: [1, 0, 2], heb: [1, 0], women: [1, 0] },
  'Jordan Park': { intuit: [2, 0, 1], lab: [1, 0], guild: [1, 0] },
  'Noah Kim': { cloud: [1, 0, 4, 2, 3], store: [2, 0, 1] },
  'Arjun Patel': { united: [1, 0, 2], civic: [1, 0] },
  'Priya Shah': { bank: [0, 3, 1, 2], fund: [1, 0, 2], finance: [1, 0] },
  'Camille Laurent': { bcg: [2, 0, 1], kellogg: [1, 0, 2], walgreens: [1, 0, 2], bridge: [1, 0] },
  'Leah Nguyen': { jpm: [1, 0, 2], tamu: [1, 0, 2], usaa: [1, 0, 2], sg: [1, 0] },
  'Lila Morgan': { ta: [1, 0], fidelity: [0, 2, 1], sports: [1, 0], round: [1, 0] },
  'Ethan Williams': { microsoft: [0, 3, 1, 4, 2], amazon: [0, 2, 4, 1, 3], capital: [1, 0, 2] },
  'Maya Chen': { stripe: [0, 2, 1], notion: [2, 0, 1] },
  'Sofia Reyes': { adobe: [1, 0], mentoring: [1, 0] },
  'Lucas Rivera': { strava: [1, 2, 0, 3], dash: [1, 0, 2] },
  'Roy Mustang': { 'ms-analyst': [0, 2, 1], bain: [2, 1, 0] },
  'Nadia Brooks': { abbvie: [1, 2, 3, 0], bcg: [1, 0, 2], baxter: [1, 0] },
  'Marcus Reed': { delta: [2, 3, 1, 0], depot: [2, 1, 0, 3], ups: [1, 0, 2] },
  'Samir Gupta': { toast: [1, 2, 0, 3] },
}
const summaries: Record<string, string> = {
  'Ethan Williams':
    'Technical program manager specializing in cloud capacity and logistics. Led infrastructure rollouts at Microsoft and Amazon, from 2,400 production clusters to 38 fulfillment centers.',
  'Nadia Brooks':
    'Healthcare strategist who helps drugmakers decide which treatments to fund and how to reach patients. Guided a $42M launch budget and shortened the wait for treatment by 9 days.',
  'Marcus Reed':
    'Operations leader in aviation and freight. Rescheduled airport teams to match flight arrivals, reducing overtime by 16% and shortening waits at baggage claim by 9 minutes.',
  'Samir Gupta':
    'Payments operations lead and former software engineer. Leads a team supporting 24,000 restaurants at Toast. Previously recovered $2.2M in freight overcharges by automating invoice checks at Wayfair.',
}
function refineExample(prior: Resume): Resume {
  const d = structuredClone(prior)
  const name = d.person.name
  const job = d.sections.find((s) => s.id === 'experience')!
  job.title = experienceTitle(stageOf(d))
  for (const e of job.items) if (e.title === 'Boston Consulting Group') e.title += ' (BCG)'
  const summary = summaries[name]
  if (summary) d.sections.unshift(section('summary', 'Summary', [], 'text', summary))
  for (const item of d.sections.flatMap((s) => s.items)) {
    item.dates = formatDates(item.dates)
    const order = priority[name]?.[item.id]
    if (order) item.bullets = order.map((i) => item.bullets[i])
  }
  const school = d.sections.find((s) => s.id === 'education')!.items[0]
  for (const key of ['title', 'role'] as const) {
    const inline = school[key].match(/\s+[–—] GPA (\d\.\d+\/4\.00)$/)
    if (inline) {
      school[key] = school[key].slice(0, inline.index)
      school.bullets.unshift('GPA: ' + inline[1])
    }
  }
  const sectionItems = (id: string) => d.sections.find((s) => s.id === id)!.items
  const honors = (s: string) => 'Honors & Awards: ' + s
  const courses = (s: string) => 'Relevant Coursework: ' + s
  switch (name) {
    case 'Zoe Martinez':
      sectionItems('leadership')[0].bullets.splice(
        0,
        0,
        'Secured 12 job shadow placements with local engineering teams for students in the mentoring program.',
      )
      job.items[0].bullets.splice(
        1,
        0,
        'Tested the new diagnostics tool with 18 support agents and cut troubleshooting time by 7 minutes per laptop.',
      )

      school.bullets[2] = courses(
        'Systems Analysis, Operations Management, Database Management, Statistics',
      )
      break
    case 'Jordan Park':
      job.items[0].bullets[0] =
        'Raised first-invoice completion from 63% to 71% in a QuickBooks test with 6,400 accounts.'
      job.items[0].bullets.push(
        'Tracked abandoned invoices by setup step and ruled out a rise in tax errors before the wider rollout.',
      )
      school.bullets[2] = courses(
        'Product Design, Human-Computer Interaction, Behavioral Economics, Data Science',
      )
      break
    case 'Noah Kim':
      job.items[0].bullets[0] =
        'Indexed 80 million daily records in ClickHouse, cutting median lookup time from 14 seconds to 1.8 seconds.'
      job.items[0].bullets[4] =
        'Trained 6 engineers to identify mismatches between live traffic and replay results.'
      job.items[2].bullets[0] =
        'Removed 8 manual release steps by automating nightly regression tests in GitHub Actions.'
      school.bullets[1] = honors(
        'Academic Excellence Scholarship, HackUTD finalist, Dean’s List (five semesters)',
      )
      break
    case 'Arjun Patel':
      school.role = school.role.replace(', GPA 3.87/4.00', '')
      school.bullets.unshift(
        'GPA: 3.87/4.00',
        honors('Undergraduate Research Award for a study of late-night transit access'),
      )
      job.items[0].bullets[0] =
        'Improved missed-connection recall by 14 percentage points without raising the false alarm rate.'
      job.items[0].bullets[1] =
        'Joined 8.6 million flight and weather records in SQL to pinpoint risky layovers across 3 hubs.'
      break
    case 'Priya Shah':
      job.items[0].bullets.splice(
        1,
        0,
        'Valued 4 acquisition targets using precedent transactions and presented the 2 strongest fits to the deal team.',
      )

      school.bullets[1] = honors(
        'Women in Finance Scholarship, Stern Honors Program, Dean’s List (all semesters)',
      )
      school.bullets[2] = courses(
        'Mergers and Acquisitions, Financial Statement Analysis, Corporate Finance, Econometrics',
      )
      break
    case 'Camille Laurent':
      job.items[2].bullets.splice(
        1,
        0,
        'Tested the revised hours at 3 pharmacies and measured an 18% increase in Saturday appointments with no increase in weekly staff hours.',
      )
      d.style.gap = 22
      sectionItems('leadership')[0].bullets.push(
        'Compared attendance across 8 pickup windows and helped the pantry shift volunteer coverage to its busiest evenings.',
      )
      job.items[0].bullets.splice(
        1,
        0,
        'Estimated the gross margin for 3 price points and set a break-even sales target for the pilot stores.',
      )
      job.items[1].bullets[2] =
        'Presented weekly pricing trends to the faculty lead, who used the findings to select 4 categories for follow-up research.'

      school.bullets[1] = honors(
        'Midwest Case Challenge winner, Evanston Scholars Award, Dean’s List (six quarters)',
      )
      school.bullets[2] = courses(
        'Competitive Strategy, Decision Analysis, Corporate Finance, Econometrics',
      )
      break
    case 'Leah Nguyen':
      job.items[1].bullets.splice(
        1,
        0,
        'Automated monthly updates in Power Query and cut the refresh time from 90 minutes to 12.',
      )
      d.title = 'Business Operations Intern'
      job.items[0].bullets.push(
        'Mapped the month-end approval process and removed 2 duplicate checks, allowing managers to sign off a day earlier.',
      )

      school.bullets[2] = courses(
        'Business Statistics, Econometrics, Operations Research, Financial Accounting, Calculus II',
      )
      break
    case 'Lila Morgan':
      const [ledger, fare] = sectionItems('projects')
      job.items[1].bullets[1] =
        'Tested new search filters with 14 specialists and cut average deposit lookup time from 4 minutes to 50 seconds.'
      job.items[0].bullets.splice(
        1,
        0,
        'Turned recurring errors from 180 submissions into 6 short lab exercises on recursion and boundary cases.',
      )
      job.items[2].bullets.push(
        'Validated the new schedule against 8 weeks of bookings and found that evening waitlists fell by 23%.',
      )
      ledger.bullets.push(
        'Added duplicate receipt checks that caught $1,260 in repeated reimbursement requests before payment.',
      )
      fare.bullets.unshift(
        'Helped 37 commuters find cheaper passes in a campus pilot, saving a median of $18 per month.',
      )
      sectionItems('leadership')[0].bullets.push(
        'Paired 12 student teams with bank engineers to test their demos against sample transactions before judging.',
      )
      job.items[1].bullets.splice(
        1,
        0,
        'Linked 3 settlement feeds in an audit log so analysts could trace failed payments to the original deposit.',
      )

      school.bullets[1] = honors(
        'FinTech Challenge first place, Honors Program, Dean’s List (four terms)',
      )
      school.bullets[2] = courses(
        'Database Systems, Object-Oriented Design, Financial Management, Investments, Probability',
      )
      break
    case 'Sofia Reyes':
      job.items[1].bullets.splice(
        2,
        0,
        'Added a cache for shared build artifacts and tracked its effect across 1,200 daily builds. The change cut compute costs by 17% without increasing test failures.',
      )
      job.items[0].bullets[2] =
        'Caught 3 scoring regressions before release by comparing proposed fraud rules against past transactions.'

      school.bullets[0] = honors('Allen School Undergraduate Research Award, Dean’s List')
      break
    case 'Ethan Williams':
      job.items[1].bullets.splice(
        2,
        0,
        'Negotiated overnight release windows with site leads to keep 3 distribution hubs open during upgrades.',
      )
      job.items[0].bullets = [
        'Cut server approval time from 5 days to 2 by automating capacity forecasts across 14 Azure regions.',
        'Deferred $3.2M in hardware spending by phasing deployments with finance and infrastructure leads.',
        'Coordinated 9 engineering teams to migrate 2,400 clusters within scheduled maintenance windows.',
        'Set rollback criteria that protected 340 customer workloads when 2 hardware checks failed.',
        'Flagged a 6-week supply delay early enough for the launch team to switch vendors and meet its deadline.',
      ]
      job.items[1].bullets[1] =
        'Cut median recovery time from 54 to 31 minutes with a single escalation process for all 38 sites.'
      break
    case 'Maya Chen':
      job.items[0].bullets.push(
        'Used cohort data to retire 2 low-use setup steps and cut time to first project by 11 minutes.',
      )
      break
    case 'Lucas Rivera':
      job.items[0].bullets[3] =
        'Mentor 3 analysts and review power calculations and success criteria before each subscription experiment.'
      break
    case 'Nadia Brooks':
      job.items[0].bullets[0] =
        'Built a 5-year demand forecast that guided a $42M launch budget across 6 markets.'
      job.items[0].bullets[1] =
        'Simplified enrollment at 2 health systems, cutting the median wait for treatment by 9 days.'
      job.items[2].bullets[0] =
        'Identified $2.4M in annual freight savings by renegotiating volume commitments with 3 carriers.'
      break
    case 'Samir Gupta':
      job.items[1].bullets.push(
        'Negotiated a 10-day review window with 5 carriers so disputed charges could be settled before month-end.',
      )
      break
    case 'Roy Mustang':
      job.items[0].bullets = [
        'Led a $740M sale process, coordinated diligence for 14 bidders and prepared the CEO for 6 buyer meetings.',
        'Found a $1.6M adjustment in the seller’s favor by reconciling working capital at closing.',
        'Modeled 5 sponsor bids to compare leverage, working capital requirements and proceeds to shareholders.',
        'Reviewed 2 analysts’ operating models and presented the valuation range to the CFO before negotiations.',
      ]
      school.bullets.splice(
        0,
        1,
        'GPA: 3.84/4.00',
        honors('Joseph Wharton Scholars research award, magna cum laude'),
      )
      break
    case 'Marcus Reed':
      job.items[0].bullets[0] =
        'Renegotiated equipment maintenance contracts to save $1.1M a year while retaining weekend coverage.'
      job.items[0].bullets[2] =
        'Moved 140 shifts to peak arrivals and cut average baggage claim wait times by 9 minutes.'
      school.bullets[0] = honors('President’s Undergraduate Research Award, Graduated with High Honors')
  }
  // Quantities use figures in these sample bullets. Never rewrite an imported or edited resume.
  const figures: Record<string, number> = {
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
  }
  for (const item of d.sections.flatMap((s) => s.items)) {
    item.bullets = item.bullets.map((b) =>
      b.startsWith('Honors & Awards:')
        ? b
        : b.replace(
            /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!-statement)/gi,
            (word) => String(figures[word.toLowerCase()]),
          ),
    )
  }
  return d
}
// Normalize v0.7 headings without changing authored section titles.
function currentHeadings(doc: Resume) {
  if (!doc.stage) return doc
  return ordered({ ...doc, sections: stageSections(doc.sections, doc.stage) })
}
function customExample(stage: CareerStage): Resume {
  const student = stage === 'student'
  const d = student
    ? example('Custom', 'Avery Flores', 'Product Design Intern', '512-555-0116', [
        education(
          entry(
            'rice',
            'Rice University',
            'B.A. in Design, Minor in Computer Science',
            'Houston, TX',
            'Expected May 2027',
            [
              'GPA: 3.86/4.00',
              'Honors & Awards: Civic Design Fellowship, Rice Design Showcase winner',
              'Relevant Coursework: Interaction Design, Accessible Computing, Visual Communication, Cognitive Psychology',
            ],
          ),
        ),
        work(
          entry(
            'way',
            'Wayline Transit',
            'Product Design Intern',
            'Austin, TX',
            'Jun. 2026 - Aug. 2026',
            [
              'Redesigned a transit app’s transfer screen and raised route change success from 61% to 89% in 36 rider tests.',
              'Observed 12 commuters at 3 stations and found that riders mistook the boarding platform for the bus number.',
              'Built a Figma prototype with live service alerts and tested 4 alternatives for displaying missed connections.',
              'Worked with 2 engineers to document focus order, screen reader labels and loading states before release.',
            ],
          ),
          entry('lab', 'Rice Design Lab', 'Student Researcher', 'Houston, TX', 'Sept. 2025 - Present', [
            'Tested a course planner with 25 first-generation students and reduced time to find open electives by 32%.',
            'Created an interview guide and coded 160 observations into a shared database for 3 research teams.',
            'Presented the findings to the registrar, who approved a pilot during spring registration.',
          ]),
          entry(
            'garden',
            'Gulf Coast Gardens',
            'Communications Intern',
            'Houston, TX',
            'May 2025 - Aug. 2025',
            [
              'Reorganized volunteer signup around shift availability and increased completed registrations by 24%.',
              'Produced bilingual event guides for 6 neighborhood partners and trained staff to update them in Canva.',
            ],
          ),
        ),
        projects(
          entry('pantry', 'Pantry Map', 'Designer & Developer', '', 'Fall 2026', [
            'Built a directory of 42 food pantries with filters for language, dietary needs and evening pickup.',
            'Added a text-only view that cut the initial download from 2.8 MB to 460 KB for visitors on limited data plans.',
          ]),
          entry('crit', 'Studio Hours', 'UX Researcher', '', 'Spring 2026', [
            'Prototyped a critique booking tool for 3 studios and shortened the average wait for feedback by 2 days.',
            'Tested keyboard navigation with 8 students and revised the booking flow before the student showcase.',
          ]),
        ),
        leadership(
          entry(
            'guild',
            'Rice Design Collective',
            'Workshop Director',
            'Houston, TX',
            'Sept. 2025 - Present',
            [
              'Paired 28 first-year designers with alumni for portfolio reviews and secured 4 paid projects with local nonprofits.',
              'Organized 6 hands-on workshops on prototyping and accessible design for 110 students.',
            ],
          ),
        ),
        skills('Custom', [
          'Interaction design, prototyping, information architecture, design systems',
          'Usability testing, interviews, journey mapping, survey design',
          'Figma, FigJam, Illustrator, HTML, CSS, JavaScript, GitHub',
          'English and Spanish (fluent)',
        ]),
      ])
    : example('Custom', 'Devon Clarke', 'Lead Service Designer', '503-555-0139', [
        work(
          entry(
            'studio',
            'Northline Studio',
            'Lead Service Designer',
            'Portland, OR',
            'Mar. 2023 - Present',
            [
              'Redesigned appointment scheduling for 18 clinics. More patients booked online, reducing call volume by 29% and freeing up 420 staff hours per month.',
              'Led 5 designers and researchers through field studies at 7 clinics, including observation of front desk staff and interviews with 48 patients.',
              'Secured funding for a bilingual reminder service that reduced missed first appointments by 17%.',
              'Introduced a shared library of 36 accessible form components, shortening design reviews from 8 days to 3.',
            ],
          ),
          entry(
            'civic',
            'Civic Bridge',
            'Senior Product Designer',
            'Seattle, WA',
            'Aug. 2020 - Feb. 2023',
            [
              'Raised completion of a public benefits application from 54% to 76% by replacing a single long form with a guided eligibility check.',
              'Tested revised language with 52 households and rewrote the 11 questions most likely to cause errors.',
              'Partnered with engineers to add autosave and recovery, restoring 9,800 interrupted applications in the first quarter.',
              'Trained 6 city teams to run usability sessions and maintain their own service dashboards.',
            ],
          ),
          entry(
            'timber',
            'Timber Credit Union',
            'Product Designer',
            'Eugene, OR',
            'Jul. 2017 - Jul. 2020',
            [
              'Launched mobile check deposit for 62,000 members and reduced branch visits for basic deposits by 21%.',
              'Analyzed 1,400 support conversations to identify why members abandoned account setup.',
              'Added a progress indicator and document checklist that cut repeat calls by 18%.',
            ],
          ),
        ),
        projects(
          entry('access', 'Access Atlas', 'Co-founder & Design Lead', '', '2022 - Present', [
            'Published step-free routes and entrance details for 260 public buildings in Oregon with a team of 14 volunteers.',
            'Created a mobile audit form that halved the time needed to verify a new site.',
            'Worked with 3 county library systems to include verified routes in their branch directories.',
          ]),
        ),
        leadership(
          entry(
            'mentors',
            'Portland Design Mentors',
            'Program Chair',
            'Portland, OR',
            'Jan. 2024 - Present',
            [
              'Recruited 32 volunteer mentors and coordinated portfolio critiques for 85 designers entering the profession.',
              'Raised $16,000 to cover transportation and childcare for evening workshops.',
            ],
          ),
        ),
        education(
          entry('oregon', 'University of Oregon', 'B.F.A. in Digital Arts', 'Eugene, OR', 'Jun. 2017'),
        ),
        skills('Custom', [
          'Service design, prototyping, accessibility, design systems, content design',
          'Field studies, usability testing, concept validation, survey design',
          'Figma, Dovetail, Illustrator, Tableau, HTML, CSS, Jira',
          'English (native), Spanish (professional proficiency)',
        ]),
      ])
  d.stage = stage
  return d
}

function updated(stage: CareerStage) {
  const built = Object.fromEntries(
    Object.entries(priorStageExamples[stage]).map(([key, d]) => [
      key,
      currentHeadings(refineExample(d)),
    ]),
  )
  built.Custom = currentHeadings(customExample(stage))
  return built as Record<Template, Resume>
}
export const examplesByStage = { student: updated('student'), professional: updated('professional') }
export const examples = examplesByStage.student
export const sample = examples.Standard
export function exampleFor(template: Template, stage: CareerStage = 'student') {
  return structuredClone(examplesByStage[stage][template])
}
function identity(doc: Resume) {
  return JSON.stringify([doc.title, doc.person, doc.sections, doc.target])
}
const previous = new Set(precedingExamples.map(identity))
// Automatic quiz sorting still represents a sample. Manual edits always belong to the user.
function sampleKey(doc: Resume) {
  return identity({ ...doc, sections: [...doc.sections].sort((a, b) => a.id.localeCompare(b.id)) })
}
const fingerprints = new Set(
  Object.values(examplesByStage).flatMap((v) => Object.values(v).map(sampleKey)),
)
export const isExample = (doc: Resume) =>
  !doc.manualOrder &&
  !Object.keys(doc.lineStyles ?? {}).length &&
  (fingerprints.has(sampleKey(doc)) || (!doc.stage && previous.has(identity(doc))))
const previousStyles: Partial<Record<Template, Partial<Style>>> = {
  'Jake’s': { gap: 14, line: 1.24 },
  Standard: { gap: 18, nameSize: 24 },
  Elegant: { gap: 16 },
  Business: { gap: 18 },
  Versatile: {
    body: 'EB Garamond',
    heading: 'EB Garamond',
    gap: 14,
    line: 1.32,
    bodySize: 11,
    headingSize: 11.5,
    nameSize: 21,
    margin: 36,
  },
  Modern: {
    body: 'EB Garamond',
    heading: 'EB Garamond',
    gap: 18,
    line: 1.18,
    bodySize: 11,
    headingSize: 11.5,
    nameSize: 17,
    margin: 43,
  },
  'All-Rounder': {
    body: 'Classic Serif',
    heading: 'Classic Serif',
    bodySize: 10.5,
    line: 1.23,
    gap: 17,
  },
}
export function restoreDraft(doc: Resume) {
  if (doc.stage) {
    const t = doc.style.template
    if (t === 'Custom') return currentHeadings(doc)
    const old = priorStageExamples[doc.stage][t]
    if (!doc.manualOrder && !doc.lineStyles && identity(doc) === identity(old)) {
      const next = exampleFor(t, doc.stage)
      const past = { ...defaults[t], ...previousStyles[t] }
      if (!Object.entries(past).every(([k, v]) => doc.style[k as keyof Style] === v))
        next.style = doc.style
      return next
    }
    return currentHeadings(doc)
  }
  if (!doc.stage && previous.has(identity(doc))) {
    // Preserve a customized style. An untouched pre-stage example starts at Student / Standard.
    const t = doc.style.template
    const oldStyle =
      t === 'Modern'
        ? {
            ...defaults.Modern,
            accent: '#171717',
            body: 'Roboto',
            heading: 'Neuton',
            bodySize: 10,
            headingSize: 13,
            nameSize: 30,
            line: 1.35,
            gap: 16,
            margin: 35,
          }
        : t === 'Jake’s'
          ? { ...defaults[t], bodySize: 10.5, line: 1.28, gap: 18, margin: 36 }
          : defaults[t]
    if (
      [defaults[t], oldStyle, { ...defaults[t], ...previousStyles[t] }].some((style) =>
        Object.entries(style).every(([k, v]) => doc.style[k as keyof Style] === v),
      )
    )
      return exampleFor('Standard')
  }
  return doc
}
export function changeStage(doc: Resume, stage: CareerStage): Resume {
  if (stage === doc.stage) return doc
  if (isExample(doc)) {
    const next = exampleFor(doc.style.template, stage)
    const from = examplesByStage[stageOf(doc)][doc.style.template].style
    for (const k of Object.keys(from) as (keyof Style)[])
      if (doc.style[k] !== from[k]) Object.assign(next.style, { [k]: doc.style[k] })
    return next
  }
  const sections = stageSections(doc.sections, stage)
  return ordered({ ...doc, sections, stage }, true)
}
export function changeStyle(doc: Resume, fields: Partial<Style>): Resume {
  if (fields.template && fields.template !== doc.style.template && isExample(doc))
    return exampleFor(fields.template, stageOf(doc))
  return ordered({ ...doc, style: { ...doc.style, ...fields } })
}
