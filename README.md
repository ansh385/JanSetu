# JanSetu

**Your voice. Your neighbourhood.**

JanSetu is an independent, citizen-first public information website beginning with Gujarat, India.

## Included
- Responsive mobile-first interface.
- English / Gujarati toggle for core interface content.
- Civic report form with category, area, optional description, optional location permission and photo preview.
- Local report IDs and browser-local tracking.
- Illustrative community feed and map.
- Links to official public-service and grievance portals.

## Current limits — read before launch
This is a **frontend-only preview**. Reports are stored in the visitor's browser using local storage. Photos are previewed locally and are not uploaded. Location is optional and saved only in the local browser record. Map pins and sample reports are illustrative, not live reports or GPS data. Local IDs are not government complaint numbers. No report is sent to a municipality, government department or external API. No accounts, backend database or official government integration exist. Do not enter sensitive personal information.

Do not describe this version as an official government service or an operational complaint-submission system.

## Run locally
No dependencies or build step are required. Run a local static server, for example: python -m http.server 8000, then open http://localhost:8000. Browser geolocation generally requires localhost or HTTPS.

## Deploy
Enable GitHub Pages in repository settings and select the main branch / root folder. This repository includes a .nojekyll file.

## Security
No third-party JavaScript libraries or runtime dependencies. No API keys or passwords are required. User content is rendered with DOM text APIs rather than HTML injection. A restrictive CSP meta policy is included; configure equivalent HTTP response headers at the hosting layer for stronger enforcement.

This does not make the site 100% secure. Before accounts, uploads, APIs or shared reports are added, implement a server-side threat model, authentication, authorization, validation, rate limiting, secure storage, audit logging, backups and independent security testing.

Read SECURITY.md for vulnerability reporting. Do not publish exploit details or personal data in public issues.

## Status
Frontend preview · Backend and official integrations not yet implemented.
