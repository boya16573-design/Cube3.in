# Cube3 Care: medical fundraising site

Static site (GitHub Pages) with a Supabase backend. Without keys it runs in preview mode with labelled examples.

## Go live
1. The old WakaChat site is saved on the `backup-wakachat` branch.
2. In Supabase, open SQL Editor and run `schema_medical.sql`, then `schema_update1.sql` (in that order, once each). Use a **new project**, so medical data is kept apart from chat data.
3. In Supabase > Authentication > URL Configuration, set the Site URL to your site address.
4. Put the project URL, anon key and a contact email in `config.js`. Never use the service_role key.
5. Sign up on the site, then run the last line of the SQL file with your email to become the reviewer.

## Reviewing a campaign
The site will not approve a campaign until both checks are ticked.
- Phone the hospital using a number you found yourself, and confirm patient, treatment and cost.
- Check the family's identity.
- If a campaign shows a "same file" warning, compare it with the other campaign before approving.
- The Review link shows how many campaigns and reports need attention. The decision log at the bottom records who changed what.

## Before going public
- The site does not collect or handle money. Make sure families and visitors understand that.
- Set up your own email service (SMTP) in Supabase so sign-up emails arrive.
- Have a lawyer review the terms (`#/terms`) and add your legal name, address and a complaints contact.
- Have native speakers check the translations in `app.js` (Hindi, Telugu) and `lang.js` (12 more languages). They were written by an AI. The terms and safety pages are English only.
- Read reports often, and act quickly on them.
