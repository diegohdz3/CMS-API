import type { DatabaseSync } from 'node:sqlite';
import { DocumentService } from '../domain/document-service.ts';
import { TemplateService } from '../domain/template-service.ts';
import { generateUUIDv7 } from '../utils/uuidv7.ts';

export interface SeedSummary {
  seeded: boolean;
  templates_count: number;
  documents_count: number;
  landing_template_id?: string;
  blog_template_id?: string;
}

export function seedInitialData(db: DatabaseSync, snapshotsDir?: string, forceReset = false): SeedSummary {
  if (forceReset) {
    db.exec('DELETE FROM documents; DELETE FROM templates; DELETE FROM idempotency_keys;');
  } else {
    const existing = db.prepare('SELECT COUNT(*) as total FROM templates').get() as { total: number };
    if (existing.total > 0) {
      const docCount = db.prepare('SELECT COUNT(*) as total FROM documents').get() as { total: number };
      return {
        seeded: false,
        templates_count: existing.total,
        documents_count: docCount.total,
      };
    }
  }

  const templateService = new TemplateService(db);
  const documentService = new DocumentService(db, snapshotsDir);

  // 1. Plantilla por defecto: LANDING_CV (allow_published_edit: true)
  const landingTemplate = templateService.createTemplate({
    name: 'Plantilla CV Ejecutivo Modular',
    target_type: 'LANDING_CV',
    is_default: true,
    allow_published_edit: true,
    metadata_contract: [
      { field_key: 'seo_title', expected_type: 'STRING', is_required: true },
      { field_key: 'availability_status', expected_type: 'STRING', is_required: true },
      { field_key: 'primary_email', expected_type: 'STRING', is_required: true },
      { field_key: 'github_url', expected_type: 'STRING', is_required: false },
    ],
    layout_structure: {
      regions: ['header', 'hero', 'about', 'projects', 'credentials', 'contact', 'footer'],
      theme_variant: 'spectrum-prism-dark',
    },
  });

  // 2. Plantilla de Blog y Case Studies: DEV_BLOG (allow_published_edit: false)
  const blogTemplate = templateService.createTemplate({
    name: 'Plantilla Bitacora Tecnica y Case Study',
    target_type: 'DEV_BLOG',
    is_default: false,
    allow_published_edit: false,
    metadata_contract: [
      { field_key: 'reading_time', expected_type: 'INT', is_required: true },
      { field_key: 'canonical_tag', expected_type: 'STRING', is_required: true },
      { field_key: 'role_summary', expected_type: 'STRING', is_required: true },
      { field_key: 'repo_url', expected_type: 'STRING', is_required: false },
    ],
    layout_structure: {
      regions: ['header', 'case_hero', 'overview', 'timeline', 'main_canvas', 'learnings', 'footer'],
      theme_variant: 'prism-editorial-blog',
    },
  });

  // 3. Documento 1: Landing Page Profesional de Diego Cortés Hernandez (PUBLICADO y editable en caliente)
  const landingDraft = documentService.createDocument({
    title: 'Diego Cortés Hernandez — IT Student & Developer',
    slug: 'diego-cortes-portfolio-landing',
    content_type: 'LANDING_CV',
    template_id: landingTemplate.template_id,
    metadata_values: {
      seo_title: 'Diego Cortés Hernandez — IT Student & Developer Portfolio',
      availability_status: 'Open to internships & junior roles',
      primary_email: '253420@it2id.upchiapas.edu.mx',
      github_url: 'https://github.com/diegohdz3',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'HERO_SECTION',
        order_index: 1,
        content_payload: {
          tagline_top: '/ it student & developer — A place to stay_',
          name: 'Diego Cortés Hernandez',
          role: 'IT Student',
          tagline: "All that you touch and All that you see — It's made by me",
          primary_cta: 'View projects',
          secondary_cta: 'Get in touch',
        },
        style_config: { alignment: 'left', padding_top: 24 },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'ABOUT_SECTION',
        order_index: 2,
        content_payload: {
          eyebrow: '/ a little about me',
          heading: 'Building ideas. Making them real.',
          bio: "I'm Diego Cortés Hernandez, an IT Student currently focused on web and mobile development, with a particular interest in frontend work; I love designing interfaces and bringing design ideas to life.",
          tools: ['HTML/CSS', 'JavaScript', 'TypeScript', 'Java', 'Python', 'C++', 'SQL', 'Astro', 'React', 'Git'],
          focus: [
            { key: 'status', val: 'IT student' },
            { key: 'focus', val: 'full-stack development' },
            { key: 'learning', val: 'always' },
            { key: 'open to', val: 'internships & junior roles' },
          ],
        },
        style_config: { alignment: 'left', padding_top: 32 },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PROJECTS_SHOWCASE',
        order_index: 3,
        content_payload: {
          heading: 'Ideas, projects and code.',
          projects: [
            {
              id: 'bakingdesk',
              title: 'BakingDesk',
              subtitle: 'Integrated Project I',
              category: '/ full-stack',
              description: 'My first integrated coursework project. I developed most of the backend and proposed the design.',
              date: 'Jul 28, 2026',
            },
            {
              id: 'vitther',
              title: 'VITTHER',
              subtitle: 'Mobile Applications Project',
              category: '/ web & mobile',
              description: 'VITTHER is a mobile app for collectible figure enthusiasts currently in active development.',
              date: 'Sep 15, 2026',
            },
            {
              id: 'bayes-gt3',
              title: 'BAYES-GT3',
              subtitle: 'Python App',
              category: '/ python',
              description: 'Applied statistics and probability application built with Python and Streamlit.',
              date: 'Oct 2026',
            },
            {
              id: 'nasa-space-apps',
              title: 'NASA Space Apps Hackathon',
              subtitle: 'Tuxtla Gutiérrez Local Event',
              category: '/ hackathon',
              description: 'Challenge ideas and prototypes built during the NASA Space Apps Hackathon.',
              date: 'Oct 2026',
            },
          ],
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CREDENTIALS_SECTION',
        order_index: 4,
        content_payload: {
          heading: 'Certs, experience & key learnings.',
          certificates: [
            { title: 'Operating Systems Support', issuer: 'Cisco Networking Academy', issued: '2026-03' },
            { title: 'Operating Systems Basics', issuer: 'Cisco Networking Academy', issued: '2026-02' },
            { title: 'AWS Academy Graduate - Cloud Foundations', issuer: 'AWS Academy', issued: '2025-12' },
            { title: 'Introduction to Internet of Things', issuer: 'Cisco Networking Academy', issued: '2025-12' },
            { title: 'Professional C++ Course', issuer: 'Azul School', issued: '2025-11' },
            { title: 'Networking Basics', issuer: 'Cisco Networking Academy', issued: '2025-10' },
          ],
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CONTACT_SECTION',
        order_index: 5,
        content_payload: {
          heading: "Let's build something together.",
          lead: "Got a project in mind, a role to fill, or just want to say hi? I'm always open to new ideas and opportunities.",
          email: '253420@it2id.upchiapas.edu.mx',
          interests: ['Internships', 'Junior roles', 'Creative projects'],
        },
      },
    ],
  });

  documentService.publishDocument(landingDraft.document_id, { override_review_warnings: true });

  // 4. Documento 2: BakingDesk Case Study (PUBLICADO en DEV_BLOG - Architecture / Projects)
  const bakingDeskDraft = documentService.createDocument({
    title: 'BakingDesk — Integrated Project I Architecture & Design',
    slug: 'bakingdesk-integrated-project-case-study',
    content_type: 'DEV_BLOG',
    template_id: blogTemplate.template_id,
    metadata_values: {
      reading_time: 8,
      canonical_tag: 'architecture',
      role_summary: 'Backend Lead & Visual Design Direction',
      repo_url: 'https://github.com/diegohdz3',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'CASE_HERO',
        order_index: 1,
        content_payload: {
          tag: '< project / bakingdesk />',
          counter_num: '03.1',
          counter_label: 'bakingdesk',
          title: 'BakingDesk',
          subtitle: 'Integrated Project I',
          category: '/ full-stack',
          date: 'Jul 28, 2026',
          lead: 'My first integrated coursework project. I developed most of the backend and proposed the design. It challenged me both academically and personally, and it remains a project I care deeply about.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'OVERVIEW_SECTION',
        order_index: 2,
        content_payload: {
          eyebrow: '/ overview',
          heading: 'What is BakingDesk?',
          text: 'BakingDesk is a full-stack bakery management system designed to streamline daily operations for small bakeries. From inventory tracking to order management, the application covers the core needs of a bakery business in a clean, intuitive interface.\n\nThis was my first integrated project for my university coursework — a project where I had to combine everything I had learned about backend development, database design, and frontend implementation into a single, cohesive product. I took the lead on backend architecture and proposed the visual design direction for the team.',
          facts: [
            { key: 'role', val: 'Backend Lead & Design' },
            { key: 'type', val: 'University Coursework' },
            { key: 'team', val: 'Collaborative (4 members)' },
            { key: 'stack', val: 'Java · Javalin · SQL · Astro/JS' },
          ],
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'TIMELINE_SECTION',
        order_index: 3,
        content_payload: {
          eyebrow: '/ timeline',
          heading: 'The development process.',
          phases: [
            {
              phase: 'Phase 01',
              title: 'Planning & Research',
              desc: 'Defined the project scope, researched bakery workflows, designed the 3NF relational database schema, and created initial wireframes for the user interface.',
            },
            {
              phase: 'Phase 02',
              title: 'Backend Architecture',
              desc: 'Built the server-side logic, REST API endpoints with Java & Javalin, database connections, and authentication system. This was the core of my contribution to the team.',
            },
            {
              phase: 'Phase 03',
              title: 'Frontend & Design',
              desc: 'Proposed and implemented the visual design direction. Connected the frontend with backend APIs and ensured a smooth user experience across the application.',
            },
            {
              phase: 'Phase 04',
              title: 'Testing & Delivery',
              desc: 'Final testing, bug fixes, documentation, and project presentation. Successfully delivered as a complete, functional system.',
            },
          ],
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 4,
        content_payload: {
          eyebrow: '/ backend core',
          heading: 'Transactional Order Pipeline.',
          language: 'java',
          filename: 'OrderController.java',
          code: `app.post("/api/orders", ctx -> {
    OrderRequest req = ctx.bodyAsClass(OrderRequest.class);
    Order saved = orderService.createTransactionalOrder(req);
    ctx.status(201).json(saved);
});`,
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CHALLENGE_CARDS',
        order_index: 5,
        content_payload: {
          eyebrow: '/ challenges',
          heading: 'What I learned.',
          cards: [
            {
              title: 'Backend Architecture',
              text: 'Learning to structure a real backend from scratch — handling routes, controllers, and database queries in a way that actually scales was one of the biggest hurdles I faced.',
            },
            {
              title: 'Team Collaboration',
              text: 'Working in a team taught me how to communicate technical decisions, manage code conflicts, and align everyone toward a shared vision — skills that go beyond just writing code.',
            },
            {
              title: 'Design Decisions',
              text: 'Proposing the design for the whole team was nerve-wracking. I had to balance aesthetics with usability and make sure the interface was intuitive for real bakery workflows.',
            },
          ],
        },
      },
    ],
  });

  documentService.publishDocument(bakingDeskDraft.document_id, { override_review_warnings: true });

  // 5. Documento 3: How to Make SQL Queries Inside an API (PUBLICADO en DEV_BLOG - Tutorials)
  const sqlTutorialDraft = documentService.createDocument({
    title: 'How to Make SQL Queries Inside an API',
    slug: 'sql-queries-inside-an-api',
    content_type: 'DEV_BLOG',
    template_id: blogTemplate.template_id,
    metadata_values: {
      reading_time: 7,
      canonical_tag: 'tutorials',
      role_summary: 'Backend & Database Engineering Guide',
      repo_url: 'https://github.com/diegohdz3',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'CASE_HERO',
        order_index: 1,
        content_payload: {
          tag: '< thought / 02 />',
          counter_num: '02.2',
          counter_label: 'tutorial',
          title: 'How to Make SQL Queries',
          subtitle: 'Inside an API.',
          category: '/ tutorial',
          date: 'Sep 15, 2026',
          lead: 'A practical, step-by-step tutorial on connecting your API to a database and running SQL queries safely — from your first SELECT to parameterized statements.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 2,
        content_payload: {
          level: 2,
          eyebrow: '/ the basics',
          text: 'Why SQL inside APIs?',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 3,
        content_payload: {
          text: "Every application that deals with data needs a way to talk to a database. Whether you're building a to-do app or an enterprise system, at some point your API needs to read, write, update, or delete data. That's where SQL comes in.\n\nThe concept is simple: your API receives a request from the client, processes it, runs a SQL query against the database, and returns the result. But doing it right — safely, efficiently, and cleanly — that's where things get interesting.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 4,
        content_payload: {
          level: 2,
          eyebrow: '/ step 01',
          text: 'Setting up the connection.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 5,
        content_payload: {
          text: 'First, you need to establish a connection between your API and your database. Most languages have libraries or drivers for this. For example, in Node.js you might use mysql2 or pg for PostgreSQL:',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 6,
        content_payload: {
          language: 'javascript',
          filename: 'db.js',
          code: `const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'your_password',
    database: 'bakery_db',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool;`,
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 7,
        content_payload: {
          text: 'Using a connection pool instead of a single connection is crucial. It lets your API handle multiple requests simultaneously without opening and closing connections for each one.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 8,
        content_payload: {
          level: 2,
          eyebrow: '/ step 02',
          text: 'Writing your first query.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 9,
        content_payload: {
          text: "Once your connection is set up, you can start running queries from your API routes. Here's a basic example of a GET endpoint that fetches all products from a bakery database:",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 10,
        content_payload: {
          language: 'javascript',
          filename: 'routes/products.js',
          code: `const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET all products
router.get('/products', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM products ORDER BY created_at DESC'
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Database error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch products'
        });
    }
});

module.exports = router;`,
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 11,
        content_payload: {
          text: 'Notice how we wrap everything in a try/catch block. Database queries can fail for many reasons — connection timeouts, syntax errors, missing tables — and you always want to handle those gracefully instead of crashing your entire server.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 12,
        content_payload: {
          level: 2,
          eyebrow: '/ step 03',
          text: 'Parameterized queries — stay safe.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 13,
        content_payload: {
          text: 'This is the most important part of this tutorial. Never, ever concatenate user input directly into your SQL queries. This opens the door to SQL injection attacks — one of the most common and dangerous vulnerabilities in web applications.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'QUOTE',
        order_index: 14,
        content_payload: {
          text: "SQL injection is not a theoretical risk — it's the #1 attack vector on the OWASP Top 10. Always use parameterized queries.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 15,
        content_payload: {
          language: 'javascript',
          filename: 'safe vs unsafe',
          code: `// ❌ DANGEROUS — never do this
const query = \`SELECT * FROM products WHERE id = \${req.params.id}\`;

// ✅ SAFE — use parameterized queries
const [rows] = await pool.query(
    'SELECT * FROM products WHERE id = ?',
    [req.params.id]
);

// For INSERT operations
const [result] = await pool.query(
    'INSERT INTO products (name, price, category) VALUES (?, ?, ?)',
    [name, price, category]
);`,
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 16,
        content_payload: {
          text: 'The ? placeholders are automatically escaped by the database driver, preventing any malicious input from being executed as SQL code.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 17,
        content_payload: {
          level: 2,
          eyebrow: '/ step 04',
          text: 'Structuring your queries.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 18,
        content_payload: {
          text: "As your application grows, you'll want to organize your SQL queries properly. A common pattern is to separate your database logic into its own model layer:",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 19,
        content_payload: {
          language: 'javascript',
          filename: 'models/Product.js',
          code: `const pool = require('../db');

class Product {
    static async getAll() {
        const [rows] = await pool.query(
            'SELECT * FROM products ORDER BY created_at DESC'
        );
        return rows;
    }

    static async getById(id) {
        const [rows] = await pool.query(
            'SELECT * FROM products WHERE id = ?', [id]
        );
        return rows[0] || null;
    }

    static async create({ name, price, category }) {
        const [result] = await pool.query(
            'INSERT INTO products (name, price, category) VALUES (?, ?, ?)',
            [name, price, category]
        );
        return { id: result.insertId, name, price, category };
    }
}

module.exports = Product;`,
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 20,
        content_payload: {
          level: 2,
          eyebrow: '/ final notes',
          text: 'Key takeaways.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 21,
        content_payload: {
          list: [
            'Always use a connection pool instead of single connections.',
            'Parameterize everything. Never concatenate user input into queries.',
            'Wrap queries in try/catch blocks and return meaningful error messages.',
            'Separate your database logic into a model layer for cleaner code.',
            'Use environment variables for database credentials — never hardcode them.',
          ],
          text: "SQL inside an API isn't complicated once you understand the pattern. The hard part is building the discipline to do it safely and consistently. Start simple, stay secure, and build from there.",
        },
      },
    ],
  });

  documentService.publishDocument(sqlTutorialDraft.document_id, { override_review_warnings: true });

  // 6. Documento 4: Can We Merge Psychology with Software Development? (PUBLICADO en DEV_BLOG - Opinions)
  const psychDraft = documentService.createDocument({
    title: 'Can We Merge Psychology with Software Development?',
    slug: 'psychology-and-software-development',
    content_type: 'DEV_BLOG',
    template_id: blogTemplate.template_id,
    metadata_values: {
      reading_time: 6,
      canonical_tag: 'opinions',
      role_summary: 'Human-Centered Engineering Essay',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'CASE_HERO',
        order_index: 1,
        content_payload: {
          tag: '< thought / 01 />',
          counter_num: '02.1',
          counter_label: 'thought',
          title: 'Can We Merge Psychology',
          subtitle: 'with Software Development?',
          category: '/ opinion',
          date: 'Sep 28, 2026',
          lead: "What if understanding how people think could make us write better code? An exploration of two worlds that have more in common than you'd expect.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 2,
        content_payload: {
          level: 2,
          eyebrow: '/ the question',
          text: 'Two fields, one goal.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 3,
        content_payload: {
          text: 'At first glance, psychology and software development seem like they belong in completely different universes. One studies the human mind — emotions, behavior, cognition. The other builds systems — logic, algorithms, code. But the more I study both, the more I realize they share a fundamental goal: understanding how things work and making them better.\n\nPsychology teaches us why people do what they do. Software development gives us the tools to build solutions. When you combine both, something interesting happens — you stop building for machines and start building for humans.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 4,
        content_payload: {
          level: 2,
          eyebrow: '/ cognitive patterns',
          text: 'How we think affects how we code.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 5,
        content_payload: {
          text: "Cognitive biases don't just affect everyday decisions — they show up in our code too. Confirmation bias makes us ignore edge cases. The sunk cost fallacy keeps us attached to bad architecture. Anchoring bias makes us over-rely on the first solution that comes to mind.\n\nUnderstanding these patterns doesn't just make you a better thinker — it makes you a better developer. When you recognize that your brain is taking shortcuts, you can pause, step back, and write code that actually solves the problem instead of just satisfying your assumptions.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'QUOTE',
        order_index: 6,
        content_payload: {
          text: "The best developers aren't the ones who write the most code — they're the ones who understand why they're writing it.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 7,
        content_payload: {
          level: 2,
          eyebrow: '/ user empathy',
          text: 'Empathy as a developer skill.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 8,
        content_payload: {
          text: 'UX design already borrows heavily from psychology, but I think the connection goes deeper than just button placement. When you truly understand how users feel — their frustrations, their mental models, their expectations — you build software that feels intuitive, not just functional.\n\nEmpathy is not a soft skill. It is a technical advantage. It is the difference between an error message that says "Error 500" and one that says "Something went wrong. We are working on it — try again in a moment." Both communicate the same thing; only one respects the user.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 9,
        content_payload: {
          level: 2,
          eyebrow: '/ team dynamics',
          text: 'Code is written by people.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 10,
        content_payload: {
          text: "Behind every pull request, every code review, every sprint planning — there are people with egos, insecurities, motivations, and emotions. Psychology helps us navigate that. It teaches us how to give feedback without crushing someone's confidence, how to manage conflict constructively, and how to build teams that actually want to collaborate.\n\nI've seen projects fail not because of bad code, but because of bad communication. If we spent half the time we spend optimizing algorithms on understanding each other, our software — and our teams — would be significantly better.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 11,
        content_payload: {
          level: 2,
          eyebrow: '/ my take',
          text: 'Final thoughts.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 12,
        content_payload: {
          text: "I'm not saying every developer needs a psychology degree. But I do believe that the best software is built by people who care about other people. And understanding a bit of psychology — how we think, feel, and behave — is one of the most underrated tools in a developer's toolkit.\n\nSo yes, I think we can merge psychology with software development. In fact, I think we should.",
        },
      },
    ],
  });

  documentService.publishDocument(psychDraft.document_id, { override_review_warnings: true });

  // 7. Documento 5: Full-Stack with a Broken Heart (PUBLICADO en DEV_BLOG - Personal)
  const heartbreakDraft = documentService.createDocument({
    title: 'Full-Stack with a Broken Heart',
    slug: 'fullstack-with-a-broken-heart',
    content_type: 'DEV_BLOG',
    template_id: blogTemplate.template_id,
    metadata_values: {
      reading_time: 6,
      canonical_tag: 'personal',
      role_summary: 'Personal Reflection on Resilience & Building',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'CASE_HERO',
        order_index: 1,
        content_payload: {
          tag: '< thought / 03 />',
          counter_num: '02.3',
          counter_label: 'personal',
          title: 'Full-Stack with',
          subtitle: 'a Broken Heart.',
          category: '/ personal',
          date: 'Sep 01, 2026',
          lead: 'What happens when your personal life falls apart and you still have a system to deliver. On code, heartbreak, and finding yourself in the process.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 2,
        content_payload: {
          level: 2,
          eyebrow: '/ context',
          text: 'The semester that changed everything.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 3,
        content_payload: {
          text: "It was supposed to be a normal semester. I had a full-stack project due, a team counting on me, and deadlines that weren't going to move for anyone. Then everything fell apart — not the code, but my life outside of it. A relationship I cared deeply about ended, and suddenly I was sitting in front of my screen, staring at a database schema, while my mind was somewhere else entirely.\n\nI'm writing this not for sympathy, but because I think it's important to talk about the human side of building software. We love to share our tech stacks and clean code, but we rarely talk about what it's like to code when you're barely holding it together.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 4,
        content_payload: {
          level: 2,
          eyebrow: '/ the struggle',
          text: 'When focus becomes impossible.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 5,
        content_payload: {
          text: 'The first few days were brutal. I would open my editor, write three lines, then stare at the blinking cursor for twenty minutes. My brain was running two processes at once — one trying to debug a route handler, the other replaying every conversation, every moment, every "what if."\n\nConcentration? Gone. Motivation? Nowhere to be found. I remember pushing a commit at 3 AM that was basically an empty function with a comment that said // TODO: figure this out later. That comment was not just about the code.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'QUOTE',
        order_index: 6,
        content_payload: {
          text: "Sometimes the hardest bug to fix isn't in your code — it's in your head.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 7,
        content_payload: {
          level: 2,
          eyebrow: '/ the turning point',
          text: 'Code became my therapy.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 8,
        content_payload: {
          text: 'Something shifted after a couple of weeks. I stopped trying to force myself to "be productive" and started using code as a way to quiet my mind. Instead of fighting my emotions, I channeled them. Every endpoint I built, every table I designed, every bug I fixed — it all became a small victory in a period where victories felt impossible.\n\nThere is something strangely therapeutic about structured thinking when your emotional life is chaos. SQL does not care about your feelings. The compiler does not know you are heartbroken. And somehow, that objectivity became comforting. The code either works or it does not. No ambiguity. No mixed signals. Just logic.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 9,
        content_payload: {
          level: 2,
          eyebrow: '/ the work',
          text: 'Building something real.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 10,
        content_payload: {
          text: 'I poured myself into the backend. Late nights designing the database, early mornings testing API endpoints, afternoons debugging CORS issues that made me want to throw my laptop out the window. But every small piece that clicked into place gave me a sense of control that I desperately needed.\n\nThe project itself — a full-stack management system — became more than just coursework. It became proof that I could still create something meaningful, even when I felt like everything meaningful had been taken away. The frontend did not know about my pain. The database did not care about my sleepless nights. But the finished product? That was mine.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 11,
        content_payload: {
          level: 2,
          eyebrow: '/ the lesson',
          text: 'What I took away.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 12,
        content_payload: {
          text: "I delivered the project on time. It wasn't perfect — some features were rushed, some code could've been cleaner — but it was complete. And more importantly, I was still standing.",
          list: [
            "You don't need to be okay to do good work. Sometimes you just need to keep showing up.",
            'Progress is healing. Building something tangible when your world feels intangible is more powerful than you think.',
            "It's okay to struggle. The myth that developers are emotionless productivity machines is exactly that — a myth.",
            'Your work is yours. Relationships can end, circumstances can change, but what you build stays.',
          ],
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 13,
        content_payload: {
          level: 2,
          eyebrow: '/ closing',
          text: 'Keep yourself alive.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 14,
        content_payload: {
          text: "If you're reading this and you're going through something similar — a breakup, a loss, a rough patch — and you still have code to write and deadlines to meet: I see you. It's hard. It's messy. And some days the cursor just blinks and nothing comes out.\n\nBut keep going. Not because the project matters more than your feelings, but because the act of creating something — anything — when everything feels broken is one of the bravest things you can do.\n\nKeep yourself alive. Keep building. The rest will follow.",
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'QUOTE',
        order_index: 15,
        content_payload: {
          text: 'The code compiles, the heart rebuilds. Both take time.',
        },
      },
    ],
  });

  documentService.publishDocument(heartbreakDraft.document_id, { override_review_warnings: true });

  // 8. Documento 6: Bitácora Técnica en BORRADOR (VITTHER) lista para probar Revisión del Agente y Live Preview
  documentService.createDocument({
    title: 'VITTHER — Arquitectura Mobile y Catálogo para Coleccionistas',
    slug: 'vitther-mobile-architecture-devlog',
    content_type: 'DEV_BLOG',
    template_id: blogTemplate.template_id,
    metadata_values: {
      reading_time: 6,
      canonical_tag: 'architecture',
      role_summary: 'Full-Stack & Mobile Developer',
    },
    canvas_blocks: [
      {
        block_id: generateUUIDv7(),
        block_type: 'CASE_HERO',
        order_index: 1,
        content_payload: {
          tag: '< project / vitther />',
          counter_num: '03.2',
          counter_label: 'vitther',
          title: 'VITTHER',
          subtitle: 'Mobile Applications DevLog #1',
          category: '/ mobile & web',
          date: 'Nov 2026',
          lead: 'Bitácora técnica sobre el diseño del modelo de datos y sincronización offline para coleccionistas de figuras.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'HEADING',
        order_index: 2,
        content_payload: {
          level: 2,
          eyebrow: '/ data model',
          text: 'Modelado del Catálogo y Estado de Colección',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'PARAGRAPH',
        order_index: 3,
        content_payload: {
          text: 'En el desarollo de VITTHER habia un reto importante al sincronizar imágenes de alta resolución y metadatos de ediciones limitadas para cada figura coleccionable en dispositivos móviles.',
        },
      },
      {
        block_id: generateUUIDv7(),
        block_type: 'CODE',
        order_index: 4,
        content_payload: {
          language: 'typescript',
          filename: 'types/figure.ts',
          code: 'export interface CollectibleFigure {\n  figureId: string;\n  series: string;\n  releaseYear: number;\n  conditionGrade: "MINT" | "OPEN_BOX" | "DISPLAYED";\n}',
        },
      },
    ],
  });

  return {
    seeded: true,
    templates_count: 2,
    documents_count: 6,
    landing_template_id: landingTemplate.template_id,
    blog_template_id: blogTemplate.template_id,
  };
}
