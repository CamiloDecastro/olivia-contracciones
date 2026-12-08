# Research: contraction timers and when to go in

Read on 8 December 2026, before writing the app. Store listings, review roundups and the clinical pages below are the sources. Where a listing does not mention a feature, the table says "not stated" rather than guessing. Roundups written by a competing timer (Nestling, Contraction Timer IO) are tagged as such.

This app is for Carolina and Camilo in Bogotá. Olivia's due window is 10–27 December 2026, at 37 weeks or more. It is a timer and a plain-language guide. It is not a medical device.

## What people actually want from a timer

Across the dedicated timers, the job is the same: one tap at the start, one tap at the end, then duration and the gap from the start of one contraction to the start of the next. The apps that keep showing up as the ones people open in labor are the ones that stay out of the way and then tell them, in one sentence, whether the pattern matches the plan they already agreed with their clinician.

Loved, in listings and reviews:

- One big button. Full Term's own description is "tap a single button". 9m, Storky, Nestling and Contraction Timer IO say the same thing. A Google Play review of 9m (Arika Long, September 2026) says the point of the app is that you don't do the math in labor.
- A log you can show a nurse. Full Term, Storky, 9m and Nestling all advertise email or share. A 9m App Store review (Verelenica, 2022) describes showing the nurse the times from the night before.
- Fixing a bad tap. Full Term lists edit, manual entry and undo. 9m's November 2026 Play "what's new" says you can now scroll to fix the time and duration, after years of reviews saying a mistake ruined the average.
- 5-1-1, or the variant the clinician gave. Full Term lists 5-1-1 or a custom alert. NHS tells people to call when contractions come every 5 minutes or more often. WPLegible (3 December 2026) notes that some teams use 4-1-1 or 3-1-1 instead.
- Intensity and a note. Full Term lists both. Going Merry's Contraction Timer & Tracker is repeatedly described as the one with a slider, colors, notes and graphs (AIACI, October 2026; Nestling comparison, 23 September 2026).
- Dark screen at night. Full Term lists a dark theme "to decrease eye strain". A Play review of 9m (Liana Snider, September 2026) asks for dark mode specifically because counting happens at night.
- History that survives closing the app. Full Term and Contraction Timer + advertise this. People restart the phone.
- Water breaking as its own timestamp. Full Term lists "track breaking of waters". A Bright Color Mom roundup of the 9m-style timer mentions logging when the water breaks.
- A cautious read of the pattern (early vs closer together). 9m's listing says that, for a planned home birth, it shows which stage the pattern suggests, and it also says it is not a medical device.
- No account and no ads in the moment. Bump Pulse, Nestling and Contraction Timer IO advertise offline use with no account. The complaint section below is mostly about the opposite.

## Complaints to not repeat

From review summaries and store reviews, not from a hands-on install of each app:

- Ads between contractions. inApp's reading of Full Term reviews (about 499 reviews) says ads pop up during contractions. inApp's reading of 9m (about 491 reviews) says full-screen ads between contractions, including ads people found disturbing, and at least one older review said ads remained after paying. 9m's App Store notes around version 3.4 say full-screen ads between contractions were removed. The complaint is still the one to design against: nothing should interrupt the button.
- Paying to fix a mistake, in labor. The same 9m review summary, an App Store review (Charlotte3441, 2021) and a Play review (Bart Burg, September 2026) all say the same thing: a wrong tap could not be edited or deleted without paying. A weekly charge that continued after the birth shows up in a November 2026 one-star review on appslupa.
- A frequency number that doesn't match what the couple can see. A December 2025 Play review of 9m says the app showed an 8 minute gap when the gap was about 1 minute 26 seconds. The interval in this app is labeled "inicio a inicio" everywhere, including the export.
- Forgetting to hit stop. The same 9m reviews that praise the app mention leaving the timer running. This app leaves a contraction running and, after 2 minutes 30 seconds, asks if it already ended, then lets them correct the duration.
- Export that doesn't work when you need the record. A Full Term review (December 2020) says the email button was greyed out. appslupa lists a broken email export among 9m bugs. This app copies text and uses the system share sheet, which is the WhatsApp path on a phone in Colombia.
- Battery if the screen is forced on all day. A Full Term review says the app drained the battery. Wake Lock here is on only while a contraction is running or there have been contractions in the last three hours, and there is a switch.
- A data wipe. inApp's Full Term summary mentions a glitch that cleared the log. This app writes every change to localStorage and mirrors it to IndexedDB.
- Clutter and small targets. TheTestedHub's note on What to Expect's timer, if that module is present, is that the buttons are smaller than a dedicated timer and there is no 5-1-1 indicator. Pregnancy apps bury the timer under week-by-week content.

Apple Watch and Live Activities are frequently requested (Chris Ryan's October 2026 Play review of 9m asks for a lock-screen control). A static page cannot be an Apple Watch app. The tradeoff is a thumb-sized button that stays on screen.

Live partner view (Bump Pulse, Contraction Timer IO, Tide) needs a server. This project is a file you can host anywhere, and the log stays on the phone. Sharing is a text summary, not a live link.

## Feature table

Ratings are US App Store unless noted. Counts move. "Not stated" means the listing or the roundup did not confirm it.

| App | Rating, as cited | One tap | Edit or delete without paying | Intensity | Notes | Hospital pattern | Averages or chart | Waters | Share | Symptom triage tied to the timer | Money model |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Full Term | 4.7, ~7,200. Nestling 23 Sep 2026: 7,218. WPLegible 3 Dec 2026: 7,235. Last update listed Sep 2019 | Yes | Listed by the developer (edit, undo, manual entry). Some review summaries say people could not fix times | Yes | Yes | 5-1-1 or custom | Graphs | Yes | Email | Reference text, not a tapped triage | Free, $0.99 to remove ads. iPhone only now (Play listing removed Apr 2024, per Contraction Timer IO's comparison) |
| Contraction Timer & Counter 9m | 4.8. Nestling 23 Sep 2026: 68,792 US ratings. WPLegible 3 Dec 2026: 69,879. Play, fetched Dec 2026: 4.8, 91.1K reviews, 5M+ downloads | Yes | Editing was paywalled for years. Play "what's new" of 8 Nov 2026 says fixing a contraction is now a scroll, like an alarm | Not in the short listing | A Canadian App Store snippet lists notes on a contraction | Hospital notification from duration and frequency. Labor-stage estimate for home birth. Not stated as 4-1-1 or 3-1-1 | Duration and frequency | Not stated | Export listed by roundups. Older reviews say email export failed | Listing text says if the pain is unbearable, go even if the numbers don't match. Not a multi-symptom checker | Free with ads. Full version about $2.99 once, plus other IAPs. A weekly subscription shows up in complaints |
| What to Expect | PreBaby, 1 Oct 2026, reading the US listing: 4.9 from 379,722 ratings. That listing does not mention a contraction timer | Conflict | Not stated | Not stated | Not stated | ProbaBaby (May 2026, hands-on) says the app has a timer and a partial 5-1-1. PreBaby says the 1 Oct 2026 listing does not mention a timer at all. WPLegible left What to Expect out for that reason | Not stated | Not stated | Not stated | Articles and community, not a timer-linked triage | Free with ads and an account, per roundups |
| Ovia (started as Ovuline) | WPLegible 3 Dec 2026: 4.8 from 91,223 US ratings | Yes, a timer is in the listing (PreBaby 1 Oct 2026) | Not stated | Not stated | Symptom logging exists as a pregnancy tracker, separate from the timer | Hospital alert not stated (WPLegible) | Not stated | Not stated | Family sharing of pregnancy updates, not confirmed as a labor log | Safety lookups for symptoms and food. Not described as a 3-level labor decision wired to contraction times | Free. Some tools need a health plan |
| BabyCenter | AIACI, Oct 2026: 4.9 from 298,423 US ratings. Baby Chick: the timer records start, end and the gap, and does not say when to go | Yes, basic | Not stated | Not confirmed | Not confirmed | Baby Chick: it does not tell you when to go. ProbaBaby: 5-1-1 only partly | Start, end, interval | Not stated | Not stated | Articles. The timer itself is described as cut and dry | Free. AIACI saw no in-app purchases on the listing it checked |
| Pregnancy+ | WPLegible 3 Dec 2026: 4.8 from 77,586 US ratings. Play snippet: 4.7 and 3.73M reviews | Yes, one tool among many | Not stated | Not stated | Not stated | Hospital alert not stated | Not stated | Not stated | Partner features listed by PreBaby | Not a dedicated triage | Free download. Premium about $34.99/year in the US listings checked |
| Flo | PreBaby, 1 Oct 2026: 4.7 from 1,985,524 US ratings. The listing does not mention a contraction timer or a kick counter. ProbaBaby (May 2026) says the same | No timer in the listing | — | — | Symptom checker is a general health tool, not a labor timer | No | No | No | Partner features are Premium, per PreBaby | General symptom checker. Not tied to contraction intervals, because the timer is not there | Free, Premium up to about $59.99/year in secondary roundups |
| Sprout | PreBaby 1 Oct 2026: 4.7 from 24,330. Contraction Timer IO comparison, Sep 2026: 4.7 from 24,202 | Yes, inside a pregnancy tracker | Not stated | Not stated | Not stated | 5-1-1 not confirmed | Not stated | Not stated | Export listed | Not confirmed | Free download, then a subscription for full access |
| The Bump | PreBaby 1 Oct 2026: 4.8 from 39,930. Contraction Timer IO, Sep 2026: 4.8 from 39,657 | Yes, a basic counter | Not stated | Not stated | Not stated | 5-1-1, Watch and lock screen not confirmed | Not stated | Not stated | Partner sharing listed by Contraction Timer IO | Not confirmed. The app has ads | Free |

Also in the roundups, not in the original list but useful as a check: Storky (about 4.9 from ~2,000 ratings, hospital prompt, share by email), Contraction Timer IO (5-1-1, offline, no account, live partner link, small rating count), Bump Pulse (offline, no account, 5-1-1 trend, lock screen), Going Merry (intensity, notes, graphs, subscription), Freya and Tide (breathing). Nestling's comparison is written by Nestling.

## What this app builds, and why

Included because the reviews ask for them and they stay one-handed:

- One button, fixed at the bottom, with the duration and the time since the last contraction on screen.
- Log of start (Bogotá time), duration, and start-to-start interval. Edit and delete are always there. A tap under 5 seconds is dropped, with undo.
- Averages for the last hour (duration and how far apart they start) and a bar chart of recent durations.
- Hospital rule, default 5-1-1, presets 4-1-1 and 3-1-1, custom numbers. Progress bars, "Se está acercando" at half the window, and "Es hora de ir al hospital" when the qualifying run has lasted the whole window. Sound plus vibration where the phone allows it. The visual alert does not depend on either, because iPhone Safari often will not vibrate.
- The pattern counts only while contractions keep coming. A gap longer than the chosen interval breaks the run. The alert fires when the first and last starts in that run are at least the window apart (13 contractions for a strict hour at every 5 minutes, not 12). That waits one extra contraction rather than firing early.
- Intensity (leve, moderada, fuerte, muy fuerte) and a note, asked after the contraction and skippable.
- A short breathing word during the contraction, off by default in spirit of "don't clutter": it is on, and it is one word, and it can be turned off. Freya and Tide are praised for breathing; a hypnobirthing soundtrack would be a different app.
- Water-breaking is recorded through ¿Qué está sintiendo?, with color, gush or trickle, smell and time, and it shows on the home screen.
- A cautious pattern label (sin patrón, espaciadas, regulares, muy seguidas). It quotes the shape Mayo describes (about every 2–5 minutes, about 60–90 seconds). It does not say "you are in active labor". Cervical dilation is an exam.
- Local persistence (localStorage, mirrored to IndexedDB), a service worker, a manifest, and an Apple touch icon. Wake Lock while a contraction is open or the last three hours have contractions.
- Copy and the share sheet, in Spanish, for WhatsApp or the doctor.
- Modo prueba, including a 5-1-1 series that fires the alert. Marked as simulation so a test cannot be mistaken for labor.

Left out on purpose: accounts, ads, a kick-count session (the movement question covers the safety need without a second tool), Apple Watch, and live partner sync.

## Symptom checker: what other apps do

None of the dedicated timers above is a structured "tap what you feel, get one of three actions" tool wired to the live contraction log.

- 9m estimates a labor stage and a hospital notification from times, and its store text says to go if the pain is unbearable even when the pattern does not match. That is one sentence, not a checklist.
- Full Term has a pregnancy reference section.
- Flo's symptom checker is a general health flow. The listing does not include a contraction timer, so it cannot combine "water broke" with "every 5 minutes".
- Ovia has symptom and food lookups plus a separate contraction timer. The listings do not describe one screen that merges them into go / call / stay.
- BabyCenter and What to Expect publish articles on warning signs. That is reading, not a result that already knows the last hour of contractions.
- CDC HEAR HER and hospital "when to call" pages do this job on the web. They are not in the timer.

The checker in this app is the gap: the same log that runs the 5-1-1 rule is an input to the symptom result. Water plus the rule is "go", not two separate sticky notes.

## Clinical rules used

The three headlines are exactly: "Ve al hospital / urgencias ahora", "Llama al médico", and "Puedes esperar en casa y seguir midiendo". The highest level wins. Sources are named on the result. This is the mapping, not a protocol for a specific hospital in Bogotá. Carolina's own obstetrician can override it with the custom contraction rule and with whatever they already told the couple.

| What they tap | Level | Why |
| --- | --- | --- |
| Cord seen or felt | Go now, and call 123 first | RCOG patient information, umbilical cord prolapse in late pregnancy (published 2015, minor update August 2025): call emergency services, do not touch the cord or try to push it back, do not eat or drink, kneel with chest down and hips up until the ambulance, and lie on the side with a pillow under the hip in the ambulance. The leaflet says 999. In Colombia the emergency number is 123. The app does not tell anyone to replace the cord; that is a clinician step in hospital guidelines, not the public leaflet. |
| Green or brown fluid | Go now | NHS, "Signs that labour has begun", last reviewed 9 November 2023: if the waters are coloured or smelly, or you are losing blood, tell the midwife immediately; you and the baby may need urgent attention. Green or brown is the colour clinicians associate with meconium. The app says that in plain language and cites NHS plus CDC for smelling fluid and fluid leaking. |
| Bloody fluid, or foul smell | Go now | Same NHS sentence. CDC HEAR HER, 15 May 2024: fluid leaking, and vaginal discharge that smells bad, are urgent warning signs. Seek care immediately. |
| Clear or pink fluid, and the contraction rule is already met | Go now | The combination the couple asked for. Mayo Clinic, "Signs of labor", 23 July 2024: if your water breaks, contact your team right away and go to your hospital or birth center. NHS: call maternity immediately, including at night. |
| Clear or pink fluid, no contractions recorded and they say there are none | Go now | ACOG FAQ004, "How to Tell When Labor Begins", published May 2020, last reviewed November 2025: go to the hospital if your water has broken and you are not having contractions. Mayo says go even if you are not sure it is amniotic fluid. |
| Clear or pink fluid, contractions happening, rule not met, under 12 hours | Call | ACOG's first instruction when the water breaks is to call the ob-gyn and follow their instructions. NHS: call immediately, do not wait until the next day. The screen says if nobody answers, go. It does not say "stay home". A pad, not a tampon, is the NHS practical note. |
| 12 hours or more since the water broke, if not already "go" | Go now | Mayo: the longer until labor starts, the higher the infection risk. NHS: labor usually starts within 24 hours, and induction is offered if it does not, because of that risk. The step up at 12 hours is this app's safety margin. It is not a published "go at 12 hours" rule, and the screen says so. |
| Heavy bleeding (like a period, or soaking a pad) | Go now | ACOG: go if you are bleeding heavily. Mayo: bleeding as heavy as a menstrual period, contact the team right away. CDC: bleeding that is more than spotting, seek care immediately. |
| Bloody show or pink mucus only | Stay home and keep timing | NHS: a show can be one blob or several, pink because of a small amount of blood, and labor may be days away. If you are losing more blood, phone straight away. March of Dimes, "Contractions and signs of labor": bright red or heavy bleeding, tell the provider right away. ACOG and Mayo describe the mucus plug the same way. |
| Mucus plug without blood | Stay home and keep timing | ACOG, Mayo and March of Dimes: it can pass days before labor. |
| Baby moving less, or not moving | Go now | ACOG lists "the fetus is moving less often" as a reason to go to the hospital. CDC: movement stopping or slowing, seek care immediately, and there is no single normal kick count; a change is what matters. NHS: call maternity urgently and do not wait until the next day. |
| Constant severe pain with no rest | Go now | ACOG: constant, severe pain with no relief between contractions, go to the hospital. CDC: severe belly pain that doesn't go away, seek care immediately. |
| Fever of 38°C (100.4°F) or more | Go now | CDC HEAR HER lists fever of 100.4°F or higher as an urgent warning sign. If the water has also broken, NHS asks people to check temperature and call if it is raised (they use about 37.5°C as the figure to discuss with the midwife). |
| Severe headache, vision changes, sudden face or hand swelling, upper abdominal or shoulder pain | Go now | ACOG preeclampsia FAQ: call your ob-gyn right away for headache that will not go away, spots or vision changes, swelling of face or hands, or pain in the upper abdomen or shoulder. CDC lists headache that won't go away, vision changes, and extreme hand or face swelling (not the usual ankle swelling) as reasons to seek care immediately. At 37 weeks or more, "right away" at 3 a.m. is the hospital if the doctor does not pick up. The usual mild swelling of late pregnancy is not this item. |
| Contraction rule met, even if they opened the checker for something else | Go now | NHS: call when regular contractions come every 5 minutes or more often, and call urgently for 6 or more in 10 minutes or a contraction longer than 2 minutes. ACOG says to agree the right time to call before the due date, which is why 5-1-1 is the default and 4-1-1, 3-1-1 and custom numbers exist. March of Dimes: if you think you are in labor, call, whatever the hour. |
| Pattern only approaching, nothing else | The medir screen says "Se está acercando". The checker does not say "go" | Half the window of a qualifying run. Still not the rule. |
| Nothing selected and the rule is not met | Ask them to pick | An empty form must not say "you can wait". |

The result can be saved with a timestamp into the same history as the contractions, and it is included in the export. "Llamar" uses the number saved in settings. If that number is empty, the button opens settings. On a "go" result there is also 123.

Disclaimer on the result, and in settings: this does not replace the doctor or an evaluation in triage. If something feels wrong and it is not on the list, call anyway.

## Sources

Clinical, fetched 8 December 2026:

- ACOG. FAQ004, How to Tell When Labor Begins. Published May 2020, last reviewed November 2025. https://www.acog.org/womens-health/faqs/how-to-tell-when-labor-begins
- ACOG. Preeclampsia and High Blood Pressure During Pregnancy. https://www.acog.org/womens-health/faqs/preeclampsia-and-high-blood-pressure-during-pregnancy
- NHS. Signs that labour has begun. Page last reviewed 9 November 2023, next review due 9 November 2026. https://www.nhs.uk/pregnancy/labour-and-birth/signs-of-labour/signs-that-labour-has-begun/
- Mayo Clinic Staff. Signs of labor: Know what to expect. 23 July 2024. https://www.mayoclinic.org/healthy-lifestyle/labor-and-delivery/in-depth/signs-of-labor/art-20046184
- March of Dimes. Contractions and signs of labor. https://www.marchofdimes.org/find-support/topics/birth/contractions-and-signs-labor
- CDC. Urgent Maternal Warning Signs, HEAR HER. 15 May 2024. https://www.cdc.gov/hearher/maternal-warning-signs/index.html
- RCOG. Umbilical cord prolapse in late pregnancy. Patient information, minor update August 2025. https://www.rcog.org.uk/for-the-public/browse-our-patient-information/umbilical-cord-prolapse-in-late-pregnancy/

App listings and reviews, fetched 8 December 2026:

- Full Term, US App Store. https://apps.apple.com/us/app/full-term-contraction-timer/id382013176
- Nestling. Best Contraction Timer Apps for iPhone: 6 Apps Compared. Listings read 23 September 2026. Written by the maker of one of the six. https://trynestling.com/labor/best-contraction-timer-apps
- WPLegible. Best Contraction Timer App With 5-1-1 Hospital Alerts. Last verified 3 December 2026. Listing-based, not a hands-on test. https://www.wplegible.com/blog/best-contraction-timer-app/
- inApp. Full Term review summary. https://inapp.pro/en/rating/pregnancy-tracker/full-term-contraction-timer
- inApp. Contraction Timer & Counter 9m review summary. https://inapp.pro/en/rating/pregnancy-tracker/contraction-timer-counter-9m
- Contraction Timer & Counter 9m, Google Play. https://play.google.com/store/apps/details?id=com.neiman.contractions
- appslupa. 9m review themes, including a November 2026 billing complaint. https://appslupa.com/app/contraction-timer-and-counter-9m/id877303791
- AIACI. Best Contraction Timer Apps in 2026. Updated 17 November 2026. https://aiaci.com/best/contraction-timer-apps
- Contraction Timer IO. Best Contraction Timer Apps (2026): 10 Compared. Competitor comparison, listings around September 2026. https://contractiontimer.io/compare/best-contraction-timer-apps/
- PreBaby. Best pregnancy tracker apps for iPhone (2026). Listings read 1 October 2026. Competitor. https://prebabyapp.com/best-pregnancy-apps/
- ProbaBaby. The Best Pregnancy Apps in 2026. Hands-on note from May 2026. Competitor. https://proba.baby/en/compare/best-pregnancy-apps
- Baby Chick. 5 Best Labor Contraction Timer Apps. https://www.baby-chick.com/user-friendly-labor-contraction-apps/
- TheTestedHub. What to Expect timer limitations. https://thetestedhub.com/guides/best-contraction-timer/
