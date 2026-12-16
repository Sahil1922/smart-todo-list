# CLAUDE.md — AI-Powered Smart To-Do List

## 1. Project Vision
Build a modern AI-powered to-do website that converts unstructured thoughts into organized, actionable checklists.
Users should be able to describe everything naturally, just like writing on paper or sending a WhatsApp message.
**Core principle: One meaningful action = One checkpoint.**

## 2. Technology Stack
- Frontend: Next.js (App Router), React, TypeScript.
- Styling: Tailwind CSS.
- Icons: Lucide React.
- AI: Google Gemini API with structured JSON output.
- Backend: Next.js API routes.
- Storage: Browser LocalStorage.
- Voice: Web Speech API.
- Deployment: Cloudflare Pages/Workers.
- Source Control: GitHub.
- Prefer free-tier services and open-source dependencies.

## 3. Core Features
1. **Text Input:** Accept sentences, paragraphs, notes and unstructured thoughts.
2. **AI Task Extraction:** Convert paragraphs into individual actionable checkpoints.
3. **Voice Input:** Convert speech into editable text and process it with AI.
4. **WhatsApp Input:** Allow users to paste copied WhatsApp messages.
5. **Smart Checklists:** Create, edit, delete, reorder and complete tasks.
6. **Multiple Lists:** Create and manage separate checklists.
7. **Categories:** Personal, Study, Work, Shopping, Projects and custom categories.
8. **Priorities:** High, Medium and Low.
9. **Due Dates:** Extract deadlines and times when clearly mentioned. Never invent dates.
10. **Progress Tracking:** Display completed, pending and total tasks with progress indicators.
11. **Local Persistence:** Automatically save all checklists and tasks using LocalStorage.
12. **Backup:** Allow users to export and import their tasks as JSON.

## 4. AI Task Extraction
Create a reusable Gemini-powered task extraction service. Understand natural language, identify individual actions, preserve context, remove duplicates and extract deadlines and priorities.
Return validated structured JSON containing task title, description, category, priority and due date. Handle invalid responses, API errors and rate limits gracefully.

## 5. UI/UX Requirements
- Modern, minimal and responsive design inspired by Notion, Linear and Todoist.
- Clean typography, whitespace and consistent spacing.
- Prominent task input area.
- Three input methods: Type, Speak and Paste.
- Interactive checklists with editing and progress tracking.
- Include Landing Page, Dashboard, My Lists and Settings.
- No login, signup or account management.
- Prioritize usability and simplicity.

## 6. Storage and Privacy
- Use browser LocalStorage for persistent storage.
- No database, authentication or Supabase.
- Tasks must remain available after refreshing or reopening the website on the same browser.
- Handle missing or corrupted local data safely.
- Provide JSON backup and restore.
- Never send saved tasks to external services unless required for an explicit AI processing request.

## 7. Architecture
Use modular folders: `app/`, `components/`, `lib/`, `services/`, `types/`, `hooks/` and `utils/`.
Separate UI components, AI integration, task management and LocalStorage operations. Use reusable components and TypeScript throughout.

## 8. Security
- Keep Gemini API keys in server-side environment variables.
- Never expose API keys in frontend code.
- Validate user input and AI responses.
- Add reasonable API rate limiting.
- Handle errors and loading states properly.

## 9. Development Roadmap
- Phase 1: Next.js setup, landing page and dashboard.
- Phase 2: Checklist creation and task management.
- Phase 3: Gemini integration and paragraph-to-checklist conversion.
- Phase 4: Voice input and WhatsApp copy-paste.
- Phase 5: LocalStorage persistence and JSON backup.
- Phase 6: Testing, responsive improvements and deployment.

## 10. Instructions for Claude
- Analyze the existing project before modifying files.
- Use clean, maintainable TypeScript and modern Next.js conventions.
- Build reusable components.
- Avoid unnecessary dependencies and paid services.
- Do not implement everything at once.
- Complete and test each development phase before moving forward.
- Never overwrite working code unnecessarily.
- Explain important architectural decisions.
- Keep initial development and deployment costs as close to ₹0 as possible.

## 11. First Task
Analyze this specification, propose the folder structure and implementation plan, then begin Phase 1. Build the application incrementally, prioritizing a polished user experience and reliable functionality.
