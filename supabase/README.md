# JanSetu Supabase backend

This directory contains the backend schema and Edge Function source. It is not live until a dedicated Supabase project is selected, configured and deployed.

## Security model

- Authentication is required to create reports.
- Public report reads are limited by Row Level Security; owners can also read their own private reports.
- The owner UUID is not granted to public Data API roles.
- Report photos are stored in a private bucket, limited to 5 MB and JPEG/PNG/WebP.
- Storage object paths must start with the authenticated user's UUID.
- The Edge Function validates the caller's JWT and input, uses only the publishable key, and never uses a service-role key.
- This project currently records community reports only. It does not submit complaints to any government authority.

## Setup after selecting a Supabase project

1. Apply `schema.sql` to the dedicated project using a reviewed migration.
2. Deploy `functions/create-report/index.ts` as the `create-report` Edge Function with JWT verification enabled.
3. Configure the allowed site origin if the Pages URL changes.
4. Add only the Supabase project URL and publishable key to the public frontend configuration. Never put a service-role/secret key in the website or GitHub.
5. Configure email confirmation, password policy, SMTP, CAPTCHA/rate limits and redirect URLs in Supabase Auth before public launch.
6. Test RLS with anonymous, user A, user B and admin sessions, plus private-photo access tests.

## Official complaint systems

No government API credentials, integration agreement or documented Gujarat department API has been supplied. Until one exists, JanSetu must link users to official portals and label those hand-offs clearly. Never label a community report as an official complaint or invent an acknowledgement number.
