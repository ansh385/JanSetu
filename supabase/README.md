# JanSetu Supabase backend

The live Supabase project is `JanSetu` in Mumbai (`ap-south-1`). The frontend integration lives in `supabase-config.js` and `backend.js`.

## Implemented controls

- Supabase Auth email/password sign-up, sign-in, token refresh and sign-out.
- Profiles are created by an auth-user trigger; new profiles receive the `citizen` role.
- Report submissions run through a validated PostgreSQL RPC. It requires an authenticated user, enforces field limits, checks optional coordinates and photo paths, and rate-limits each account to three submissions per ten minutes.
- Public feed reads are restricted by RLS to reports with `moderation_status = 'approved'`; signed-in users can read their own reports.
- New report photos are stored in the private `report-photos` bucket. Object paths must begin with the caller's user UUID. The bucket restricts size to 5 MB and MIME types to JPEG, PNG and WebP.
- A moderator queue and moderation RPC check the caller's profile role (`moderator` or `admin`) inside the database.
- Server-side deterministic spam and exact duplicate heuristics mark suspicious reports for review.

## Important limitations

- The spam/duplicate checks are deterministic rules, **not an AI model**. No third-party AI provider or API key is configured.
- Photo MIME and size checks do not replace malware scanning or server-side image decoding/re-encoding.
- Static GitHub Pages authentication stores tokens in sessionStorage. This is weaker than a same-origin server session using HttpOnly cookies.
- Supabase security advisor may flag the guarded SECURITY DEFINER RPCs because authenticated callers can execute them. Each function uses a fixed empty search_path and checks auth.uid(); moderator functions additionally check the database role. Review these functions before changing grants.
- Configure Auth Site URL and Redirect URLs to `https://ansh385.github.io/JanSetu/`, keep email confirmation enabled, configure reliable SMTP, and enable CAPTCHA/bot protection before public launch.
- Promote the first moderator only through the Supabase SQL Editor after verifying the user's UUID:
  `update public.profiles set role = 'admin' where id = '<verified-auth-user-uuid>';`
- Test RLS with two separate citizen accounts, an anonymous visitor, and a moderator. Verify cross-user reads/writes, private object access, rate limits and moderation before launch.

## Official complaints

JanSetu currently records community reports only. It does not submit reports to government authorities or create official complaint numbers. Use official portals for actual grievances until a documented API and authorization are available.
