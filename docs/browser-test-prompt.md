# Testprompt voor Claude in Chrome

Kopieer alles onder de streep en plak het in Claude in Chrome. Log eerst zelf in op seinlo.com (of open http://localhost:3000 als je lokaal test), zodat Claude niet hoeft in te loggen.

---

You are testing Seinlo, a Dutch web app for marketing agencies and freelancers. It shows which local companies need marketing help right now, explains why, and helps write a first message, an audit for the company and a step-by-step plan (stappenplan). The site is in Dutch. I am already logged in in this browser.

Test the app like a new, non-technical user would, and report what you find. Work through the list below in order. Take a screenshot of every problem.

## Rules
- Stay on seinlo.com (or localhost:3000). Do not open other websites, except to look at a company's own website when a page links to it.
- Never type passwords, card or bank details. When a page from Mollie (payments) or Google opens, stop there, go back and note how far you got.
- Do not delete the account, do not remove team members and do not cancel the subscription.
- AI features cost money. Use each at most once: one weekly search ("Zoek ... nieuwe bedrijven"), one audit ("Maak audit en voorstel") and one stappenplan ("Maak stappenplan"). If the search is not available this week, skip it.
- Seinlo never sends messages itself. Do not send any e-mail or message to a company.
- If something takes long (a spinner), wait up to 2 minutes before calling it a problem.

## What to test

1. **Website (log out not needed, open these pages):** the home page, Hoe het werkt, Signalen, Websitecheck, Prijzen (switch month and year), Verantwoord, Help, and the legal pages in the footer. Check the text reads well, links work, nothing overlaps, and the menu works on a narrow window.
2. **Vandaag:** read the page. Run the weekly search if it is available. Check that you see a clear "busy" message and a clear "done" message, and that new leads appear.
3. **Leads:** open the list, try the filters and the search, save a lead (Bewaard), open a lead.
4. **Lead page:** read Waarom nu, the tabs (Signalen, Bericht, Audit, Website, Tijdlijn, Notities), change the phase, write the first message.
5. **Stappenplan:** make one. Check that "Bekijk stappenplan" appears without reloading. Open the journey map: click a step (lightbox with e-mail or call script), edit a step and save, add a step with the plus button between two steps, move a step, tick one off, and press "Zet in je planning".
6. **Planning:** check the steps from the stappenplan now show up in the week. Add a new action ("Nieuwe actie") and pick a lead for it. Switch to Maand.
7. **Audits:** make one audit. Open it ("Bekijk"), then edit it (pencil): change the title and a finding, add a picture, save, and check the public page shows your changes.
8. **Resultaten** and **Instellingen:** read them, change the writing style and save, upload a small logo under Huisstijl and save. Check that you clearly see when saving is done.
9. **Abonnement:** look at the plans and the overview. Do not pay.
10. **Phone size:** make the window narrow (about 400 px wide) and repeat a few steps: Vandaag, a lead page, the journey map, Planning.

## How to report

Write a report in Dutch with these parts:

**Samenvatting:** 3 to 5 sentences on how the app feels for a new user.

**Problemen**, one block per problem, most serious first:
- Ernst: Blokkerend (cannot continue), Hinderlijk (works but confusing or ugly), or Klein (typo, small detail)
- Pagina: the page and the place on it
- Wat ik deed: the steps
- Wat ik verwachtte
- Wat er gebeurde
- Schermafbeelding: yes/no

**Teksten:** Dutch sentences that are unclear, too long, wrong, or that promise something the app does not do.

**Ideeën:** at most 5 things that would make the app easier, each in one sentence.

**Niet getest:** what you skipped and why.
