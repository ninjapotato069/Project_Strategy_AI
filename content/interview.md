<!-- Interview questions for data analyst and business analyst roles (kind: qa). The title is the question.
     test = what the interviewer is checking, def = how to answer, ex = model answer, code = query,
     fu = likely follow-ups, story = how to make it yours. Keep personal details out of this public file:
     write your own versions in the notes box on each card in the app (saved on your device only). -->

# Interview: SQL & Excel

## Find the second-highest premium in a table
kind: qa
lvl: 1
test: Whether you clarify ties before coding, and know both a subquery and a window-function approach.
def: Ask first: "second-highest distinct value, or the second row?" Then give two solutions and name the edge cases: ties, NULLs, fewer than two rows.
ex: "If ties should count once, I'd use DENSE_RANK so two policies tied at the top still leave the next value as rank 2. The subquery version works in any dialect. If there's no second value, both return nothing, so I'd say how the report should show that."
code: -- any dialect
SELECT MAX(premium) FROM policies
WHERE premium < (SELECT MAX(premium) FROM policies);
-- window function, ties counted once
SELECT DISTINCT premium FROM (
  SELECT premium, DENSE_RANK() OVER (ORDER BY premium DESC) AS rk
  FROM policies) t
WHERE rk = 2;
fu: Now the second-highest per channel? (add PARTITION BY channel)
What changes if they want the second row, ties included? (ROW_NUMBER)
story: Use a real table you query, such as policies or service requests, and say which tie rule the business wanted.
rel: ROW_NUMBER vs RANK vs DENSE_RANK; Window functions

## Get the top 3 records in each group
kind: qa
lvl: 2
test: Window functions with PARTITION BY, filtering on them in an outer query, and tie handling.
def: Rank inside each group with a window function in a subquery or CTE, then filter on the rank outside, because window functions can't go in WHERE. Say which ranking function you chose for ties.
ex: "Top 3 request types by volume in each region: count by region and type in a CTE, rank with ROW_NUMBER partitioned by region and ordered by count, then keep rank 3 or less. If ties should all show, I'd switch to RANK."
code: WITH counts AS (
  SELECT region, sr_type, COUNT(*) AS n
  FROM srs GROUP BY region, sr_type),
ranked AS (
  SELECT c.*, ROW_NUMBER() OVER (PARTITION BY region ORDER BY n DESC) AS rn
  FROM counts c)
SELECT * FROM ranked WHERE rn <= 3;
fu: Why not use LIMIT? (it applies to the whole result, not per group)
How would you show each type's share of its region? (n ÷ SUM(n) OVER (PARTITION BY region))
story: Pick a grouping you've actually reported on, such as top request types by branch or top complaint reasons by product.
rel: Window functions; Common table expression (CTE)

## Find and remove duplicate records
kind: qa
lvl: 1
test: GROUP BY with HAVING to find duplicates, ROW_NUMBER to keep one copy, and thinking about which copy is right.
def: First define a duplicate (which columns must match). Find them with GROUP BY … HAVING COUNT(*) > 1. To keep one, number the rows within each duplicate set by a sensible rule (latest update wins) and keep row 1. Fix the source if you can.
ex: "I'd agree the business key first: policy number plus request type plus date, say. Then I'd count duplicates to size the problem, keep the most recently updated row with ROW_NUMBER, and raise the root cause with the source-system owner so it stops happening."
code: SELECT policy_no, sr_type, TRUNC(created_at) d, COUNT(*)
FROM srs GROUP BY policy_no, sr_type, TRUNC(created_at)
HAVING COUNT(*) > 1;
fu: How would you delete them in place? (DELETE where the row ID isn't the kept one, after a backup)
How do you stop them recurring? (unique constraint, de-duplication in the pipeline)
story: Mention a time duplicate records inflated a count, and how you found it.
rel: Data quality dimensions; Data profiling

## Calculate month-on-month growth and a running total
kind: qa
lvl: 2
test: Aggregating to the right grain first, then LAG and running SUM, and handling the first month and divide-by-zero.
def: Aggregate to one row per month, then use LAG for the previous month and SUM … OVER for the running total. Protect the division (NULLIF) and say how missing months should appear.
ex: "I'd build a monthly CTE first, because window functions over raw rows would give the wrong grain. Growth is this month over last month minus one, with NULLIF so an empty month doesn't break it. If a month can be missing, I'd join to a calendar table so it shows as zero instead of disappearing."
code: WITH m AS (
  SELECT TRUNC(created_at, 'MM') AS mon, COUNT(*) AS n
  FROM srs GROUP BY TRUNC(created_at, 'MM'))
SELECT mon, n,
  n / NULLIF(LAG(n) OVER (ORDER BY mon), 0) - 1 AS mom_growth,
  SUM(n) OVER (ORDER BY mon) AS running_total
FROM m ORDER BY mon;
fu: Year-on-year instead? (LAG(n, 12), or join to the same month last year)
A 3-month moving average? (AVG(n) OVER (ORDER BY mon ROWS BETWEEN 2 PRECEDING AND CURRENT ROW))
story: Use a trend you've reported, such as monthly request volumes or digital transactions.
rel: LAG and LEAD; Time series basics

## Explain the types of join, and when a LEFT JOIN changes your counts
kind: qa
lvl: 1
test: Clear definitions, and awareness of row duplication and of filters that quietly turn a LEFT JOIN into an INNER JOIN.
def: Define INNER, LEFT, RIGHT, FULL and CROSS joins in one line each. Then name the two traps: a non-unique key on the right side multiplies rows, and a WHERE filter on the right table removes the NULL rows a LEFT JOIN was meant to keep (put that filter in the ON clause instead).
ex: "A LEFT JOIN from policies to requests keeps every policy, but a policy with three requests now appears three times, so summing premium triples it. And writing WHERE r.status = 'Open' drops the policies with no requests. I check row counts before and after joins for exactly this reason."
fu: How would you count policies with at least one request without duplicates? (COUNT(DISTINCT), or EXISTS)
story: If you've ever found a number inflated by a join, tell that story: it shows real experience.
rel: SQL joins; Fan-out (join explosion)

## List customers who did one thing but never another
kind: qa
lvl: 2
test: Anti-joins, NOT EXISTS vs NOT IN with NULLs, and date windows.
def: Use NOT EXISTS (or LEFT JOIN … IS NULL). Explain why NOT IN is risky when the subquery can return NULL. Be precise about the time window.
ex: "Customers who received a renewal reminder in November but made no digital payment within 15 days: NOT EXISTS with a correlated subquery on the payment date range. I'd avoid NOT IN, because a single NULL in the subquery makes it return nothing."
code: SELECT r.cust_id
FROM reminders r
WHERE r.sent_at >= DATE '2026-11-01' AND r.sent_at < DATE '2026-12-01'
AND NOT EXISTS (
  SELECT 1 FROM payments p
  WHERE p.cust_id = r.cust_id AND p.channel = 'Digital'
  AND p.paid_at BETWEEN r.sent_at AND r.sent_at + 15);
fu: How would you turn this into a conversion rate? (count with and without the condition)
story: A natural fit for any communication or campaign funnel you've analysed.
rel: Anti-join and semi-join; Funnel analysis

## VLOOKUP, INDEX-MATCH or XLOOKUP: which do you use?
kind: qa
lvl: 1
test: Practical Excel fluency and awareness of version limits.
def: VLOOKUP looks right only and breaks when columns move; INDEX-MATCH looks either way and survives inserted columns; XLOOKUP is the modern choice (defaults to exact match, has a not-found value) but needs Excel 2021 or Microsoft 365. For big or repeated jobs, move to Power Query merges or a database join.
ex: "In shared files I use INDEX-MATCH because it works in every Excel version our teams have. Where I have Microsoft 365, XLOOKUP is cleaner. If I'm matching hundreds of thousands of rows every month, I'd do it in Power Query or SQL so it's repeatable."
fu: How do you match on two columns? (concatenated helper key, or INDEX-MATCH on a combined array)
What does an #N/A tell you, and how do you handle it? (no match: IFERROR or IFNA, then investigate why)
story: Mention a recurring Excel process you automated or moved to Power Query.
rel: Excel for analysts; Power Query (M)

## A query is running slowly. What do you do?
kind: qa
lvl: 2
test: A methodical approach rather than guessing.
def: Measure first, then: look at the execution plan; filter early on indexed columns without wrapping them in functions; select only the columns you need; check joins for duplication; aggregate before joining; and consider a pre-aggregated table or materialised view for repeated reporting.
ex: "I'd check the plan for full scans first. A common fix is rewriting TRUNC(created_at) = date as a range so the index can be used, and aggregating requests to policy level before joining to the policy table. If the same heavy query feeds a daily dashboard, I'd ask for a summary table refreshed overnight."
fu: What's an index, and what does it cost? (faster reads, slower writes, more storage)
story: Talk about a report that was slow or timing out and what you changed.
rel: Indexes; Query execution plan; Views vs materialised views

# Interview: Power BI & Dashboards

## When do you use a measure vs a calculated column?
kind: qa
lvl: 2
test: Understanding of storage vs query-time evaluation, and model performance.
def: Calculated columns are computed row by row at refresh and stored, using memory; use them only for row attributes you slice by, and better still build those in SQL or Power Query. Measures compute at query time for the current filters; use them for anything aggregated: totals, ratios, percentages, time comparisons.
ex: "A ratio such as delivery rate must be a measure, because it has to recalculate for whatever channel or month is selected. I learned the hard way that row-by-row calculated columns on a large service-request table can exhaust Power BI Desktop's memory, so I moved that logic into SQL and kept the model lean."
fu: What is context transition? (CALCULATE turning row context into filter context)
story: If you've hit memory or refresh limits in Power BI, this is the place to say how you fixed them.
rel: Measure vs calculated column; DAX

## Explain filter context with an example
kind: qa
lvl: 3
test: Whether you really understand DAX evaluation, beyond copying formulas.
def: Filter context is every filter acting on a calculation: slicers, the row and column of the visual, page filters, and filters added by CALCULATE. Give a share-of-total example where CALCULATE with ALL removes one filter for the denominator.
ex: "In a table of channels, each row filters the requests measure to that channel. For share of total I divide by CALCULATE([Requests], ALL(Channel)), which removes the channel filter for the denominator only, so each row shows its percentage of all channels while the month slicer still applies."
code: Share of total =
DIVIDE([Requests], CALCULATE([Requests], ALL('Channel')))
fu: What's the difference between ALL, ALLEXCEPT and REMOVEFILTERS?
How would you show the same month last year? (SAMEPERIODLASTYEAR inside CALCULATE)
story: Use a ratio you've actually built, such as share of requests by channel or digital share.
rel: CALCULATE and filter context; DAX

## Your Power BI report is slow or runs out of memory. What do you do?
kind: qa
lvl: 2
test: Practical optimisation knowledge across data, model and visuals.
def: Work from the data outwards: remove unused columns and rows; push transformations to the source (query folding); replace calculated columns with measures or source columns; use a star schema with integer keys; reduce high-cardinality columns such as timestamps (split date and time); use incremental refresh or aggregations; and use Performance Analyzer to find slow visuals.
ex: "First I'd use Performance Analyzer to see whether the time goes on DAX or on rendering. Usually the big wins are in the model: dropping unused columns, splitting date-time into date, moving row-level logic into SQL and filtering history to what the report needs."
fu: Import or DirectQuery for this report, and why?
story: Describe a report you sped up, with a before-and-after refresh time if you have one.
rel: Query folding; Import vs DirectQuery vs Direct Lake; Incremental refresh

## How would you model this data in Power BI?
kind: qa
lvl: 2
test: Dimensional modelling, grain, relationships and avoiding many-to-many traps.
def: Identify the business process and its grain, build fact tables at that grain, add conformed dimensions (date, customer, product, channel) with one-to-many single-direction relationships, use a proper date table, and keep calculations in measures.
ex: "For servicing I'd have a request fact at one row per request, with date, policy, channel and request-type dimensions. Premium collections would be a second fact at payment grain sharing the date and policy dimensions, so one report can compare them without joining the facts directly."
fu: How do you handle two dates on one fact, such as created and closed? (role-playing date dimension, inactive relationship with USERELATIONSHIP)
story: Sketch the model behind a dashboard you've built.
rel: Star schema; Grain; Fact vs dimension tables

## How do you design a dashboard for senior leaders?
kind: qa
lvl: 1
test: Audience thinking and prioritisation, not chart decoration.
def: Start from the decisions they make and the questions they ask weekly. Show 3 to 5 KPIs with target, trend and status; then drivers; then drill-through for detail. Keep definitions visible, add a short written takeaway, and test it with one leader before rolling out.
ex: "For a servicing head I'd lead with volume, turnaround against SLA, digital share and repeat-contact rate, each with target and trend, then break the worst one down by channel and request type. A one-line 'what changed this week' at the top saves them from hunting."
fu: How do you handle a request to add 15 more charts? (ask what decision each supports; move detail to a separate page)
story: Describe a dashboard leaders actually used, and a decision it changed.
rel: Dashboard design; Data storytelling; KPI tree

## How do you make sure the numbers in your dashboard are right?
kind: qa
lvl: 1
test: Rigour and ownership of data quality.
def: Reconcile with an independent source (finance, a system report); check row counts and totals at each step; test edge cases (month ends, NULLs, duplicates); document definitions; get a business owner to sign off; and monitor after launch with simple checks.
ex: "Before launch I reconcile the totals with the source system's own report for two or three months, then explain every difference. I write the metric definitions on the report itself, and after launch I watch for sudden jumps that usually mean a data load issue rather than a real change."
fu: What do you do when your number differs from another team's? (compare definitions and filters first, then data)
story: Tell about a mismatch you found and resolved: it shows judgement.
rel: Data quality dimensions; Data profiling; Grain

# Interview: Statistics & Experiments

## Explain a p-value to a business stakeholder
kind: qa
lvl: 2
test: Statistical understanding and plain-English communication.
def: Say what it is in one sentence, say what it isn't, and translate it into the decision.
ex: "A p-value of 0.03 means that if the new message really made no difference, we'd see a gap this big only about 3% of the time by chance. It doesn't mean there's a 97% chance the new message is better, and it says nothing about whether the gain is big enough to matter. So I'd pair it with the size of the uplift and its confidence interval."
fu: What's a confidence interval? What's statistical power?
story: Use a real test or before-and-after comparison you've presented.
rel: p-value; Hypothesis testing; Confidence interval

## Design an A/B test for a new payment-reminder message
kind: qa
lvl: 2
test: End-to-end experiment design: hypothesis, randomisation, metrics, sample size, duration and decision rule.
def: State the hypothesis, the unit of randomisation (customer), the primary metric (payment within N days) and guardrails (opt-outs, complaints), then calculate the sample size from the baseline and minimum detectable effect. Fix the duration in advance, check that groups are balanced, and agree the decision rule before you look.
ex: "Baseline on-time payment is 60%. To detect a 2-point lift with 80% power I need about 16 × 0.24 ÷ 0.0004 ≈ 9,600 customers per arm, so a two-week test on the due base works. I'd randomise at customer level, keep the send time identical, and ship only if payment improves without a rise in opt-outs."
fu: What if you can't randomise? (difference-in-differences, or a staggered rollout)
What if results differ by segment? (pre-register segments; beware multiple testing)
story: If you've compared campaigns or channels, explain how a proper test would have made the result cleaner.
rel: A/B testing; Statistical power and sample size; Holdout group

## The test hit significance on day 3. Do you stop and ship?
kind: qa
lvl: 3
test: Awareness of peeking, novelty effects and weekly cycles.
def: No, unless the test was designed for sequential monitoring. Stopping at the first significant result inflates false positives, three days misses weekly patterns and novelty effects, and the effect estimate is likely exaggerated. Run to the planned sample size, or use a sequential method with adjusted thresholds.
ex: "I'd keep it running to the planned two weeks. Early wins often shrink, and a payment reminder can behave differently around salary days. If the business needs an early read, I'd agree on a sequential design up front."
fu: What's the novelty effect? (users react to anything new at first)
rel: Peeking and multiple testing; A/B testing

## Customers on autopay lapse less. Should we push everyone to autopay?
kind: qa
lvl: 2
test: Correlation vs causation and naming confounders.
def: Acknowledge the correlation, name the confounders (income, product, channel, tenure), propose a way to estimate the causal effect (randomised nudge, matched comparison, difference-in-differences), and only then size the opportunity.
ex: "Autopay users may simply be more financially stable, so part of the gap is selection. I'd compare customers who are similar on income band, product and channel, and better, run a randomised autopay nudge and measure lapse for nudged vs control customers. Even if the true effect is only half the raw gap, it may still justify the push."
fu: How would you size the benefit if the effect is real? (customers moved × lapse-rate reduction × average premium)
story: Use any driver you've found in persistency or complaint data, and be clear about what it proves.
rel: Correlation vs causation; Confounding variable; Difference-in-differences

## How do you handle missing data and outliers?
kind: qa
lvl: 1
test: Judgement over mechanical rules.
def: Investigate first: is the data missing at random or for a reason? Quantify it and decide: exclude with a note, impute simply (median, or a category such as "Unknown"), or fix it at source. For outliers, check whether they're errors or real extremes, then cap, exclude with a note, or analyse them separately. Always report what you did.
ex: "When income was missing for a third of older policies, dropping those rows would have biased the analysis towards newer customers, so I kept them as an 'Unknown' band and showed results with and without them."
fu: What's the risk of filling in the mean? (shrinks variance; hides bias)
story: Describe a dataset you had to clean, with the decisions you made.
rel: Outliers; NULL handling; Data quality dimensions

## Mean or median: when does it matter?
kind: qa
lvl: 1
test: Basic statistical literacy applied to business metrics.
def: When data is skewed or has outliers (turnaround times, claim sizes, income), the mean is pulled by the tail and the median shows the typical case. Report the median plus a high percentile such as P90 for service metrics.
ex: "Average turnaround looked fine at 4 days, but the median was 1 day and P90 was 12, so the problem was a long tail of stuck requests, not overall speed. That changed the fix from 'work faster' to 'find and escalate the stuck ones'."
story: Any time a single average hid what was going on.
rel: Mean vs median; Percentiles

# Interview: Analytics Cases

## A key metric dropped 20% last week. How do you investigate?
kind: qa
lvl: 2
test: Structured diagnosis: data issues first, then internal and external causes, segmented sensibly.
def: Work in order:
1. Check it's real: data pipeline, definition changes, tracking, partial data.
2. Is it sudden or gradual, and does it match a seasonal pattern?
3. Decompose the metric (KPI tree) and segment by channel, product, region, device and customer type to find where the drop sits.
4. Check internal changes (releases, campaigns, process or pricing changes) and external ones (competitors, regulation, holidays).
5. Form a hypothesis, test it, quantify it and recommend.
ex: "If digital payments fell 20%, I'd first confirm the payment gateway data loaded fully. Then I'd split the funnel: are fewer customers being reminded, opening, or completing payment? If the drop sits only in one bank's payments after a gateway update, that's my lead, and I'd verify it with the technology team before raising it."
fu: What if the drop is spread evenly across every segment? (points to a common cause: data, a seasonal effect, or something upstream)
story: Use a real dip or spike you investigated, ideally one where the first explanation turned out wrong.
rel: KPI tree; Funnel analysis; Mix vs rate decomposition

## How would you measure whether a campaign worked?
kind: qa
lvl: 2
test: Incrementality thinking, not vanity metrics.
def: Define the business outcome (not opens), set up a comparison (holdout or A/B test; otherwise matched groups or difference-in-differences), measure the incremental lift, subtract costs and side effects (opt-outs, complaints), and report cost per incremental outcome.
ex: "For a WhatsApp reminder I'd hold out 10% of the target base. If 52% of the sent group paid on time against 47% of the holdout, the incremental lift is 5 points. Across 2 lakh customers who got the reminder, that's about 10,000 extra on-time payments, which I'd compare with the messaging cost."
fu: What if there was no holdout? (pre/post with seasonality adjustment, or compare similar untargeted customers, and be honest about the uncertainty)
story: Describe a campaign analysis you've done and how you separated the campaign's effect from what would have happened anyway.
rel: Holdout group; Attribution; Communication delivery metrics

## Define success metrics for a WhatsApp servicing chatbot
kind: qa
lvl: 2
test: Product sense and balanced metrics: outcome, quality, efficiency and guardrails.
def: Start from goals (resolve requests digitally, cheaply, well). Pick a north star (requests fully resolved in the bot), then funnel metrics (sessions, intent recognised, journey completed), quality (repeat contact within 7 days, CSAT, escalation rate), efficiency (cost per resolution vs other channels) and guardrails (complaints, opt-outs).
ex: "The north star is containment that sticks: requests completed in the bot with no repeat contact within 7 days. I'd track it by journey, such as premium payment, fund value and statements, because average containment hides journeys that fail."
fu: Containment is 80% but repeat contacts rose. What's happening? (customers are giving up, not being helped)
story: Any digital servicing journey you've measured or designed metrics for.
rel: North star metric; Repeat contact rate; Digital adoption rate

## Persistency dropped in one channel. Diagnose it.
kind: qa
lvl: 3
test: Domain knowledge plus structured analysis: cohorts, mix vs rate, root causes.
def: Confirm which persistency month and basis (count or premium) moved. Compare issue cohorts, then split into mix (more of a low-persisting product, ticket size or customer segment) and rate (worse behaviour within segments). Look at drivers: premium-to-income affordability, payment mode and autopay, early complaints, free-look cancellations, sales practices and servicing touchpoints. End with fixes for both sales and retention.
ex: "If bancassurance 13th-month persistency fell 4 points, I'd check whether the drop is concentrated in recent cohorts of one product or ticket band. If affordability is the driver, for example premiums high relative to declared income, the fix sits in sales checks. If renewal reminders aren't reaching customers, it sits in servicing."
fu: How would you size the revenue impact? (renewal premium lost per point of persistency)
story: Draw on any persistency or retention analysis you've done, without confidential figures.
rel: Persistency; Mix vs rate decomposition; Cohort analysis

## Should we move more servicing to self-service? Build the case.
kind: qa
lvl: 2
test: Business-case thinking: volumes, costs, adoption, quality and risks.
def: Size the volume by request type, cost each channel, estimate realistic adoption by journey and segment, net off repeat contacts and failure demand, add implementation cost, and present payback with risks such as digital exclusion and complaints. Recommend starting with the high-volume, simple journeys.
ex: "Statements and premium-payment requests are high volume and simple, so I'd target them first. If 40% of 2 lakh monthly assisted requests moved to digital at ₹150 saved each, that's about ₹1.2 crore a month gross, less extra repeat contacts, so I'd measure repeat rate by journey from day one."
fu: Which customers should stay assisted? (complex or emotional journeys, low digital comfort)
story: Self-service vs assisted analysis is a strong theme for you; describe the analysis and the recommendation.
rel: Digital adoption rate; Cost to serve; Business case

## Build a KPI tree for customer service cost
kind: qa
lvl: 2
test: Structured decomposition into controllable drivers.
def: Cost = contacts × cost per contact. Contacts = customers × contact rate, and contact rate splits into value demand (necessary) and failure demand (repeats, chasers, avoidable). Cost per contact splits by channel mix × unit cost per channel, and unit cost into handle time × cost per minute plus fixed costs. Show which branch is largest and which team owns it.
ex: "The biggest lever is usually avoidable contacts: customers chasing status or repeating unresolved issues. Proactive status updates and first-contact resolution cut volume before any channel shift."
fu: Which three numbers would you ask for first?
story: Map it to a service operation you know.
rel: KPI tree; Cost to serve; Contact centre metrics

## You have three dashboard requests and time for one. How do you choose?
kind: qa
lvl: 1
test: Prioritisation, stakeholder management and value thinking.
def: Clarify the decision each request supports, its value and urgency, effort and data readiness, and whether an existing report covers it. Score value against effort, align with the sponsor, communicate the order and timelines to all three, and offer a quick interim answer for the others where possible.
ex: "I'd ask each requester what they'd do differently with the dashboard. One was feeding a weekly leadership review on SLA breaches, so it went first. The others got a one-off extract and a date."
fu: What if two senior stakeholders both insist theirs comes first? (escalate to a shared priority owner with the trade-off laid out)
story: A real prioritisation call you made.
rel: MoSCoW prioritisation; WSJF; Power-interest grid

# Interview: Business Analysis

## How do you gather requirements when stakeholders disagree?
kind: qa
lvl: 2
test: Facilitation, neutrality and using evidence to settle conflicts.
def: Understand each side's underlying goal, not just their position; bring data on volumes, customer impact and risk; agree decision criteria up front (customer outcome, compliance, cost); use a workshop to trade off openly; and escalate with options and a recommendation when needed. Document the decision and the reasons.
ex: "Operations wanted every reminder by SMS for reach, while marketing wanted WhatsApp for engagement. I pulled delivery and conversion by channel and customer segment, and we agreed a rule: WhatsApp first where consent existed, SMS as fallback. Both teams could see their goal in the data."
fu: What if a senior stakeholder overrides the data?
story: Pick a real disagreement between business, IT, compliance or a vendor and how it was resolved.
rel: Requirements workshop; Elicitation techniques; Power-interest grid

## Walk me through a BRD you wrote
kind: qa
lvl: 1
test: Structure, completeness and how you connected requirements to business value.
def: Cover: the problem and objective (with a measurable target), scope in and out, stakeholders, current vs future process, functional requirements with business rules, non-functional requirements, data needs, assumptions and risks, acceptance criteria, and sign-off. Close with what was delivered and the result.
ex: "The BRD was for a tracking dashboard for customer communications. The objective was to see, for each communication, how many were sent, delivered and acted on. Scope covered the main communication types and channels; requirements included the funnel definitions, data sources and refresh frequency, and an NFR for daily refresh by 9 am. UAT used reconciled sample months, and the business signed off before build."
fu: How did you handle changes after sign-off?
story: Use your own BRDs or requirement documents; describe the structure without internal reference numbers.
rel: BRD vs FRD vs SRS; Requirements types; Acceptance criteria

## How do you write a good user story with acceptance criteria?
kind: qa
lvl: 1
test: Agile BA craft: value-focused stories and testable criteria.
def: Use "As a [user], I want [capability] so that [benefit]". Keep it small and independently valuable (INVEST), and write acceptance criteria as testable Given-When-Then scenarios that include edge cases.
ex: "As a policyholder, I want to download my premium paid certificate in the app so that I can claim tax benefits without calling. Given a policy with premiums paid this financial year, when I tap Download certificate, then I get a PDF for that year. Given no premium was paid, then I see a clear message instead of an empty PDF."
fu: What's the difference between acceptance criteria and the Definition of Done?
story: Write one for a journey you've worked on.
rel: User story; Acceptance criteria; Definition of Done

## How do you handle scope creep and change requests?
kind: qa
lvl: 2
test: Balancing flexibility with control.
def: Have a clear baseline. Route every change through a lightweight change request, assess its impact on time, cost, risk and other systems, let the right owner decide with the trade-offs visible, and update the traceability matrix and plan.
ex: "Midway through UAT the business asked for two new communication types. I logged a change request showing they'd add three weeks, so we agreed to go live with the original scope and add them in a second release."
fu: When is it right to accept a late change without pushback? (regulatory or critical customer impact)
story: A real mid-project change and how it was decided.
rel: Change request and impact analysis; Scope creep vs gold plating; Change control

## How do you plan and run UAT?
kind: qa
lvl: 1
test: Practical delivery skills and attention to edge cases.
def: Derive test cases from requirements (traceability), cover happy paths plus edge and negative cases, prepare realistic test data, agree entry and exit criteria, assign business testers, triage defects by severity, retest fixes, and get sign-off with known issues documented.
ex: "For new document templates we tested every product, language and payment mode, plus missing addresses and long names, and compared each output against the approved design. Critical defects blocked sign-off; cosmetic ones went into a follow-up release."
fu: How do you decide whether to go live with open defects?
story: A UAT you led and the defect that would have hurt customers most if it had been missed.
rel: User acceptance testing (UAT); Requirements traceability matrix; Design vs build review

## Give examples of functional and non-functional requirements
kind: qa
lvl: 1
test: Clear definitions and realistic examples.
def: Functional: what the system does (features, rules, calculations). Non-functional: how well it does it (performance, availability, security, usability, compliance, scalability). Give one of each from a real context.
ex: "Functional: when a premium is 15 days overdue, send reminder 2 through the customer's preferred channel. Non-functional: send 2 lakh reminders within a 2-hour window, keep delivery logs for the retention period, and restrict customer data to authorised roles."
fu: Who usually forgets NFRs, and what happens? (performance and security issues found late)
rel: Functional vs non-functional requirements; Requirements types

## How do you make sure what the vendor built matches the design?
kind: qa
lvl: 2
test: Quality control in outsourced delivery and stakeholder handling.
def: Keep an approved, versioned design; review the build against it item by item with a checklist; log every deviation with severity and an owner; agree fix dates; retest; and keep a traceability matrix so nothing is lost between design, build and UAT.
ex: "For a customer statement, I compared each section of the vendor's output with the approved design: fields, calculations, wording and layout. I logged 20 deviations, agreed which were blockers, and tracked them to closure before UAT, so business testers weren't wasting time on known gaps."
fu: The vendor says a deviation is a change request, not a defect. What do you do? (go back to the signed-off design and requirements)
story: A design-vs-build review you've run.
rel: Design vs build review; User acceptance testing (UAT); Requirements traceability matrix

## How do you prioritise requirements?
kind: qa
lvl: 1
test: Knowledge of methods plus judgement.
def: Name a method (MoSCoW for releases, value vs effort, WSJF for flow-based teams) and tie it to objectives, regulatory must-haves, dependencies and risk. Make priorities visible and agreed by the business owner, not decided by the BA alone.
ex: "Regulatory communications were Must-haves by definition. For the rest we scored customer impact and volume against effort, so high-volume simple items went first."
fu: Everything is a Must-have. Now what? (cap Must-haves at about 60% of effort; force trade-offs)
rel: MoSCoW prioritisation; WSJF

# Interview: Behavioural

## Tell me about yourself
kind: qa
lvl: 1
test: A crisp, relevant narrative that sets up the rest of the interview.
def: Ninety seconds: present (role and scope), past (how you got here, with one or two proof points), future (why this role). Lead with what's relevant to them: analysis, requirements, delivery and results.
ex: "I'm a manager in customer communications and digital servicing at a life insurer, where I sit between operations, technology and data. I turn servicing and communication data into decisions: funnel tracking, persistency and complaints analysis, and business cases for digital journeys, and I write the requirements and manage the vendors who build them. I'm also one of the people leading AI projects in the company. I'm looking for a data and business analysis role where I can do this at larger scale."
fu: Why are you looking to move now?
story: Rewrite this in your own words with your two strongest proof points and real results.
rel: STAR method

## Tell me about an analysis that changed a decision
kind: qa
lvl: 2
test: Impact, not activity: did your work change what someone did?
def: Use STAR. Spend most of the time on the analytical approach and the result: the decision before, what you found, the decision after, and the measurable outcome.
ex: "We were about to expand a campaign channel on the basis of open rates. I compared customers who received it with a similar group who didn't and found almost no incremental effect on payments, while a cheaper channel performed as well. The budget moved and cost per conversion fell."
story: Pick your strongest example: a campaign, a persistency or complaints finding, or a channel cost analysis.
rel: STAR method; Data storytelling

## Tell me about a time you reduced cost or improved efficiency
kind: qa
lvl: 2
test: Business impact, quantification and execution.
def: STAR, with numbers: baseline, what you changed, result, and how you measured it. Mention the stakeholders you brought along.
ex: "Communication costs were rising, so I broke them down by communication type and channel, found duplicate and low-value sends, and worked with business owners to cut or switch them. Cost fell noticeably without any increase in complaints."
story: Use a recognised result such as a cost-reduction award, with the before and after numbers you can share.
rel: STAR method; Cost to serve

## Tell me about a time you worked with messy or incomplete data
kind: qa
lvl: 2
test: Pragmatism, rigour and honesty about limitations.
def: Describe the mess (missing, inconsistent or duplicated data across systems), how you profiled it, the cleaning rules you set and why, how you validated the result, and how you communicated the caveats.
ex: "Customer contact data was spread across three systems with different formats. I profiled completeness by source, set a priority rule for which source wins, and flagged the share of records with no valid mobile so the campaign target was realistic."
story: Large service-request extracts and tool limits are a good example: how you worked around them.
rel: Data profiling; Data quality dimensions

## Tell me about a time you influenced stakeholders without authority
kind: qa
lvl: 2
test: Persuasion through evidence and relationships.
def: STAR: the resistance, how you understood their concerns, the evidence and options you brought, any pilot you proposed to lower risk, and the outcome.
ex: "A business team didn't want to change a long-standing communication. I showed them the delivery funnel and complaint data, proposed a one-month pilot on a small segment, and the results made the case for me."
story: Choose one with a cross-functional team, compliance or a vendor.
rel: Power-interest grid; STAR method

## Tell me about a time you evaluated vendors or tools
kind: qa
lvl: 2
test: Structured decision-making and commercial sense.
def: Explain the need, how you built evaluation criteria with stakeholders (functional fit, integration, security and compliance, cost, vendor viability, support), weighted them, ran demos or a proof of concept with real scenarios, and made a recommendation with the risks.
ex: "For a customer data platform we scored vendors on identity resolution, real-time activation, consent handling, integration effort and total cost of ownership, with weights agreed with IT and business. A scripted demo on our own use cases separated the finalists quickly."
story: Your platform evaluation work fits well; keep vendor names and prices out unless they're public.
rel: Customer data platform (CDP); Total cost of ownership (TCO); Build vs buy vs partner

## How do you use AI in your work?
kind: qa
lvl: 2
test: Practical, responsible AI use: current and differentiating in 2026.
def: Give two or three concrete uses (summarising documents, drafting requirements, classifying free text, writing SQL faster), how you check outputs, how you protect data, and one bigger initiative such as natural-language access to data.
ex: "Day to day, I use our internal AI assistant to summarise documents and draft requirement sections, and I always review the output against the source. I'm also part of a group leading AI projects, including an idea to let non-technical teams ask questions of our data in plain English, which depends on clean definitions and read-only, governed access."
story: Mention your AI-lead nomination and the text-to-SQL idea in your own words.
rel: Text-to-SQL (NL2SQL); AI for data preparation; Guardrails for AI analytics

## Why this role, and why now?
kind: qa
lvl: 1
test: Motivation, fit and a positive framing of the move.
def: Pull, not push: what draws you to this role and company (scope, data maturity, problems you want to solve), how your experience transfers, and what you'll bring in the first 90 days. Keep any reasons for leaving brief and positive.
ex: "I've spent the last few years using data to improve servicing and communications in one industry. I want to apply the same skills (analysis, requirements and delivery) to bigger and more varied problems, and your team's work on [their initiative] is exactly that."
story: Research one specific initiative at each company and name it.
rel: Why consulting answer

# Interview: Insurance & CX

## What drives persistency, and how would you improve it?
kind: qa
lvl: 2
test: Domain depth and a balanced view across sales and servicing.
def: Group the drivers: sale quality (need-based selling, affordability, mis-selling), product (premium size, term, product type), payment (mode, autopay, reminders), servicing experience (onboarding, complaints, request turnaround) and customer life events. Then propose levers for each, measured by cohort.
ex: "Sale-quality checks at issue, autopay at onboarding, reminders timed to salary cycles, fast resolution of early complaints, and a propensity model to focus retention calls on high-value, at-risk policies before the due date."
fu: Which lever would you try first, and how would you test it?
story: Link to persistency analyses you've done, such as affordability or single vs multiple policies, without internal figures.
rel: Persistency; Propensity model; Cohort analysis

## How would you reduce customer complaints?
kind: qa
lvl: 2
test: Root-cause thinking and closing the loop.
def: Normalise complaints (per 10,000 policies or transactions), classify root causes (text analytics helps), apply Pareto to find the few causes behind most complaints, fix them at the source, and track repeat complaints and resolution time. Link complaint reduction to retention to win investment.
ex: "If 40% of complaints trace to delayed or unclear communications, fixing a handful of templates and their trigger timing beats training more agents to apologise."
story: Complaints-to-persistency analysis is a strong example if you've done one.
rel: Grievances and complaints; Pareto chart; Text analytics

## How do you move customers from assisted to digital channels?
kind: qa
lvl: 2
test: Customer-centric channel strategy with measurable adoption.
def: Pick the right journeys (simple and high volume), make the digital path easier than calling (fewer steps, no login friction), promote it at the moment of need (in the reminder, on the call, after a branch visit), measure adoption and completion, and fix the failure points. Don't force complex or emotional journeys online.
ex: "Put a working payment link in the reminder itself, let agents send a WhatsApp link while on the call, and track digital share by journey alongside repeat contacts to prove the shift holds."
story: Your self-service vs assisted work and app-promotion campaigns fit here.
rel: Digital adoption rate; Funnel analysis; Journey orchestration

## Which metrics would you track for a customer communication programme?
kind: qa
lvl: 1
test: Funnel thinking from delivery to business outcome.
def: Per communication and channel: volumes sent, delivery rate, read or open rate, click or action rate, business outcome (payment, renewal, request avoided), cost per delivered message and per outcome, opt-outs and complaints, and turnaround against regulatory timelines. Use holdouts for the outcome metrics.
ex: "For a premium-due reminder: delivery by channel, payment within 7 days versus a holdout, and cost per incremental payment. For a regulatory letter: on-time dispatch and proof of delivery."
story: Your communication funnel tracking is a direct match.
rel: Communication delivery metrics; Funnel analysis; Holdout group

## How does India's DPDP Act change how you work with customer data?
kind: qa
lvl: 2
test: Awareness of privacy obligations in analytics and communications.
def: Cover consent (purpose-specific, withdrawable), purpose limitation, data minimisation, retention limits, security safeguards and breach notification, and rights such as access and erasure. Translate them into practice: mask PII in analytics, collect only what you need, honour withdrawals across channels, and document purposes.
ex: "In practice I work on masked extracts, keep personal fields out of dashboards unless the role needs them, and make sure campaign audiences respect each customer's consent and preferences."
story: Mention any consent or data-access controls you've worked with.
rel: DPDP Act; Consent management; PII masking and access control
