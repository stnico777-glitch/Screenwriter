## Historical Reference (Not Canonical)

This document is retained for project history and early-phase context only.

For active setup, deployment, and handoff guidance, use:

- `docs/PROJECT_HANDOFF.md`
- `README.md`
- `docs/HYBRID_BACKEND_DEPLOYMENT.md`
- `docs/SUPABASE_SETUP_GUIDE.md`

---

Screenplay APP - Phase 1 Development Guide
This guide provides a step-by-step walkthrough for developing the Screenplay APP as outlined in the Software Development Agreement dated November 3, 2025. The app is a web-based screenwriting tool inspired by Final Draft, focusing on formatting, breakdowns, navigation, and additional features like storyboarding. It assumes a full-stack web architecture (e.g., React frontend, Node.js/Express backend, PostgreSQL database).
Project Timeline Reference (from agreement):

Start: November 3, 2025
Delivery: December 3, 2025
Milestones: Week 1 (Prototype), Week 2 (Core Features), Week 3 (Advanced & Export), Week 4 (Polish & Delivery)
Current Date: December 8, 2025 (Post-delivery; this guide is for implementation or maintenance)

Assumptions:

Platform: Web (as per "im creating a website"; can adapt to desktop/mobile via Electron or React Native if needed).
Tech Stack: PostgreSQL (DB), Node.js/Express (Backend), React (Frontend), Redux or Context API (State Management).
Authentication: Basic JWT-based user auth.
Formatting: Use 12pt Courier font, standard indents (e.g., action: 1.5", dialogue: 2.5"-5.5").
Exports: PDF via pdf-lib or html-to-pdf, FDX-inspired XML for compatibility.
Storyboard: Integrate text-to-image API (e.g., OpenAI DALL-E or Stable Diffusion via Hugging Face).
Version Control: GitHub private repo.
Testing: Jest (unit), Cypress (E2E).
Deployment: Vercel/Netlify for frontend, Heroku/DigitalOcean for backend/DB.

Prerequisites:

Node.js v18+, npm/yarn.
PostgreSQL v14+.
Git.
API Keys: For text-to-image (e.g., OpenAI API key).
Install global tools: npm install -g create-react-app.

Step 1: Project Setup and Initialization (Week 1 Milestone)

Create Repository:
Initialize a private GitHub repo: git init screenplay-app.
Add .gitignore for node_modules, env files.
Structure:textscreenplay-app/
├── backend/    # Node/Express server
├── frontend/   # React app
├── docs/       # User guide PDF
├── db/         # Schema scripts, migrations
└── README.md

Set Up Backend:
cd backend && npm init -y.
Install dependencies: npm i express pg cors dotenv jsonwebtoken bcryptjs.
Create server.js:JavaScriptconst express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());
// Add routes later
app.listen(5000, () => console.log('Server running on port 5000'));
Add .env for DB creds: DB_URL=postgres://user:pass@localhost:5432/screenplaydb.

Set Up Frontend:
cd frontend && npx create-react-app ..
Install dependencies: npm i axios redux react-redux @reduxjs/toolkit react-router-dom quill (Quill for rich text editor).
Clean up default files, set up basic routing in App.js.

Database Setup:
Create DB: createdb screenplaydb.
Run the provided schema (from previous design). Save as db/schema.sql and execute: psql -d screenplaydb -f db/schema.sql.SQL-- Core Tables (Users and Projects)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Screenplay Structure Tables (Scenes and Elements)
CREATE TYPE element_type AS ENUM ('SCENE_HEADING', 'ACTION', 'CHARACTER', 'PARENTHETICAL', 'DIALOGUE', 'TRANSITION', 'SHOT', 'NOTE');
CREATE TYPE transition_type AS ENUM ('CUT_TO', 'FADE_IN', 'FADE_OUT', 'FADE_TO', 'DISSOLVE_TO', 'BACK_TO', 'MATCH_CUT_TO', 'JUMP_CUT_TO', 'FADE_TO_BLACK');
CREATE TYPE character_extension AS ENUM ('VO', 'OS', 'OC', 'SUBTITLE');
CREATE TYPE scene_intro_type AS ENUM ('INT', 'EXT', 'INT_EXT');
CREATE TYPE scene_time_type AS ENUM ('DAY', 'NIGHT', 'DAWN', 'DUSK', 'CONTINUOUS', 'LATER');

CREATE TABLE scenes (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    intro_type scene_intro_type,
    location_id INTEGER,
    time_type scene_time_type,
    heading_text VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, order_index)
);

CREATE TABLE elements (
    id SERIAL PRIMARY KEY,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    type element_type NOT NULL,
    content TEXT NOT NULL,  -- JSON for rich text
    character_id INTEGER,
    parenthetical TEXT,
    extension character_extension,
    transition transition_type,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (scene_id, order_index)
);

-- Breakdown Tables
CREATE TABLE characters (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    first_appearance_scene_id INTEGER REFERENCES scenes(id),
    line_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, name)
);

CREATE TABLE locations (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scene_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, name)
);

ALTER TABLE elements ADD FOREIGN KEY (character_id) REFERENCES characters(id);
ALTER TABLE scenes ADD FOREIGN KEY (location_id) REFERENCES locations(id);

-- View for Character Breakdown
CREATE VIEW character_breakdown AS
SELECT c.project_id, c.name, c.description, c.first_appearance_scene_id, COUNT(e.id) AS dialogue_count
FROM characters c LEFT JOIN elements e ON e.character_id = c.id AND e.type = 'DIALOGUE' GROUP BY c.id;

-- Supporting Features Tables
CREATE TABLE notes (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    element_id INTEGER REFERENCES elements(id) ON DELETE CASCADE,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_highlight BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE index_cards (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    linked_scene_id INTEGER REFERENCES scenes(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, order_index)
);

CREATE TABLE synopses (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    logline VARCHAR(255),
    full_synopsis TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id)
);

-- Bonus and Export Tables
CREATE TABLE storyboards (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    image_url VARCHAR(512),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project_versions (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content JSONB NOT NULL,
    export_format VARCHAR(50),
    page_count INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, version_number)
);
Add indexes: CREATE INDEX idx_elements_scene ON elements(scene_id);.
Set up connection in backend: Use pg module to query DB.

Prototype Demo:
Implement basic auth routes (/register, /login).
Create a simple editor page with scene heading input.
Host locally, demo via Zoom/share screen.


Step 2: Implement Core Screenwriting Tools and Breakdowns (Week 2 Milestone)

Core Writing Tools:
In frontend, use Quill.js for editor with custom blot for elements (e.g., scene headings uppercase, bold).
Backend API: POST /projects/:id/scenes, POST /scenes/:id/elements.
Auto-format on type: e.g., Enter after CHARACTER auto-switches to DIALOGUE.
Handle niche: Character extensions (V.O.), transitions via dropdown/enum.

Screenplay Breakdowns:
API endpoints: GET /projects/:id/breakdowns/characters (use views).
Auto-extract: On save, parse elements to populate characters/locations (e.g., regex for INT./EXT. - DAY).
Frontend: Dashboard tabs for Format, Characters, Locations, Other (intros, times, extensions, transitions).

Navigator:
Sidebar component: List scenes by order_index, clickable to jump.
Drag-and-drop reordering (use react-dnd).

Mid-Project Demo:
Test core input, basic breakdowns.
Collect feedback, adjust via Change Order if scope changes.


Step 3: Advanced Features and Exports (Week 3 Milestone)

Top Tabs/Options:
Implement tabs: Index Cards (draggable cards linking to scenes), Highlight (select text -> add note sidebar), Synopsis (logline input), Alignment (validate format, e.g., page breaks ~55 lines/page).
PDF/Print/Export: Use pdf-lib for PDF generation; export to .fdx XML (structure: <Content><Paragraph Type="Scene Heading">...</Paragraph></Content>).
Save: Auto-save to project_versions JSONB.

Storyboard Bonus:
Integrate text-to-image: Use OpenAI API in backend.JavaScriptconst { Configuration, OpenAIApi } = require('openai');
const configuration = new Configuration({ apiKey: process.env.OPENAI_API_KEY });
const openai = new OpenAIApi(configuration);
// In route:
async function generateImage(req, res) {
  const { description } = req.body;
  const response = await openai.createImage({ prompt: description, n: 1, size: "512x512" });
  const imageUrl = response.data.data[0].url;
  // Save to storyboards table
  res.json({ imageUrl });
}
Frontend: Button per scene/page to generate/store image URL.

Beta Testing:
Deploy to staging (Vercel).
Test breakdowns, exports.


Step 4: Polish, Testing, and Delivery (Week 4 Milestone)

Full Testing:
Unit tests: Jest for API (e.g., test element creation).
E2E: Cypress for editor flow.
Bug fixes: Allocate 10 hours post-delivery.

Documentation:
User Guide: Markdown to PDF (use pandoc). Cover usage: "To add a scene heading, type INT. LOCATION - DAY and press Enter."
In-app help: Modal with tips.

Final Delivery:
Compile/installable: Build frontend (npm run build), package backend.
Source Code: ZIP or GitHub access.
Handover: Sign-off, execute Equity Grant (Exhibit B).


Step 5: Post-Delivery and Ongoing

Bug Fixes: Monitor for 30 days.
Advisory Role: Provide tech advice, no cash.
Equity: [___%] vested, non-dilutable for 24 months.
Maintenance: Add CI/CD (GitHub Actions), monitoring (Sentry).