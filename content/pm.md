<!-- PM, Lean, Six Sigma, Agile and Jira track. -->

# Lean

## Lean thinking
aka: lean principles, lean
lvl: 1
def: Five principles (Womack & Jones): define Value from the customer's view, map the Value stream, make work Flow, let customers Pull, and pursue Perfection through continuous improvement.
why: Lean applies as much to insurance servicing and claims as to factories: most delay is waiting, not working.
rel: Value stream mapping (VSM); Pull system; 8 wastes

## Muda, Mura, Muri
aka: muda, mura, muri
lvl: 1
def: The three enemies of flow: Muda = waste (non-value-adding activity), Mura = unevenness (variable workload), Muri = overburden (people or machines pushed beyond capacity).
why: Fixing Mura and Muri often removes Muda; cutting waste alone while workloads swing rarely lasts.
rel: 8 wastes; Heijunka

## 8 wastes
aka: DOWNTIME, TIMWOODS, seven wastes
lvl: 1
def: DOWNTIME: Defects, Overproduction, Waiting, Non-utilised talent, Transportation, Inventory, Motion, Extra-processing. Overproduction is often called the worst because it creates the others.
why: In offices: rework (defects), approvals queues (waiting), duplicate data entry (extra-processing), handoffs (transportation).
ex: A policy-servicing request that waits 3 days for a signature has 15 minutes of real work in a 3-day lead time.
rel: Muda, Mura, Muri; Value-added vs non-value-added

## Value-added vs non-value-added
aka: VA, NVA, BVA, business value-added
lvl: 1
def: Value-added steps change the product or service in a way the customer will pay for and are done right first time. Business-value-added steps are required (compliance, audit) but not valued by customers. Everything else is non-value-added.
why: Eliminate NVA, minimise BVA, optimise VA. Typical transactional processes are under 10% value-added time.
rel: Process cycle efficiency (PCE); 8 wastes

## Value stream mapping (VSM)
aka: VSM, value stream map
lvl: 1
def: A one-page map of material and information flow from request to delivery, with data per step (cycle time, changeover, uptime, inventory) and a timeline comparing lead time with value-added time. Draw current state, then future state.
why: Shows where time goes end to end, not just within one department, and anchors any lean transformation.
rel: Lean thinking; Process cycle efficiency (PCE); Takt time

## Takt time
lvl: 1
def: The pace at which you must complete one unit to meet customer demand: available working time ÷ customer demand in that time.
why: Compare each step's cycle time with takt; any step slower than takt is a bottleneck.
f: Takt time = Available time ÷ Customer demand
ex: 450 minutes a shift and 900 claims a shift → takt = 0.5 minutes (30 seconds) per claim.
rel: Cycle time vs lead time; Bottleneck

## Cycle time vs lead time
aka: cycle time, lead time, throughput time
lvl: 1
def: Lead time = from customer request to delivery (customer's view). Cycle time = time to complete one unit at a step, or, in Kanban, from work started to finished.
why: Customers feel lead time; most of it is queue time between steps.
rel: Takt time; Little's Law; Flow metrics

## Process cycle efficiency (PCE)
aka: PCE
lvl: 2
def: Share of total lead time that is value-added.
why: Below 10% is common in transactional processes; above 25% is considered good. Low PCE says "attack waiting, not working speed".
f: PCE = Value-added time ÷ Total lead time
rel: Value-added vs non-value-added; Value stream mapping (VSM)

## Little's Law
aka: Littles law
lvl: 1
def: In a stable system, average work-in-progress = average throughput × average lead time. Rearranged: lead time = WIP ÷ throughput.
why: The fastest way to cut lead time is to cut WIP, not to work faster.
f: WIP = Throughput × Lead time
ex: 600 open requests, 100 closed a day → average lead time = 6 days.
rel: Work in progress (WIP); WIP limits

## Work in progress (WIP)
aka: WIP
lvl: 1
def: Items started but not finished. High WIP hides problems, lengthens lead time and increases context switching.
why: Limit WIP to expose bottlenecks and finish work faster.
rel: Little's Law; WIP limits

## Pull system
aka: pull, kanban card, push vs pull
lvl: 1
def: Work is started only when the downstream step or customer signals demand (e.g. a kanban card), instead of being pushed according to a forecast.
why: Prevents overproduction and piles of inventory between steps.
rel: Lean thinking; Kanban method

## 5S
aka: 6S
lvl: 1
def: Sort (remove what isn't needed), Set in order (a place for everything), Shine (clean and inspect), Standardise (make it the norm), Sustain (keep it up). Some add Safety (6S).
why: A visible first step in lean programmes; also applies to shared drives and digital workspaces.
rel: Standard work; Kaizen

## Kaizen
aka: kaizen event, kaizen blitz, continuous improvement
lvl: 1
def: Continuous, incremental improvement by everyone. A kaizen event is a focused 3–5 day workshop where a team redesigns one process.
why: Builds an improvement culture; kaizen events produce fast, visible wins.
rel: PDCA; Gemba walk

## Gemba walk
aka: gemba, go and see
lvl: 1
def: Going to the real place where work happens (shop floor, branch, contact centre) to observe, ask questions and learn, rather than managing from reports.
why: Data tells you what; gemba tells you why.
rel: Kaizen; 5 Whys

## Poka-yoke
aka: mistake-proofing, error-proofing
lvl: 1
def: Designing a process so errors can't happen (prevention) or are caught immediately (detection), such as mandatory fields, format validation or connectors that fit only one way.
why: Cheaper and more reliable than inspection; perfect for digital forms and data entry.
rel: Jidoka; FMEA

## Jidoka
aka: andon, autonomation
lvl: 2
def: "Automation with a human touch": stop the line when an abnormality appears so the problem is fixed at source. Andon is the signal (cord, light, alert) used to raise the problem.
why: Stopping to fix beats passing defects downstream where they cost more.
rel: Poka-yoke; Toyota Production System

## Heijunka
aka: production levelling, level loading
lvl: 2
def: Levelling the volume and mix of work over time so that resources see a steady, predictable load.
why: Reduces Mura and Muri; in services, smooth work arrivals with appointment slots or batch release rules.
rel: Muda, Mura, Muri; Takt time

## SMED
aka: single-minute exchange of die, quick changeover
lvl: 2
def: Cutting changeover time by converting internal setup (done while stopped) into external setup (done while running), then streamlining both.
why: Short changeovers allow small batches and flexible production.
rel: Single-piece flow; OEE

## Total productive maintenance (TPM)
aka: TPM, autonomous maintenance
lvl: 2
def: Keeping equipment reliable through operator-led autonomous maintenance, planned maintenance and focused improvement, measured by OEE.
why: Unplanned downtime is often the largest hidden capacity loss in plants.
rel: OEE; SMED

## OEE
aka: overall equipment effectiveness
lvl: 1
def: Availability × Performance × Quality. Availability = run time ÷ planned time; Performance = actual speed ÷ ideal speed; Quality = good units ÷ total units.
why: About 85% is often cited as world class; many plants run at 40–60%.
f: OEE = Availability × Performance × Quality
ex: 90% × 95% × 99% ≈ 84.6%.
rel: Total productive maintenance (TPM); Capacity and utilisation

## Standard work
lvl: 1
def: The current best way to do a task, documented: sequence, time (relative to takt) and standard work in progress.
why: Without a standard there is no baseline for improvement.
rel: 5S; Kaizen

## A3 problem solving
aka: A3, A3 report
lvl: 2
def: A one-page (A3-size) structured story: background, current state, goal, root-cause analysis, countermeasures, implementation plan, follow-up.
why: Forces clear thinking and makes the logic easy to review with leaders.
rel: PDCA; 5 Whys

## PDCA
aka: Plan-Do-Check-Act, Deming cycle, PDSA
lvl: 1
def: Plan a change, Do it on a small scale, Check results against expectations, Act: standardise if it worked or try again.
why: The core improvement loop behind kaizen and Six Sigma's DMAIC.
rel: Kaizen; DMAIC

## Hoshin Kanri
aka: policy deployment, X-matrix, catchball
lvl: 3
def: Deploying a few breakthrough objectives top-down through the organisation, with "catchball" dialogue between levels and regular reviews, often shown on an X-matrix.
why: Aligns improvement work with strategy instead of scattered projects.
rel: OKRs; Balanced scorecard

## Theory of Constraints (TOC)
aka: TOC, five focusing steps, drum-buffer-rope
lvl: 2
def: Every system has one constraint limiting output. Five focusing steps: Identify it, Exploit it, Subordinate everything else to it, Elevate it, then repeat. Drum-buffer-rope paces release to the constraint.
why: Improving non-constraints doesn't raise throughput.
rel: Bottleneck; Capacity and utilisation

## Single-piece flow
aka: one-piece flow, batch size
lvl: 2
def: Moving work one unit at a time through steps instead of in batches.
why: Shrinks lead time and exposes defects immediately; big batches hide problems and create waiting.
rel: SMED; Little's Law

## Spaghetti diagram
lvl: 1
def: A map tracing the physical path of a person or item through a workspace; tangled lines reveal wasted motion and transport.
why: Quick, visual evidence for layout changes.
rel: 8 wastes; Gemba walk

## Toyota Production System
aka: TPS
lvl: 2
def: Toyota's system built on two pillars, just-in-time and jidoka, plus standard work, kaizen and respect for people; the origin of lean.
why: Context interviewers expect you to know when lean comes up.
rel: Jidoka; Lean thinking

# Six Sigma: DMAIC & Tools

## Six Sigma
lvl: 1
def: A data-driven method to reduce variation and defects. A "six sigma" process produces about 3.4 defects per million opportunities. Started at Motorola (1986) and popularised by GE.
why: Pair with lean: lean removes waste and delay; Six Sigma removes variation.
rel: DMAIC; DPMO; Lean Six Sigma

## Lean Six Sigma
aka: LSS
lvl: 1
def: The combined approach: lean for speed and flow, Six Sigma for quality and variation, delivered through DMAIC projects and kaizen.
why: The standard in service operations, including BFSI.
rel: Six Sigma; Lean thinking

## DMAIC
lvl: 1
def: Define (problem, scope, CTQs, charter), Measure (baseline, data collection, MSA), Analyze (root causes, verified with data), Improve (solutions, pilot), Control (control plan, monitoring, handover).
why: Know the key deliverable of each phase; it's a classic interview question.
rel: DMADV; Project charter (Six Sigma); Control plan

## DMADV
aka: DFSS, design for six sigma
lvl: 2
def: Define, Measure, Analyze, Design, Verify: used to design a new process or product (Design for Six Sigma) rather than improve an existing one.
why: Use DMAIC when a process exists; DMADV when you are creating one or it needs a full redesign.
rel: DMAIC; QFD

## Belts and roles
aka: Green Belt, Black Belt, Master Black Belt, Champion
lvl: 1
def: Champion/Sponsor (removes barriers, owns the business result), Master Black Belt (coach, programme lead), Black Belt (full-time project lead), Green Belt (part-time projects), Yellow Belt (team member), Process owner.
why: Clarify your own role in stories: "As a Green Belt I led…"
rel: Six Sigma; Project charter (Six Sigma)

## Project charter (Six Sigma)
aka: problem statement, goal statement
lvl: 1
def: Business case, problem statement (what, where, when, how big, impact; no causes or solutions), SMART goal statement, scope (in/out), team, timeline, and the metric (Y).
why: Most failed projects had a vague problem statement or scope.
ex: "Reduce average NEFT-update turnaround from 6.2 to 3.0 days by 31 March for individual policies."
rel: DMAIC; SIPOC

## VOC and CTQ
aka: voice of the customer, critical to quality, CTQ tree
lvl: 1
def: Voice of the Customer captures needs (surveys, complaints, interviews). A CTQ tree translates each need into drivers and measurable requirements with specification limits.
why: Turns vague complaints ("too slow") into a measurable target ("payout within 3 days, 95% of the time").
rel: Kano model; QFD

## SIPOC
lvl: 1
def: A high-level map: Suppliers, Inputs, Process (5–7 steps), Outputs, Customers. Used in Define to agree scope and boundaries.
why: A quick alignment tool in the first workshop.
rel: Project charter (Six Sigma); Process map

## Process map
aka: swimlane, swimlane diagram, flowchart
lvl: 1
def: A detailed flowchart of steps, decisions and handoffs; swimlanes show who does each step.
why: Handoffs between lanes are where delays and errors cluster.
rel: SIPOC; Value stream mapping (VSM)

## Cost of poor quality (COPQ)
aka: COPQ
lvl: 2
def: The cost of failures: internal (rework, scrap, re-processing) and external (complaints, refunds, penalties, lost customers).
why: Puts quality in money terms for the business case.
rel: Cost of quality; Project charter (Six Sigma)

## Y = f(X)
lvl: 1
def: The output metric (Y) is a function of input and process variables (Xs). Six Sigma finds the vital few Xs that drive Y.
why: Shifts attention from monitoring the outcome to controlling its drivers.
rel: Cause and effect matrix; Regression

## Fishbone diagram
aka: Ishikawa diagram, cause and effect diagram, 6Ms
lvl: 1
def: Brainstorms possible causes of a problem under categories: for manufacturing the 6Ms (Man, Machine, Method, Material, Measurement, Mother nature); for services often People, Process, Policy, Place, Technology.
why: Generates hypotheses; validate the likely ones with data before acting.
rel: 5 Whys; Cause and effect matrix

## 5 Whys
lvl: 1
def: Ask "why?" repeatedly (about five times) to move from symptom to root cause.
why: Fast, but can stop at one branch or at blame. Combine with data and a fishbone.
ex: Late payout → missing bank proof → customer not told → checklist lacks it → template outdated.
rel: Fishbone diagram; A3 problem solving

## Pareto chart
lvl: 1
def: A bar chart of categories sorted from largest to smallest with a cumulative-percentage line, showing the vital few.
why: Pick the top two or three causes that drive ~80% of defects.
rel: 80/20 rule; 7 basic quality tools

## FMEA
aka: failure mode and effects analysis, RPN
lvl: 2
def: For each process step, list failure modes, effects and causes; rate Severity, Occurrence and Detection (1–10); prioritise by Risk Priority Number or, in newer standards, Action Priority.
why: Proactive risk reduction, especially before launching a new process.
f: RPN = Severity × Occurrence × Detection
rel: Poka-yoke; Control plan

## Control plan
lvl: 1
def: Documents what to monitor after improvement: metric, specification, measurement method, sample size and frequency, owner, and the reaction plan if out of control.
why: Without it, gains fade within months.
rel: DMAIC; Control chart

## Kano model
lvl: 2
def: Classifies features as Basic (expected; absence angers), Performance (more is better), Delighters (unexpected; absence isn't noticed), Indifferent, or Reverse.
why: Helps prioritise: secure basics first, compete on performance, delight selectively. Delighters become basics over time.
rel: VOC and CTQ; MoSCoW prioritisation

## QFD
aka: quality function deployment, house of quality
lvl: 3
def: A matrix (the "House of Quality") translating customer requirements into design or technical requirements, weighted by importance and relationship strength.
why: Used in DMADV and product design to keep engineering choices tied to customer needs.
rel: VOC and CTQ; DMADV

## Cause and effect matrix
aka: C&E matrix, XY matrix
lvl: 2
def: Scores each input (X) on how strongly it affects each output (CTQ), weighted by CTQ importance, to prioritise which Xs to investigate.
why: Narrows a long fishbone list to the few causes worth testing with data.
rel: Fishbone diagram; Y = f(X)

## 7 basic quality tools
aka: seven QC tools
lvl: 1
def: Check sheet, histogram, Pareto chart, fishbone diagram, scatter diagram, control chart, and flowchart (or stratification).
why: Simple tools that solve most quality problems; expected knowledge for any belt.
rel: Pareto chart; Control chart; Fishbone diagram

## Affinity diagram
lvl: 1
def: Groups a large set of ideas or verbatim comments into natural themes.
why: Turns hundreds of customer comments or brainstorm notes into a few insights.
rel: VOC and CTQ

## Pugh matrix
aka: solution selection matrix, impact effort matrix
lvl: 2
def: Compares solution options against a baseline across weighted criteria (better, same, worse). An impact/effort matrix is a quicker 2×2 alternative.
why: Makes solution choice transparent and defensible.
rel: DMAIC

# Six Sigma: Statistics

## DPMO
aka: defects per million opportunities
lvl: 1
def: Defects ÷ (units × opportunities per unit) × 1,000,000.
why: Normalises defect rates across processes of different complexity.
f: DPMO = Defects ÷ (Units × Opportunities) × 10⁶
ex: 50 defects in 2,000 forms with 10 fields each → 50 ÷ 20,000 × 10⁶ = 2,500 DPMO.
rel: Sigma level; DPU and DPO

## DPU and DPO
lvl: 2
def: DPU = defects ÷ units. DPO = defects ÷ (units × opportunities).
why: DPU suits overall quality; DPO and DPMO suit comparisons between processes.
f: DPU = Defects ÷ Units; DPO = Defects ÷ (Units × Opportunities)
rel: DPMO

## Sigma level
lvl: 1
def: Long-term DPMO to sigma level (with the 1.5σ shift): 690,000 ≈ 1σ; 308,538 ≈ 2σ; 66,807 ≈ 3σ; 6,210 ≈ 4σ; 233 ≈ 5σ; 3.4 ≈ 6σ.
why: Memorise the table; interviewers love "what is 4 sigma in DPMO?"
rel: DPMO; 1.5 sigma shift

## 1.5 sigma shift
lvl: 3
def: The convention that a process mean drifts about 1.5σ over the long term, so a short-term 6σ process gives 3.4 DPMO long-term instead of ~0.001.
why: Explains why the famous 3.4 number doesn't match the normal table directly.
rel: Sigma level

## First pass yield and RTY
aka: FPY, RTY, rolled throughput yield
lvl: 1
def: First pass yield = units right first time ÷ units entering a step. Rolled throughput yield = the product of every step's FPY: the chance a unit goes through the whole process with no rework.
why: RTY exposes the "hidden factory" of rework that final yield hides.
f: RTY = FPY₁ × FPY₂ × … × FPYₙ
ex: Three steps at 95%, 90%, 98% → RTY ≈ 83.8%.
rel: DPU and DPO; Cost of poor quality (COPQ)

## Process capability
aka: Cp, Cpk
lvl: 1
def: Cp = (USL − LSL) ÷ 6σ: potential capability if centred. Cpk = min[(USL − μ) ÷ 3σ, (μ − LSL) ÷ 3σ]: actual capability allowing for off-centre. Cpk ≥ 1.33 is a common requirement; 2.0 = six sigma short-term.
why: Cp high but Cpk low means "re-centre the process"; both low means "reduce variation".
f: Cp = (USL − LSL) ÷ 6σ; Cpk = min(USL − μ, μ − LSL) ÷ 3σ
rel: Pp and Ppk; Control limits vs specification limits

## Pp and Ppk
lvl: 3
def: Performance indices computed like Cp and Cpk but using the overall (long-term) standard deviation instead of within-subgroup variation.
why: Ppk below Cpk signals drift or shifts between subgroups over time.
rel: Process capability

## Normal distribution
aka: 68-95-99.7 rule, bell curve
lvl: 1
def: Symmetric bell curve defined by mean and standard deviation. About 68% of values fall within ±1σ, 95% within ±2σ and 99.7% within ±3σ.
why: Underpins control limits, capability indices and many tests.
rel: Standard deviation; Central limit theorem

## Standard deviation
aka: variance, sigma
lvl: 1
def: The typical distance of data points from the mean. Variance is its square.
why: Six Sigma is about shrinking σ relative to the specification width.
f: s = √[Σ(x − x̄)² ÷ (n − 1)]
rel: Normal distribution; Process capability

## Central limit theorem
aka: CLT
lvl: 2
def: The distribution of sample means approaches a normal distribution as sample size grows (n ≥ 30 is a common rule of thumb), whatever the shape of the underlying data.
why: Why X̄ charts and many tests work on non-normal processes.
rel: Normal distribution; Hypothesis testing

## Common vs special cause variation
aka: common cause, special cause, assignable cause, tampering
lvl: 1
def: Common-cause variation is the natural noise of a stable process; special-cause variation comes from a specific, assignable event (new staff, system outage).
why: React to special causes by investigating; reduce common-cause variation only by changing the system. Reacting to noise ("tampering") makes things worse.
rel: Control chart; Western Electric rules

## Control chart
aka: SPC, statistical process control, UCL, LCL
lvl: 1
def: A time-series chart with a centre line and control limits (typically ±3σ of the plotted statistic) showing whether a process is stable (only common-cause variation).
why: The main Control-phase tool; separates signal from noise.
rel: Control chart selection; Common vs special cause variation; Control limits vs specification limits

## Control chart selection
aka: I-MR, X-bar R, p chart, np chart, c chart, u chart
lvl: 2
def: Continuous data: I-MR (individual values), X̄-R (subgroups of 2–9), X̄-S (subgroups of 10+). Attribute data: p (proportion defective, varying sample size), np (number defective, constant n), c (defect count, constant area), u (defects per unit, varying size).
why: A favourite exam and interview question; choose by data type and subgroup size.
rel: Control chart; Data types

## Control limits vs specification limits
lvl: 1
def: Control limits come from the process data (voice of the process); specification limits come from the customer (voice of the customer).
why: A process can be in control yet incapable (meets its own limits but not the customer's), or capable yet unstable.
rel: Control chart; Process capability

## Western Electric rules
aka: Nelson rules, out-of-control rules
lvl: 2
def: Signals of special cause: one point beyond 3σ; two of three beyond 2σ on one side; four of five beyond 1σ on one side; eight in a row on one side of the centre line; six points steadily rising or falling.
why: Catch shifts and trends before points go outside the limits.
rel: Control chart; Common vs special cause variation

## Measurement system analysis (MSA)
aka: MSA, Gage R&R, gauge R&R, attribute agreement analysis
lvl: 2
def: Checks whether measurement is trustworthy. Gage R&R splits measurement variation into repeatability (same appraiser, same item) and reproducibility (between appraisers). %GRR under 10% is good, 10–30% marginal, over 30% unacceptable. Attribute agreement analysis does the same for pass/fail judgments.
why: Never analyse data before checking it is measured consistently, e.g. how different staff classify complaints.
rel: DMAIC; Data types

## Data types
aka: continuous data, discrete data, attribute data
lvl: 1
def: Continuous (variable) data are measured on a scale (time, weight, amount). Discrete (attribute) data are counts or categories (pass/fail, defect counts, ratings).
why: Continuous data carries more information and needs smaller samples; data type decides the chart and test.
rel: Control chart selection; Hypothesis testing

## Sampling
aka: stratified sampling, random sampling
lvl: 2
def: Random, stratified (sample within subgroups), systematic (every nth) or cluster sampling. Sample size grows with variation and required precision and confidence.
why: Biased samples (e.g. only complaints from one branch) lead to wrong root causes.
rel: Data types; Confidence interval

## Hypothesis testing
aka: null hypothesis, alternative hypothesis
lvl: 1
def: Start from a null hypothesis (no difference, no effect), compute a test statistic from the data, and reject the null if the p-value is below the significance level α (often 0.05).
why: Turns "I think branch A is slower" into a defensible conclusion.
rel: p-value; Type I and Type II errors; t-test

## p-value
lvl: 1
def: The probability of seeing data at least as extreme as observed if the null hypothesis were true.
why: It is not the probability that the null is true. A small p-value says the effect is unlikely to be chance, not that it is large or important.
rel: Hypothesis testing; Type I and Type II errors

## Type I and Type II errors
aka: alpha, beta, statistical power, false positive, false negative
lvl: 1
def: Type I (α): rejecting a true null, a false alarm. Type II (β): failing to reject a false null, a missed signal. Power = 1 − β.
why: Choose α by the cost of a false alarm and power by the cost of missing a real effect.
rel: Hypothesis testing; p-value

## t-test
aka: 1-sample t-test, 2-sample t-test, paired t-test
lvl: 2
def: Compares means: 1-sample (against a target), 2-sample (two independent groups), paired (before vs after on the same units).
why: The most common test in DMAIC Analyze phases.
rel: Hypothesis testing; ANOVA

## ANOVA
aka: analysis of variance
lvl: 2
def: Tests whether the means of three or more groups differ, using an F-test comparing between-group to within-group variation.
why: E.g. does turnaround differ across five processing centres?
rel: t-test; Design of experiments (DOE)

## Chi-square test
lvl: 2
def: Tests whether two categorical variables are associated, using a contingency table of counts.
why: E.g. is complaint type associated with sales channel?
rel: Hypothesis testing; Data types

## Correlation vs causation
aka: correlation, confounder
lvl: 1
def: Correlation (r from −1 to +1) measures how two variables move together. It doesn't prove cause: a confounder may drive both, or causation may run the other way.
why: Classic interview trap. Use experiments, pilots or controls before claiming cause.
ex: Autopay customers lapse less, but committed customers both choose autopay and keep paying.
rel: Regression; Design of experiments (DOE)

## Regression
aka: linear regression, R-squared
lvl: 2
def: Models an output Y as a function of one or more Xs. R² is the share of variation in Y explained. Check coefficient p-values and residual plots.
why: Quantifies how much each driver moves the outcome.
rel: Y = f(X); Correlation vs causation

## Design of experiments (DOE)
aka: DOE, full factorial, fractional factorial
lvl: 3
def: Planned experiments that change several factors at once to find main effects and interactions efficiently. Full factorial tests all combinations (2ᵏ runs); fractional factorial screens many factors with fewer runs. Randomise, replicate, block.
why: Finds optimal settings far faster than changing one factor at a time.
rel: Regression; ANOVA

## Confidence interval
lvl: 2
def: A range that, under repeated sampling, would contain the true parameter a stated share of the time (e.g. 95%).
why: Report estimates with ranges; overlapping intervals warn against over-reading small differences.
rel: Sampling; Hypothesis testing

## Non-normal data
aka: Box-Cox, Mann-Whitney, Kruskal-Wallis, non-parametric tests
lvl: 3
def: Cycle times and costs are often skewed. Options: transform the data (Box-Cox), use non-parametric tests (Mann-Whitney, Kruskal-Wallis), or analyse medians.
why: Shows statistical maturity; turnaround-time data is rarely normal.
rel: Hypothesis testing; Process capability

# Project Management

## Project vs program vs portfolio
lvl: 1
def: A project is a temporary effort creating a unique output. A program is a group of related projects managed together to deliver benefits. A portfolio is the collection of programs and projects chosen to meet strategic objectives.
why: Program managers own benefits and interdependencies; portfolio managers own investment choices.
rel: Program management; Portfolio management

## PMBOK principles and domains
aka: PMBOK, PMBOK 7, performance domains
lvl: 2
def: PMI's PMBOK Guide moved (from the 7th edition) to a principle-based standard: principles such as stewardship, team, stakeholders, value, systems thinking, tailoring, quality, complexity, risk and adaptability, and performance domains such as stakeholders, team, planning, delivery, measurement and uncertainty.
why: Modern PM is about delivering value and tailoring the approach, not only following processes.
rel: Predictive vs adaptive vs hybrid

## Project charter
lvl: 1
def: The document that formally authorises a project and names the project manager: objectives, high-level scope and requirements, milestones, summary budget, key risks and stakeholders, signed by the sponsor.
why: No charter means no clear authority; scope fights follow.
rel: Stakeholder register; Business case

## Stakeholder register
aka: power interest grid, stakeholder mapping, stakeholder analysis
lvl: 1
def: A list of stakeholders with their interests, influence and engagement plans. The power/interest grid: manage closely (high/high), keep satisfied (high power), keep informed (high interest), monitor (low/low).
why: Most project failures are stakeholder failures.
rel: RACI matrix; Stakeholder engagement levels

## RACI matrix
aka: RACI
lvl: 1
def: Maps tasks to roles: Responsible (does the work), Accountable (owns the outcome; exactly one per task), Consulted (two-way input), Informed (kept updated).
why: Clears up "who decides?". More than one A is a red flag.
rel: Stakeholder register; Project charter

## Work breakdown structure (WBS)
aka: WBS, work package, WBS dictionary
lvl: 1
def: A hierarchical breakdown of the total project scope into deliverables, down to work packages that can be estimated and assigned. The 100% rule: the WBS covers all the work and nothing extra.
why: Foundation for estimates, schedule, costs and responsibility.
rel: Scope creep vs gold plating; Estimating techniques

## Scope creep vs gold plating
aka: scope creep, gold plating
lvl: 1
def: Scope creep is uncontrolled growth in scope, usually requests accepted without change control. Gold plating is the team adding features nobody asked for.
why: Both add cost and risk; route every change through change control.
rel: Change control; Work breakdown structure (WBS)

## Triple constraint
aka: iron triangle, project management triangle
lvl: 1
def: Scope, time and cost are linked, with quality at the centre: changing one forces trade-offs in the others.
why: Frame every change request as a trade-off conversation with the sponsor.
rel: Change control; Schedule compression

## Critical path method (CPM)
aka: critical path, CPM
lvl: 1
def: The longest path of dependent activities through the network, which sets the shortest possible project duration. Critical activities have zero total float.
why: Delays on the critical path delay the project; compress only critical activities.
rel: Float; Forward and backward pass; Schedule compression

## Float
aka: slack, total float, free float
lvl: 1
def: Total float = how long an activity can slip without delaying the project (LS − ES or LF − EF). Free float = how long it can slip without delaying the early start of its successor.
why: Float is a shared buffer; protect it and know who consumes it.
f: Total float = LS − ES = LF − EF
rel: Critical path method (CPM); Forward and backward pass

## Forward and backward pass
lvl: 2
def: Forward pass computes early start and early finish (EF = ES + duration); backward pass computes late finish and late start (LS = LF − duration). Differences give float.
why: Standard PMP calculation for finding the critical path.
rel: Critical path method (CPM); Float

## Dependencies
aka: FS, SS, FF, SF, leads and lags
lvl: 2
def: Finish-to-start (most common), start-to-start, finish-to-finish, start-to-finish. Dependencies can be mandatory, discretionary or external; leads let successors start early, lags add waiting.
why: Fast tracking works by turning finish-to-start links into overlaps.
rel: Critical path method (CPM); Schedule compression

## PERT estimate
aka: three-point estimate, beta distribution
lvl: 1
def: Combines optimistic (O), most likely (M) and pessimistic (P) estimates. Beta (PERT) weighting: E = (O + 4M + P) ÷ 6; standard deviation ≈ (P − O) ÷ 6. Triangular: (O + M + P) ÷ 3.
why: Captures uncertainty instead of a single-point guess.
f: E = (O + 4M + P) ÷ 6; σ = (P − O) ÷ 6
ex: O = 4, M = 6, P = 14 days → E = (4 + 24 + 14) ÷ 6 = 7 days; σ ≈ 1.7 days.
rel: Estimating techniques

## Estimating techniques
aka: analogous estimating, parametric estimating, bottom-up estimating
lvl: 1
def: Analogous (top-down, based on similar past projects: fast, rough), parametric (unit rate × quantity), bottom-up (sum of work-package estimates: slow, most accurate), three-point (PERT).
why: Use analogous early, bottom-up for the baseline.
rel: PERT estimate; Work breakdown structure (WBS)

## Baselines
aka: scope baseline, schedule baseline, cost baseline, performance measurement baseline
lvl: 1
def: Approved versions of scope, schedule and cost used to measure performance. Together they form the performance measurement baseline; changes need formal approval.
why: Without baselines, "late" and "over budget" can't be measured.
rel: Change control; Earned value management (EVM)

## Change control
aka: CCB, change control board, integrated change control
lvl: 1
def: Requests are logged, impact-assessed (scope, time, cost, risk, quality), decided by the change control board or sponsor, then plans and baselines are updated and communicated.
why: The main defence against scope creep. Analyse impact before saying yes.
rel: Scope creep vs gold plating; Baselines

## Risk vs issue
aka: risk register, issue log
lvl: 1
def: A risk is an uncertain future event that could affect objectives; an issue is a problem happening now. A risk register records cause, event, effect, probability, impact, owner and response.
why: Good PMs convert risks into actions before they become issues.
rel: Risk responses; RAID log

## Risk responses
aka: avoid, mitigate, transfer, accept, exploit, enhance, share, escalate
lvl: 1
def: Threats: escalate, avoid, transfer (insurance, contracts), mitigate (reduce probability or impact), accept. Opportunities: escalate, exploit, share, enhance, accept.
why: Buying insurance transfers a risk; it doesn't remove it.
rel: Risk vs issue; Expected monetary value (EMV)

## Expected monetary value (EMV)
aka: EMV, decision tree
lvl: 2
def: EMV = probability × impact, summed across outcomes. Decision trees compare options by their EMV after subtracting each option's cost.
why: Quantifies risk to size contingency reserves and choose between options.
f: EMV = Σ (Probability × Impact)
ex: 30% chance of a ₹10 lakh penalty → EMV = −₹3 lakh.
rel: Risk responses; Contingency vs management reserve

## Contingency vs management reserve
aka: contingency reserve, management reserve
lvl: 2
def: Contingency reserve covers identified risks (known-unknowns), sits inside the cost baseline and is used by the PM. Management reserve covers unknown-unknowns, sits outside the baseline and needs sponsor approval.
why: Project budget = cost baseline + management reserve.
f: Budget = Cost baseline (incl. contingency) + Management reserve
rel: Expected monetary value (EMV); Baselines

## RAID log
lvl: 1
def: One tracker for Risks, Assumptions, Issues and Dependencies (some use Decisions).
why: The working tool for steering-committee updates and handovers.
rel: Risk vs issue; Dependencies

## Earned value management (EVM)
aka: EVM, earned value, PV, EV, AC, BAC
lvl: 1
def: Measures progress in money terms. PV (planned value) = budgeted cost of work scheduled; EV (earned value) = budgeted cost of work actually done; AC (actual cost); BAC (budget at completion).
why: Tells you objectively whether you're behind and over budget, and by how much.
f: EV = % complete × BAC; PV = % planned × BAC
rel: Cost and schedule variance; Estimate at completion (EAC)

## Cost and schedule variance
aka: CV, SV, CPI, SPI
lvl: 1
def: CV = EV − AC and SV = EV − PV (negative is bad). CPI = EV ÷ AC and SPI = EV ÷ PV (below 1 is bad).
why: CPI 0.8 means you get ₹0.80 of work for every ₹1 spent.
f: CV = EV − AC; SV = EV − PV; CPI = EV ÷ AC; SPI = EV ÷ PV
rel: Earned value management (EVM); Estimate at completion (EAC)

## Estimate at completion (EAC)
aka: EAC, ETC, VAC
lvl: 2
def: EAC = BAC ÷ CPI if current cost performance continues; EAC = AC + (BAC − EV) if the variance was one-off; EAC = AC + (BAC − EV) ÷ (CPI × SPI) if both cost and schedule performance persist. ETC = EAC − AC; VAC = BAC − EAC.
why: Gives sponsors an honest forecast early enough to act.
f: EAC = BAC ÷ CPI; ETC = EAC − AC; VAC = BAC − EAC
rel: Cost and schedule variance; TCPI

## TCPI
aka: to-complete performance index
lvl: 2
def: The cost efficiency needed on the remaining work to hit a target: (BAC − EV) ÷ (BAC − AC) for the original budget, or ÷ (EAC − AC) for a revised one.
why: TCPI well above 1.1 says the original budget is no longer realistic.
f: TCPI = (BAC − EV) ÷ (BAC − AC)
rel: Estimate at completion (EAC)

## Schedule compression
aka: crashing, fast tracking
lvl: 1
def: Crashing adds resources to critical-path activities (costs more; pick the cheapest cost per day saved). Fast tracking overlaps activities normally done in sequence (adds risk and rework).
why: Classic PMP question: crashing increases cost; fast tracking increases risk.
rel: Critical path method (CPM); Triple constraint

## Resource levelling vs smoothing
aka: resource leveling, resource smoothing
lvl: 2
def: Levelling resolves over-allocation and may extend the end date; smoothing adjusts activities only within their float, so the end date doesn't move.
why: Know which one can change the critical path (levelling).
rel: Float; Critical path method (CPM)

## Communication channels
lvl: 1
def: The number of communication paths in a team of n people is n(n − 1) ÷ 2.
why: Communication complexity grows much faster than team size, one reason small teams move faster.
f: Channels = n(n − 1) ÷ 2
ex: 10 people → 45 channels; 15 people → 105.
rel: Tuckman's stages

## Tuckman's stages
aka: forming storming norming performing
lvl: 1
def: Teams move through Forming, Storming, Norming, Performing and Adjourning.
why: Conflict during storming is normal; the PM's style should shift from directing to delegating as the team matures.
rel: Conflict resolution modes; Servant leadership

## Conflict resolution modes
aka: collaborate, compromise, smoothing, forcing, withdrawing
lvl: 1
def: Collaborate/problem-solve (win-win, usually best), compromise (each gives something), smooth/accommodate (emphasise agreement), force/direct (win-lose, for emergencies), withdraw/avoid (postpone).
why: PMP answers favour collaborating on the root cause.
rel: Tuckman's stages

## Contract types
aka: fixed price, cost plus, time and materials, FFP, CPFF, T&M
lvl: 2
def: Fixed price (FFP, FPIF): seller carries cost risk. Cost-reimbursable (CPFF, CPIF, CPAF): buyer carries cost risk. Time and materials: a hybrid suited to unclear scope or staff augmentation.
why: Match contract type to scope certainty; T&M with unclear scope needs tight controls.
rel: Make vs buy; Risk responses

## Cost of quality
aka: COQ, prevention cost, appraisal cost, failure cost
lvl: 2
def: Cost of conformance (prevention: training, design, process; appraisal: testing, inspection) vs cost of non-conformance (internal failure: rework; external failure: complaints, warranty).
why: Spending on prevention is usually far cheaper than paying for failures.
rel: Cost of poor quality (COPQ)

## Requirements traceability matrix
aka: RTM
lvl: 2
def: A table linking each requirement to its source, design, build item and test case.
why: Proves every requirement is delivered and tested; essential in regulated industries.
rel: Work breakdown structure (WBS); Acceptance criteria

## Business case
aka: benefits realisation, benefits management
lvl: 1
def: Why the project is worth doing: problem or opportunity, options, costs, benefits, risks, financials (NPV, payback). A benefits management plan defines how and when benefits will be measured after delivery.
why: Projects deliver outputs; organisations need outcomes. Benefits are often measured after the project closes.
rel: Project charter; NPV

## Lessons learned
aka: project closure
lvl: 1
def: Capturing what worked and what didn't throughout the project (a lessons-learned register), then at closure: acceptance, handover, releasing resources, archiving.
why: Organisations repeat mistakes when lessons are captured only at the very end, or never.
rel: Sprint Retrospective

## Predictive vs adaptive vs hybrid
aka: waterfall vs agile, hybrid approach, Stacey matrix
lvl: 1
def: Predictive (waterfall) plans scope up front; adaptive (agile) delivers in iterations and adapts to feedback; hybrid mixes both. Choose by requirement certainty, rate of change and regulatory needs.
why: Most enterprise programmes are hybrid: fixed regulatory milestones with agile delivery inside.
rel: Agile Manifesto; PMBOK principles and domains

## Servant leadership
lvl: 1
def: Leading by serving the team: removing impediments, coaching, shielding the team from distractions and enabling self-management.
why: The expected leadership style in agile roles and in PMI's modern standards.
rel: Scrum Master; Tuckman's stages

## Status reporting
aka: RAG status, watermelon project
lvl: 1
def: Regular reporting of progress, risks, issues and decisions, usually with Red/Amber/Green status. A "watermelon project" is green on the outside and red inside.
why: Report bad news early with a recovery plan; credibility comes from realism.
rel: Steering committee; Earned value management (EVM)

# Agile & Scrum

## Agile Manifesto
aka: agile values, agile principles
lvl: 1
def: Four values (2001): individuals and interactions over processes and tools; working software over comprehensive documentation; customer collaboration over contract negotiation; responding to change over following a plan. Plus 12 principles.
why: The items on the right still matter; the left matters more.
rel: Scrum; Predictive vs adaptive vs hybrid

## Scrum
aka: Scrum framework, Scrum Guide
lvl: 1
def: A lightweight framework for complex work built on empiricism (transparency, inspection, adaptation). Three accountabilities, five events and three artifacts, each with a commitment (Scrum Guide 2020).
why: The most widely used agile framework; know the Guide's exact terms.
rel: Product Owner; Scrum Master; Sprint

## Scrum values
lvl: 2
def: Commitment, Focus, Openness, Respect, Courage.
why: Values make the events and artifacts work; without them Scrum becomes ceremony.
rel: Scrum

## Product Owner
aka: PO
lvl: 1
def: Accountable for maximising the value of the product and for managing the Product Backlog: its goal, content and ordering. One person, not a committee.
why: The PO decides what gets built and in what order; stakeholders influence through the PO.
rel: Product Backlog; Scrum Master; Developers

## Scrum Master
aka: SM
lvl: 1
def: Accountable for the Scrum team's effectiveness: coaches the team and organisation in Scrum, removes impediments, and facilitates events when needed. A "true leader who serves".
why: Not a project manager or task assigner.
rel: Servant leadership; Product Owner

## Developers
aka: development team
lvl: 1
def: The people in the Scrum team who create each usable increment. Self-managing, accountable for the Sprint Backlog, adhering to the Definition of Done, and adapting their plan daily.
why: "Developers" covers anyone doing the work: analysts, testers, designers.
rel: Sprint Backlog; Definition of Done

## Sprint
lvl: 1
def: A fixed-length event of one month or less that contains all the other events. No changes that endanger the Sprint Goal; scope may be clarified with the PO. Only the PO can cancel a Sprint.
why: The heartbeat of Scrum; consistent length enables forecasting.
rel: Sprint Planning; Sprint Goal

## Sprint Planning
lvl: 1
def: Starts the Sprint by answering why (Sprint Goal), what (backlog items selected) and how (the plan). Timeboxed to 8 hours for a one-month Sprint.
why: Developers choose how much to pull, based on past performance and capacity.
rel: Sprint Goal; Sprint Backlog; Sprint capacity

## Daily Scrum
aka: daily standup, stand-up
lvl: 1
def: A 15-minute event for the Developers to inspect progress toward the Sprint Goal and adapt the Sprint Backlog.
why: Not a status meeting for managers; the three-questions format is optional.
rel: Sprint Backlog; Developers

## Sprint Review
lvl: 1
def: The team presents results to stakeholders; together they inspect the Increment and adapt the Product Backlog. Timeboxed to 4 hours for a one-month Sprint.
why: A working session on what to do next, not just a demo.
rel: Increment; Product Backlog

## Sprint Retrospective
aka: retro, retrospective
lvl: 1
def: The team inspects how the Sprint went (people, interactions, processes, tools, Definition of Done) and identifies improvements, some added to the next Sprint. Up to 3 hours for a one-month Sprint.
why: The engine of continuous improvement; Scrum's version of kaizen.
rel: Kaizen; Lessons learned

## Product Backlog
aka: Product Goal, backlog
lvl: 1
def: An ordered, emergent list of everything needed to improve the product; the single source of work. Its commitment is the Product Goal, the long-term objective.
why: Ordered, not just prioritised: one item must come first.
rel: Product Owner; Backlog refinement

## Sprint Backlog
lvl: 1
def: The Sprint Goal (why), the selected Product Backlog items (what) and the plan to deliver them (how), owned by the Developers and updated throughout the Sprint.
why: Visible daily progress toward the Sprint Goal.
rel: Sprint Goal; Daily Scrum

## Sprint Goal
lvl: 1
def: The single objective for the Sprint, the commitment of the Sprint Backlog. It gives flexibility in the exact work delivered.
why: Lets the team negotiate scope while protecting the outcome.
rel: Sprint Backlog; Sprint Planning

## Increment
lvl: 1
def: A concrete, usable step toward the Product Goal that meets the Definition of Done. Several increments can be created within one Sprint.
why: Work not meeting the Definition of Done is not part of an Increment and returns to the backlog.
rel: Definition of Done; Sprint Review

## Definition of Done
aka: DoD
lvl: 1
def: The formal description of the quality standard an Increment must meet (e.g. coded, reviewed, tested, documented, deployed to staging). The commitment of the Increment.
why: Shared quality bar; prevents "90% done" work piling up.
rel: Increment; Definition of Ready

## Definition of Ready
aka: DoR
lvl: 2
def: A team agreement on when a backlog item is ready to pull into a Sprint: clear, estimated, small enough, with acceptance criteria. A common practice, not part of the Scrum Guide.
why: Reduces surprises mid-sprint; don't let it become a bureaucratic gate.
rel: Backlog refinement; User story

## Backlog refinement
aka: grooming, backlog grooming
lvl: 1
def: The ongoing activity of breaking down, clarifying and estimating backlog items. Not a formal Scrum event; teams commonly spend up to ~10% of capacity on it.
why: Good refinement makes Sprint Planning short and predictable.
rel: Product Backlog; Story points

## User story
aka: INVEST, user stories, 3Cs
lvl: 1
def: A short requirement from the user's perspective: "As a <role>, I want <goal>, so that <benefit>". Good stories are INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable. Card, conversation, confirmation.
why: Keeps the focus on user value and invites conversation rather than specs thrown over the wall.
ex: As a policyholder, I want to update my bank details online, so that my payout isn't delayed.
rel: Acceptance criteria; Epic, feature, story, task

## Acceptance criteria
aka: Given-When-Then, Gherkin, BDD
lvl: 1
def: Conditions a story must satisfy to be accepted, often written as Given (context), When (action), Then (expected result).
why: Makes stories testable and removes ambiguity before work starts.
ex: Given a verified customer, when they submit a new IFSC, then the system validates it and confirms within 5 seconds.
rel: User story; Definition of Done

## Story points
aka: planning poker, Fibonacci estimation, t-shirt sizing
lvl: 1
def: Relative estimates of size, complexity and uncertainty, usually on a Fibonacci-like scale (1, 2, 3, 5, 8, 13, …), often set through planning poker.
why: Relative sizing is faster and more reliable than hours; points mean nothing across teams.
rel: Velocity; Backlog refinement

## Velocity
lvl: 1
def: Story points completed per Sprint, averaged over recent Sprints, used to forecast how much a team can take on.
why: A planning tool for the team, not a performance target or a cross-team comparison (that leads to point inflation).
f: Sprints needed ≈ Remaining backlog points ÷ Average velocity
rel: Story points; Burndown and burnup charts

## Burndown and burnup charts
aka: burndown, burnup
lvl: 1
def: Burndown shows remaining work over time; burnup shows completed work against a total-scope line.
why: Burnup reveals scope changes that a burndown hides.
rel: Velocity; Jira reports

## Epic, feature, story, task
aka: epic, work item hierarchy
lvl: 1
def: Epics are large bodies of work spanning Sprints; features (in scaled frameworks) group related stories; stories deliver user value within a Sprint; tasks or sub-tasks are the technical steps.
why: Keeps strategy linked to daily work and makes roadmaps reportable.
rel: User story; Jira issue types

## Minimum viable product (MVP)
aka: MVP, MMP, minimum marketable product
lvl: 1
def: The smallest version that tests a key hypothesis with real users. An MMP (minimum marketable product) is the smallest version worth releasing to the market.
why: MVPs are for learning; don't confuse them with a low-quality first release.
rel: Product Backlog; Spike

## Spike
lvl: 2
def: A timeboxed research or prototyping story to reduce uncertainty before estimating or building.
why: Turns unknowns into estimable work.
rel: Story points; Minimum viable product (MVP)

## Technical debt
aka: tech debt
lvl: 1
def: The future cost of shortcuts in design or code, paid as "interest" through slower change and more defects.
why: Make it visible in the backlog and budget capacity to pay it down.
rel: Definition of Done

## MoSCoW prioritisation
aka: MoSCoW, MoSCoW prioritization
lvl: 1
def: Must have, Should have, Could have, Won't have (this time).
why: Fast scope triage when time or budget is fixed; keep Musts below ~60% of effort.
rel: WSJF; Kano model

## WSJF
aka: weighted shortest job first, cost of delay
lvl: 2
def: Prioritise by cost of delay divided by job size. In SAFe, cost of delay = user/business value + time criticality + risk reduction or opportunity enablement.
why: Favours small, valuable, urgent items; maximises economic value delivered.
f: WSJF = Cost of delay ÷ Job size
rel: MoSCoW prioritisation; SAFe

## Timeboxing
aka: timebox
lvl: 1
def: Fixing the maximum time for an activity or event and adjusting scope to fit.
why: Prevents perfectionism and endless meetings; every Scrum event is timeboxed.
rel: Sprint; Spike

## Sprint capacity
aka: team capacity, focus factor
lvl: 1
def: Available person-days in a Sprint (minus leave, holidays and meetings) multiplied by a focus factor, used alongside velocity in Sprint Planning.
why: Adjust the forecast when someone is on leave instead of assuming normal velocity.
f: Capacity = Members × Days × Focus factor
rel: Velocity; Sprint Planning

# Kanban & Flow

## Kanban method
aka: Kanban
lvl: 1
def: An evolutionary method to improve flow: visualise the work, limit WIP, manage flow, make policies explicit, use feedback loops, and improve collaboratively.
why: Ideal for operations, support and service teams with continuous, unpredictable demand.
rel: WIP limits; Flow metrics; Pull system

## WIP limits
lvl: 1
def: Caps on the number of items allowed in a workflow stage at once. "Stop starting, start finishing."
why: By Little's Law, lower WIP gives shorter lead times and exposes bottlenecks.
rel: Little's Law; Kanban method

## Flow metrics
aka: throughput, work item age
lvl: 1
def: Cycle time (start to finish), lead time (request to delivery), throughput (items finished per period), WIP, and work item age (how long current items have been in progress).
why: Forecast with throughput and cycle-time percentiles instead of estimates.
rel: Cycle time vs lead time; Service level expectation (SLE)

## Cumulative flow diagram
aka: CFD
lvl: 2
def: Stacked bands showing the count of items in each status over time. A widening band signals a bottleneck; vertical distance ≈ WIP; horizontal distance ≈ average lead time.
why: The single best chart for diagnosing flow problems.
rel: Flow metrics; Jira reports

## Scrumban
lvl: 2
def: A hybrid that keeps some Scrum structure (cadence, retrospectives) while using Kanban's pull system and WIP limits.
why: Common for teams mixing planned work with unplanned support requests.
rel: Kanban method; Scrum

## Classes of service
aka: expedite lane
lvl: 2
def: Policies for treating work types differently: expedite (urgent), fixed date (regulatory deadlines), standard, intangible (improvements).
why: Explicit rules stop everything being "urgent".
rel: Kanban method

## Service level expectation (SLE)
aka: SLE
lvl: 2
def: A forecast such as "85% of items finish within 8 days", derived from historical cycle-time percentiles.
why: Gives customers a probabilistic promise grounded in data.
rel: Flow metrics

# Scaled Agile & DevOps

## SAFe
aka: Scaled Agile Framework, Agile Release Train, ART, RTE
lvl: 2
def: A framework for agile at scale: teams grouped into Agile Release Trains (about 50–125 people) that plan together every 8–12 weeks in PI Planning, led by a Release Train Engineer, with lean portfolio management above.
why: Common in banks and large enterprises; know ART, PI, RTE and WSJF.
rel: PI Planning; WSJF

## PI Planning
aka: program increment planning
lvl: 2
def: A recurring, usually two-day event where all teams on a release train align on objectives for the next Program Increment, map dependencies on a program board, and commit.
why: The heartbeat of SAFe; surfaces cross-team dependencies early.
rel: SAFe

## LeSS and the Spotify model
aka: LeSS, Spotify model, squads, tribes, chapters, guilds
lvl: 3
def: LeSS (Large-Scale Scrum) scales with one Product Owner and one backlog across several teams. The Spotify model describes squads, tribes, chapters and guilds; it was a snapshot of one company's culture, not a framework to copy.
why: Shows you know scaling options beyond SAFe.
rel: SAFe; Scrum

## DevOps
lvl: 1
def: Culture and practices that unite development and operations: automation, continuous integration and delivery, monitoring and shared ownership of production.
why: Shorter lead times with fewer failures; a foundation for digital transformation.
rel: CI/CD; DORA metrics

## CI/CD
aka: continuous integration, continuous delivery, continuous deployment
lvl: 1
def: Continuous integration merges and tests code frequently; continuous delivery keeps software always releasable; continuous deployment releases every passing change automatically.
why: Small, frequent releases lower risk.
rel: DevOps; Feature flags

## DORA metrics
lvl: 2
def: Four measures of software delivery performance: deployment frequency, lead time for changes, change failure rate, and time to restore service.
why: Industry-standard way to benchmark engineering teams' speed and stability together.
rel: DevOps; Flow metrics

## Feature flags
aka: feature toggles, dark launch
lvl: 2
def: Switches that turn features on or off without redeploying, enabling dark launches, gradual rollouts and A/B tests.
why: Separates deploying code from releasing features.
rel: CI/CD

## Shift left
lvl: 2
def: Moving testing, security and quality activities earlier in the lifecycle.
why: Defects found early are far cheaper to fix.
rel: Cost of quality; DevOps

# Jira & Tools

## Jira issue types
aka: work items, issue types, Jira hierarchy
lvl: 1
def: Default types: Epic, Story, Task, Bug, Sub-task (customisable). Jira began calling issues "work items" in 2025; the hierarchy runs epic → story/task/bug → sub-task.
why: Pick types deliberately; reporting depends on consistent use.
rel: Epic, feature, story, task; Jira workflows

## Jira workflows
aka: statuses, transitions, status categories
lvl: 1
def: A workflow is the set of statuses and transitions an item moves through. Every status maps to a category (To Do, In Progress, Done); transitions can carry conditions, validators and post-functions.
why: Reports and boards rely on status categories, so map custom statuses carefully.
rel: Jira issue types; Jira Automation

## Scrum vs Kanban boards
aka: Jira board, Scrum board, Kanban board
lvl: 1
def: Scrum boards have a backlog and sprints; Kanban boards show continuous flow with WIP limits on columns. A board's content is defined by a saved JQL filter.
why: Choose by work type: planned increments (Scrum) vs continuous service (Kanban).
rel: Kanban method; Sprint

## Jira backlog and sprints
lvl: 1
def: Create a sprint in the backlog, drag in items, then start it with a goal and dates. When you complete it, unfinished items move to the backlog or the next sprint.
why: Mechanics every Jira user is expected to know.
rel: Sprint; Product Backlog

## JQL
aka: Jira Query Language
lvl: 1
def: Jira Query Language: field operator value, combined with AND/OR, sorted with ORDER BY, plus functions such as currentUser(), openSprints(), startOfWeek() and membersOf().
why: Saved JQL filters power boards, dashboards and automation.
ex: project = CX AND issuetype = Bug AND statusCategory != Done ORDER BY priority DESC
rel: Useful JQL queries; Jira dashboards

## Useful JQL queries
aka: JQL examples
lvl: 2
def: - My open work: assignee = currentUser() AND statusCategory != Done
- Bugs in the active sprint: issuetype = Bug AND sprint in openSprints()
- Stale items: status = "In Progress" AND updated <= -7d
- Created this week: created >= startOfWeek()
- Overdue: due < now() AND statusCategory != Done
why: Ready-made filters for stand-ups, status reports and hygiene checks.
rel: JQL

## Components, labels and versions
aka: fix version, release, components, labels
lvl: 2
def: Components are sub-areas of a project (with optional default assignees); labels are free-form tags; fix versions group work into releases and drive release reports.
why: Consistent tagging makes cross-team reporting possible.
rel: JQL; Jira reports

## Jira timeline and plans
aka: roadmap, Advanced Roadmaps, Jira Plans
lvl: 2
def: The Timeline view shows epics and dependencies for a team; Plans (formerly Advanced Roadmaps) plan across multiple teams with capacity and dependency views.
why: Used for program-level roadmaps and dependency management.
rel: Epic, feature, story, task; Program management

## Jira dashboards
aka: filters, gadgets
lvl: 1
def: Dashboards show gadgets (filter results, pie charts, created vs resolved, two-dimensional statistics) powered by saved JQL filters.
why: Self-serve status reporting for stakeholders.
rel: JQL; Status reporting

## Jira reports
aka: velocity chart, sprint report, control chart
lvl: 1
def: Burndown and burnup, velocity chart, sprint report (completed vs not), cumulative flow diagram, and control chart (cycle time).
why: Use them in retrospectives and forecasting, not to judge individuals.
rel: Burndown and burnup charts; Cumulative flow diagram; Velocity

## Jira Automation
aka: automation rules
lvl: 2
def: No-code rules: trigger (e.g. work item transitioned) → conditions → actions (e.g. transition the parent, assign, comment, send a notification).
why: Removes manual admin, such as closing a story when all its sub-tasks are done.
rel: Jira workflows

## Team-managed vs company-managed projects
lvl: 3
def: Team-managed projects are configured by the team itself (simpler, independent); company-managed projects share schemes and are controlled by admins (consistent across teams).
why: Explains why fields such as story points differ between projects.
rel: Jira issue types

## Confluence
lvl: 1
def: Atlassian's wiki for requirements, decisions, meeting notes and retrospectives, linked to Jira work items.
why: Keep decisions and context next to the work.
rel: Jira issue types

## Jira Service Management
aka: JSM, ITSM, SLA
lvl: 2
def: Atlassian's service desk: request types, queues, SLAs, a customer portal, and incident, problem and change management.
why: Same flow principles apply to service operations; SLAs are tracked per request type.
rel: Kanban method; Service level expectation (SLE)

# Program, Portfolio & Change

## Program management
lvl: 1
def: Coordinating related projects to deliver benefits that individual projects can't: roadmap, interdependencies, shared resources, governance and benefits tracking.
why: Program managers spend most of their time on dependencies, risks across projects and stakeholder alignment.
rel: Project vs program vs portfolio; Steering committee

## Portfolio management
aka: portfolio prioritisation, weighted scoring
lvl: 2
def: Selecting and balancing initiatives by strategic fit, value, risk, capacity and dependencies, often using a weighted scoring model, and re-prioritising regularly.
why: Doing fewer things well beats starting everything.
rel: WSJF; Business case

## PMO types
aka: PMO, project management office
lvl: 1
def: Supportive (templates, training; low control), controlling (standards, compliance; medium control), directive (directly manages projects; high control).
why: Pick the type to match the organisation's maturity and needs.
rel: Program management; Status reporting

## Steering committee
aka: SteerCo
lvl: 1
def: The senior governance body that sets direction, makes key decisions, resolves escalations and approves funding and changes.
why: Bring decisions and options, not just status, to a SteerCo.
rel: Status reporting; Change control

## Stage-gate
aka: phase-gate
lvl: 2
def: A lifecycle split into stages separated by go/kill/hold/recycle decision gates with defined criteria.
why: Controls investment in uncertain initiatives; can be combined with agile delivery inside stages.
rel: Business case; Predictive vs adaptive vs hybrid

## PRINCE2
lvl: 2
def: A process-based method: 7 principles (continued business justification, learn from experience, defined roles, manage by stages, manage by exception, focus on products, tailor), 7 practices (business case, organising, plans, quality, risk, issues, progress) and 7 processes.
why: Popular in the UK, Europe and government; "manage by exception" is its signature.
rel: Stage-gate; Business case

## OKRs
aka: objectives and key results
lvl: 1
def: Objectives (qualitative, inspiring) with 3–5 measurable Key Results, usually set quarterly and ambitious.
why: Aligns teams on outcomes; KPIs monitor ongoing health, OKRs drive change.
rel: KPIs vs OKRs; Hoshin Kanri

## KPIs vs OKRs
aka: KPI
lvl: 1
def: KPIs track the ongoing health of a business or process (turnaround time, NPS, cost per request). OKRs define a time-bound push to change something.
why: A KPI can become a Key Result when you want to move it significantly.
rel: OKRs; Balanced scorecard

## Balanced scorecard
lvl: 2
def: A strategy measurement framework with four perspectives: financial, customer, internal process, and learning & growth.
why: Balances short-term financials with the drivers of future performance.
rel: KPIs vs OKRs; Hoshin Kanri

## ADKAR
lvl: 1
def: Prosci's individual change model: Awareness (why), Desire (to support), Knowledge (how), Ability (to do it), Reinforcement (to sustain).
why: Diagnose where adoption is stuck, e.g. people know how (Knowledge) but lack time or tools (Ability).
rel: Kotter's 8 steps; Change management

## Kotter's 8 steps
aka: Kotter
lvl: 1
def: Create urgency; build a guiding coalition; form a strategic vision; enlist a volunteer army; remove barriers; generate short-term wins; sustain acceleration; institute change.
why: An organisational change roadmap; short-term wins keep momentum.
rel: ADKAR; Change management

## Change management
aka: organisational change management, OCM
lvl: 1
def: The structured approach to helping people adopt a change: stakeholder analysis, communication, training, coaching, resistance management, reinforcement and adoption metrics.
why: Most digital and AI programmes fail on adoption, not technology.
rel: ADKAR; Kotter's 8 steps; Stakeholder engagement levels

## Stakeholder engagement levels
lvl: 2
def: Classify each stakeholder's current and desired engagement: unaware, resistant, neutral, supportive, leading; then plan actions to close the gaps.
why: Turns stakeholder management into a measurable plan.
rel: Stakeholder register; Change management

## Lewin's change model
aka: unfreeze change refreeze
lvl: 2
def: Unfreeze (create readiness), Change (move to the new way), Refreeze (embed it in structures and habits).
why: A simple frame for explaining why change needs both preparation and reinforcement.
rel: Kotter's 8 steps; ADKAR
