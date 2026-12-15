# Cube3 Care: medical fundraising site

Static site (GitHub Pages) with a Supabase backend. Without keys it runs in preview mode with labelled examples.

## Go live
1. Uploading `index.html` **replaces WakaChat** on cube3.in. Back it up first: create a branch such as `backup-wakachat` on GitHub.
2. In Supabase, open SQL Editor and run `schema_medical.sql`. Use a **new project**, so medical data is kept apart from chat data.
3. In Supabase > Authentication > URL Configuration, set the Site URL to your site address.
4. Put the project URL, anon key and a contact email in `config.js`. Never use the service_role key.
5. Upload `index.html`, `style.css`, `app.js`, `config.js`, `schema_medical.sql` to the repo (Add file > Upload files).
6. Sign up on the site, then run the last line of the SQL file with your email to become the reviewer.

## Reviewing a campaign
The site will not approve a campaign until all three checks are ticked and a payment link is added.
- Phone the hospital using a number you found yourself, and confirm patient, treatment and cost.
- Check the family's identity.
- Prefer a payment link that pays the hospital directly.
- Update "raised" only from payments you can see.

## Before taking real money
- This site does not process payments. Each approved campaign links to a payment page you supply.
- Get legal advice. In India, foreign donations are restricted under FCRA, payment gateways have their own crowdfunding rules, and health data falls under data protection law. Other countries have their own rules.
- Have a lawyer review the terms and privacy page (`#/terms`). A disclaimer does not remove every responsibility, especially if you are careless about reviews or reports. Add your legal name, address, a grievance contact and any fee.
- Read reports often, and act quickly on them.
