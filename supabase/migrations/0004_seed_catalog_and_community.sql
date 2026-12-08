-- Zamfara Skills Hub: Seed Catalog (Courses, Lessons, Opportunities, Community & Notifications)

-- Courses
INSERT INTO public.courses (id, title, category, level, duration, instructor, description, objectives, image_url, certification_enabled, certification_rule, popularity)
VALUES
  (
    'uiux-foundations',
    'Mobile UI/UX Design Foundations',
    'UI/UX Design',
    'Beginner',
    '4 Weeks · 3.5 hrs',
    '{"name":"Amina Bello","role":"Senior Product Designer, Gusau Tech Collective","bio":"Designs accessible mobile products for emerging markets across Northern Nigeria."}'::jsonb,
    'Learn how to transform everyday community problems in Zamfara into clear mobile wireframes, readable typography hierarchies, and interactive Figma prototypes.',
    ARRAY[
      'Conduct lightweight user interviews with local learners and small business owners',
      'Structure mobile screens around ergonomic thumb zones and 44px touch targets',
      'Build reusable components, spacing grids, and high-contrast color systems',
      'Test a clickable prototype with five real users and iterate on feedback'
    ],
    '/src/assets/images/course_uiux_banner_1796650709186.jpg',
    true,
    'Complete all 4 lessons and pass the module review check.',
    98
  ),
  (
    'webdev-html-css-ts',
    'Modern Web Development with HTML, CSS & TypeScript',
    'Web Development',
    'Beginner',
    '6 Weeks · 5 hrs',
    '{"name":"Ibrahim Sani","role":"Lead Frontend Engineer, Northern Digital Labs","bio":"Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano."}'::jsonb,
    'Build fast, responsive websites from scratch using semantic HTML, modern Flexbox/Grid layouts, and clean TypeScript logic.',
    ARRAY[
      'Write semantic, accessible HTML5 document structures',
      'Build mobile-first responsive layouts using CSS Grid and Flexbox',
      'Add interactive state and form validation with TypeScript',
      'Optimize page assets so sites load fast over mobile networks'
    ],
    '/src/assets/images/course_webdev_banner_1796650709204.jpg',
    true,
    'Complete all 4 lessons and pass the knowledge check.',
    95
  ),
  (
    'data-analysis-spreadsheets-sql',
    'Practical Data Analysis with Spreadsheets & SQL',
    'Data Analysis',
    'Beginner',
    '5 Weeks · 4 hrs',
    '{"name":"Kabir Musa","role":"Data Analyst, Gusau Civic Data Initiative","bio":"Specializes in agricultural market analytics, public-sector reporting, and SQL training."}'::jsonb,
    'Clean messy records, calculate meaningful summaries, and answer real business questions using spreadsheets and structured SQL queries.',
    ARRAY[
      'Clean duplicate rows, missing dates, and inconsistent text formatting',
      'Write summary formulas (SUMIFS, COUNTIFS, XLOOKUP) and pivot tables',
      'Query relational tables with SELECT, WHERE, GROUP BY, and JOIN',
      'Present findings with honest, uncluttered charts'
    ],
    '/src/assets/images/course_data_banner_1796650709858.jpg',
    true,
    'Complete all 3 lessons and pass the final SQL check.',
    92
  ),
  (
    'graphic-design-brand-systems',
    'Graphic Design & Visual Brand Identity',
    'Graphic Design',
    'Beginner',
    '4 Weeks · 3 hrs',
    '{"name":"Zainab Danladi","role":"Creative Director, Craft & Type Studio","bio":"Helps local entrepreneurs and startups craft memorable logos and print collateral."}'::jsonb,
    'Master visual hierarchy, grid composition, color harmony, and logo craftsmanship for local SMEs, events, and digital campaigns.',
    ARRAY[
      'Balance positive and negative space in poster and flyer layouts',
      'Select readable font pairings for print and social graphics',
      'Design scalable vector marks that stay crisp in monochrome'
    ],
    NULL,
    true,
    'Complete all 3 lessons to unlock your course certificate.',
    88
  ),
  (
    'digital-marketing-growth',
    'Digital Marketing for Growing Businesses',
    'Digital Marketing',
    'Beginner',
    '3 Weeks · 2.5 hrs',
    '{"name":"Sadiq Umar","role":"Growth Strategist, Arewa Commerce Network","bio":"Advises SMEs across Northern Nigeria on customer acquisition and WhatsApp commerce."}'::jsonb,
    'Learn practical audience targeting, content calendars, local SEO, and analytics tracking to help businesses grow ethically online.',
    ARRAY[
      'Define ideal customer personas and value propositions',
      'Plan consistent weekly content across search and social channels',
      'Measure conversion rates instead of vanity view counts'
    ],
    NULL,
    false,
    'Certificate verification rules are currently being finalized for this track.',
    85
  ),
  (
    'cybersecurity-essentials',
    'Cybersecurity & Digital Safety Essentials',
    'Cybersecurity',
    'Intermediate',
    '4 Weeks · 3.5 hrs',
    '{"name":"Fatima Lawal","role":"Information Security Specialist","bio":"Trains youth hubs and SMEs in threat awareness, account hardening, and secure operations."}'::jsonb,
    'Protect personal accounts, spot phishing attempts, secure Wi-Fi networks, and understand core defensive security principles.',
    ARRAY[
      'Detect phishing links, social engineering, and credential harvesting',
      'Configure multi-factor authentication and password managers',
      'Understand HTTPS, encryption basics, and safe device hygiene'
    ],
    NULL,
    true,
    'Complete all 3 lessons and pass the incident scenario check.',
    90
  ),
  (
    'webdev-react-spa',
    'Interactive Apps with React & API Integration',
    'Web Development',
    'Intermediate',
    '5 Weeks · 4.5 hrs',
    '{"name":"Ibrahim Sani","role":"Lead Frontend Engineer, Northern Digital Labs","bio":"Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano."}'::jsonb,
    'Step up from static web pages to component-driven React interfaces that fetch live data and handle loading and error states cleanly.',
    ARRAY[
      'Compose reusable React components with clean TypeScript props',
      'Manage user state with useState and useEffect hooks',
      'Integrate REST APIs with proper loading and empty states'
    ],
    NULL,
    true,
    'Complete both lessons to earn your track certificate.',
    87
  ),
  (
    'uiux-design-systems',
    'Design Systems & Figma Component Libraries',
    'UI/UX Design',
    'Intermediate',
    '4 Weeks · 3 hrs',
    '{"name":"Amina Bello","role":"Senior Product Designer, Gusau Tech Collective","bio":"Designs accessible mobile products for emerging markets across Northern Nigeria."}'::jsonb,
    'Scale your UI craft by building reusable tokens, button variants, form patterns, and clear documentation for engineering teams.',
    ARRAY[
      'Organize color, spacing, and typography tokens systematically',
      'Build auto-layout Figma components with clean variants',
      'Hand off developer-ready specs without ambiguity'
    ],
    NULL,
    true,
    'Complete all lessons to qualify for certification.',
    84
  )
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      category = EXCLUDED.category,
      level = EXCLUDED.level,
      duration = EXCLUDED.duration,
      instructor = EXCLUDED.instructor,
      description = EXCLUDED.description,
      objectives = EXCLUDED.objectives,
      image_url = EXCLUDED.image_url,
      certification_enabled = EXCLUDED.certification_enabled,
      certification_rule = EXCLUDED.certification_rule,
      popularity = EXCLUDED.popularity;

-- Lessons
INSERT INTO public.lessons (id, course_id, sort_order, title, duration_minutes, type, summary, content, key_takeaways, video_highlights, quiz_question)
VALUES
  ('uiux-1', 'uiux-foundations', 1, 'Understanding User Needs & Problem Framing', 18, 'reading',
   'Discover how human-centered research uncovers real obstacles before opening any design tool.',
   ARRAY['Great digital products start by listening closely to the people who will use them every day. Before sketching screens, ask what task a learner or merchant is trying to finish and what slows them down—such as slow 3G connectivity, small smartphone screens, or unfamiliar jargon.','Write a concise Problem Statement that names the user, their goal, and the barrier. For example: "Young tailors in Gusau need a quick way to send measurement receipts over mobile data without losing customer records."'],
   ARRAY['Observe real workflows before designing solutions.','Design for low-bandwidth and daylight readability first.','Keep problem statements specific and measurable.'],
   NULL,
   '{"prompt":"What is the most important step before drawing UI wireframes?","options":["Picking brand gradients and animations","Understanding the user goal and real-world constraints","Writing backend database code"],"correctIndex":1,"explanation":"Clarifying user goals and constraints ensures every screen solves an actual need."}'::jsonb),
  ('uiux-2', 'uiux-foundations', 2, 'Mobile Layout Grids & Thumb-Zone Ergonomics', 22, 'video',
   'Organize navigation bars, cards, and primary buttons where thumbs reach comfortably.',
   ARRAY['Most learners interact with smartphones one-handed. Keep primary navigation tabs and high-priority action buttons in the lower third of the screen, and reserve the top header for titles and secondary actions.','Ensure every clickable button or row has at least a 44×44px tap area with generous spacing so users never tap the wrong option accidentally.'],
   ARRAY['Use an 8px spatial rhythm for consistent padding and gaps.','Maintain 44px minimum touch targets on mobile controls.','Limit bottom navigation to 3–5 clear destinations.'],
   ARRAY['00:00 — Anatomy of a 375px smartphone viewport','04:15 — Natural thumb arc vs. hard-to-reach corners','09:40 — Converting a cluttered menu into 5 clean tabs'],
   NULL),
  ('uiux-3', 'uiux-foundations', 3, 'Typography, Contrast & Accessible Color', 20, 'reading',
   'Pair readable fonts and maintain WCAG AA contrast for crisp outdoor legibility.',
   ARRAY['A readable interface depends on clear size contrast between headings, body copy, and supporting metadata. Avoid setting body text smaller than 14px–16px, and separate metadata cleanly with middots rather than cluttered boxes.','Never rely on color alone to signal success or error states—always pair color with an explicit label or clear icon.'],
   ARRAY['Maintain at least 4.5:1 contrast for body text.','Use tabular numerals for progress percentages and scores.','Pair semantic colors with descriptive text labels.'],
   NULL, NULL),
  ('uiux-4', 'uiux-foundations', 4, 'Interactive Prototyping & Usability Check', 25, 'exercise',
   'Connect your wireframes into a testable user journey and validate navigation clarity.',
   ARRAY['Link your Onboarding, Home Dashboard, and Course Detail frames into a complete flow. Ask a friend to complete a task—such as finding and enrolling in a course—without giving them hints.','Note where they hesitate or tap the wrong label. Simplifying a single confusing button label often doubles task completion.'],
   ARRAY['Test real tasks, not individual screens in isolation.','Watch where users hesitate rather than defending your layout.'],
   NULL,
   '{"prompt":"When running a usability test with a new learner, what should you do?","options":["Explain every button before they touch the screen","Give them a realistic task and observe where they hesitate","Ask only whether they like the colors"],"correctIndex":1,"explanation":"Observing unguided task completion reveals genuine navigation friction."}'::jsonb),

  ('web-1', 'webdev-html-css-ts', 1, 'Semantic HTML & Accessible Document Structure', 20, 'reading',
   'Use landmark tags like header, main, nav, and section to build solid web foundations.',
   ARRAY['Semantic HTML communicates meaning to browsers, search engines, and screen readers alike. Using <button> for actions and <a href> for links guarantees keyboard navigation works automatically without extra scripts.','Always connect form inputs to explicit <label> elements so mobile users can tap the label to focus the input field.'],
   ARRAY['Prefer native <button> and <a> tags over clickable <div> elements.','Structure pages with one clear <h1> and logical heading levels.'],
   NULL, NULL),
  ('web-2', 'webdev-html-css-ts', 2, 'Responsive Layouts with Flexbox & CSS Grid', 25, 'video',
   'Design layouts that adapt seamlessly from 375px phones to 1440px desktop monitors.',
   ARRAY['Start with single-column mobile styles so content stacks cleanly without horizontal scrolling. Then use responsive breakpoints to expand into multi-column grids on tablets and desktops.','Use CSS Grid for two-dimensional card galleries and Flexbox for aligning buttons, icons, and navigation bars.'],
   ARRAY['Mobile-first breakpoints keep CSS concise and fast.','Avoid fixed pixel widths that overflow narrow phone screens.'],
   ARRAY['00:00 — Flex direction, gaps, and alignment','06:20 — Responsive CSS Grid with auto-fit columns','12:10 — Testing 375px mobile vs 1280px desktop views'],
   NULL),
  ('web-3', 'webdev-html-css-ts', 3, 'TypeScript Essentials & Safe DOM Interactions', 28, 'reading',
   'Catch bugs early with TypeScript interfaces and clean event handlers.',
   ARRAY['TypeScript adds static types on top of JavaScript so your editor catches typos and missing properties before your code ever reaches a user browser.','Define explicit interfaces for course records, form state, and API responses to keep your codebase predictable as it grows.'],
   ARRAY['Type your data models cleanly with interface and type aliases.','Validate user inputs before submitting requests.'],
   NULL,
   '{"prompt":"Why is TypeScript useful when building larger web apps?","options":["It replaces HTML and CSS completely","It catches data type mismatches before runtime","It automatically deploys apps without a server"],"correctIndex":1,"explanation":"Type checking verifies shapes of objects and functions during development."}'::jsonb),
  ('web-4', 'webdev-html-css-ts', 4, 'Low-Bandwidth Web Performance Checklist', 18, 'exercise',
   'Keep bundles small and images optimized for learners on mobile data.',
   ARRAY['Compress photography, defer non-critical scripts, and avoid unnecessary heavy libraries. Fast initial loads respect learners'' data plans and battery life.'],
   ARRAY['Optimize image dimensions and formats.','Keep interactive feedback under 200ms.'],
   NULL, NULL),

  ('data-1', 'data-analysis-spreadsheets-sql', 1, 'Cleaning & Structuring Messy Datasets', 20, 'reading',
   'Turn raw survey responses and sales logs into tidy, analysis-ready tables.',
   ARRAY['Data analysts spend significant time preparing data before making a single chart. Standardize date formats (YYYY-MM-DD), trim extra spaces, and keep one consistent unit per column.','Never overwrite your raw source sheet—always preserve an untouched original tab and perform cleaning in a working copy.'],
   ARRAY['Keep one observation per row and one variable per column.','Preserve raw source data before applying transformations.'],
   NULL, NULL),
  ('data-2', 'data-analysis-spreadsheets-sql', 2, 'Aggregations, Pivot Tables & Metrics', 24, 'video',
   'Summarize thousands of records by LGA, month, or category in seconds.',
   ARRAY['Pivot tables let you group transactions by region or product line without writing complex formulas. Always pair averages with medians when outliers might skew your summary.'],
   ARRAY['Compare totals, averages, and counts side by side.','Check sample sizes before drawing conclusions.'],
   ARRAY['00:00 — Structuring a clean regional sales table','05:30 — Building a multi-dimension Pivot Table','11:00 — Choosing bar charts vs. line charts'],
   NULL),
  ('data-3', 'data-analysis-spreadsheets-sql', 3, 'Essential SQL Queries for Analysts', 26, 'exercise',
   'Filter, sort, and aggregate database tables with SELECT, WHERE, and GROUP BY.',
   ARRAY['SQL lets you ask direct questions of large databases. Start by selecting specific columns instead of SELECT *, filter with WHERE, and aggregate counts with GROUP BY.'],
   ARRAY['SELECT specifies columns; WHERE filters rows; GROUP BY summarizes groups.','Always verify row counts after joining tables.'],
   NULL,
   '{"prompt":"Which SQL clause groups rows together so you can compute totals per category?","options":["ORDER BY","GROUP BY","LIMIT"],"correctIndex":1,"explanation":"GROUP BY aggregates rows sharing a column value for functions like COUNT() or SUM()."}'::jsonb),

  ('gd-1', 'graphic-design-brand-systems', 1, 'Visual Hierarchy & Composition Grids', 18, 'reading',
   'Guide the viewer''s eye from headline to key message in under three seconds.',
   ARRAY['When every element shouts in the same font size, nothing stands out. Establish three clear levels: primary focal headline, supporting detail, and call-to-action.'],
   ARRAY['Leave 30%–40% breathing room around dense text blocks.','Align elements to a consistent column grid.'],
   NULL, NULL),
  ('gd-2', 'graphic-design-brand-systems', 2, 'Color Psychology & Print-Safe Palettes', 20, 'reading',
   'Combine neutral backdrops with disciplined accent hues for digital and print.',
   ARRAY['Limit a brand palette to one dominant neutral, one structural tone, and one primary accent. Always test designs in grayscale to verify contrast works without color.'],
   ARRAY['Check contrast in grayscale before finalizing.','Separate RGB (screens) from CMYK (print) exports.'],
   NULL, NULL),
  ('gd-3', 'graphic-design-brand-systems', 3, 'Vector Logos & Brand Guidelines', 24, 'exercise',
   'Craft simple geometric marks that stay recognizable at 24px favicon size.',
   ARRAY['A strong logo works cleanly in black-and-white before any colors are added. Avoid ultra-thin lines or complex gradients that disappear on small mobile screens.'],
   ARRAY['Design logos in vector format for infinite scaling.','Test legibility at both billboard and mobile icon sizes.'],
   NULL, NULL),

  ('dm-1', 'digital-marketing-growth', 1, 'Audience Research & Value Messaging', 16, 'reading',
   'Speak directly to customer needs rather than listing generic product features.',
   ARRAY['Effective marketing answers three questions fast: who is this for, what problem does it solve today, and how do I take the next step?'],
   ARRAY['Lead with customer outcomes, not buzzwords.','Keep calls-to-action direct and friction-free.'],
   NULL, NULL),
  ('dm-2', 'digital-marketing-growth', 2, 'Local Search & Content Planning', 20, 'reading',
   'Help customers in Zamfara find local services through clear listings and helpful guides.',
   ARRAY['Complete business profiles, accurate opening hours, and helpful answers to common customer questions build lasting organic trust.'],
   ARRAY['Maintain consistent business details across directories.','Track inquiries and sign-ups, not just impressions.'],
   NULL, NULL),

  ('sec-1', 'cybersecurity-essentials', 1, 'Phishing Defense & Social Engineering', 18, 'reading',
   'Identify urgent fake messages, spoofed domains, and OTP scams before clicking.',
   ARRAY['Attackers rarely break encryption first—they persuade people to hand over passwords or one-time verification codes. Always inspect the exact sender domain and never share OTP codes over phone or chat.'],
   ARRAY['Urgency and fear are common social engineering triggers.','Verify requests through a separate official channel.'],
   NULL,
   '{"prompt":"You receive an urgent message asking you to confirm your bank OTP on an unfamiliar link. What should you do?","options":["Reply immediately so your account is not locked","Ignore the link and contact the institution via its official app or number","Forward the OTP to verify it is real"],"correctIndex":1,"explanation":"Legitimate institutions never ask for your OTP via unsolicited links."}'::jsonb),
  ('sec-2', 'cybersecurity-essentials', 2, 'Account Hardening & Multi-Factor Authentication', 20, 'reading',
   'Use unique passphrases and authenticator apps to block credential stuffing.',
   ARRAY['Reusing one password across websites means a single breach exposes every account. Combine unique 14+ character passphrases with app-based MFA.'],
   ARRAY['Never reuse passwords across email, banking, and learning accounts.','Prefer authenticator apps over SMS codes where supported.'],
   NULL, NULL),
  ('sec-3', 'cybersecurity-essentials', 3, 'Network Safety & Secure Browsing', 22, 'exercise',
   'Audit public Wi-Fi risks, software updates, and encrypted connections.',
   ARRAY['Keep operating systems and browsers updated so known vulnerabilities are patched automatically. Avoid sensitive transactions on untrusted public hotspots.'],
   ARRAY['Enable automatic security updates on phones and laptops.','Verify HTTPS lock indicators before entering credentials.'],
   NULL, NULL),

  ('react-1', 'webdev-react-spa', 1, 'Component Architecture & State Flow', 24, 'reading',
   'Break complex screens into small, focused components with predictable state.',
   ARRAY['Keep state as close as possible to where it is needed, and lift shared state up only when multiple views depend on it.'],
   ARRAY['Design pure presentational components whenever possible.','Avoid duplicating derived state values.'],
   NULL, NULL),
  ('react-2', 'webdev-react-spa', 2, 'Fetching APIs with Resilient Error States', 26, 'exercise',
   'Display clear feedback when requests are loading, empty, or offline.',
   ARRAY['Learners on unstable connections need clear retry buttons and honest feedback rather than blank white screens.'],
   ARRAY['Always handle loading, empty, and error states explicitly.','Clean up in-flight requests when components unmount.'],
   NULL, NULL),

  ('ds-1', 'uiux-design-systems', 1, 'Design Tokens & Naming Discipline', 20, 'reading',
   'Name tokens by semantic purpose rather than raw hex shades.',
   ARRAY['Semantic names like surface-primary or accent-action make updating themes and maintaining consistency effortless across teams.'],
   ARRAY['Separate primitive values from semantic UI tokens.','Document spacing and radius rules clearly.'],
   NULL, NULL),
  ('ds-2', 'uiux-design-systems', 2, 'Accessible Component Variants & Handoff', 22, 'exercise',
   'Cover default, hover, focus, disabled, and error states for every interactive control.',
   ARRAY['Developers should never have to guess what happens when a button is loading or an email input is invalid.'],
   ARRAY['Include focus-visible outlines in every interactive component.','Annotate responsive behavior before handoff.'],
   NULL, NULL)
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      duration_minutes = EXCLUDED.duration_minutes,
      type = EXCLUDED.type,
      summary = EXCLUDED.summary,
      content = EXCLUDED.content,
      key_takeaways = EXCLUDED.key_takeaways,
      video_highlights = EXCLUDED.video_highlights,
      quiz_question = EXCLUDED.quiz_question;

-- Opportunities
INSERT INTO public.opportunities (id, title, organization, location, type, category, deadline, compensation, description, requirements, application_instructions, apply_contact)
VALUES
  ('opp-gusau-uiux-intern', 'Junior UI/UX Design Intern', 'Savannah Civic Digital Lab', 'Gusau, Zamfara (Hybrid)', 'Internship', 'UI/UX Design', '2027-02-15', '₦65,000 / month stipend',
   'Join a 12-week paid internship collaborating with product mentors to design citizen service portals and mobile tools for SMEs in Zamfara State.',
   ARRAY['Completed foundational UI/UX training or equivalent portfolio','Familiarity with wireframing and Figma auto-layout','Resident in or able to commute to Gusau 2 days per week'],
   'Prepare a 2-page PDF or link to one mobile case study showing your problem statement and wireframes.',
   'talent@savannahciviclab.ng'),
  ('opp-frontend-fellowship', 'Northern Nigeria Web Engineering Fellowship', 'Arewa Innovation Network', 'Remote · Zamfara Cohort', 'Training Programme', 'Web Development', '2027-01-30', 'Full tuition + data allowance',
   'An intensive 8-week mentorship cohort pairing emerging frontend developers in Zamfara with senior Nigerian engineers on real open-source projects.',
   ARRAY['Basic knowledge of HTML, CSS, and JavaScript or TypeScript','Access to a laptop or community hub workstation 10 hrs/week','Strong commitment to peer code reviews'],
   'Submit your application profile along with a short summary of one web page you built.',
   'fellowships@arewainnovation.org'),
  ('opp-data-junior-analyst', 'Entry-Level Operations Data Assistant', 'Zamfara Agro-Logistics Co-op', 'Talata Mafara / Hybrid', 'Entry-Level Job', 'Data Analysis', '2027-02-28', '₦120,000 / month',
   'Support weekly supply tracking, inventory reporting, and clean spreadsheet dashboards for regional grain and produce cooperatives.',
   ARRAY['Strong spreadsheet skills (lookup formulas, pivot tables)','Basic SQL querying familiarity is an advantage','Attention to accuracy and clear written reporting'],
   'Submit your CV and a brief note describing a dataset or spreadsheet report you organized.',
   'careers@zamfaraagrocoop.ng'),
  ('opp-cyber-scholarship', 'Youth Cybersecurity Foundations Scholarship', 'Sahel Digital Trust Initiative', 'Online · Self-Paced + Live Labs', 'Scholarship', 'Cybersecurity', '2027-03-10', '100% exam voucher + lab access',
   'Merit- and need-based scholarship covering hands-on defensive security labs and industry entry certification vouchers for learners aged 17–28.',
   ARRAY['Completed Cybersecurity & Digital Safety Essentials or equivalent','Resident of Zamfara State or neighboring North-West states','Short 150-word motivation statement'],
   'Mark your interest here and prepare a brief statement explaining how you will share digital safety awareness locally.',
   'scholarships@saheldigitaltrust.org'),
  ('opp-brand-design-intern', 'Brand & Social Media Design Apprentice', 'Kaura Creative Studio', 'Kaura Namoda / Remote', 'Internship', 'Graphic Design', '2027-02-20', '₦50,000 / month stipend',
   'Work alongside senior brand designers producing clean social graphics, event identities, and packaging templates for local entrepreneurs.',
   ARRAY['Understanding of typography hierarchy and color contrast','3 sample posters or brand concepts'],
   'Share links or screenshots of three original layouts you created.',
   'studio@kauracreative.ng'),
  ('opp-digital-marketing-assoc', 'Junior Digital Growth Associate', 'Gusau Commerce Hub', 'Gusau, Zamfara', 'Entry-Level Job', 'Digital Marketing', '2027-03-05', '₦95,000 / month',
   'Help local merchants set up online product catalogs, write clear customer messaging, and track weekly inquiry metrics.',
   ARRAY['Completed Digital Marketing fundamentals','Clear Hausa and English communication skills'],
   'Apply with a short example of how you would promote a local business online.',
   'jobs@gusaucommerce.ng')
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      organization = EXCLUDED.organization,
      location = EXCLUDED.location,
      type = EXCLUDED.type,
      category = EXCLUDED.category,
      deadline = EXCLUDED.deadline,
      compensation = EXCLUDED.compensation,
      description = EXCLUDED.description,
      requirements = EXCLUDED.requirements,
      application_instructions = EXCLUDED.application_instructions,
      apply_contact = EXCLUDED.apply_contact;

-- Initial Community Posts
INSERT INTO public.community_posts (legacy_id, author_name, author_role, is_announcement, category, title, body, created_at)
VALUES
  ('post-announce-1', 'Zamfara Skills Hub Team', 'Hub Coordinator · Gusau', true, 'Announcement',
   'Cohort 4 Digital Skills Mentorship Clinics Open in Gusau & Kaura Namoda',
   'Weekly peer study circles and portfolio reviews run every Saturday from 10:00 AM. Bring your course notes or questions—beginners across all six skill tracks are welcome.',
   '2026-12-05T09:00:00.000Z'),
  ('post-question-1', 'Maryam Garba', 'UI/UX Design Track · Talata Mafara', false, 'Question',
   'Tips for testing mobile prototypes on slower 3G connections?',
   'I am designing a market price tracker for farmers around Talata Mafara. What image sizes and font weights keep screens fast for learners using basic Android phones?',
   '2026-12-06T14:20:00.000Z'),
  ('post-share-1', 'Bashir Abubakar', 'Data Analysis Learner · Bungudu', false, 'Experience',
   'Completed my first regional produce spreadsheet cleanup',
   'Applied the raw-tab backup rule and GROUP BY summaries from the Data Analysis track to organize 400 cooperative receipts. Ready to tackle the SQL check next!',
   '2026-12-06T18:45:00.000Z')
ON CONFLICT (legacy_id) DO NOTHING;

-- Initial Replies
INSERT INTO public.community_replies (legacy_id, post_id, author_name, author_role, body, created_at)
SELECT 'rep-1', id, 'Yusuf Lawali', 'Web Development Learner',
       'Attended last Saturday in Gusau—the TypeScript layout walkthrough really helped me fix my responsive grid.',
       '2026-12-05T12:30:00.000Z'
FROM public.community_posts WHERE legacy_id = 'post-announce-1'
ON CONFLICT (legacy_id) DO NOTHING;

INSERT INTO public.community_replies (legacy_id, post_id, author_name, author_role, body, created_at)
SELECT 'rep-2', id, 'Amina Bello', 'UI/UX Instructor',
       'Keep hero assets under 120KB, avoid heavy custom icon packs, and use system-friendly spacing with clear text labels so pages remain usable even before images finish loading.',
       '2026-12-06T15:10:00.000Z'
FROM public.community_posts WHERE legacy_id = 'post-question-1'
ON CONFLICT (legacy_id) DO NOTHING;

-- Initial Notifications
INSERT INTO public.notifications (id, title, message, type, target_tab, created_at)
VALUES
  ('notif-1', 'New Course Added: Design Systems & Figma Libraries',
   'Build reusable tokens and accessible component variants in our new intermediate UI/UX track.',
   'course', 'explore', '2026-12-06T08:00:00.000Z'),
  ('notif-2', 'Opportunity Deadline Approaching',
   'Applications for the Northern Nigeria Web Engineering Fellowship close on January 30.',
   'opportunity', 'opportunities', '2026-12-06T10:30:00.000Z'),
  ('notif-3', 'Daily Learning Reminder',
   'Set aside 20 minutes today to complete your next lesson and keep your streak moving.',
   'reminder', 'learning', '2026-12-07T06:00:00.000Z'),
  ('notif-4', 'Community Announcement',
   'Saturday mentorship clinics in Gusau and Kaura Namoda are now open for learners.',
   'announcement', 'home', '2026-12-05T09:15:00.000Z')
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      message = EXCLUDED.message,
      type = EXCLUDED.type,
      target_tab = EXCLUDED.target_tab;
