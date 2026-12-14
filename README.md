# JanSetu

**Your voice. Your neighbourhood.**

JanSetu is an independent citizen-first public information and community-reporting project starting in Gujarat, India. It is not a government website and does not submit official complaints.

## Current implementation

- Responsive mobile-first website with English / Gujarati interface.
- Live OpenStreetMap map (Leaflet) with OpenStreetMap attribution; initial view is Kalol, Gujarat.
- Map pins are loaded only from approved Supabase reports with stored latitude/longitude. Reports without coordinates remain in the feed but are not pinned.
- User GPS is opt-in and is attached to a report only after the user presses the location button. Stored report coordinates are rounded to three decimal places to avoid exposing an exact home location.
- Supabase Auth email/password sign-up, sign-in and sign-out.
- Shared PostgreSQL reports using a security-definer submission RPC.
- Row Level Security: citizens can read their own reports; the public feed only reads approved reports. Anonymous and authenticated Data API reads are column-limited to the feed/tracking fields; owner UUIDs, private photo paths and report descriptions are not exposed through direct table reads.
- Private report-photo bucket (5 MB limit; JPEG, PNG and WebP allowlist); object paths are scoped to the signed-in user's UUID.
- Report reference codes and authenticated tracking.
- Moderator-only review queue and approve/reject/flag actions.
- Server-side rate limiting (3 submissions per user per 10 minutes).
- Server-side abuse heuristics for suspicious links, spam phrases, excessive punctuation and exact duplicates. All reports remain pending or flagged until a moderator approves them.
- CodeQL and static-site CI workflows.

## Production database hardening (2026-12-14)

- Anonymous report reads are restricted to the public feed/map columns; `user_id`, `photo_path`, and report `description` are not selectable by `anon`.
- Direct authenticated table writes are revoked; submissions must pass through the guarded `submit_report()` RPC so rate limits and validation cannot be bypassed with direct REST inserts.
- Read-policy logic is consolidated to approved-public OR own-report. The matching SQL is documented in [`supabase/production-hardening.sql`](supabase/production-hardening.sql).

## Important limits

- Automated abuse checks are deterministic rules, **not a generative AI model**. A free AI provider/key has not been configured. Do not describe this as AI moderation.
- Map tiles are served by OpenStreetMap's community tile service and are subject to its usage policy; do not bulk-download or prefetch tiles. The map is not an official cadastral or emergency-navigation map.
- The public feed is community information, not an official complaint system. No government department integration or official acknowledgement numbers are implemented.
- Location is optional. Do not submit precise home locations or sensitive personal information.
- Photo upload uses authenticated private storage and storage policies. Client MIME checks are not a substitute for malware scanning or image-content re-encoding.
- Browser session tokens are held in sessionStorage for this static-hosted implementation. This is not equivalent to an HttpOnly server-managed session and increases the impact of any future XSS vulnerability.
- CAPTCHA, custom SMTP, advanced bot defence, security monitoring, backup/restore drills and independent penetration testing still need to be configured before broad public launch.
- Supabase free-tier quotas and service availability apply; free usage is not unlimited.

## Supabase project

Project: `JanSetu` · Region: Mumbai (`ap-south-1`).

The browser configuration is in `supabase-config.js`. It contains only the Supabase URL and a publishable key, which is intended to be public. **Never add a service-role key, secret key, database password or AI provider key to this repository or browser code.**

### Required dashboard settings before inviting real users

1. In Supabase Authentication → URL Configuration, set Site URL to `https://ansh385.github.io/JanSetu/`.
2. Add the same Pages URL to the Redirect URLs allowlist.
3. Keep email confirmation enabled; configure a trusted SMTP provider before public launch if the default email delivery is insufficient.
4. Configure CAPTCHA / bot protection and review Auth rate limits.
5. Create the first trusted moderator account, then assign its role from the SQL editor as project owner:
   `update public.profiles set role = 'admin' where id = '<verified-auth-user-uuid>';`
   Never expose role assignment in the public client.
6. Run Supabase security and performance advisors after every schema change.

## Local run

No build step is required. Run `python -m http.server 8000` and open `http://localhost:8000`. The deployed site uses the Supabase project configured in `supabase-config.js`.

## Security

Report vulnerabilities privately using GitHub's **Report a vulnerability** feature. Do not publish exploit details or citizens' personal data in public issues. See [SECURITY.md](SECURITY.md).

This project uses defence in depth, but no system can be guaranteed 100% secure. Do not launch broadly until cross-user RLS tests, auth abuse tests, upload tests, backup checks and independent security review are complete.
