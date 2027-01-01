/**
 * Idempotent Seed Script
 * Populates Supabase PostgreSQL with the exact existing portfolio content
 * extracted from views/Home.html and static/Vaibhav_Joyashi_Full_Stack_Developer.pdf.
 *
 * Usage:
 *   node scripts/seed.js
 *   node scripts/seed.js --upload-assets   (also uploads static images/resume to Supabase Storage)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'portfolio-media';
const UPLOAD_ASSETS = process.argv.includes('--upload-assets');

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env before running seed.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf'
};

async function resolveAssetUrl(localFileName, folder = 'seed') {
  const cleanName = localFileName.replace(/^\/+/, '');
  if (!UPLOAD_ASSETS) {
    return '/' + cleanName;
  }

  const localPath = path.join(__dirname, '..', 'static', cleanName);
  if (!fs.existsSync(localPath)) {
    console.warn(`Asset not found locally, keeping relative path: ${cleanName}`);
    return '/' + cleanName;
  }

  const ext = path.extname(cleanName).toLowerCase();
  const contentType = MIME_MAP[ext] || 'application/octet-stream';
  const storagePath = `${folder}/${cleanName}`;
  const buffer = fs.readFileSync(localPath);

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: true });

  if (error) {
    console.warn(`Upload failed for ${cleanName} (${error.message}), keeping local path.`);
    return '/' + cleanName;
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  console.log(`Uploaded asset: ${storagePath}`);
  return data.publicUrl;
}

async function seedIfEmpty(table, rows) {
  const { count, error: countErr } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (countErr) {
    throw new Error(`Count check failed on ${table}: ${countErr.message}`);
  }

  if (count && count > 0) {
    console.log(`Skipping ${table}: already contains ${count} row(s).`);
    return;
  }

  const { error } = await supabase.from(table).insert(rows);
  if (error) {
    throw new Error(`Insert failed on ${table}: ${error.message}`);
  }
  console.log(`Seeded ${table}: ${rows.length} row(s).`);
}

async function main() {
  console.log('Starting portfolio database seed...');
  console.log(UPLOAD_ASSETS ? `Mode: uploading assets to bucket "${BUCKET}"` : 'Mode: keeping existing /static URLs (pass --upload-assets to upload to Supabase Storage)');

  const [
    avatarUrl,
    resumeUrl,
    internshipCertUrl,
    cloudKitchenImg,
    quizAiImg,
    menShopImg,
    hotstarImg,
    watchImg,
    ijsrstCertImg,
    sqlCertImg,
    uiuxCertImg,
    webCertImg,
    nptelCertImg,
    gttCertImg
  ] = await Promise.all([
    resolveAssetUrl('avtar.png', 'profile'),
    resolveAssetUrl('Vaibhav_Joyashi_Full_Stack_Developer.pdf', 'resume'),
    resolveAssetUrl('Internship-certificate.jpg', 'certificates'),
    resolveAssetUrl('CloudKitech.png', 'projects'),
    resolveAssetUrl('QuizAI.png', 'projects'),
    resolveAssetUrl('MenShop.png', 'projects'),
    resolveAssetUrl('HotstarImg.png', 'projects'),
    resolveAssetUrl('Watch.png', 'projects'),
    resolveAssetUrl('ijsrstCertificate.jpg', 'certificates'),
    resolveAssetUrl('sql.jpg', 'certificates'),
    resolveAssetUrl('uiux.jpg', 'certificates'),
    resolveAssetUrl('web_page.jpg', 'certificates'),
    resolveAssetUrl('NPTEL.jpg', 'certificates'),
    resolveAssetUrl('GTT.png', 'certificates')
  ]);

  // 1. Profile (singleton id=1)
  const { error: profileErr } = await supabase.from('profile').upsert({
    id: 1,
    full_name: 'Vaibhav Joyashi',
    brand_initials: 'V.J',
    professional_title: 'Full Stack Developer & Digital Designer',
    hero_headline_prefix: 'Hi, I Am',
    hero_subheadline_prefix: 'A',
    hero_subheadline_highlight: 'creative developer',
    hero_subheadline_suffix: '& digital designer',
    introduction:
      'I design and develop responsive, scalable, and user-focused web applications using modern technologies. From intuitive front-end interfaces to robust back-end systems, I transform ideas into impactful digital solutions.',
    about_heading: 'Turning ambitious ideas into exceptional digital products.',
    about_description:
      'With a background in BSC-IT and an MCA journey, I enjoy building modern web applications that balance clean architecture, elegant interfaces, and intelligent automation. Experienced in Java, Spring Boot, React.js, Node.js, PHP, ASP.NET MVC, MySQL, and MongoDB.',
    availability_text: 'Available for work',
    is_available: true,
    contact_intro:
      "My inbox is always open. Whether you have a project, a job opportunity, a collaboration idea, or simply want to say hello, I'd love to hear from you. Feel free to reach out, and I'll get back to you as soon as possible.",
    profile_image_url: avatarUrl,
    resume_url: resumeUrl,
    email: 'vaibhavjoyashi.work@gmail.com',
    phone: '+91 7083601691',
    location: 'Ratnagiri, Maharashtra, India',
    linkedin_url: 'https://www.linkedin.com/in/vaibhav-joyashi107/',
    github_url: 'https://github.com/VaibhavJoyashi9',
    twitter_url: '',
    website_url: '',
    extra_social_links: [],
    languages: ['English', 'Hindi', 'Marathi']
  }, { onConflict: 'id' });
  if (profileErr) throw new Error(`Profile upsert failed: ${profileErr.message}`);
  console.log('Upserted profile.');

  // 2. Site settings (singleton id=1)
  const { error: settingsErr } = await supabase.from('site_settings').upsert({
    id: 1,
    site_title: 'Vaibhav Joyashi — Full Stack Developer Portfolio',
    meta_description:
      'Portfolio of Vaibhav Joyashi, a Full Stack Developer skilled in React.js, Node.js, Java, Spring Boot, PHP, MySQL, MongoDB, and modern responsive web applications.',
    meta_keywords:
      'Vaibhav Joyashi, Full Stack Developer, Web Developer, React, Node.js, Java, Spring Boot, Ratnagiri, Portfolio',
    favicon_url: avatarUrl,
    og_image_url: avatarUrl,
    accent_color: '#9AD85D',
    theme_mode: 'dark',
    cta_heading:
      'Turning ideas into digital experiences. Open to freelance work, exciting projects, and career opportunities.',
    footer_note: 'Vaibhav Joyashi',
    show_services: false,
    show_publications: true,
    show_faqs: true
  }, { onConflict: 'id' });
  if (settingsErr) throw new Error(`site_settings upsert failed: ${settingsErr.message}`);
  console.log('Upserted site_settings.');

  // 3. Chatbot settings (singleton id=1) — preserves any existing encrypted key
  const { data: existingBot } = await supabase
    .from('chatbot_settings')
    .select('id')
    .eq('id', 1)
    .maybeSingle();

  if (!existingBot) {
    const { error: botErr } = await supabase.from('chatbot_settings').insert({
      id: 1,
      is_enabled: true,
      bot_name: 'ZOZO',
      welcome_message:
        "Hi! I'm **ZOZO**, Vaibhav's cute AI robot guide. Ask me about his skills, projects, internship experience, education, publication, or how to get in touch!",
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      system_instructions:
        "You are a concise, helpful, professional AI assistant on Vaibhav Joyashi's portfolio website. Answer strictly using the live portfolio data provided in context. Never invent projects, companies, skills, dates, grades, or personal facts. If something is not published in the portfolio context, politely state that the information is not available on the website and invite the visitor to reach out via the contact section.",
      suggested_questions: [
        'What technologies does Vaibhav work with?',
        'Tell me about his featured projects',
        'What did he do during his internship?',
        'How can I contact Vaibhav?'
      ]
    });
    if (botErr) throw new Error(`chatbot_settings insert failed: ${botErr.message}`);
    console.log('Seeded chatbot_settings.');
  } else {
    console.log('Skipping chatbot_settings: already exists.');
  }

  // 4. Skills (from Home.html marquee + resume PDF)
  await seedIfEmpty('skills', [
    { name: 'HTML5', category: 'Frontend', proficiency: 95, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg', show_in_marquee: true, sort_order: 1 },
    { name: 'CSS3', category: 'Frontend', proficiency: 92, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg', show_in_marquee: true, sort_order: 2 },
    { name: 'JavaScript', category: 'Frontend', proficiency: 90, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg', show_in_marquee: true, sort_order: 3 },
    { name: 'React.js', category: 'Frontend', proficiency: 85, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg', show_in_marquee: true, sort_order: 4 },
    { name: 'Tailwind CSS', category: 'Frontend', proficiency: 88, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg', show_in_marquee: true, sort_order: 5 },
    { name: 'Bootstrap', category: 'Frontend', proficiency: 90, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg', show_in_marquee: true, sort_order: 6 },
    { name: 'GSAP', category: 'Frontend', proficiency: 78, icon_url: 'https://cdn.simpleicons.org/greensock/88CE02', show_in_marquee: true, sort_order: 7 },
    { name: 'Node.js', category: 'Backend', proficiency: 84, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg', show_in_marquee: true, sort_order: 8 },
    { name: 'Java', category: 'Backend', proficiency: 85, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg', show_in_marquee: true, sort_order: 9 },
    { name: 'Spring Boot', category: 'Backend', proficiency: 76, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/spring/spring-original.svg', show_in_marquee: true, sort_order: 10 },
    { name: 'Python', category: 'Backend', proficiency: 80, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg', show_in_marquee: true, sort_order: 11 },
    { name: 'Flask', category: 'Backend', proficiency: 74, icon_url: 'https://cdn.simpleicons.org/flask/ffffff', show_in_marquee: false, sort_order: 12 },
    { name: 'Django', category: 'Backend', proficiency: 70, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/django/django-plain.svg', show_in_marquee: false, sort_order: 13 },
    { name: 'PHP', category: 'Backend', proficiency: 82, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/php/php-original.svg', show_in_marquee: true, sort_order: 14 },
    { name: 'Laravel', category: 'Backend', proficiency: 75, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/laravel/laravel-original.svg', show_in_marquee: false, sort_order: 15 },
    { name: 'ASP.NET MVC', category: 'Backend', proficiency: 76, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dot-net/dot-net-original.svg', show_in_marquee: false, sort_order: 16 },
    { name: 'MySQL', category: 'Database', proficiency: 88, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg', show_in_marquee: true, sort_order: 17 },
    { name: 'MongoDB', category: 'Database', proficiency: 82, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mongodb/mongodb-original.svg', show_in_marquee: true, sort_order: 18 },
    { name: 'Git & GitHub', category: 'Tools & QA', proficiency: 88, icon_url: 'https://cdn.simpleicons.org/github/ffffff', show_in_marquee: true, sort_order: 19 },
    { name: 'GitLab', category: 'Tools & QA', proficiency: 80, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/gitlab/gitlab-original.svg', show_in_marquee: false, sort_order: 20 },
    { name: 'Selenium', category: 'Tools & QA', proficiency: 72, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/selenium/selenium-original.svg', show_in_marquee: false, sort_order: 21 },
    { name: 'Figma', category: 'Tools & QA', proficiency: 78, icon_url: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/figma/figma-original.svg', show_in_marquee: false, sort_order: 22 }
  ]);

  // 5. Experiences (corrected end date June 2026 per resume PDF)
  await seedIfEmpty('experiences', [
    {
      job_title: 'Frontend Development Intern',
      company: 'Pleximus INC',
      location: 'Ratnagiri, Maharashtra',
      employment_type: 'Internship',
      start_date: 'Dec 2025',
      end_date: 'Jun 2026',
      is_current: false,
      description: 'Focused on responsive web application development, UI/UX quality, full-stack collaboration, and SDLC practices.',
      contributions: [
        'Developed and maintained 5+ responsive web applications using HTML, CSS, Tailwind CSS, JavaScript, and Bootstrap, ensuring seamless cross-device compatibility.',
        'Designed intuitive, responsive, and accessible user interfaces while collaborating with backend developers on PHP and Laravel applications to deliver integrated full-stack features.',
        'Utilized Git and GitLab for version control, code management, and efficient collaboration across multiple development sprints.',
        'Debugged, tested, and optimized web applications to improve performance, usability, and overall user experience.',
        'Contributed throughout the Software Development Life Cycle (SDLC), including requirement analysis, feature implementation, problem-solving, and collaborative software development.'
      ],
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Tailwind CSS', 'API', 'PHP Laravel', 'Git/GitHub'],
      certificate_url: internshipCertUrl,
      certificate_title: 'Pleximus INC (Internship)',
      is_visible: true,
      sort_order: 1
    }
  ]);

  // 6. Projects (from Home.html + resume PDF)
  await seedIfEmpty('projects', [
    {
      title: 'Cloud',
      title_highlight: 'Kitchen',
      summary: 'An online cloud kitchen ordering system built with Node.js and MongoDB featuring OTP-based authentication for secure user verification and responsive ordering UI.',
      image_url: cloudKitchenImg,
      image_fit: 'contain',
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Node.js', 'MongoDB', 'GSAP', 'Git/GitHub'],
      github_url: 'https://github.com/VaibhavJoyashi9/CloudKitchen',
      live_url: '',
      period_label: 'Jun 2023 – Jul 2023',
      is_featured: true,
      is_visible: true,
      sort_order: 1
    },
    {
      title: 'QuizGen',
      title_highlight: 'AI',
      summary: 'An intelligent dynamic quiz-generation platform built with ASP.NET MVC, Python, and SQL featuring database-driven question management for customizable real-time quizzes.',
      image_url: quizAiImg,
      image_fit: 'contain',
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Ajax', 'Bootstrap', 'ASP.NET MVC', 'Python', 'SQL', 'Git/GitHub'],
      github_url: 'https://github.com/VaibhavJoyashi9/QuizGenAi',
      live_url: '',
      period_label: 'Aug 2025 – Sep 2025',
      is_featured: true,
      is_visible: true,
      sort_order: 2
    },
    {
      title: 'Men Shopping',
      title_highlight: 'Cart',
      summary: 'A full-stack e-commerce web application built with PHP, SQL, JavaScript, and Ajax featuring product browsing, cart interactions, and smooth GSAP animations.',
      image_url: menShopImg,
      image_fit: 'contain',
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Ajax', 'Bootstrap', 'GSAP', 'PHP', 'SQL', 'Git/GitHub'],
      github_url: 'https://github.com/VaibhavJoyashi9/MenShoppingSite',
      live_url: '',
      period_label: '',
      is_featured: false,
      is_visible: true,
      sort_order: 3
    },
    {
      title: 'Hotstar',
      title_highlight: 'Clone',
      summary: 'A responsive streaming platform UI clone showcasing modern front-end layout techniques, smooth GSAP animations, and dynamic content interactions.',
      image_url: hotstarImg,
      image_fit: 'cover',
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Ajax', 'Bootstrap', 'GSAP', 'Git/GitHub'],
      github_url: 'https://github.com/VaibhavJoyashi9/HotStar',
      live_url: '',
      period_label: '',
      is_featured: false,
      is_visible: true,
      sort_order: 4
    },
    {
      title: 'Watch',
      title_highlight: 'Passion',
      summary: 'An interactive watch showcase website featuring sleek product presentation, responsive Bootstrap grids, and engaging GSAP motion design.',
      image_url: watchImg,
      image_fit: 'cover',
      tech_stack: ['HTML', 'CSS', 'JavaScript', 'Ajax', 'Bootstrap', 'GSAP', 'Git/GitHub'],
      github_url: 'https://github.com/VaibhavJoyashi9/Watches-Website',
      live_url: '',
      period_label: '',
      is_featured: false,
      is_visible: true,
      sort_order: 5
    },
    {
      title: 'AI Grievance',
      title_highlight: 'Resolver',
      summary: 'An automated grievance prioritization system using HTML, CSS, Bootstrap, MySQL, and Flask with prioritization logic for categorization and resolution.',
      image_url: '',
      image_fit: 'cover',
      tech_stack: ['HTML', 'CSS', 'Bootstrap', 'MySQL', 'Flask', 'Python'],
      github_url: '',
      live_url: '',
      period_label: 'Jul 2024 – Aug 2024',
      is_featured: false,
      is_visible: true,
      sort_order: 6
    }
  ]);

  // 7. Education (from Home.html + resume PDF)
  await seedIfEmpty('education', [
    {
      degree: 'Master of Computer Applications (MCA)',
      institution: 'Finolex Academy of Management & Technology, Ratnagiri',
      university: 'University of Mumbai',
      period_label: '2025 – 2026',
      score_label: 'Percentage: 82.15%',
      description: '',
      is_visible: true,
      sort_order: 1
    },
    {
      degree: 'Bachelor of Science in Information Technology',
      institution: 'Gogate Joglekar College, Ratnagiri',
      university: 'University of Mumbai',
      period_label: '2022 – 2025',
      score_label: 'CGPA: 8.67 / 10 (A+)',
      description: '',
      is_visible: true,
      sort_order: 2
    },
    {
      degree: 'Higher Secondary Certificate (HSC)',
      institution: 'R.B. Shirke College of Commerce and Science',
      university: '',
      period_label: '2021',
      score_label: 'Percentage: 70%',
      description: '',
      is_visible: true,
      sort_order: 3
    },
    {
      degree: 'Secondary School Certificate (SSC)',
      institution: 'R.B. Shirke High School',
      university: '',
      period_label: '2019',
      score_label: 'Percentage: 72%',
      description: '',
      is_visible: true,
      sort_order: 4
    }
  ]);

  // 8. Publications
  await seedIfEmpty('publications', [
    {
      title: 'Vision Walk: AI-Driven Real-Time Visual Assistance System for Visually Impaired Navigation',
      published_date: '23 May 2026',
      journal: 'IJSRST (Volume 13, Issue 3, Pages 415–424)',
      domain: 'Artificial Intelligence • Computer Vision • Assistive Technology • Web Development',
      technologies: 'Python • Flask • YOLOv8 • Tesseract OCR • WebRTC • Web Speech API • JavaScript',
      description: 'Published research paper in the International Journal of Scientific Research in Science and Technology.',
      paper_url: 'https://ijsrst.com/home/article/view/IJSRST26133160',
      certificate_url: ijsrstCertImg,
      certificate_title: 'IJSRST Certificate',
      is_visible: true,
      sort_order: 1
    }
  ]);

  // 9. Certifications & Achievements
  await seedIfEmpty('certifications', [
    {
      title: 'Introduction To Database And SQL Querying',
      issuer: 'IBM',
      issued_date: '21 Jul 2025',
      entry_type: 'certification',
      description: '',
      image_url: sqlCertImg,
      credential_url: '',
      is_visible: true,
      sort_order: 1
    },
    {
      title: 'User Experience Design Fundamentals',
      issuer: 'IBM',
      issued_date: '26 Jul 2025',
      entry_type: 'certification',
      description: '',
      image_url: uiuxCertImg,
      credential_url: '',
      is_visible: true,
      sort_order: 2
    },
    {
      title: 'Web Development Fundamentals',
      issuer: 'IBM',
      issued_date: '20 Jul 2025',
      entry_type: 'certification',
      description: '',
      image_url: webCertImg,
      credential_url: '',
      is_visible: true,
      sort_order: 3
    },
    {
      title: 'Programming In Java',
      issuer: 'NPTEL',
      issued_date: 'Jan–Apr 2026',
      entry_type: 'certification',
      description: '',
      image_url: nptelCertImg,
      credential_url: '',
      is_visible: true,
      sort_order: 4
    },
    {
      title: 'Barclays Skill Training Program',
      issuer: 'GTT Foundation',
      issued_date: '10 March 2026',
      entry_type: 'certification',
      description: '',
      image_url: gttCertImg,
      credential_url: '',
      is_visible: true,
      sort_order: 5
    },
    {
      title: '2nd Rank — State-Level Quiz Competition',
      issuer: 'Navnirman College, Ratnagiri',
      issued_date: 'Jan 2021',
      entry_type: 'achievement',
      description: 'Secured 2nd Rank in the State-Level Quiz Competition.',
      image_url: '',
      credential_url: '',
      is_visible: true,
      sort_order: 6
    },
    {
      title: '1st Rank — State-Level Gaming Competition',
      issuer: 'Navnirman College, Ratnagiri',
      issued_date: 'Jan 2021',
      entry_type: 'achievement',
      description: 'Secured 1st Rank in the State-Level Gaming Competition.',
      image_url: '',
      credential_url: '',
      is_visible: true,
      sort_order: 7
    },
    {
      title: 'Robovision Tech Event Participant',
      issuer: 'Robovision',
      issued_date: '2024',
      entry_type: 'achievement',
      description: 'Participated in Robovision, a tech event showcasing robotics and innovation.',
      image_url: '',
      credential_url: '',
      is_visible: true,
      sort_order: 8
    }
  ]);

  // 10. FAQs
  await seedIfEmpty('faqs', [
    {
      question: 'What are you passionate about?',
      answer:
        'I am passionate about web development, problem-solving, and creating modern digital experiences. I enjoy turning ideas into functional, user-friendly applications while continuously learning new technologies and improving my skills.',
      is_visible: true,
      sort_order: 1
    },
    {
      question: 'What technologies do you work with?',
      answer:
        'I primarily work with HTML, CSS, JavaScript, React.js, Node.js, Express.js, Java, Spring Boot, MySQL, and MongoDB. I also enjoy exploring new tools and frameworks to build scalable and efficient web applications.',
      is_visible: true,
      sort_order: 2
    },
    {
      question: 'Are you open to job opportunities?',
      answer:
        'Yes, I am actively seeking opportunities in web development and software engineering. I am open to full-time roles, internships, and positions that allow me to contribute, learn, and grow as a developer.',
      is_visible: true,
      sort_order: 3
    },
    {
      question: 'Are you available for freelance work?',
      answer:
        'Yes, I am available for freelance projects and collaborations. Whether you need a website, a web application, or technical assistance, I would be happy to discuss your project and see how I can help.',
      is_visible: true,
      sort_order: 4
    }
  ]);

  console.log('Seed complete!');
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
