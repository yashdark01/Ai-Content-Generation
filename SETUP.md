# AI Content Generation Application - Complete Setup Guide

## Overview
This is a full-stack AI content generation application with:
- **Frontend**: Next.js 15+ with TypeScript
- **Authentication**: Supabase Auth (email/password)
- **Database**: Supabase PostgreSQL with RLS
- **AI Generation**: Vercel AI SDK 6 with model support
- **Caching**: Upstash Redis for performance
- **State Management**: Redux Toolkit for reports and UI state
- **Styling**: Tailwind CSS + shadcn/ui components

## Prerequisites
- Node.js 18+ 
- npm, yarn, or pnpm
- Supabase account (free tier supported)
- Upstash Redis account (free tier supported)
- Vercel account for deployment (optional, can be self-hosted)

## Environment Variables

### Frontend (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

### Backend (optional if using separate backend)
Supabase handles authentication and database operations directly.

## Database Setup

### 1. Create Reports Table in Supabase
Run the SQL migration in Supabase dashboard (SQL Editor):

```sql
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  model_used TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reports"
  ON public.reports FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reports"
  ON public.reports FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

## Application Architecture

### Authentication Flow
1. **Login/Register**: `/app/(auth)/login/page.tsx` and `/app/(auth)/register/page.tsx`
   - Uses Supabase `auth.signInWithPassword()` and `auth.signUp()`
   - Redirects to `/dashboard` on success
   - Middleware protects `/dashboard` route

2. **Session Management**: `middleware.ts` + `/lib/supabase/middleware.ts`
   - Validates user session on each request
   - Refreshes tokens automatically
   - Redirects unauthenticated users to `/login`

3. **Client/Server Setup**:
   - `/lib/supabase/client.ts`: Browser client for client components
   - `/lib/supabase/server.ts`: Server client for API routes and server actions

### API Routes Structure

#### Reports Management
- `GET /api/reports` - List user's reports
- `POST /api/reports` - Create new report
- `GET /api/reports/[id]` - Get specific report
- `PATCH /api/reports/[id]` - Update report
- `DELETE /api/reports/[id]` - Delete report

#### AI Content Generation
- `POST /api/generate` - Stream AI-generated content
  - Input: `{ prompt, model }`
  - Output: Server-Sent Events (SSE) stream
  - Supports: OpenAI, Google, Anthropic via AI Gateway

#### Export Functionality
- `POST /api/export` - Export report to PDF/DOCX/CSV
  - Input: `{ report_id, format }`
  - Output: File download

#### Status Checking
- `GET /api/status/[id]` - Get report generation status

### Frontend Routes

```
/                      → Redirects to /dashboard
/login                 → Login page
/register              → Sign up page
/register/success      → Confirmation page
/error                 → Auth error page
/dashboard             → Main dashboard (protected)
/dashboard/[id]        → Report editor (protected)
```

### Database Schema

#### reports table
```typescript
{
  id: UUID              // Primary key
  user_id: UUID         // Foreign key to auth.users
  title: TEXT           // Report title
  content: TEXT         // Generated content
  model_used: TEXT      // Which AI model was used
  status: TEXT          // 'pending' | 'generating' | 'completed' | 'failed'
  error_message: TEXT   // Error details if failed
  created_at: TIMESTAMP // Auto-set on insert
  updated_at: TIMESTAMP // Auto-updated on modify
}
```

Row-Level Security (RLS) ensures users can only access their own reports.

### State Management

#### Redux Store (`/store/store.ts`)
```typescript
{
  api: RTK Query cache          // Manages server state
  ui: UISlice                   // UI state (sidebar, filters, etc.)
  auth: AuthSlice               // Legacy, not used with Supabase
}
```

#### RTK Query Hooks (`/store/api.ts`)
- `useListReportsQuery()` - Fetch all reports
- `useGetReportQuery(id)` - Fetch specific report
- `useCreateReportMutation()` - Create report
- `useUpdateReportMutation()` - Update report
- `useDeleteReportMutation()` - Delete report
- `useExportMutation()` - Export report
- `useGenerateMutation()` - Generate content (streaming)

## Running the Application

### Development
```bash
cd frontend
npm install
npm run dev
```
Then navigate to `http://localhost:3000`

### Production Build
```bash
npm run build
npm start
```

### Environment Variables in Production
Set these in your deployment platform (Vercel, etc.):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Key Features

### 1. User Authentication
- Email/password registration and login
- Session persistence with secure cookies
- Automatic token refresh
- Protected routes with middleware

### 2. Report Management
- Create, read, update, delete reports
- Real-time list with RTK Query
- Automatic timestamps
- User isolation with RLS

### 3. AI Content Generation
- Stream responses using Server-Sent Events
- Support for multiple AI models
- Error handling and fallbacks
- Status tracking

### 4. Export Functionality
- CSV export (working)
- PDF export (requires jsPDF library)
- DOCX export (requires docx library)
- Automatic file naming with timestamps

### 5. Caching & Performance
- Upstash Redis integration available
- RTK Query caching for API calls
- Middleware for session optimization

## Security Best Practices Implemented

1. **Row-Level Security (RLS)**: All database operations respect user isolation
2. **Server-Side Auth**: Session validation on every API request
3. **Secure Cookies**: HttpOnly cookies for session tokens
4. **Type Safety**: Full TypeScript coverage
5. **Input Validation**: Zod schemas for all API inputs
6. **CORS**: Proper headers for cross-origin requests

## Troubleshooting

### Issue: "Can't resolve '@supabase/ssr'"
**Solution**: Run `npm install` to ensure all dependencies are installed

### Issue: Users redirected to login on page refresh
**Solution**: Ensure middleware.ts is in the root `/frontend` directory and `updateSession` is properly configured

### Issue: Supabase auth not working
**Solution**: 
1. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
2. Verify email confirmation is disabled in Supabase settings (or handle confirmation flow)
3. Check browser console for specific error messages

### Issue: Reports not appearing in dashboard
**Solution**:
1. Verify RLS policies are created correctly
2. Ensure user is logged in (check Supabase auth.users table)
3. Check API responses in browser DevTools Network tab

## Next Steps

1. **Enable Email Confirmation** (Supabase): 
   - Configure email templates in Supabase Auth settings
   - Update signup form to handle confirmation

2. **Add PDF/DOCX Export**:
   - Install `npm install jspdf docx`
   - Implement full export logic in `/api/export/route.ts`

3. **Add Background Jobs**:
   - Use Upstash Qstash for long-running generation tasks
   - Track job status with Redis

4. **Deploy to Vercel**:
   - Connect GitHub repository
   - Add environment variables in Vercel dashboard
   - Automatic deploys on push

5. **Monitor & Analytics**:
   - Integrate Sentry for error tracking
   - Use PostHog for product analytics

## Support
For issues or questions:
1. Check the Troubleshooting section above
2. Review Supabase documentation: https://supabase.com/docs
3. Review AI SDK documentation: https://sdk.vercel.ai
4. Check Next.js documentation: https://nextjs.org/docs
