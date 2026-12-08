import type { Course, Opportunity, SkillCategory } from '../types.ts';

export const SKILL_CATEGORIES: Array<{
  name: SkillCategory;
  shortDesc: string;
  courseCount: number;
}> = [
  {
    name: 'UI/UX Design',
    shortDesc: 'Mobile wireframing, user research, and accessible interface systems.',
    courseCount: 2,
  },
  {
    name: 'Web Development',
    shortDesc: 'HTML, CSS, TypeScript, and building fast web apps for low-bandwidth access.',
    courseCount: 2,
  },
  {
    name: 'Graphic Design',
    shortDesc: 'Brand identity, typography, and digital print layout fundamentals.',
    courseCount: 1,
  },
  {
    name: 'Data Analysis',
    shortDesc: 'Spreadsheets, SQL queries, and visual storytelling with real datasets.',
    courseCount: 1,
  },
  {
    name: 'Digital Marketing',
    shortDesc: 'Local business growth, content strategy, and measurable search campaigns.',
    courseCount: 1,
  },
  {
    name: 'Cybersecurity',
    shortDesc: 'Digital safety, network hygiene, and defending personal and SME systems.',
    courseCount: 1,
  },
];

export const ZAMFARA_LGAS = [
  'Gusau',
  'Kaura Namoda',
  'Talata Mafara',
  'Anka',
  'Bakura',
  'Birnin Magaji',
  'Bukkuyum',
  'Bungudu',
  'Gummi',
  'Maradun',
  'Maru',
  'Shinkafi',
  'Tsafe',
  'Zurmi',
];

export const COURSES: Course[] = [
  {
    id: 'uiux-foundations',
    title: 'Mobile UI/UX Design Foundations',
    category: 'UI/UX Design',
    level: 'Beginner',
    duration: '4 Weeks · 3.5 hrs',
    instructor: {
      name: 'Amina Bello',
      role: 'Senior Product Designer, Gusau Tech Collective',
      bio: 'Designs accessible mobile products for emerging markets across Northern Nigeria.',
    },
    description:
      'Learn how to transform everyday community problems in Zamfara into clear mobile wireframes, readable typography hierarchies, and interactive Figma prototypes.',
    objectives: [
      'Conduct lightweight user interviews with local learners and small business owners',
      'Structure mobile screens around ergonomic thumb zones and 44px touch targets',
      'Build reusable components, spacing grids, and high-contrast color systems',
      'Test a clickable prototype with five real users and iterate on feedback',
    ],
    imageUrl: '/src/assets/images/course_uiux_banner_1796650709186.jpg',
    certificationEnabled: true,
    certificationRule: 'Complete all 4 lessons and pass the module review check.',
    popularity: 98,
    lessons: [
      {
        id: 'uiux-1',
        title: 'Understanding User Needs & Problem Framing',
        durationMinutes: 18,
        type: 'reading',
        summary: 'Discover how human-centered research uncovers real obstacles before opening any design tool.',
        content: [
          'Great digital products start by listening closely to the people who will use them every day. Before sketching screens, ask what task a learner or merchant is trying to finish and what slows them down—such as slow 3G connectivity, small smartphone screens, or unfamiliar jargon.',
          'Write a concise Problem Statement that names the user, their goal, and the barrier. For example: "Young tailors in Gusau need a quick way to send measurement receipts over mobile data without losing customer records."',
        ],
        keyTakeaways: [
          'Observe real workflows before designing solutions.',
          'Design for low-bandwidth and daylight readability first.',
          'Keep problem statements specific and measurable.',
        ],
        quizQuestion: {
          prompt: 'What is the most important step before drawing UI wireframes?',
          options: [
            'Picking brand gradients and animations',
            'Understanding the user goal and real-world constraints',
            'Writing backend database code',
          ],
          correctIndex: 1,
          explanation: 'Clarifying user goals and constraints ensures every screen solves an actual need.',
        },
      },
      {
        id: 'uiux-2',
        title: 'Mobile Layout Grids & Thumb-Zone Ergonomics',
        durationMinutes: 22,
        type: 'video',
        summary: 'Organize navigation bars, cards, and primary buttons where thumbs reach comfortably.',
        content: [
          'Most learners interact with smartphones one-handed. Keep primary navigation tabs and high-priority action buttons in the lower third of the screen, and reserve the top header for titles and secondary actions.',
          'Ensure every clickable button or row has at least a 44×44px tap area with generous spacing so users never tap the wrong option accidentally.',
        ],
        keyTakeaways: [
          'Use an 8px spatial rhythm for consistent padding and gaps.',
          'Maintain 44px minimum touch targets on mobile controls.',
          'Limit bottom navigation to 3–5 clear destinations.',
        ],
        videoHighlights: [
          '00:00 — Anatomy of a 375px smartphone viewport',
          '04:15 — Natural thumb arc vs. hard-to-reach corners',
          '09:40 — Converting a cluttered menu into 5 clean tabs',
        ],
      },
      {
        id: 'uiux-3',
        title: 'Typography, Contrast & Accessible Color',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Pair readable fonts and maintain WCAG AA contrast for crisp outdoor legibility.',
        content: [
          'A readable interface depends on clear size contrast between headings, body copy, and supporting metadata. Avoid setting body text smaller than 14px–16px, and separate metadata cleanly with middots rather than cluttered boxes.',
          'Never rely on color alone to signal success or error states—always pair color with an explicit label or clear icon.',
        ],
        keyTakeaways: [
          'Maintain at least 4.5:1 contrast for body text.',
          'Use tabular numerals for progress percentages and scores.',
          'Pair semantic colors with descriptive text labels.',
        ],
      },
      {
        id: 'uiux-4',
        title: 'Interactive Prototyping & Usability Check',
        durationMinutes: 25,
        type: 'exercise',
        summary: 'Connect your wireframes into a testable user journey and validate navigation clarity.',
        content: [
          'Link your Onboarding, Home Dashboard, and Course Detail frames into a complete flow. Ask a friend to complete a task—such as finding and enrolling in a course—without giving them hints.',
          'Note where they hesitate or tap the wrong label. Simplifying a single confusing button label often doubles task completion.',
        ],
        keyTakeaways: [
          'Test real tasks, not individual screens in isolation.',
          'Watch where users hesitate rather than defending your layout.',
        ],
        quizQuestion: {
          prompt: 'When running a usability test with a new learner, what should you do?',
          options: [
            'Explain every button before they touch the screen',
            'Give them a realistic task and observe where they hesitate',
            'Ask only whether they like the colors',
          ],
          correctIndex: 1,
          explanation: 'Observing unguided task completion reveals genuine navigation friction.',
        },
      },
    ],
  },
  {
    id: 'webdev-html-css-ts',
    title: 'Modern Web Development with HTML, CSS & TypeScript',
    category: 'Web Development',
    level: 'Beginner',
    duration: '6 Weeks · 5 hrs',
    instructor: {
      name: 'Ibrahim Sani',
      role: 'Lead Frontend Engineer, Northern Digital Labs',
      bio: 'Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano.',
    },
    description:
      'Build fast, responsive websites from scratch using semantic HTML, modern Flexbox/Grid layouts, and clean TypeScript logic.',
    objectives: [
      'Write semantic, accessible HTML5 document structures',
      'Build mobile-first responsive layouts using CSS Grid and Flexbox',
      'Add interactive state and form validation with TypeScript',
      'Optimize page assets so sites load fast over mobile networks',
    ],
    imageUrl: '/src/assets/images/course_webdev_banner_1796650709204.jpg',
    certificationEnabled: true,
    certificationRule: 'Complete all 4 lessons and pass the knowledge check.',
    popularity: 95,
    lessons: [
      {
        id: 'web-1',
        title: 'Semantic HTML & Accessible Document Structure',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Use landmark tags like header, main, nav, and section to build solid web foundations.',
        content: [
          'Semantic HTML communicates meaning to browsers, search engines, and screen readers alike. Using <button> for actions and <a href> for links guarantees keyboard navigation works automatically without extra scripts.',
          'Always connect form inputs to explicit <label> elements so mobile users can tap the label to focus the input field.',
        ],
        keyTakeaways: [
          'Prefer native <button> and <a> tags over clickable <div> elements.',
          'Structure pages with one clear <h1> and logical heading levels.',
        ],
      },
      {
        id: 'web-2',
        title: 'Responsive Layouts with Flexbox & CSS Grid',
        durationMinutes: 25,
        type: 'video',
        summary: 'Design layouts that adapt seamlessly from 375px phones to 1440px desktop monitors.',
        content: [
          'Start with single-column mobile styles so content stacks cleanly without horizontal scrolling. Then use responsive breakpoints to expand into multi-column grids on tablets and desktops.',
          'Use CSS Grid for two-dimensional card galleries and Flexbox for aligning buttons, icons, and navigation bars.',
        ],
        keyTakeaways: [
          'Mobile-first breakpoints keep CSS concise and fast.',
          'Avoid fixed pixel widths that overflow narrow phone screens.',
        ],
        videoHighlights: [
          '00:00 — Flex direction, gaps, and alignment',
          '06:20 — Responsive CSS Grid with auto-fit columns',
          '12:10 — Testing 375px mobile vs 1280px desktop views',
        ],
      },
      {
        id: 'web-3',
        title: 'TypeScript Essentials & Safe DOM Interactions',
        durationMinutes: 28,
        type: 'reading',
        summary: 'Catch bugs early with TypeScript interfaces and clean event handlers.',
        content: [
          'TypeScript adds static types on top of JavaScript so your editor catches typos and missing properties before your code ever reaches a user browser.',
          'Define explicit interfaces for course records, form state, and API responses to keep your codebase predictable as it grows.',
        ],
        keyTakeaways: [
          'Type your data models cleanly with interface and type aliases.',
          'Validate user inputs before submitting requests.',
        ],
        quizQuestion: {
          prompt: 'Why is TypeScript useful when building larger web apps?',
          options: [
            'It replaces HTML and CSS completely',
            'It catches data type mismatches before runtime',
            'It automatically deploys apps without a server',
          ],
          correctIndex: 1,
          explanation: 'Type checking verifies shapes of objects and functions during development.',
        },
      },
      {
        id: 'web-4',
        title: 'Low-Bandwidth Web Performance Checklist',
        durationMinutes: 18,
        type: 'exercise',
        summary: 'Keep bundles small and images optimized for learners on mobile data.',
        content: [
          'Compress photography, defer non-critical scripts, and avoid unnecessary heavy libraries. Fast initial loads respect learners’ data plans and battery life.',
        ],
        keyTakeaways: [
          'Optimize image dimensions and formats.',
          'Keep interactive feedback under 200ms.',
        ],
      },
    ],
  },
  {
    id: 'data-analysis-spreadsheets-sql',
    title: 'Practical Data Analysis with Spreadsheets & SQL',
    category: 'Data Analysis',
    level: 'Beginner',
    duration: '5 Weeks · 4 hrs',
    instructor: {
      name: 'Kabir Musa',
      role: 'Data Analyst, Gusau Civic Data Initiative',
      bio: 'Specializes in agricultural market analytics, public-sector reporting, and SQL training.',
    },
    description:
      'Clean messy records, calculate meaningful summaries, and answer real business questions using spreadsheets and structured SQL queries.',
    objectives: [
      'Clean duplicate rows, missing dates, and inconsistent text formatting',
      'Write summary formulas (SUMIFS, COUNTIFS, XLOOKUP) and pivot tables',
      'Query relational tables with SELECT, WHERE, GROUP BY, and JOIN',
      'Present findings with honest, uncluttered charts',
    ],
    imageUrl: '/src/assets/images/course_data_banner_1796650709858.jpg',
    certificationEnabled: true,
    certificationRule: 'Complete all 3 lessons and pass the final SQL check.',
    popularity: 92,
    lessons: [
      {
        id: 'data-1',
        title: 'Cleaning & Structuring Messy Datasets',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Turn raw survey responses and sales logs into tidy, analysis-ready tables.',
        content: [
          'Data analysts spend significant time preparing data before making a single chart. Standardize date formats (YYYY-MM-DD), trim extra spaces, and keep one consistent unit per column.',
          'Never overwrite your raw source sheet—always preserve an untouched original tab and perform cleaning in a working copy.',
        ],
        keyTakeaways: [
          'Keep one observation per row and one variable per column.',
          'Preserve raw source data before applying transformations.',
        ],
      },
      {
        id: 'data-2',
        title: 'Aggregations, Pivot Tables & Metrics',
        durationMinutes: 24,
        type: 'video',
        summary: 'Summarize thousands of records by LGA, month, or category in seconds.',
        content: [
          'Pivot tables let you group transactions by region or product line without writing complex formulas. Always pair averages with medians when outliers might skew your summary.',
        ],
        keyTakeaways: [
          'Compare totals, averages, and counts side by side.',
          'Check sample sizes before drawing conclusions.',
        ],
        videoHighlights: [
          '00:00 — Structuring a clean regional sales table',
          '05:30 — Building a multi-dimension Pivot Table',
          '11:00 — Choosing bar charts vs. line charts',
        ],
      },
      {
        id: 'data-3',
        title: 'Essential SQL Queries for Analysts',
        durationMinutes: 26,
        type: 'exercise',
        summary: 'Filter, sort, and aggregate database tables with SELECT, WHERE, and GROUP BY.',
        content: [
          'SQL lets you ask direct questions of large databases. Start by selecting specific columns instead of SELECT *, filter with WHERE, and aggregate counts with GROUP BY.',
        ],
        keyTakeaways: [
          'SELECT specifies columns; WHERE filters rows; GROUP BY summarizes groups.',
          'Always verify row counts after joining tables.',
        ],
        quizQuestion: {
          prompt: 'Which SQL clause groups rows together so you can compute totals per category?',
          options: ['ORDER BY', 'GROUP BY', 'LIMIT'],
          correctIndex: 1,
          explanation: 'GROUP BY aggregates rows sharing a column value for functions like COUNT() or SUM().',
        },
      },
    ],
  },
  {
    id: 'graphic-design-brand-systems',
    title: 'Graphic Design & Visual Brand Identity',
    category: 'Graphic Design',
    level: 'Beginner',
    duration: '4 Weeks · 3 hrs',
    instructor: {
      name: 'Zainab Danladi',
      role: 'Creative Director, Craft & Type Studio',
      bio: 'Helps local entrepreneurs and startups craft memorable logos and print collateral.',
    },
    description:
      'Master visual hierarchy, grid composition, color harmony, and logo craftsmanship for local SMEs, events, and digital campaigns.',
    objectives: [
      'Balance positive and negative space in poster and flyer layouts',
      'Select readable font pairings for print and social graphics',
      'Design scalable vector marks that stay crisp in monochrome',
    ],
    certificationEnabled: true,
    certificationRule: 'Complete all 3 lessons to unlock your course certificate.',
    popularity: 88,
    lessons: [
      {
        id: 'gd-1',
        title: 'Visual Hierarchy & Composition Grids',
        durationMinutes: 18,
        type: 'reading',
        summary: 'Guide the viewer’s eye from headline to key message in under three seconds.',
        content: [
          'When every element shouts in the same font size, nothing stands out. Establish three clear levels: primary focal headline, supporting detail, and call-to-action.',
        ],
        keyTakeaways: [
          'Leave 30%–40% breathing room around dense text blocks.',
          'Align elements to a consistent column grid.',
        ],
      },
      {
        id: 'gd-2',
        title: 'Color Psychology & Print-Safe Palettes',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Combine neutral backdrops with disciplined accent hues for digital and print.',
        content: [
          'Limit a brand palette to one dominant neutral, one structural tone, and one primary accent. Always test designs in grayscale to verify contrast works without color.',
        ],
        keyTakeaways: [
          'Check contrast in grayscale before finalizing.',
          'Separate RGB (screens) from CMYK (print) exports.',
        ],
      },
      {
        id: 'gd-3',
        title: 'Vector Logos & Brand Guidelines',
        durationMinutes: 24,
        type: 'exercise',
        summary: 'Craft simple geometric marks that stay recognizable at 24px favicon size.',
        content: [
          'A strong logo works cleanly in black-and-white before any colors are added. Avoid ultra-thin lines or complex gradients that disappear on small mobile screens.',
        ],
        keyTakeaways: [
          'Design logos in vector format for infinite scaling.',
          'Test legibility at both billboard and mobile icon sizes.',
        ],
      },
    ],
  },
  {
    id: 'digital-marketing-growth',
    title: 'Digital Marketing for Growing Businesses',
    category: 'Digital Marketing',
    level: 'Beginner',
    duration: '3 Weeks · 2.5 hrs',
    instructor: {
      name: 'Sadiq Umar',
      role: 'Growth Strategist, Arewa Commerce Network',
      bio: 'Advises SMEs across Northern Nigeria on customer acquisition and WhatsApp commerce.',
    },
    description:
      'Learn practical audience targeting, content calendars, local SEO, and analytics tracking to help businesses grow ethically online.',
    objectives: [
      'Define ideal customer personas and value propositions',
      'Plan consistent weekly content across search and social channels',
      'Measure conversion rates instead of vanity view counts',
    ],
    certificationEnabled: false,
    certificationRule: 'Certificate verification rules are currently being finalized for this track.',
    popularity: 85,
    lessons: [
      {
        id: 'dm-1',
        title: 'Audience Research & Value Messaging',
        durationMinutes: 16,
        type: 'reading',
        summary: 'Speak directly to customer needs rather than listing generic product features.',
        content: [
          'Effective marketing answers three questions fast: who is this for, what problem does it solve today, and how do I take the next step?',
        ],
        keyTakeaways: [
          'Lead with customer outcomes, not buzzwords.',
          'Keep calls-to-action direct and friction-free.',
        ],
      },
      {
        id: 'dm-2',
        title: 'Local Search & Content Planning',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Help customers in Zamfara find local services through clear listings and helpful guides.',
        content: [
          'Complete business profiles, accurate opening hours, and helpful answers to common customer questions build lasting organic trust.',
        ],
        keyTakeaways: [
          'Maintain consistent business details across directories.',
          'Track inquiries and sign-ups, not just impressions.',
        ],
      },
    ],
  },
  {
    id: 'cybersecurity-essentials',
    title: 'Cybersecurity & Digital Safety Essentials',
    category: 'Cybersecurity',
    level: 'Intermediate',
    duration: '4 Weeks · 3.5 hrs',
    instructor: {
      name: 'Fatima Lawal',
      role: 'Information Security Specialist',
      bio: 'Trains youth hubs and SMEs in threat awareness, account hardening, and secure operations.',
    },
    description:
      'Protect personal accounts, spot phishing attempts, secure Wi-Fi networks, and understand core defensive security principles.',
    objectives: [
      'Detect phishing links, social engineering, and credential harvesting',
      'Configure multi-factor authentication and password managers',
      'Understand HTTPS, encryption basics, and safe device hygiene',
    ],
    certificationEnabled: true,
    certificationRule: 'Complete all 3 lessons and pass the incident scenario check.',
    popularity: 90,
    lessons: [
      {
        id: 'sec-1',
        title: 'Phishing Defense & Social Engineering',
        durationMinutes: 18,
        type: 'reading',
        summary: 'Identify urgent fake messages, spoofed domains, and OTP scams before clicking.',
        content: [
          'Attackers rarely break encryption first—they persuade people to hand over passwords or one-time verification codes. Always inspect the exact sender domain and never share OTP codes over phone or chat.',
        ],
        keyTakeaways: [
          'Urgency and fear are common social engineering triggers.',
          'Verify requests through a separate official channel.',
        ],
        quizQuestion: {
          prompt: 'You receive an urgent message asking you to confirm your bank OTP on an unfamiliar link. What should you do?',
          options: [
            'Reply immediately so your account is not locked',
            'Ignore the link and contact the institution via its official app or number',
            'Forward the OTP to verify it is real',
          ],
          correctIndex: 1,
          explanation: 'Legitimate institutions never ask for your OTP via unsolicited links.',
        },
      },
      {
        id: 'sec-2',
        title: 'Account Hardening & Multi-Factor Authentication',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Use unique passphrases and authenticator apps to block credential stuffing.',
        content: [
          'Reusing one password across websites means a single breach exposes every account. Combine unique 14+ character passphrases with app-based MFA.',
        ],
        keyTakeaways: [
          'Never reuse passwords across email, banking, and learning accounts.',
          'Prefer authenticator apps over SMS codes where supported.',
        ],
      },
      {
        id: 'sec-3',
        title: 'Network Safety & Secure Browsing',
        durationMinutes: 22,
        type: 'exercise',
        summary: 'Audit public Wi-Fi risks, software updates, and encrypted connections.',
        content: [
          'Keep operating systems and browsers updated so known vulnerabilities are patched automatically. Avoid sensitive transactions on untrusted public hotspots.',
        ],
        keyTakeaways: [
          'Enable automatic security updates on phones and laptops.',
          'Verify HTTPS lock indicators before entering credentials.',
        ],
      },
    ],
  },
  {
    id: 'webdev-react-spa',
    title: 'Interactive Apps with React & API Integration',
    category: 'Web Development',
    level: 'Intermediate',
    duration: '5 Weeks · 4.5 hrs',
    instructor: {
      name: 'Ibrahim Sani',
      role: 'Lead Frontend Engineer, Northern Digital Labs',
      bio: 'Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano.',
    },
    description:
      'Step up from static web pages to component-driven React interfaces that fetch live data and handle loading and error states cleanly.',
    objectives: [
      'Compose reusable React components with clean TypeScript props',
      'Manage user state with useState and useEffect hooks',
      'Integrate REST APIs with proper loading and empty states',
    ],
    certificationEnabled: true,
    certificationRule: 'Complete both lessons to earn your track certificate.',
    popularity: 87,
    lessons: [
      {
        id: 'react-1',
        title: 'Component Architecture & State Flow',
        durationMinutes: 24,
        type: 'reading',
        summary: 'Break complex screens into small, focused components with predictable state.',
        content: [
          'Keep state as close as possible to where it is needed, and lift shared state up only when multiple views depend on it.',
        ],
        keyTakeaways: [
          'Design pure presentational components whenever possible.',
          'Avoid duplicating derived state values.',
        ],
      },
      {
        id: 'react-2',
        title: 'Fetching APIs with Resilient Error States',
        durationMinutes: 26,
        type: 'exercise',
        summary: 'Display clear feedback when requests are loading, empty, or offline.',
        content: [
          'Learners on unstable connections need clear retry buttons and honest feedback rather than blank white screens.',
        ],
        keyTakeaways: [
          'Always handle loading, empty, and error states explicitly.',
          'Clean up in-flight requests when components unmount.',
        ],
      },
    ],
  },
  {
    id: 'uiux-design-systems',
    title: 'Design Systems & Figma Component Libraries',
    category: 'UI/UX Design',
    level: 'Intermediate',
    duration: '4 Weeks · 3 hrs',
    instructor: {
      name: 'Amina Bello',
      role: 'Senior Product Designer, Gusau Tech Collective',
      bio: 'Designs accessible mobile products for emerging markets across Northern Nigeria.',
    },
    description:
      'Scale your UI craft by building reusable tokens, button variants, form patterns, and clear documentation for engineering teams.',
    objectives: [
      'Organize color, spacing, and typography tokens systematically',
      'Build auto-layout Figma components with clean variants',
      'Hand off developer-ready specs without ambiguity',
    ],
    certificationEnabled: true,
    certificationRule: 'Complete all lessons to qualify for certification.',
    popularity: 84,
    lessons: [
      {
        id: 'ds-1',
        title: 'Design Tokens & Naming Discipline',
        durationMinutes: 20,
        type: 'reading',
        summary: 'Name tokens by semantic purpose rather than raw hex shades.',
        content: [
          'Semantic names like surface-primary or accent-action make updating themes and maintaining consistency effortless across teams.',
        ],
        keyTakeaways: [
          'Separate primitive values from semantic UI tokens.',
          'Document spacing and radius rules clearly.',
        ],
      },
      {
        id: 'ds-2',
        title: 'Accessible Component Variants & Handoff',
        durationMinutes: 22,
        type: 'exercise',
        summary: 'Cover default, hover, focus, disabled, and error states for every interactive control.',
        content: [
          'Developers should never have to guess what happens when a button is loading or an email input is invalid.',
        ],
        keyTakeaways: [
          'Include focus-visible outlines in every interactive component.',
          'Annotate responsive behavior before handoff.',
        ],
      },
    ],
  },
];

export const OPPORTUNITIES: Opportunity[] = [
  {
    id: 'opp-gusau-uiux-intern',
    title: 'Junior UI/UX Design Intern',
    organization: 'Savannah Civic Digital Lab',
    location: 'Gusau, Zamfara (Hybrid)',
    type: 'Internship',
    category: 'UI/UX Design',
    deadline: '2027-02-15',
    compensation: '₦65,000 / month stipend',
    eligibility: 'Early-career product designers based in Gusau or neighboring Zamfara LGAs.',
    applicationUrl: 'mailto:talent@savannahciviclab.ng',
    description:
      'Join a 12-week paid internship collaborating with product mentors to design citizen service portals and mobile tools for SMEs in Zamfara State.',
    requirements: [
      'Completed foundational UI/UX training or equivalent portfolio',
      'Familiarity with wireframing and Figma auto-layout',
      'Resident in or able to commute to Gusau 2 days per week',
    ],
    applicationInstructions:
      'Prepare a 2-page PDF or link to one mobile case study showing your problem statement and wireframes.',
    applyContact: 'talent@savannahciviclab.ng',
  },
  {
    id: 'opp-frontend-fellowship',
    title: 'Northern Nigeria Web Engineering Fellowship',
    organization: 'Arewa Innovation Network',
    location: 'Remote · Zamfara Cohort',
    type: 'Fellowship',
    category: 'Web Development',
    deadline: '2027-01-30',
    compensation: 'Full tuition + data allowance',
    eligibility: 'Emerging frontend developers aged 18–30 resident in Zamfara State.',
    applicationUrl: 'mailto:fellowships@arewainnovation.org',
    description:
      'An intensive 8-week mentorship fellowship pairing emerging frontend developers in Zamfara with senior Nigerian engineers on real open-source projects.',
    requirements: [
      'Basic knowledge of HTML, CSS, and JavaScript or TypeScript',
      'Access to a laptop or community hub workstation 10 hrs/week',
      'Strong commitment to peer code reviews',
    ],
    applicationInstructions:
      'Submit your application profile along with a short summary of one web page you built.',
    applyContact: 'fellowships@arewainnovation.org',
  },
  {
    id: 'opp-data-junior-analyst',
    title: 'Entry-Level Operations Data Assistant',
    organization: 'Zamfara Agro-Logistics Co-op',
    location: 'Talata Mafara / Hybrid',
    type: 'Employment',
    category: 'Data Analysis',
    deadline: '2027-02-28',
    compensation: '₦120,000 / month',
    eligibility: 'Graduates or learners with spreadsheet and SQL reporting proficiency.',
    applicationUrl: 'mailto:careers@zamfaraagrocoop.ng',
    description:
      'Support weekly supply tracking, inventory reporting, and clean spreadsheet dashboards for regional grain and produce cooperatives.',
    requirements: [
      'Strong spreadsheet skills (lookup formulas, pivot tables)',
      'Basic SQL querying familiarity is an advantage',
      'Attention to accuracy and clear written reporting',
    ],
    applicationInstructions:
      'Submit your CV and a brief note describing a dataset or spreadsheet report you organized.',
    applyContact: 'careers@zamfaraagrocoop.ng',
  },
  {
    id: 'opp-cyber-scholarship',
    title: 'Youth Cybersecurity Foundations Scholarship',
    organization: 'Sahel Digital Trust Initiative',
    location: 'Online · Self-Paced + Live Labs',
    type: 'Scholarship',
    category: 'Cybersecurity',
    deadline: '2027-03-10',
    compensation: '100% exam voucher + lab access',
    eligibility: 'Youth aged 17–28 across Zamfara State pursuing defensive cybersecurity.',
    applicationUrl: 'mailto:scholarships@saheldigitaltrust.org',
    description:
      'Merit- and need-based scholarship covering hands-on defensive security labs and industry entry certification vouchers for learners aged 17–28.',
    requirements: [
      'Completed Cybersecurity & Digital Safety Essentials or equivalent',
      'Resident of Zamfara State or neighboring North-West states',
      'Short 150-word motivation statement',
    ],
    applicationInstructions:
      'Mark your interest here and prepare a brief statement explaining how you will share digital safety awareness locally.',
    applyContact: 'scholarships@saheldigitaltrust.org',
  },
  {
    id: 'opp-brand-design-intern',
    title: 'Brand & Social Media Design Apprentice',
    organization: 'Kaura Creative Studio',
    location: 'Kaura Namoda / Remote',
    type: 'Training Programme',
    category: 'Graphic Design',
    deadline: '2027-02-20',
    compensation: '₦50,000 / month stipend',
    eligibility: 'Aspiring graphic designers in Kaura Namoda and surrounding communities.',
    applicationUrl: 'mailto:studio@kauracreative.ng',
    description:
      'Work alongside senior brand designers producing clean social graphics, event identities, and packaging templates for local entrepreneurs.',
    requirements: [
      'Understanding of typography hierarchy and color contrast',
      '3 sample posters or brand concepts',
    ],
    applicationInstructions:
      'Share links or screenshots of three original layouts you created.',
    applyContact: 'studio@kauracreative.ng',
  },
  {
    id: 'opp-digital-marketing-assoc',
    title: 'Junior Digital Growth Associate',
    organization: 'Gusau Commerce Hub',
    location: 'Gusau, Zamfara',
    type: 'Employment',
    category: 'Digital Marketing',
    deadline: '2027-03-05',
    compensation: '₦95,000 / month',
    eligibility: 'Learners who completed Digital Marketing fundamentals and speak Hausa & English.',
    applicationUrl: 'mailto:jobs@gusaucommerce.ng',
    description:
      'Help local merchants set up online product catalogs, write clear customer messaging, and track weekly inquiry metrics.',
    requirements: [
      'Completed Digital Marketing fundamentals',
      'Clear Hausa and English communication skills',
    ],
    applicationInstructions:
      'Apply with a short example of how you would promote a local business online.',
    applyContact: 'jobs@gusaucommerce.ng',
  },
];
