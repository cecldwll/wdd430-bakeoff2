# Digital Scrapboard — Static MVP

A fresh static architecture for the digital scrapboard MVP using Astro and Supabase.

This repository has been reset to keep only the spec artifacts, agent files, and the new Astro static site implementation.

## What’s Included

- **Static-first stack**: Astro with React islands for client-side interactivity
- **Authentication**: Email/password auth using Supabase
- **Main feature**: Create, position, style, and upload notes on a freeform board
- **Responsive UI**: Desktop and mobile-first layout
- **Data persistence**: Supabase PostgreSQL for boards and notes
- **Image support**: Upload images to Supabase Storage

## Local Development

### Prerequisites

- Node.js 20+ and npm
- Supabase project or local Supabase CLI

### Setup

1. Install dependencies

```bash
npm install
```

2. Create `.env` from the example

```bash
copy .env.example .env
```

3. Populate `.env` with your Supabase project values

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_ANON_KEY`

> The service role key is included for completeness but should only be used in server-side scripts if needed.

4. Start the Astro dev server

```bash
npm run dev
```

5. Open the app in your browser at `http://localhost:3000`

## Database Setup

The repository includes Supabase migration files under `supabase/migrations/`:

- `20260530000001_initial_schema.sql` — Create boards and notes schema
- `20260530000002_storage_bucket.sql` — Create the `images` storage bucket

Apply these migrations in your Supabase project or local Supabase instance.

## Project Structure

```
./
├── src/
│   ├── components/            # React client components
│   ├── data/                  # Theme and UI configuration
│   ├── lib/                   # Supabase client helper
│   ├── pages/                 # Astro pages
│   └── styles/                # Global CSS
├── supabase/
│   └── migrations/            # Database schema files
├── package.json              # Astro project config
├── astro.config.mjs          # Astro static site config
├── tsconfig.json             # TypeScript compiler config
├── .env.example              # Supabase env variable template
└── README.md                 # Project documentation
```

## Scripts

- `npm run dev` — Start local dev server
- `npm run build` — Build static site
- `npm run preview` — Preview production build
- `npm run format` — Format files with Prettier
- `npm run typecheck` — Run TypeScript checks

## Notes

- The current MVP focuses on core auth and board note creation.
- The implementation uses Astro static rendering and React to hydrate the interactive board.
- The Supabase backend is used for auth, persistent boards, notes, and image uploads.

## 🔌 Database

### Using Supabase Local (Development)

```bash
# Start local Supabase
npx supabase start

# View database UI at http://localhost:54323 (Studio)
# API runs on http://localhost:54321

# Push migrations
npx supabase db push

# Pull schema changes
npx supabase db pull

# Stop local Supabase
npx supabase stop
```

### Using Hosted Supabase (Production)

```bash
# Link to remote project
npx supabase link --project-ref <project-id>

# Push migrations to production
npx supabase db push --linked

# Pull schema from production
npx supabase db pull --linked
```

## 🚢 Deployment

### Frontend Deployment

The frontend is optimized for Vercel, Netlify, or any static host.

**Vercel** (Recommended)
```bash
npm i -g vercel
vercel login
vercel
```

**Netlify**
- Connect GitHub repo to Netlify
- Set build command: `npm run build` (in `frontend/` directory)
- Set publish directory: `frontend/.svelte-kit/output/`

**Environment Variables for Deployment**
```env
PUBLIC_SUPABASE_URL=https://your-project.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### Backend Deployment

Supabase is fully managed — all data and auth flows through their hosted service.

1. Create project on [supabase.com](https://supabase.com)
2. Run migrations: `npx supabase db push --linked`
3. Configure Storage bucket access policies
4. Enable RLS policies for data protection

## 🔐 Environment Variables

### Public (Safe in Frontend)
```env
PUBLIC_SUPABASE_URL=     # Your Supabase project URL
PUBLIC_SUPABASE_ANON_KEY= # Public API key (safe to expose)
```

### Private (Server-Side Only)
```env
SUPABASE_SERVICE_ROLE_KEY= # Secret key — KEEP PRIVATE!
```

### Optional
```env
SUPABASE_STORAGE_BUCKET=images # Storage bucket name
NODE_ENV=development           # development, production, test
```

### Security Notes
- **Never** commit `.env.local` to git (included in `.gitignore`)
- **Never** expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code
- Use environment variables for all secrets
- Rotate keys regularly in production

## 📚 Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | SvelteKit | 2.57.0 |
| **Language** | TypeScript | 6.0.2 |
| **Build Tool** | Vite | 8.0.7 |
| **Backend** | Supabase | Latest |
| **Database** | PostgreSQL | 15+ |
| **Storage** | Supabase Storage | - |
| **Auth** | Supabase Auth | - |
| **Realtime** | Supabase Realtime | - |
| **Testing** | Vitest + Playwright | 4.1.6 + 1.60.0 |
| **Validation** | Zod | 4.4.3 |
| **Styling** | CSS + Svelte | - |

## 🛣️ Roadmap

### Phase 1: Core Setup ✅
- [x] SvelteKit initialization
- [x] Supabase configuration
- [x] Dependencies installation
- [ ] Testing framework setup

### Phase 2: Foundational Infrastructure (In Progress)
- [ ] Database migrations
- [ ] Auth middleware
- [ ] Shared UI components

### Phase 3-7: User Stories (Not Started)
- Scrapboard creation & management
- Notes (typed & handwritten)
- Image uploads
- Connection lines
- Theme customization

### Phase 8-9: Post-MVP (Not Started)
- Share links & public views
- Scrapboard organization

### Phase 10: Polish (Not Started)
- Performance optimization
- Accessibility audit
- Error handling
- Deployment

## 🤝 Contributing

Contributions are welcome! Please:

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Commit with clear messages: `git commit -m 'Add feature description'`
3. Push to branch: `git push origin feature/your-feature`
4. Create Pull Request

### Development Guidelines
- Write tests for new features
- Follow existing code style (use `npm run lint:fix`)
- Keep components small and focused
- Document complex logic with comments

## 🐛 Troubleshooting

### Port 5173 Already in Use
```bash
# Kill process on port 5173
# macOS/Linux
lsof -ti:5173 | xargs kill -9

# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173).OwningProcess | Stop-Process -Force
```

### npm install Fails
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Supabase Connection Issues
- Check that `.env.local` has correct credentials
- Verify `PUBLIC_SUPABASE_URL` is accessible: `curl https://your-url.supabase.co`
- Check API key has proper permissions in Supabase dashboard

### Tests Not Running
```bash
# Reinstall test dependencies
npm install --save-dev vitest @testing-library/svelte

# Clear Vitest cache
npm run test -- --clearCache
```

## 📖 Documentation

- [SvelteKit Docs](https://kit.svelte.dev/)
- [Supabase Docs](https://supabase.com/docs)
- [Playwright Docs](https://playwright.dev/)
- [Vitest Docs](https://vitest.dev/)

## 📄 License

MIT — See LICENSE file for details

## 👥 Authors

- Design & Specification: [Your Name]
- Implementation: [Your Name]

## 💬 Support

For questions, issues, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review documentation links above

---

**Happy creating! 🎨**
