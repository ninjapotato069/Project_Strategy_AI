<!-- B2B SaaS track: how subscription software companies grow, sell, price, retain customers and get valued.
     Benchmarks name their source and year; facts checked December 2026. Interview questions (kind: qa) are at the end.
     Keep employer names and personal details out of this public file. -->

# SaaS fundamentals

## Software as a service (SaaS)
aka: SaaS, cloud software, subscription software
lvl: 1
def: Software that customers use over the internet and pay for by subscription, while the vendor runs the hosting, security, upgrades and support. One codebase serves every customer, so an improvement reaches all of them at once.
why: Interviewers expect you to explain why the model changed software economics: recurring revenue, acquisition costs paid up front, and value that compounds through retention.
ex: Salesforce (CRM), Workday (HR), and Zoho and Freshworks, both built in India.
rel: B2B vs B2C SaaS; Recurring revenue model; SaaS cash-flow J-curve

## B2B vs B2C SaaS
aka: B2B SaaS, enterprise software
lvl: 1
def: B2B SaaS sells to organisations: several people decide, contracts are usually annual or multi-year, and deals range from a few thousand to millions of dollars a year. B2C subscriptions sell to individuals on small monthly plans paid by card, with much higher churn.
why: B2B economics turn on expansion inside accounts, sales cycles and security reviews; B2C on conversion, churn and payment recovery.
rel: Customer segments (SMB, mid-market, enterprise); Buying committee; Logo churn vs revenue churn

## Customer segments (SMB, mid-market, enterprise)
aka: SMB, mid-market, enterprise segment
lvl: 1
def: B2B SaaS splits customers by size, and each segment needs its own sales motion. Rough conventions: SMB deals below about $10K a year, bought self-serve or through inside sales; mid-market about $10K–$100K; enterprise above about $100K, sold by field teams over months.
why: Segment drives CAC, sales cycle, churn and support cost. Small customers churn more; enterprise renewals are stickier but slower to win.
ex: Benchmarkit's 2026 report: median CAC payback was about 11 months for deals under $5K a year and 22 months for $50K–$100K deals, while gross retention rose with deal size.
rel: Average contract value (ACV) vs TCV; CAC payback period; Product-led growth (PLG)

## Recurring revenue model
aka: subscription model, subscription economy
lvl: 1
def: Customers pay every month or year for continued access instead of buying once. Revenue becomes predictable, but the cost of winning a customer is paid up front and earned back over months or years.
why: Investors pay more for revenue they can forecast, which is why ARR, retention and payback matter more than one quarter's sales.
rel: SaaS cash-flow J-curve; Annual recurring revenue (ARR); Net revenue retention (NRR)

## SaaS cash-flow J-curve
aka: J-curve, cohort payback curve
lvl: 2
def: Each new customer costs money up front (sales and marketing) and pays it back slowly through subscription margin, so a fast-growing SaaS company can burn cash even when every customer is profitable over its life. Cumulative cash per cohort dips, then climbs: a J.
why: Explains why growth burns cash, why payback period matters, and why a SaaS company that slows down can look suddenly profitable.
ex: A customer costs $12K to win and brings $1K of gross margin a month: its cash is negative for a year, then positive for as long as it stays.
rel: CAC payback period; Burn multiple; Unit economics

## Land and expand
aka: land-and-expand
lvl: 1
def: Win a small first deal (one team, one use case), prove value, then grow the account with more seats, more teams and more products. Most of an account's eventual revenue comes after the first deal.
why: The strategy behind high net revenue retention, and a cheaper source of growth than new customers.
ex: A support tool lands with a 20-agent team, spreads to the whole support floor, then sells AI agents and workforce management.
rel: Expansion revenue; Net revenue retention (NRR); Cross-sell and multi-product

## Horizontal vs vertical SaaS
aka: vertical SaaS, horizontal SaaS, industry cloud
lvl: 2
def: Horizontal SaaS serves one function across every industry (CRM, HR, collaboration). Vertical SaaS serves one industry end to end (restaurants, clinics, insurers, construction), often adding payments, lending or insurance to earn more per customer.
why: Vertical players win on depth, workflows and data the generalists lack; horizontal players win on scale and ecosystem. A common case question: which should a new entrant build?
ex: Horizontal: Salesforce, Slack, Freshworks. Vertical: Veeva (life sciences), Toast (restaurants), Guidewire (insurance core systems).
rel: Platform vs point solution; Ideal customer profile (ICP)

## System of record
aka: systems of record, system of engagement
lvl: 2
def: The authoritative store of a business's core data, such as customers (CRM), employees (HR) or the ledger (ERP). Everything else integrates with it, so it's hard to replace and anchors a vendor's position. Systems of engagement are the tools people work in day to day, on top of that data.
why: AI agents are contesting this layer: whoever owns the data and the workflow decides where agents run. Expect "is the CRM moat at risk?" in 2026 interviews.
rel: Switching costs in SaaS; Seat compression; Agentic AI

## Platform vs point solution
aka: best of breed, suite, vendor consolidation
lvl: 2
def: A point solution does one job very well; a platform bundles many products on shared data, identity and billing. Buyers trade best-of-breed depth against fewer vendors, simpler integration and bundle discounts.
why: Budget pressure drives vendor consolidation, so point vendors must integrate deeply or expand into neighbouring modules.
rel: Cross-sell and multi-product; Switching costs in SaaS; APIs and integrations

## Switching costs in SaaS
aka: lock-in, moat
lvl: 2
def: What a customer would lose or spend to change vendor: migrating data, rebuilding integrations and workflows, retraining staff, and the risk of disruption. High switching costs protect renewals and pricing power.
why: The main moat in B2B software, alongside network effects and proprietary data. Interviewers check that you separate real switching costs from inertia that a better product can break.
rel: System of record; Gross revenue retention (GRR); Network effects

## Seat compression
aka: AI seat compression, seat-based risk
lvl: 2
def: The fear that AI agents doing the work will cut the number of human users a customer pays for, shrinking revenue for vendors that charge per seat even when the product delivers more value.
why: It drove the early-2026 sell-off in software stocks and is pushing vendors towards usage, credit and outcome pricing.
rel: Per-seat pricing; Usage-based pricing (UBP); Outcome-based pricing; SaaSpocalypse

## SaaSpocalypse
aka: 2026 software sell-off
lvl: 3
def: Market nickname for the sharp fall in public software stocks in early 2026, on fears that AI agents and AI-native rivals would erode seat-based SaaS. By April, Meritech found the median public software company down about a third for the year and trading under 3× forward revenue. Prices recovered over the summer, but the most highly valued companies pulled further ahead of the median.
why: A live talking point: be ready to argue which SaaS models AI weakens (seat-heavy tools with thin workflows) and which it strengthens (systems of record and data-rich platforms).
src: Meritech Software Pulse, 9 April and 14 August 2026
rel: Seat compression; EV/revenue and ARR multiples; System of record

## Product–market fit (PMF)
aka: product-market fit
lvl: 1
def: The point where a product meets a strong market need: customers keep using it, renew and recommend it without heavy persuasion. In SaaS it shows up as cohort curves that flatten, demand that arrives without much push, and short sales cycles in the core segment.
why: Scaling sales before PMF burns cash. Common tests: retention curves that level off, and Sean Ellis's survey, where 40% or more of users say they would be "very disappointed" without the product.
rel: Cohort retention curve; Activation and the aha moment; Ideal customer profile (ICP)

## TAM, SAM and SOM
aka: TAM, SAM, SOM, total addressable market, market sizing
lvl: 1
def: TAM is total demand if every possible customer bought; SAM is the part your product, segments and regions can serve; SOM is the share you can realistically win in the next few years. For SaaS, size bottom-up: target accounts × annual price per account.
why: Interviewers distrust top-down "1% of a huge market" claims. Bottom-up sizing shows you know who buys and at what price.
f: Bottom-up TAM = number of target accounts × ACV
ex: Say 20 lakh Indian firms could use payroll software at ₹27,000 a year: TAM ≈ ₹5,400 crore.
rel: Top-down vs bottom-up; Ideal customer profile (ICP); Customer segments (SMB, mid-market, enterprise)

# Revenue & growth

## Annual recurring revenue (ARR)
aka: annual recurring revenue
lvl: 1
def: The yearly value of the subscription contracts in force today. It counts recurring fees only: leave out one-time implementation, training and consulting fees, and usage above any committed minimum. It is an operating metric, not accounting revenue.
why: The headline number in B2B SaaS. Interviewers check that you know what goes in, and that ARR is not the same as revenue or bookings.
f: ARR = annualised value of recurring contracts in force (= MRR × 12)
ex: A 3-year contract at $120K a year plus a $30K setup fee adds $120K of ARR, not $150K and not $360K.
rel: Monthly recurring revenue (MRR); Bookings, billings and revenue; ARR bridge

## Monthly recurring revenue (MRR)
aka: monthly recurring revenue
lvl: 1
def: Recurring subscription revenue for one month, with annual plans counted at one-twelfth. Teams track how it moves: new, expansion, contraction, churned and reactivated MRR.
why: The working metric for SMB and self-serve businesses on monthly plans; ARR = MRR × 12.
f: Net new MRR = new + expansion + reactivation − contraction − churn
rel: Annual recurring revenue (ARR); ARR bridge; Logo churn vs revenue churn

## ARR bridge
aka: ARR waterfall, ARR roll-forward
lvl: 1
def: The walk from opening to closing ARR for a period: opening ARR + new-customer ARR + expansion − contraction − churn = closing ARR. Net new ARR is everything between the two ends.
why: The first chart to build in any SaaS diligence or case: it shows whether growth comes from new customers or existing ones, and where it leaks.
f: Closing ARR = Opening + New + Expansion − Contraction − Churn
ex: $40M opening + $8M new + $5M expansion − $1M contraction − $3M churn = $49M closing. Net new ARR is $9M, growth 22.5%.
rel: Net new ARR; Net revenue retention (NRR); Gross revenue retention (GRR)

## Net new ARR
aka: NNARR
lvl: 1
def: The ARR added in a period after losses: new + expansion − contraction − churn. It's what sales and customer success actually create each quarter.
why: The numerator of the magic number and the denominator of the burn multiple, and the cleanest way to compare quarters.
f: Net new ARR = New + Expansion − Contraction − Churn
rel: ARR bridge; Magic number; Burn multiple

## Bookings, billings and revenue
aka: bookings vs billings, billings vs revenue
lvl: 2
def: Bookings are the value of contracts signed in a period. Billings are what you invoiced. Revenue is what you have earned by delivering the service, recognised over the subscription term. A 3-year, $300K contract billed yearly is a $300K booking, a $100K bill this year and about $8.3K of revenue a month.
why: Mixing them up is a classic finance-interview trap. Billings run ahead of revenue when customers prepay, which is why SaaS cash flow can beat profit.
f: Calculated billings = revenue + change in deferred revenue
rel: Deferred revenue; Revenue recognition (Ind AS 115 / ASC 606); Remaining performance obligations (RPO)

## Average contract value (ACV) vs TCV
aka: ACV, TCV, total contract value, annual contract value
lvl: 1
def: ACV is a contract's value per year, usually excluding one-time fees. TCV is its value over the whole term, including one-time fees. A 3-year deal at $50K a year plus a $15K setup fee has an ACV of $50K and a TCV of $165K.
why: ACV sets which sales motion you can afford; TCV matters for bookings and cash. Definitions vary between companies, so state yours.
rel: Annual recurring revenue (ARR); Customer segments (SMB, mid-market, enterprise); Bookings, billings and revenue

## Remaining performance obligations (RPO)
aka: RPO, cRPO, contracted backlog
lvl: 3
def: Revenue a company is contractually owed but has not yet recognised: deferred revenue plus contracted amounts not yet billed. Current RPO (cRPO) is the part expected within 12 months. Public SaaS companies report it every quarter.
why: A forward-looking signal investors watch. cRPO growth often leads revenue growth, and large multi-year deals show up here first.
rel: Deferred revenue; Bookings, billings and revenue; Revenue recognition (Ind AS 115 / ASC 606)

## Run-rate revenue
aka: annualised run-rate, revenue run-rate
lvl: 2
def: The latest month's (or quarter's) revenue scaled up to a year. Usage-priced and AI companies often quote it in place of contracted ARR, but it includes variable usage that can fall next month.
why: Ask what's behind a headline "ARR": committed contracts, or last month's usage × 12? The second is less certain.
f: Run-rate = last month's revenue × 12 (or last quarter's × 4)
rel: Annual recurring revenue (ARR); Usage-based pricing (UBP)

## Expansion revenue
aka: upsell, expansion ARR
lvl: 1
def: New ARR from existing customers: more seats or usage, a higher tier, new products (cross-sell) or price increases. It usually costs far less to win than revenue from new customers.
why: Expansion is what pushes net revenue retention above 100%, and mature SaaS companies often get a large share of new ARR from their base.
rel: Land and expand; Net revenue retention (NRR); Cross-sell and multi-product

## Cross-sell and multi-product
aka: multi-product, attach rate, cross-sell
lvl: 2
def: Selling more products to existing customers. Attach rate is the share of customers who buy a second product. Multi-product customers usually churn less, because the vendor is woven into more of their work.
why: The main growth lever once the core product saturates its market; investors reward credible second and third products.
rel: Platform vs point solution; Expansion revenue; Switching costs in SaaS

## T2D3
aka: triple triple double double double
lvl: 2
def: A growth path for venture-backed SaaS set out by Battery Ventures' Neeraj Agrawal in 2015: after reaching about $2M ARR, triple, triple, then double three times, for about $144M ARR in five years.
why: Shorthand for "venture-scale" growth. AI-native companies have since compressed the path: Bessemer's 2025 "Shooting Star" benchmark goes from $3M to about $100M ARR in four years.
f: $2M → $6M → $18M → $36M → $72M → $144M
rel: Growth persistence; Rule of 40

## Growth persistence
aka: growth endurance, growth decay
lvl: 3
def: How much of last year's growth rate a company keeps this year: this year's growth divided by last year's. Growth almost always slows as the base gets bigger; the best companies slow the least.
why: Investors value a 40% grower that will still grow 30% next year above one about to fall to 15%. Use it to sanity-check any five-year plan.
f: Growth persistence = this year's growth % ÷ last year's growth %
ex: Growing 50% and then 40% is 80% persistence.
rel: T2D3; Net revenue retention (NRR)

## ARR per employee
aka: ARR per FTE, revenue per employee
lvl: 2
def: ARR divided by full-time staff: a blunt measure of efficiency. AI-native leaders report far higher figures than classic SaaS, because small teams serve large revenue.
why: A quick check on headcount plans, and a hot talking point as AI changes how many people a software company needs.
ex: Bessemer's 2025 benchmarks put fast-scaling AI "Supernovas" at about $1.1M of ARR per employee.
rel: Operating leverage in SaaS; Rule of 40

## Customer concentration
aka: revenue concentration, top-10 customers
lvl: 2
def: The share of revenue that comes from the largest customers. If the top 10 bring in, say, 40% of ARR, losing one hurts badly and gives each of them pricing power at renewal.
why: A standard diligence check: high concentration lowers valuation and raises the stakes of every renewal.
rel: Gross revenue retention (GRR); Renewal management

# Retention & churn

## Net revenue retention (NRR)
aka: NRR, NDR, net dollar retention
lvl: 1
def: ARR today from the customers you had a year ago, divided by their ARR a year ago. It counts expansion, subtracts contraction and churn, and leaves out new customers. Above 100% means the base grows even if you win no one new.
why: The most-watched SaaS health metric after growth. Benchmarks: about 102% median for private B2B SaaS in 2025 (Benchmarkit), about 107–109% for public software (Meritech, 2026), and 120% or more for the best enterprise companies.
f: NRR = (Start ARR + Expansion − Contraction − Churn) ÷ Start ARR, same customers
rel: Gross revenue retention (GRR); Expansion revenue; ARR bridge

## Gross revenue retention (GRR)
aka: GRR, GDR, gross dollar retention
lvl: 1
def: The share of last year's ARR you kept from existing customers, counting only losses (churn and downgrades) and ignoring expansion. It can't exceed 100%, so it shows how leaky the bucket is.
why: NRR can hide a leak behind upsell; GRR can't. Benchmarks: about 84% median for private B2B SaaS in 2025 (Benchmarkit), about 90% in the KeyBanc–Sapphire survey, and 95% for SaaS Capital's companies with deals above $250K a year.
f: GRR = (Start ARR − Contraction − Churn) ÷ Start ARR
rel: Net revenue retention (NRR); Logo churn vs revenue churn

## Logo churn vs revenue churn
aka: customer churn, logo churn, revenue churn, gross churn
lvl: 1
def: Logo churn counts customers lost; revenue churn counts the ARR they took with them, plus downgrades. Losing 10% of customers might cost only 3% of ARR if they were the smallest accounts, or 20% if they were the largest.
why: Always ask which churn is being quoted. Investors weight revenue churn; product and customer success teams also watch logo churn as an early signal.
f: Logo churn = customers lost ÷ customers at start; revenue churn = (churned + downgraded ARR) ÷ start ARR
rel: Gross revenue retention (GRR); Net revenue retention (NRR); Voluntary vs involuntary churn

## Net negative churn
aka: negative churn, net negative revenue churn
lvl: 2
def: When expansion from existing customers outweighs revenue lost to churn and downgrades, so the base grows on its own. It's the same thing as NRR above 100%.
why: The mark of a great SaaS business: growth compounds before you add a single new customer.
f: Net revenue churn = (Churn + Contraction − Expansion) ÷ Start ARR; below zero is good
rel: Net revenue retention (NRR); Expansion revenue

## Monthly vs annual churn
aka: churn compounding, annualised churn
lvl: 2
def: Monthly churn compounds, so annual churn is not simply 12 times the monthly rate. Keeping 97% a month means keeping 0.97^12 ≈ 69% a year: annual churn of about 31%, not 36%.
why: A quick mental-maths trap in interviews, and the reason an SMB business with 3% monthly churn must replace almost a third of its revenue every year.
f: Annual retention = (1 − monthly churn)^12
rel: Logo churn vs revenue churn; Customer lifetime value (CLV)

## Voluntary vs involuntary churn
aka: involuntary churn, failed payments, dunning
lvl: 2
def: Voluntary churn is a customer choosing to leave. Involuntary churn is losing them because a payment failed: an expired card, insufficient funds, or a mandate that lapsed. Dunning (retries, reminders, card updaters, backup payment methods) recovers much of it.
why: In self-serve and SMB businesses involuntary churn can be a large share of losses, and it's the cheapest to fix. In India, recurring card and UPI payments run on registered e-mandates with pre-debit notices, so a failed mandate becomes churn.
rel: Logo churn vs revenue churn; Customer health score

## Cohort retention curve
aka: revenue cohorts, dollar retention by cohort, smile curve
lvl: 2
def: Track each signup cohort's revenue month by month as a share of what it started with. Curves that flatten show a loyal core; curves that climb above 100% (a "smile") show expansion outrunning churn.
why: Blended averages hide trends. Cohorts show whether newer customers retain better or worse than older ones, and they are how analysts check product–market fit.
rel: Cohort analysis; Net revenue retention (NRR); Product–market fit (PMF)

## Renewal rate
aka: dollar renewal rate, logo renewal rate
lvl: 2
def: Of the contracts that came up for renewal in a period, the share that renewed, by count or by value. Unlike GRR, it only looks at contracts that were due.
why: The day-to-day metric for renewal teams. Forecast it account by account, 90–120 days before each renewal date.
rel: Renewal management; Gross revenue retention (GRR)

## Customer health score
aka: health score, account health
lvl: 2
def: A composite score that predicts renewal and expansion risk, built from usage and its breadth, licence utilisation, support tickets and their severity, survey scores, payment issues and changes of sponsor or champion.
why: It tells customer success where to spend scarce time. Test it like any model: did the red accounts actually churn more?
rel: Customer success (CS); Propensity model; Licence utilisation

## Licence utilisation
aka: seat utilisation, active seats
lvl: 2
def: Active users as a share of the seats paid for. Low utilisation is an early warning: at renewal the buyer will cut seats to what's used, or question the whole contract.
why: A leading indicator of contraction that customer success watches monthly, and an input to health scores.
f: Utilisation = active users ÷ licensed seats
rel: Customer health score; Per-seat pricing; Gross revenue retention (GRR)

# Unit economics

## Customer acquisition cost (CAC)
aka: blended CAC
lvl: 1
def: The sales and marketing cost of winning one new customer: salaries, commissions, campaigns, tools and agencies, divided by the new customers won in the period. Blended CAC counts all of it; paid CAC counts paid channels only.
why: Half of the unit-economics story. Check whether a quoted CAC is fully loaded, and whether the cost of selling to existing customers has been split out.
f: CAC = sales and marketing spend ÷ new customers won
rel: CAC payback period; LTV:CAC ratio; Magic number

## CAC payback period
aka: months to recover CAC
lvl: 1
def: The months of gross profit from a new customer needed to earn back what it cost to win them. Under 12 months is excellent; the median B2B SaaS company took 16 months in 2025 (Benchmarkit, 198 companies), from about 11 months for deals under $5K a year to 22 months for $50K–$100K deals.
why: The efficiency metric investors trust most, because it combines CAC, price and gross margin in one number and needs no guess about customer lifetime.
f: CAC payback (months) = CAC ÷ (new MRR per customer × gross margin %)
ex: CAC $12,000 and $1,000 of MRR at 80% gross margin: 12,000 ÷ 800 = 15 months.
rel: Customer acquisition cost (CAC); SaaS gross margin; SaaS cash-flow J-curve

## LTV:CAC ratio
aka: LTV/CAC, lifetime value to CAC
lvl: 1
def: The gross profit a customer brings over its lifetime divided by what it cost to win. Around 3:1 is the classic target; below 1 loses money on every customer; far above 5 can mean you are under-investing in growth.
why: Popular but fragile: lifetime is guessed from churn, and small churn changes swing it a lot. Pair it with payback.
f: LTV = ARPA × gross margin % ÷ churn rate (same period); ratio = LTV ÷ CAC
ex: $500 a month ARPA, 80% margin, 2% monthly churn: LTV = 400 ÷ 0.02 = $20,000. With CAC at $5,000 the ratio is 4.
rel: Customer acquisition cost (CAC); Customer lifetime value (CLV); CAC payback period

## ARPA and ARPU
aka: ARPA, ARPU, average revenue per account, average revenue per user
lvl: 1
def: Average revenue per account (customer) or per user, usually per month. ARPA = MRR ÷ paying customers. Rising ARPA means you are moving upmarket or growing accounts.
why: It splits growth into "more customers" and "more per customer", the first cut in any revenue case.
f: ARPA = MRR ÷ paying accounts
rel: Monthly recurring revenue (MRR); Customer segments (SMB, mid-market, enterprise)

## SaaS gross margin
aka: cost of revenue, COGS in SaaS
lvl: 1
def: Revenue minus cost of revenue (hosting and cloud, third-party software inside the product, customer support, onboarding and DevOps), as a share of revenue. Classic SaaS runs at about 75–80%; PitchBook projected a 77% median for public enterprise SaaS in 2026. AI-heavy products run lower, because every use costs model compute.
why: High gross margin is why SaaS earns high multiples. Watch what companies move into operating expenses to flatter it.
f: Gross margin % = (Revenue − Cost of revenue) ÷ Revenue
rel: AI gross margin; Unit economics; Professional services margin

## AI gross margin
aka: inference costs, AI COGS
lvl: 2
def: Every AI action costs compute (tokens, GPUs or a model provider's API), and that cost sits in cost of revenue, so heavy users can be unprofitable on a flat price. Bessemer's 2025 benchmarks put fast-scaling AI "Supernovas" near 25% gross margin and steadier "Shooting Stars" near 60%, against 75–80% for classic SaaS.
why: Pricing AI features is now a core SaaS question. Usage limits, credits, routing to cheaper models and caching all protect margin.
rel: SaaS gross margin; Credit-based pricing; Token pricing; Cost per task

## Cost to serve in SaaS
aka: cost per account
lvl: 2
def: What it costs to keep one customer running: infrastructure, support, onboarding and customer success time. Small accounts given high-touch service can cost more than they pay.
why: Explains why SMB motions need self-serve onboarding and pooled support, and why enterprises pay extra for premium support.
rel: SaaS gross margin; Customer segments (SMB, mid-market, enterprise); Customer success (CS)

## Professional services margin
aka: implementation services, services revenue
lvl: 3
def: Revenue and margin from implementation, configuration, training and consulting. SaaS companies often run services at or near break-even to speed up adoption, or hand them to partners.
why: A large services share lowers blended gross margin and valuation, so investors look at subscription gross margin separately.
rel: SaaS gross margin; Onboarding and time to value; Channel partners and marketplaces

# Efficiency & profitability

## Rule of 40
aka: R40
lvl: 1
def: A SaaS company's revenue growth rate plus its profit margin (usually free-cash-flow margin) should add up to at least 40. Growing 50% at a −10% margin passes; growing 15% at a 10% margin does not.
why: The standard way to balance growth against profit, and few companies meet it: KeyBanc's 2026 survey of 81 private software companies found only 6% did in 2025. How much markets weight growth against margin shifts over time.
f: Rule of 40 score = revenue growth % + FCF (or EBITDA) margin %
rel: Free cash flow margin; Burn multiple; EV/revenue and ARR multiples

## Magic number
aka: SaaS magic number, sales efficiency
lvl: 2
def: The new recurring revenue each dollar of sales and marketing produced: a quarter's net new ARR divided by the previous quarter's sales and marketing spend. (A revenue version uses the quarter's revenue increase × 4.) Above about 0.75 suggests spending more on growth; below about 0.5 says fix efficiency first.
why: It tells you whether to step on the gas, and it's quick to compute from public filings.
f: Magic number = net new ARR this quarter ÷ sales and marketing spend last quarter
ex: $3M of net new ARR on $4M of prior-quarter sales and marketing = 0.75.
rel: Net new ARR; Customer acquisition cost (CAC); Burn multiple

## Burn multiple
aka: burn rate multiple
lvl: 2
def: Net cash burned for each dollar of net new ARR. David Sacks's 2020 scale: under 1 amazing, 1–1.5 great, 1.5–2 good, 2–3 suspect, above 3 bad.
why: The go-to efficiency test for loss-making start-ups, because it penalises growth bought with cash.
f: Burn multiple = net burn ÷ net new ARR
ex: Burning $15M to add $10M of net new ARR is a burn multiple of 1.5.
rel: Net new ARR; Default alive and runway; Rule of 40

## Free cash flow margin
aka: FCF margin
lvl: 2
def: Operating cash flow minus capital expenditure (including capitalised software), as a share of revenue. SaaS free cash flow often beats accounting profit, because customers prepay annually and stock-based pay costs no cash.
why: The margin half of the Rule of 40, and what public investors increasingly reward.
f: FCF margin = (Operating cash flow − Capex) ÷ Revenue
rel: Rule of 40; Deferred revenue; Stock-based compensation (SBC)

## Stock-based compensation (SBC)
aka: equity compensation
lvl: 3
def: Pay in shares or options. It costs shareholders through dilution but uses no cash, so "adjusted" profit and free cash flow that add it back can flatter a company.
why: A favourite challenge in valuation discussions: ask what margins look like when SBC is treated as a cost.
rel: Free cash flow margin; EV/revenue and ARR multiples

## Operating leverage in SaaS
aka: margin expansion at scale
lvl: 2
def: As revenue grows, costs that don't rise with it (R&D, G&A, much of marketing) shrink as a share of revenue, so margins widen. Software has high operating leverage because serving one more customer costs little.
why: Explains why SaaS companies accept losses today for margins later, and why a business that shows no margin gains at scale raises questions.
rel: Rule of 40; Sales and marketing as % of revenue

## Sales and marketing as % of revenue
aka: S&M as % of revenue, S&M ratio
lvl: 2
def: The share of revenue spent on selling and marketing. The median private B2B SaaS company spent 35% in 2025 (Benchmarkit); listed companies range from under 20% to over 50%.
why: The largest cost line in most SaaS P&Ls and the first place investors look for efficiency.
rel: Magic number; Customer acquisition cost (CAC); Operating leverage in SaaS

## Default alive and runway
aka: runway, default alive, default dead
lvl: 2
def: Runway is cash divided by monthly net burn: the months until the money runs out. Paul Graham's "default alive" asks whether, on current growth and costs, the company reaches profitability before then.
why: Every growth plan in a start-up case should end with the question: does the cash last?
f: Runway (months) = cash ÷ monthly net burn
rel: Burn multiple; SaaS cash-flow J-curve

# Go-to-market

## Go-to-market (GTM)
aka: GTM, GTM motion, go-to-market strategy
lvl: 1
def: How a product reaches and wins customers: who you target (ICP), what you say (positioning), how they buy (self-serve, inside sales, field sales, partners) and how you price and package it.
why: SaaS strategy cases often turn on the GTM motion, because CAC has to fit the ACV.
rel: Ideal customer profile (ICP); Product-led growth (PLG); Sales-led growth

## Ideal customer profile (ICP)
aka: ICP
lvl: 1
def: The kind of company that gets the most value from your product and is most profitable to serve: industry, size, region, tech stack, and the triggers that create urgency, such as a new regulation, a funding round or an old system reaching end of life. Buyer personas describe the people inside it.
why: A sharp ICP lowers CAC and churn at the same time. Interviewers like candidates who segment before they sell.
rel: Go-to-market (GTM); Account-based marketing (ABM); Buying committee

## Product-led growth (PLG)
aka: PLG, product-led, self-serve
lvl: 1
def: A go-to-market where the product does the selling: users sign up free or on a trial, get value without talking to sales, and pay or invite colleagues as usage grows. Examples: Slack, Zoom, Atlassian, Canva.
why: PLG lowers CAC and spreads through teams, but it needs fast time to value and a low entry price. Most PLG companies add sales for larger accounts.
rel: Freemium vs free trial; Product-qualified lead (PQL); Product-led sales

## Sales-led growth
aka: sales-led, enterprise sales motion
lvl: 1
def: A go-to-market built on sales reps who qualify, demo, negotiate and close, often with solutions engineers and long procurement. It suits complex, high-ACV products bought by committees.
why: Higher CAC and longer cycles, but larger and stickier contracts. Choose it when the price and complexity justify a person in the loop.
rel: Sales roles (SDR, AE, SE, CSM); MEDDICC; Buying committee

## Product-led sales
aka: PLS, hybrid motion
lvl: 2
def: A hybrid in which self-serve brings users in and sales teams go after accounts whose usage shows buying intent, such as many users from one company or teams hitting plan limits, to sell enterprise plans.
why: Where most PLG companies end up. The skill is reading usage data to decide which accounts deserve a rep.
rel: Product-led growth (PLG); Product-qualified lead (PQL); Expansion revenue

## Lead stages
aka: MQL, SAL, marketing qualified lead, sales qualified lead, lead funnel
lvl: 1
def: The steps from interest to deal. A marketing-qualified lead (MQL) fits your profile and showed interest; a sales-accepted lead (SAL) is one sales agrees to work; a sales-qualified lead (SQL) has a confirmed need, budget and timing. Then comes an opportunity, and finally closed-won or closed-lost.
why: Conversion between stages, and time spent in each, shows where the funnel leaks. Agree the definitions with sales before you measure.
rel: Product-qualified lead (PQL); Pipeline coverage; Sales velocity

## Product-qualified lead (PQL)
aka: PQL
lvl: 2
def: A user or account that has reached a usage milestone that predicts buying, such as inviting teammates, connecting an integration or hitting a plan limit. In product-led companies it replaces or adds to the MQL.
why: PQLs usually convert far better than form-fill leads, because they rest on what users did rather than what they downloaded.
rel: Product-led sales; Lead stages; Activation and the aha moment

## Pipeline coverage
aka: pipeline coverage ratio, coverage
lvl: 1
def: Qualified pipeline for a period divided by the target for that period. Teams often aim for 3–4×, because only a fraction of pipeline closes; the right multiple is roughly 1 ÷ your win rate by value, plus a buffer for deals that slip.
why: The first number a sales leader checks at the start of a quarter. A gap has to be filled early, given the length of the sales cycle.
f: Coverage = qualified pipeline ÷ target; pipeline needed ≈ target ÷ win rate (by value)
ex: Target $2M at a 25% win rate needs about $8M of qualified pipeline (4×).
rel: Win rate and sales cycle; Sales velocity; Quota and ramp

## Win rate and sales cycle
aka: win rate, close rate, sales cycle length
lvl: 1
def: Win rate is the share of qualified opportunities, by count or by value, that close as won. Sales cycle is the time from opportunity to signature. Both get worse as deals grow and buying committees widen.
why: Small changes in either move revenue a lot, so both are core levers in any sales-productivity case.
rel: Sales velocity; Pipeline coverage; MEDDICC

## Sales velocity
aka: pipeline velocity
lvl: 2
def: How fast pipeline turns into revenue: open opportunities × average deal size × win rate ÷ sales-cycle length in days. Improving any one term raises revenue per day.
why: A structured answer to "how would you grow sales by 20%?": more deals, bigger deals, a better win rate or shorter cycles.
f: Sales velocity = (Opportunities × ACV × Win rate) ÷ Cycle length
ex: 100 opportunities × $30K × 25% ÷ 90 days ≈ $8.3K of new ARR a day.
rel: Win rate and sales cycle; Pipeline coverage

## Sales roles (SDR, AE, SE, CSM)
aka: SDR, BDR, account executive, solutions engineer, sales development rep, CSM
lvl: 1
def: SDRs and BDRs find and qualify prospects and book meetings; account executives (AEs) run deals and close them; solutions engineers (SEs) handle demos and technical fit; customer success managers (CSMs) drive adoption and renewal after the sale; account managers own expansion.
why: Knowing who does what lets you design a sales team or spot a capacity gap in a case.
rel: Quota and ramp; Customer success (CS); Sales-led growth

## Quota and ramp
aka: sales quota, ramp time, sales capacity
lvl: 2
def: A quota is the new ARR an AE is expected to close in a year, often about 4–5× their on-target earnings. New reps take months to reach full productivity, so capacity = ramped reps × quota × expected attainment, plus a fraction for reps still ramping.
why: The basis of sales capacity planning: work back from the ARR target to how many reps you need to hire, and when.
f: Capacity = Σ (each rep's quota × attainment × ramp factor)
rel: Pipeline coverage; Sales roles (SDR, AE, SE, CSM); Sales compensation

## Sales compensation
aka: OTE, on-target earnings, commission, accelerators, comp plan
lvl: 2
def: AEs earn a base salary plus variable pay, often split about 50/50 within on-target earnings (OTE). Commission is paid on new ARR or bookings, with accelerators above quota and clawbacks if a customer leaves early. More companies now also pay on net revenue retention.
why: Comp plans drive behaviour: paying on bookings alone invites bad-fit deals and heavy discounting.
rel: Quota and ramp; Net revenue retention (NRR); Discounting and deal desk

## MEDDICC
aka: MEDDIC, MEDDPICC
lvl: 2
def: A deal-qualification checklist for complex sales: Metrics (the value in numbers), Economic buyer, Decision criteria, Decision process, Identify pain, Champion and Competition. MEDDPICC adds the Paper process: legal and procurement steps.
why: Shows you understand enterprise selling: deals die on a missing economic buyer or an unseen procurement step, not on the demo.
rel: BANT; Buying committee; Champion and economic buyer

## BANT
aka: budget authority need timeline
lvl: 1
def: An older, simpler qualification test: Budget, Authority, Need, Timeline. Quick for transactional deals, but weak for complex ones, where budget often appears only after the value case is made.
why: Interviewers may ask you to compare it with MEDDICC.
rel: MEDDICC; Lead stages

## Champion and economic buyer
aka: champion, economic buyer
lvl: 2
def: The champion is an insider who wants you to win and sells for you when you're not in the room. The economic buyer controls the budget and can say yes. Many deals stall because the champion can't reach the economic buyer.
why: Core to account planning and to diagnosing a stuck deal.
rel: MEDDICC; Buying committee

## Buying committee
aka: buying group, decision-making unit
lvl: 1
def: The people involved in a B2B purchase: users, their manager, the budget owner, IT and security, procurement and legal. Gartner puts a typical complex B2B purchase at six to ten decision makers.
why: Explains long cycles, and why each role needs its own value story: productivity for users, return on investment for finance, controls for security.
rel: Champion and economic buyer; Procurement and security review; Ideal customer profile (ICP)

## Procurement and security review
aka: vendor onboarding, vendor risk assessment, security questionnaire
lvl: 2
def: Before signing, enterprise buyers check the vendor: security questionnaires, a SOC 2 report or ISO 27001 certificate, a penetration-test summary, data-processing terms, insurance and financial health. Then they negotiate the contract. In banking and insurance, regulators' outsourcing rules add audit rights and data-location checks.
why: Often the longest part of an enterprise sales cycle. Vendors with a ready trust centre and standard answers close faster.
rel: SOC 2; ISO/IEC 27001; Data processing agreement (DPA); Selling SaaS to Indian banks and insurers

## Account-based marketing (ABM)
aka: ABM
lvl: 2
def: Marketing aimed at a named list of target accounts instead of broad lead generation: tailored content, ads and events for each account's buying committee, run jointly with sales.
why: It fits enterprise SaaS, where a few hundred accounts matter. Judge it on pipeline and win rate in the target accounts, not on lead volume.
rel: Ideal customer profile (ICP); Buying committee; Lead stages

## Channel partners and marketplaces
aka: resellers, system integrators, cloud marketplace
lvl: 2
def: Selling through others: resellers and distributors; system integrators who implement your product inside bigger projects; and cloud marketplaces (AWS, Azure, Google Cloud), where buyers can spend their committed cloud budget on your software.
why: Partners extend reach and handle implementation, but they take margin and stand between you and the customer.
rel: Go-to-market (GTM); Professional services margin

## Proof of concept (POC)
aka: POC, pilot, proof of value
lvl: 1
def: A limited trial on the customer's own data or workflow, with success criteria agreed up front, to show the product works before a full purchase. Paid pilots signal real intent; unpaid, open-ended ones tend to drift.
why: AI products lean heavily on pilots. Agree what success means, and who signs off, before you start.
rel: Win rate and sales cycle; MEDDICC

## Discounting and deal desk
aka: deal desk, discount approvals, price realisation
lvl: 2
def: Discounts trade margin for speed or size. A deal desk sets approval levels (a rep can give 10%, a manager 20%, finance anything beyond) and standard terms, so every discount buys something: a longer term, prepayment, a case study or a larger commitment.
why: Uncontrolled end-of-quarter discounting teaches buyers to wait, and makes it harder to hold price at renewal.
rel: Tiered packaging (good, better, best); Sales compensation; Annual vs monthly billing

# Pricing & packaging

## Value metric
aka: pricing metric, unit of value
lvl: 1
def: The unit you charge for, such as seats, contacts, API calls, transactions, records or outcomes. A good value metric grows as the customer gets more value, is easy to understand and predict, and is hard to game.
why: The biggest pricing decision in SaaS, because it decides how revenue grows inside an account.
ex: HubSpot prices marketing by contacts, Twilio by messages and calls, and Snowflake by compute credits.
rel: Per-seat pricing; Usage-based pricing (UBP); Outcome-based pricing

## Per-seat pricing
aka: seat-based pricing, per-user pricing
lvl: 1
def: A price per named user per month or year. Simple to buy, forecast and expand as teams grow; weak where value doesn't track headcount, and exposed when AI reduces the number of users.
why: Still the most common B2B model. Know its strengths and the seat-compression risk.
rel: Seat compression; Value metric; Licence utilisation

## Usage-based pricing (UBP)
aka: consumption pricing, pay as you go, metered billing
lvl: 1
def: Customers pay for what they use (API calls, compute, messages, data processed), often against an annual committed spend with overage beyond it. Revenue tracks value closely and can grow fast, but it moves with customers' activity and is harder to forecast.
why: Common in infrastructure and AI products. Know how commitments, drawdowns and overages work, and why revenue dips when customers optimise their usage.
rel: Value metric; Run-rate revenue; Credit-based pricing

## Tiered packaging (good, better, best)
aka: good-better-best, pricing tiers, packaging
lvl: 1
def: Bundling features into a few plans aimed at different segments, such as Starter, Pro and Enterprise. The top tier usually adds the security and admin features large companies need: SSO, audit logs, advanced permissions and SLAs.
why: Packaging lets one product serve SMB and enterprise and creates a natural upgrade path. Charging extra for SSO is sometimes called the "SSO tax".
rel: Value metric; Single sign-on (SSO); Freemium vs free trial

## Freemium vs free trial
aka: freemium, free trial, reverse trial
lvl: 1
def: Freemium gives a limited plan free for ever; a free trial gives full access for a set time; a reverse trial starts on the full plan and drops to the free one when it ends. A January 2026 survey of 200 B2B software products (ChartMogul and ProductLed) found a median of 8% of signups paying within six months, and about 30% for trials that ask for a card up front.
why: The core product-led design choice: freemium maximises reach, trials create urgency. Measure activation, not signups.
rel: Product-led growth (PLG); Activation and the aha moment; Product-qualified lead (PQL)

## Credit-based pricing
aka: credits, prepaid credits, AI credits
lvl: 2
def: Customers buy a pool of credits and spend them on actions that cost different amounts, such as an AI summary versus a full AI agent run. Credits keep one price list across very different features and protect margin when compute costs vary.
why: The fastest-spreading AI pricing pattern in SaaS. Expect questions on how to set credit prices and what happens when credits run out.
rel: Usage-based pricing (UBP); AI gross margin; Hybrid pricing

## Hybrid pricing
aka: platform fee plus usage, seats plus usage
lvl: 2
def: A fixed platform or seat fee combined with a usage-based charge, for example per-seat plans that include a usage allowance, with paid overage above it. The vendor gets a predictable floor and still shares in heavy use.
why: Increasingly the default for SaaS products adding AI: seats price access, usage prices the AI work.
rel: Credit-based pricing; Per-seat pricing; Usage-based pricing (UBP)

## Annual vs monthly billing
aka: annual prepay, annual plan discount
lvl: 1
def: Annual plans billed up front bring cash in advance and lower churn, so vendors usually offer about 15–20% off, often framed as "two months free": paying for 10 months out of 12 is a 16.7% discount.
why: Annual prepayment funds growth, because customers' cash arrives before the costs it pays for. It's a lever in every SaaS cash-flow case.
f: Discount = 1 − annual price ÷ (12 × monthly price)
rel: Deferred revenue; Free cash flow margin; Discounting and deal desk

## Price increases and renewal uplifts
aka: renewal uplift, price increase, uplift cap
lvl: 2
def: Raising prices for existing customers, through list-price changes or an annual uplift written into contracts, often with a cap. Done well, it adds revenue with little churn; done badly, it triggers procurement reviews and competitor evaluations.
why: A favourite lever of mature and private-equity-owned SaaS companies. Pair every increase with added value and advance notice.
rel: Expansion revenue; Private equity SaaS playbook; Switching costs in SaaS

# Customer success

## Customer success (CS)
aka: customer success management
lvl: 1
def: The team responsible for customers getting the value they bought: onboarding, adoption, health monitoring, business reviews and the run-up to renewal. Support fixes problems when customers ask; customer success acts before they need to.
why: In subscription businesses retention is revenue, so customer success is often measured on GRR, NRR and renewal rate.
rel: Customer health score; Onboarding and time to value; Renewal management

## Onboarding and time to value
aka: time to value, TTV, onboarding
lvl: 1
def: Time to value is how long a new customer takes to get its first meaningful result. Onboarding (setup, data migration, integrations and training) is where that time is won or lost.
why: Customers who don't reach value in the first weeks or months rarely renew, so shortening time to value is a high-leverage retention fix.
rel: Activation and the aha moment; Customer success (CS); Professional services margin

## Activation and the aha moment
aka: activation rate, aha moment
lvl: 2
def: The point where a new user or account first experiences the core value, defined by a measurable action that predicts retention, such as a team publishing its first live dashboard. Activation rate is the share of signups who reach it.
why: The key input to product-led funnels: improve activation before buying more signups.
ex: Slack's widely quoted early finding: teams that had exchanged about 2,000 messages were very likely to stay.
rel: Onboarding and time to value; North star metric; Freemium vs free trial

## Quarterly business review (QBR)
aka: QBR, EBR, executive business review
lvl: 1
def: A regular meeting where the vendor and the customer's leaders review usage, results against the goals agreed at signing, open issues and the plan for the next quarter.
why: The best QBRs prove the return in the customer's own numbers, which is what the economic buyer needs at renewal.
rel: Customer success (CS); Champion and economic buyer; Renewal management

## Renewal management
aka: renewals, renewal forecasting
lvl: 2
def: Working each renewal well before its date: confirm value and stakeholders, surface risks, agree any changes to price and term, and get the contract signed. Teams forecast renewals account by account, like new business.
why: A renewal lost at the last minute was usually lost months earlier; a forecast with risk flags turns GRR into something you can manage.
rel: Renewal rate; Customer health score; Gross revenue retention (GRR)

# Product & platform

## Multi-tenancy
aka: multi-tenant architecture, single-tenant
lvl: 2
def: One running copy of the software serves many customers (tenants), with each customer's data kept logically separate. It keeps costs low and gives every customer updates at once. A single-tenant deployment gives one customer its own instance, for isolation or regulation, at a higher cost.
why: Explains SaaS gross margins, and why some banks and insurers ask for dedicated instances or private cloud.
rel: SaaS gross margin; Data residency; Shared responsibility model

## Single sign-on (SSO)
aka: SAML, OIDC, OpenID Connect
lvl: 1
def: Users log in once through their company's identity provider (such as Okta or Microsoft Entra ID), using standards like SAML 2.0 or OpenID Connect, instead of keeping a password for each app. IT can enforce multi-factor login and remove access centrally.
why: A must-have in enterprise deals and a common top-tier feature.
rel: SCIM provisioning; Role-based access control (RBAC); Tiered packaging (good, better, best)

## SCIM provisioning
aka: SCIM, user provisioning, deprovisioning
lvl: 2
def: An open standard that lets a company's identity provider create, update and remove user accounts in SaaS apps automatically. When someone leaves, their access to every connected app ends at once.
why: Enterprises ask for it to close the gap of former employees keeping access.
rel: Single sign-on (SSO); Role-based access control (RBAC)

## Role-based access control (RBAC)
aka: permissions, audit logs
lvl: 2
def: Access granted by role (agent, supervisor, admin) rather than person by person, with audit logs recording who did what and when.
why: Least-privilege access and audit trails are standard requirements in security reviews and regulated industries.
rel: Single sign-on (SSO); SOC 2; Procurement and security review

## APIs and integrations
aka: integrations, webhooks, iPaaS, app marketplace
lvl: 1
def: Public APIs, webhooks and ready-made connectors let a SaaS product exchange data with a customer's other systems. Integration platforms (Zapier, Workato, MuleSoft) connect apps without custom code, and app marketplaces let partners build add-ons.
why: Each integration raises switching costs and opens new use cases. "What does it integrate with?" is an early buying question.
rel: APIs and JSON; Switching costs in SaaS; Platform vs point solution

## Uptime SLA and service credits
aka: SLA, uptime, service level agreement, service credits
lvl: 1
def: A contractual promise of availability, usually measured monthly, with service credits (a partial refund) if it's missed. Each extra nine matters: 99.9% allows about 8.8 hours of downtime a year, 99.99% about 53 minutes.
why: A standard negotiation point. Know the downtime maths, and that credits rarely cover the customer's real loss.
f: Allowed downtime = (1 − uptime %) × time in the period
rel: Multi-tenancy; Backup and disaster recovery

## Backup and disaster recovery
aka: disaster recovery, RTO, recovery time objective, recovery point objective, business continuity
lvl: 2
def: How a vendor protects customer data and restores service after a failure. Two targets define it: the recovery time objective (how quickly service comes back) and the recovery point objective (how much recent data could be lost).
why: Regulated buyers ask for both numbers, for evidence of tested recovery drills, and for a business-continuity plan.
rel: Uptime SLA and service credits; Procurement and security review

## Data residency
aka: data localisation, data location
lvl: 2
def: Where customer data is stored and processed. Some buyers and regulators require it to stay in the country: since 2018 the Reserve Bank of India has required payment-system data to be stored only in India. SaaS vendors answer with local cloud regions.
why: It opens or blocks regulated deals in India, the EU and the Middle East, and adds infrastructure cost.
rel: Multi-tenancy; Data fiduciary and data processor (DPDP); Selling SaaS to Indian banks and insurers

# Security & compliance

## SOC 2
aka: SOC 2 Type I, SOC 2 Type II, SOC 2 report
lvl: 1
def: An independent auditor's report, under AICPA standards, on a service company's controls for security and, optionally, availability, processing integrity, confidentiality and privacy. Type I checks the design of the controls at one point in time; Type II tests that they actually worked over a period, typically 6–12 months.
why: The most-requested security document in global enterprise deals; many buyers won't start procurement without a Type II report.
rel: ISO/IEC 27001; Procurement and security review; Shared responsibility model

## ISO/IEC 27001
aka: ISO 27001, ISMS, information security management system
lvl: 2
def: The international standard for an information security management system. Unlike SOC 2, which is an audit report, it's a certification: an accredited body certifies the company for three years, with surveillance audits every year. The current version is ISO/IEC 27001:2022.
why: Common outside the US and in Indian enterprise and financial-services procurement; many SaaS vendors hold both.
rel: SOC 2; Procurement and security review

## Shared responsibility model
aka: shared responsibility
lvl: 2
def: Security duties are split: the cloud provider secures the infrastructure, the SaaS vendor secures its application and the data it processes, and the customer manages its own users, permissions and how it uses the product.
why: Many SaaS breaches start on the customer's side, with misconfigured sharing or stolen passwords, so both sides need clear lines of responsibility.
rel: Single sign-on (SSO); SOC 2; Role-based access control (RBAC)

## Data processing agreement (DPA)
aka: DPA, data processing addendum
lvl: 2
def: The contract that governs how a vendor handles a customer's personal data: purposes, security measures, sub-processors, breach notification, cross-border transfers, and deletion or return at the end. The GDPR requires one whenever a vendor processes personal data for a customer.
why: Standard paperwork in every enterprise deal. For Indian customers it also sets out the vendor's duties under the DPDP Act.
rel: Data fiduciary and data processor (DPDP); GDPR for SaaS; Procurement and security review

## GDPR for SaaS
aka: GDPR, controller and processor
lvl: 2
def: The EU's data-protection law applies to any SaaS vendor handling personal data of people in the EU. Customers are usually controllers and the vendor a processor; transfers outside the EU need a legal basis such as standard contractual clauses. Fines reach €20 million or 4% of global annual turnover, whichever is higher.
why: Indian SaaS companies selling to Europe build for GDPR early, and it often shapes their privacy design everywhere.
rel: Data processing agreement (DPA); Data fiduciary and data processor (DPDP); Data residency

## Penetration testing (VAPT)
aka: VAPT, pen test, vulnerability assessment
lvl: 1
def: A vulnerability assessment scans systems for known weaknesses; a penetration test has experts try to exploit them, as an attacker would. Enterprise buyers expect at least an annual third-party test and a summary of findings and fixes.
why: In Indian financial-services procurement a "VAPT report", sometimes from a CERT-In empanelled auditor, is a standard checklist item.
rel: SOC 2; Procurement and security review; CERT-In incident reporting

# Finance & valuation

## Revenue recognition (Ind AS 115 / ASC 606)
aka: ASC 606, Ind AS 115, IFRS 15
lvl: 2
def: A five-step model for revenue from customer contracts: identify the contract, identify the performance obligations, set the price, allocate it to the obligations, and recognise revenue as each one is met. SaaS subscriptions are recognised evenly over the term; distinct services such as implementation may be recognised separately.
why: Explains why a big new deal barely moves this quarter's revenue, and how bundles with services are split.
rel: Deferred revenue; Bookings, billings and revenue; Remaining performance obligations (RPO)

## Deferred revenue
aka: unearned revenue, contract liabilities
lvl: 1
def: Cash or invoices received for service not yet delivered. It sits on the balance sheet as a liability and moves into revenue month by month: an annual plan billed up front starts as 12 months of deferred revenue.
why: Growing deferred revenue signals healthy billings, and it's why SaaS companies can generate cash while reporting losses.
ex: A $120K annual contract billed on 1 April: by 30 June, $30K is revenue and $90K is still deferred.
rel: Bookings, billings and revenue; Revenue recognition (Ind AS 115 / ASC 606); Free cash flow margin

## Capitalised sales commissions
aka: ASC 340-40, costs of obtaining a contract
lvl: 3
def: Under ASC 340-40, IFRS 15 and Ind AS 115, the extra costs of winning a contract, mainly sales commissions, are capitalised and expensed over the period the customer is expected to stay, instead of all at once.
why: It smooths reported profit, so check cash commissions in the cash-flow statement when comparing sales efficiency.
rel: Revenue recognition (Ind AS 115 / ASC 606); Customer acquisition cost (CAC)

## EV/revenue and ARR multiples
aka: ARR multiple, EV/revenue, revenue multiple, EV/NTM revenue
lvl: 1
def: SaaS companies are often valued on enterprise value divided by next-twelve-months revenue or by ARR, because many are not yet profitable. In November 2026 Meritech put the median public software company at about 4.5× ARR, against a long-run median of 8.7× before the zero-interest-rate years, with a few top companies far higher.
why: Know what drives the multiple (growth, retention, margins, Rule of 40) and why a 30% grower can be worth several times a 10% grower.
f: EV = equity value + debt − cash; multiple = EV ÷ NTM revenue (or ÷ ARR)
rel: SaaS valuation drivers; Valuation multiples; Rule of 40

## SaaS valuation drivers
aka: what drives SaaS multiples
lvl: 2
def: Multiples rise with revenue growth, net retention, gross margin, profitability (the Rule of 40) and how durable growth looks. How much markets reward growth against profit shifts: in November 2026 Meritech's regression weighted growth 5.3 times as heavily as free-cash-flow margin, the most since late 2021.
why: Lets you reason about a valuation instead of quoting one: what would have to improve for this company to earn a higher multiple?
rel: EV/revenue and ARR multiples; Rule of 40; Net revenue retention (NRR)

## Private equity SaaS playbook
aka: PE playbook, software buyout
lvl: 3
def: Buyout firms such as Thoma Bravo and Vista acquire mature SaaS companies with sticky customers, then raise prices, cut costs (often in R&D and sales), professionalise operations and bolt on smaller rivals, financed partly with debt.
why: Explains price rises at many familiar software vendors, and comes up often in private-equity-focused consulting interviews.
rel: Price increases and renewal uplifts; Operating leverage in SaaS; Switching costs in SaaS

# SaaS in India

## Indian SaaS landscape
aka: India SaaS, Indian SaaS companies
lvl: 2
def: India has built global SaaS companies such as Zoho (bootstrapped), Freshworks (listed on Nasdaq in 2021), Postman, BrowserStack, Chargebee and Darwinbox. Most sell abroad: Bain's India SaaS Report 2022 estimated $12–13 billion of ARR, with only about a fifth of revenue earned in India.
why: Context for any India-focused SaaS case: engineering cost advantage, global-first selling, and a home market still growing into software spend.
src: Bain & Company, India SaaS Report 2022
rel: Price localisation; Customer segments (SMB, mid-market, enterprise)

## Price localisation
aka: regional pricing, purchasing power parity pricing, India pricing
lvl: 2
def: Setting different prices by country to match willingness to pay, for example lower rupee prices for Indian SMBs than dollar prices in the US, with fences (billing country, local payment methods, feature limits) so customers can't simply buy the cheaper plan.
why: Indian SaaS companies often sell at home and abroad; pricing for both without undercutting the higher-priced market is a common case question.
rel: Value metric; Tiered packaging (good, better, best); Indian SaaS landscape

## GST on SaaS in India
aka: GST, OIDAR, export of services
lvl: 3
def: SaaS sold within India carries 18% GST, a rate the September 2025 GST overhaul left unchanged. Sales to customers abroad usually count as exports of services and are zero-rated. Foreign SaaS sold to Indian consumers falls under the OIDAR rules, so the foreign vendor registers and pays GST in India.
why: Affects pricing, invoicing and India-entry cases for global vendors.
rel: Price localisation; Indian SaaS landscape

## Selling SaaS to Indian banks and insurers
aka: BFSI SaaS, regulated buyers in India
lvl: 3
def: Banks and insurers must follow their regulators' rules on outsourcing and IT security, such as the RBI's 2023 Master Direction on outsourcing of IT services and IRDAI's 2023 information and cyber security guidelines. In practice vendors face due diligence, audit and inspection rights, data-location requirements, incident-reporting duties and exit plans.
why: A large Indian market with long, compliance-heavy sales cycles. Vendors who package these answers up front win faster.
rel: Procurement and security review; Data residency; CERT-In incident reporting

## Data fiduciary and data processor (DPDP)
aka: data fiduciary, data processor, DPDP compliance for SaaS
lvl: 2
def: Under India's DPDP Act, the business that decides why and how personal data is processed is the data fiduciary; a SaaS vendor processing that data on its behalf is usually a data processor. The fiduciary stays accountable, so it passes duties to the vendor by contract. The Rules were notified in November 2025, and most obligations apply from 13 May 2027.
why: Indian buyers are adding DPDP terms to vendor contracts: consent handling, security safeguards, breach reporting and deletion.
rel: DPDP Act; Data processing agreement (DPA); Data residency

## CERT-In incident reporting
aka: CERT-In, six-hour rule
lvl: 2
def: CERT-In's April 2022 directions require organisations in India, including service providers, to report specified cyber incidents to CERT-In within six hours of noticing them, and to keep system logs for 180 days within India.
why: Shapes incident-response clauses in Indian SaaS contracts and in vendor security reviews.
rel: Procurement and security review; Data residency; Selling SaaS to Indian banks and insurers

# Interview: Metrics & diagnosis

## Walk me through how you'd diagnose a fall in net revenue retention
kind: qa
lvl: 2
test: Whether you break the metric into its parts before guessing at causes, then segment.
def: Split NRR into expansion, contraction and churn, and see which moved. Then cut by segment, cohort, product, region and contract size, and check for one-offs such as a single large customer leaving. Finally look at leading indicators: usage, seat utilisation, support tickets, pricing changes and competitor wins.
ex: "NRR fell from 108% to 101%. Churn was flat, but expansion halved, mostly in mid-market accounts signed in the last year. Those customers never adopted our second product because its onboarding was manual. I'd fix that onboarding, add an expansion prompt when teams hit usage limits, and track second-product activation monthly."
fu: How would you separate price effects from volume effects?
Which leading indicator would you build an alert on?
story: Use a metric you've broken down at work, such as a fall in digital adoption or self-service usage, and show the same split-then-segment logic.
rel: Net revenue retention (NRR); Cohort retention curve; Customer health score

## Which five metrics would you ask for first to judge a B2B SaaS business?
kind: qa
lvl: 1
test: Prioritisation, and whether you cover growth, retention, efficiency and margin.
def: Pick one metric for each question an investor asks. How fast is it growing (ARR growth, net new ARR)? Do customers stay and grow (NRR, with GRR beside it)? Is growth efficient (CAC payback or the magic number)? Is the product profitable to deliver (gross margin)? Can it fund itself (burn multiple or Rule of 40)? Say why each matters and what good looks like.
ex: "ARR growth, NRR with GRR next to it, CAC payback, gross margin and burn multiple. Together they tell me whether growth is real, durable, efficient and fundable. A 40% grower with 85% GRR and a 30-month payback is buying growth it can't keep."
fu: If you could have only one, which would it be, and why?
How would your answer change for a usage-priced company?
rel: Net revenue retention (NRR); CAC payback period; Burn multiple; Rule of 40

## CAC payback has gone from 12 to 24 months. What happened, and what would you do?
kind: qa
lvl: 2
test: Whether you split a ratio into numerator and denominator before diagnosing it.
def: Payback = CAC ÷ (new MRR per customer × gross margin). So either CAC rose (lower win rates, longer cycles, pricier channels, new reps still ramping), new MRR per customer fell (smaller deals, discounting, a shift to smaller customers), or gross margin fell (AI inference, support costs). Find which, by segment and channel, then fix the biggest driver.
ex: "Spend per new customer was up 60% while new MRR per customer fell by a fifth, which doubles payback. Most of the extra spend went on paid search in a segment with low win rates. I'd cut that channel, refocus reps on the core segment where payback is still 13 months, and tighten discount approvals."
fu: When might a longer payback be acceptable?
How does gross margin change the answer for an AI product?
rel: CAC payback period; Customer acquisition cost (CAC); Discounting and deal desk

## What makes one SaaS company worth a higher multiple than another?
kind: qa
lvl: 2
test: Understanding of valuation drivers beyond "growth".
def: Investors pay for durable, efficient growth: a fast growth rate that is likely to last, net retention above 100% so the base compounds, high gross margin, a credible path to profit (the Rule of 40), a large market, and defences such as switching costs, data and network effects. Add that the weighting shifts with the market.
ex: "Two companies at $100M ARR: one grows 35% with 120% NRR and 80% gross margin; the other grows 15% with 95% NRR. The first compounds without new customers and can cut sales spend later, so it deserves several times the multiple."
fu: How would AI change your view of a seat-priced company's multiple?
Why are multiples quoted on forward revenue?
rel: SaaS valuation drivers; EV/revenue and ARR multiples; Rule of 40

## How would you build an early-warning system for customer churn?
kind: qa
lvl: 2
test: Turning data into a usable health score or model, and proving that it works.
def: Define the outcome (non-renewal or a downgrade within, say, 90 days) and gather signals: usage trend, seat utilisation, breadth of features used, tickets, survey scores, sponsor changes and payment issues. Start with a simple weighted score, then a model if the data allows. Back-test it on past renewals, set thresholds with customer success, and attach a playbook to each risk level.
ex: "Back-testing showed that accounts whose weekly active users fell 30% over two months churned at three times the base rate. That signal plus a sponsor change flagged 70% of churners with three months' warning, and every flagged account got a review within a week."
fu: How would you avoid flagging everyone?
How would you measure whether the playbook works?
story: Use a model or rule you've built that predicted customer behaviour, such as lapse or complaint risk, and say how you tested it.
rel: Customer health score; Propensity model; Licence utilisation

## Explain ARR, revenue, bookings and billings to a finance colleague
kind: qa
lvl: 1
test: Precise definitions, and how the four connect.
def: Bookings are signed contract value; billings are what we invoice; revenue is what we've earned, recognised over the service period; ARR is the annual value of recurring contracts in force today, an operating metric outside the accounts. Use one contract to show all four.
ex: "A 3-year, $300K contract signed today and billed $100K a year in advance: bookings $300K, billings $100K now, revenue about $8.3K a month, and ARR $100K from day one, leaving out any one-time fees."
fu: Why can billings fall while ARR grows?
Where does deferred revenue fit?
rel: Bookings, billings and revenue; Annual recurring revenue (ARR); Deferred revenue

## Why do some SaaS companies keep net retention above 120% while others sit below 100%?
kind: qa
lvl: 3
test: Understanding of the structural drivers of expansion.
def: High NRR needs room to expand inside each account: usage-based pricing or seats in customers that keep growing, more products to cross-sell, enterprise customers with many teams, and low gross churn. Low NRR comes from small customers (who churn and rarely expand), flat per-company pricing, a single product, or a product used by just one team.
ex: "A data platform priced on consumption grows with every new workload, so 120% or more is normal. A flat-fee accounting tool for small firms can only lose revenue from existing customers unless it adds payroll or payments."
fu: Can NRR be too high to last?
Which would you rather own: 95% GRR with 105% NRR, or 85% GRR with 115% NRR?
rel: Net revenue retention (NRR); Usage-based pricing (UBP); Cross-sell and multi-product

# Interview: Strategy & go-to-market

## Should this company move from per-seat to usage-based pricing?
kind: qa
lvl: 2
test: Structured pricing judgement: fit with value, predictability, customer impact and migration risk.
def: Start with value: does it track users or activity? Then weigh the trade-offs: revenue predictability, customers' need for budget certainty, sales compensation, billing systems and margin. Model the change on real customer data to find the winners and losers, then propose a path: new customers first, a hybrid of seats plus usage, and protection for existing customers while they migrate.
ex: "AI agents are doing more of the work, so seats no longer track value. I'd model every account on a platform fee plus usage. If 70% would pay within 10% of today, I'd move new customers first and offer existing ones the new plan at renewal, with a year of price protection."
fu: How would you stop revenue falling when customers optimise their usage?
How would you change sales compensation?
rel: Per-seat pricing; Usage-based pricing (UBP); Hybrid pricing; Seat compression

## How would you size the market for an HR and payroll SaaS for Indian SMBs?
kind: qa
lvl: 2
test: Bottom-up sizing, with sensible segments and a sanity check.
def: Go bottom-up: count target firms by size band, apply the share that could realistically buy (digital readiness, current tools), and multiply by a realistic annual price per firm, often per employee per month. Separate TAM, SAM (who you can reach) and SOM (what you can win in a few years), then sanity-check against competitors' revenue.
ex: "Take firms with 10–500 employees and estimate how many fall in each band. At an average of about 30 employees and ₹75 per employee a month, a firm pays about ₹27,000 a year. Apply adoption by band, then check the total against the revenue of the leading Indian payroll vendors."
fu: How would you find the number of firms?
What changes if you price per firm instead of per employee?
rel: TAM, SAM and SOM; Customer segments (SMB, mid-market, enterprise); Price localisation

## Product-led or sales-led: how would you choose a go-to-market motion?
kind: qa
lvl: 1
test: Linking the motion to ACV, product complexity, the buyer and time to value.
def: Let the economics decide. A low price, a single user who can start alone and fast time to value point to product-led; a high ACV, complex rollout, many stakeholders and compliance needs point to sales-led. Most companies end up hybrid: self-serve for small teams, sales for large accounts spotted through usage.
ex: "A ₹2,000-a-month tool can't afford a sales rep per deal, so it has to sell itself. A core insurance platform with a nine-month evaluation can't be bought with a credit card. For a collaboration tool I'd start product-led and add sales once usage shows companies with 50 or more active users."
fu: Which metrics tell you it's time to add a sales team?
What breaks when a sales-led company adds a free tier?
rel: Product-led growth (PLG); Sales-led growth; Product-led sales

## One of your largest customers says it may not renew. What do you do?
kind: qa
lvl: 2
test: Calm, structured account recovery: diagnose, engage the right people, and protect both the relationship and the margin.
def: Find out why from several sources: the sponsor, the users, usage data and the support history. Bring in an executive sponsor, agree a recovery plan with dated milestones that fixes the real problem, and prepare commercial options (term, scope, price) without leading with a discount. Then fix the root cause for other accounts too.
ex: "The new CIO saw low adoption and a rival's pitch. We reviewed usage, found two teams had never been onboarded, put a specialist with them for six weeks, and showed the value in the CIO's own metrics. They renewed for two years at the same price, and we added a 90-day adoption check for every new account."
fu: When would you offer a discount?
How would you have spotted this risk six months earlier?
rel: Renewal management; Customer health score; Champion and economic buyer

## How would you price a new AI feature in an existing SaaS product?
kind: qa
lvl: 2
test: Balancing customer value, cost to serve and packaging.
def: Size the value (time saved, revenue gained), then the cost: inference per use, and how much usage varies across customers. Choose the packaging: include a basic version to drive adoption, and charge for heavy or high-value use through an add-on, a higher tier, credits or outcome pricing. Add guardrails (limits, fair use) and test with a few customers before launch.
ex: "Drafted replies save agents about 30 seconds each. Heavy users cost us ₹40 a month in inference, light users ₹2. I'd include 200 drafts per seat in the Pro plan, sell credit packs above that, and charge per resolution for fully automated answers in the Enterprise plan."
fu: What would you do if adoption is high but the margin is negative?
How do you stop credits from confusing buyers?
rel: Credit-based pricing; AI gross margin; Outcome-based pricing; Tiered packaging (good, better, best)

## How would you evaluate and choose a SaaS vendor for your team?
kind: qa
lvl: 1
test: Buyer-side discipline: requirements, total cost, risk and exit.
def: Start from the use cases and must-have requirements. Then compare vendors on fit (a demo on your own data), total cost of ownership (licences, implementation, integration and internal effort), security and compliance (SOC 2 or ISO 27001, data residency, DPDP terms), integration with your systems, vendor viability and references, and exit terms (data export, notice periods). Agree the weighted scoring before the demos.
ex: "For a support platform we scored four vendors on weighted criteria, ran a two-week proof of concept with the top two on real data, and negotiated data-export rights and a cap on renewal increases before signing."
fu: How do you stop the best demo from deciding for you?
What would make you walk away late in the process?
story: Use a vendor evaluation you've been part of: the criteria, how you scored them, and what you'd do differently.
rel: Procurement and security review; Proof of concept (POC); Data processing agreement (DPA)
