<!-- Case library. Numbers are case data (assumptions for practice), checked to be internally consistent. -->

# Profitability

## Regional airline: profit halved while revenue grew
type: Profitability
firm: Interviewer-led (McKinsey style)
lvl: 2
time: 25
prompt: SkyLink, a regional airline flying 40 domestic routes in India, saw operating profit fall from ₹600 crore to ₹300 crore in two years, even though revenue grew 10%. The CEO wants to know why, and what to do.
clarify: - Objective: restore operating profit to about ₹600 crore within 18 months.
- Revenue grew from ₹5,000 crore to ₹5,500 crore. The network did not change much.
- Competitors' operating margins fell from 11% to 9% over the same period.
structure: Profit = Revenue − Costs.
- Revenue: passengers × average fare + ancillaries, by route type (metro–metro vs metro–tier 2).
- Costs: fuel, aircraft leases, staff, airport & navigation charges, maintenance, distribution and other.
- For each line, compare against history and competitors: cost per available seat-km (CASK) and revenue per available seat-km (RASK).
- Hypothesis: costs grew faster than revenue, most likely fuel.
data: Costs (₹ crore), Year 1 → Year 3:
- Fuel 1,600 → 2,200
- Leases 900 → 950
- Staff 700 → 750
- Airport & navigation 500 → 550
- Maintenance 300 → 350
- Other 400 → 400
- Total 4,400 → 5,200
Other facts: jet fuel price +25%; fuel burned +10% while capacity (seat-km) grew only 6%; average fleet age 12 years vs 6 for competitors; passengers +12%, average fare −2%.
analysis: - Costs rose 18% (₹800 crore) against 10% revenue growth; margin fell from 12% to 5.5%.
- Fuel explains ₹600 crore, or 75% of the cost increase.
- Split fuel: price effect = 1,600 × 25% = ₹400 crore (industry-wide); consumption effect ≈ ₹200 crore (client-specific: burn grew 10% vs capacity 6%, an older, thirstier fleet on shorter tier-2 hops).
- Revenue: passengers +12% but fares −2%: competition on tier-2 routes stopped SkyLink passing fuel costs on.
- So what: competitors faced the same fuel price but lost only 2 points of margin; SkyLink lost 6.5. The gap is fleet efficiency plus weak pricing power.
reco: Restore ~₹300 crore of profit with four moves:
1. Fleet renewal: replace the oldest 30% of aircraft with new-generation models via sale-and-leaseback; together with fuel-saving operations (single-engine taxi, weight reduction) cut fuel burn ~8% → ~₹175 crore.
2. Ancillary revenue: seat selection, bags, meals at ~₹150 per passenger × ~1.1 crore passengers → ~₹165 crore.
3. Network: prune or re-time loss-making tier-2 routes → ~₹50 crore.
4. Fuel hedging policy to reduce volatility (protects, doesn't create, margin).
Risks: aircraft delivery delays, competitor fare wars. Next steps: route-level profitability and a fleet plan.
tests: Separating industry-wide from company-specific causes; price vs volume decomposition; prioritising levers by size.
traps: Stopping at "fuel prices went up". That's true for everyone. The insight is SkyLink's fuel efficiency and pricing power.
fingertips: Fuel is typically 30–40% of airline costs. ASK = seats × km flown. Load factor = RPK ÷ ASK. CASK and RASK are the airline P&L in one line.

## Life insurer: 13th-month persistency slipped from 85% to 78%
type: Profitability / customer
firm: Candidate-led (BCG / Bain style)
lvl: 2
time: 30
prompt: A top-10 private life insurer in India has seen 13th-month persistency (premium-based) fall from 85% to 78% in two years. Persistency drives embedded value and regulatory scrutiny. The board wants a diagnosis and a fix.
clarify: - Metric: premium-based 13th-month persistency, as disclosed publicly.
- Target: back to about 83% within 12 months.
- Distribution: bancassurance, agency, digital.
structure: Split the decline into mix vs like-for-like rate:
- Mix: did sales shift to channels or products that lapse more?
- Rate, by driver: sales quality (suitability, affordability, mis-selling), payment friction (autopay/e-mandate coverage, reminders), service experience (onboarding, complaints), external factors (market returns for ULIPs, rules on surrender values).
data: 13th-month persistency by channel (share of new policies @ persistency):
- Year 1: Banca 40% @ 80%, Agency 45% @ 89%, Digital 15% @ 86% → 85%
- Year 3: Banca 55% @ 72%, Agency 33% @ 87%, Digital 12% @ 84% → 78%
Other facts: a new bank partner added 18 months ago with aggressive targets; autopay coverage 35% overall (20% in banca), policies with autopay persist at 92% vs 71% without; policies with premium above 20% of declared income persist at 60%; mis-selling complaints in banca tripled.
analysis: - Mix effect: Year 3 mix at Year 1 rates = 0.55×80 + 0.33×89 + 0.12×86 = 83.7% → −1.3 pp.
- Rate effect: 78.4 − 83.7 = −5.3 pp, of which banca alone = 0.55 × (72 − 80) = −4.4 pp.
- So most of the drop is sales quality in bancassurance, concentrated in the new partner, amplified by low autopay registration and unaffordable premiums.
- Caution: autopay users self-select (more committed customers), so the 21-point gap overstates the causal effect. Assume roughly half is causal.
reco: Fix at source, then protect the in-force book:
1. Banca sales quality: affordability check (premium ≤ ~15% of income), suitability scripts, mystery shopping, partner incentives tied to 13th-month persistency with clawbacks. Restoring banca to 78% adds ~3.3 pp.
2. Make autopay the default at onboarding; target 60% coverage. At ~half the observed gap, ~+2.5 pp.
3. Lapse early-warning model (channel, premium-to-income, autopay, complaints, first payment mode) driving targeted WhatsApp/call nudges 30 days before the due date.
4. Welcome verification calls inside the free-look period to catch mis-sold policies early.
Expected: ~+6 pp → ~84%. Risks: partner pushback on clawbacks; short-term dip in new business.
tests: Mix vs rate decomposition; channel economics; correlation vs causation.
traps: Recommending generic "more reminders" before showing where the decline comes from. And treating the autopay gap as fully causal.
fingertips: Persistency is tracked at the 13th, 25th, 37th, 49th and 61st month. The free-look period is 30 days under IRDAI's 2024 rules. Persistency drives value of new business and embedded value.

## Refiner: margin fell twice as much as peers
type: Profitability / energy
firm: Interviewer-led
lvl: 3
time: 30
prompt: An Indian refiner's gross refining margin (GRM) fell from $9 to $5 per barrel in a year, while peers fell from $9 to $7. The refinery processes 15 million tonnes of crude a year. What explains the extra drop, what is it worth, and what should management do?
clarify: - GRM = value of products − cost of crude, per barrel, before operating costs.
- Same crude-price environment for everyone; the client is a moderately complex coastal refinery.
structure: GRM gap vs peers = crude cost + product yield and value + fuel and loss.
- Crude: crude slate and sourcing (benchmark premium or discount, freight).
- Yield: product mix (diesel, petrol, jet vs low-value fuel oil), refinery complexity, unit availability.
- Market: product cracks (industry-wide).
- Fuel & loss: crude burned to run the refinery.
data: - Market: diesel crack fell from $22 to $15/bbl; this explains peers' $2 drop.
- Client crude cost was $1.0/bbl above peers: still buying mainly benchmark-priced sweet crude while peers shifted to discounted sour grades.
- Hydrocracker outage of 30 days cut diesel yield; worth $0.7/bbl over the year.
- Fuel & loss rose to 9% of crude vs 7% for peers: $0.3/bbl.
- Complexity (Nelson index) 8 vs peers' 11.
analysis: - Extra drop vs peers = $2/bbl = crude $1.0 + outage/yield $0.7 + fuel & loss $0.3.
- Volume: 15 MMTPA × ~7.3 bbl/tonne ≈ 110 million barrels a year (~300,000 barrels a day).
- Value of the gap: $2 × 110M ≈ $220 million a year ≈ ₹2,000 crore at ~₹92/$.
- Total drop of $4/bbl ≈ $440 million, but half is market-wide and not controllable.
- So what: two of the three causes (crude sourcing and reliability) are fixable within a year.
reco: 1. Crude sourcing: set up an optimisation desk using the refinery linear-programming model to evaluate discounted grades; mix term contracts and spot purchases → recover most of the $1.0/bbl.
2. Reliability programme: predictive maintenance and turnaround planning targeting 97%+ unit availability → recover the $0.7/bbl.
3. Energy efficiency: heat integration and fuel-gas management → recover $0.2–0.3/bbl.
4. Longer term: evaluate a residue-upgrading investment to raise complexity; must clear an NPV test at conservative cracks.
Upside: ~₹1,500–2,000 crore a year. Risks: crude compatibility with the refinery's design, sanctions and compliance rules on crude origins.
tests: Industry vs company decomposition, unit conversion (tonnes → barrels), translating $/bbl into a P&L number.
traps: Blaming "weak cracks" for the whole decline; forgetting to convert per-barrel effects into annual value.
fingertips: 1 MMTPA ≈ 20,000 barrels a day. 1 tonne of crude ≈ 7.3 barrels. GRM and crack spread definitions. Nelson complexity index.

# Market Entry & Growth

## EV charging operator entering India
type: Market entry
firm: Candidate-led
lvl: 2
time: 30
prompt: VoltGrid, a European EV-charging operator, is considering entering India with a ₹800 crore budget over five years. Should it enter, and if so, how?
clarify: - Objective: profitable within five years; strategic foothold in a large growth market.
- Focus: DC fast charging. Two-wheelers mostly charge at home, so the focus is cars and commercial fleets.
structure: 1. Market: EV fleet size and growth, charging demand, utilisation, pricing, regulation.
2. Competition: power utilities, oil-company fuel stations, charging start-ups.
3. Capabilities: technology, software, financing, partnerships, site access.
4. Economics: unit economics per charger, payback.
5. Entry mode and risks.
data: Per 60 kW DC charger (case data):
- Capex ₹25 lakh installed; site rent + O&M ₹2 lakh a year.
- Electricity cost ₹10/kWh; selling price ₹20/kWh → ₹10/kWh gross margin.
- Utilisation: public city sites 6–8%, highway corridor sites 15–25%, fleet depots with anchor contracts 30%+.
- Electric cars are ~4% of new car sales; fleets (ride-hailing, delivery vans, buses) are electrifying faster than private buyers.
analysis: - Energy per day at 10% utilisation = 60 kW × 24 h × 10% = 144 kWh → margin ₹1,440/day ≈ ₹5.3 lakh/yr − ₹2 lakh = ₹3.3 lakh/yr → payback ≈ 7.7 years.
- At 20%: 288 kWh/day → ₹10.5 lakh − ₹2 lakh = ₹8.5 lakh/yr → payback ≈ 2.9 years.
- At 30% (fleet depot): ~₹13.8 lakh/yr → payback < 2 years.
- So what: utilisation decides everything. A broad public city network at 6–8% utilisation destroys value; anchored fleet demand and busy corridors create it.
reco: Enter, but not with a broad public network.
1. Lead with fleet depot charging-as-a-service under multi-year anchor contracts (ride-hailing, logistics, e-bus operators): ≥25% utilisation.
2. Selected highway corridors through a joint venture with an oil marketing company for sites and grid connections.
3. Software platform (roaming, UPI payments, fleet energy management) as the differentiator.
Phasing: ~300 chargers in year 1, ~2,000 by year 5 (~₹500 crore capex) within the budget. Risks: tariff regulation, grid-connection delays, slower EV adoption, price wars. Next steps: shortlist anchor fleets; negotiate partnership term sheets.
tests: Unit economics, utilisation sensitivity, entry-mode choice.
traps: Sizing the market from total EV sales (mostly two-wheelers charged at home) instead of public and fleet fast-charging demand.
fingertips: kWh = kW × hours. Payback = capex ÷ annual cash flow. EV share: ~6.5% of two-wheelers and ~4% of cars sold in FY26.

## Quick commerce: should we expand to tier-2 cities?
type: Market entry / unit economics
firm: Interviewer-led
lvl: 2
time: 25
prompt: A quick-commerce company with profitable dark stores in metros wants to expand to 30 tier-2 cities. The CFO is sceptical. Should it?
clarify: - Objective: profitable growth; each new store must be contribution-positive within 9 months.
- Model: 10–15 minute delivery from dark stores.
structure: Store profitability = orders/day × contribution per order − store fixed costs.
- Contribution per order = AOV × (gross margin + ad income %) − delivery cost − other variable costs.
- Compare metro vs tier-2 on each driver; then demand and competition per city.
data: Metro store: 2,000 orders/day; AOV ₹500; margin + ads 20%; delivery ₹35/order; other variable ₹15/order; fixed ₹60,000/day.
Tier-2 store (estimate): 700 orders/day; AOV ₹380; margin + ads 20%; delivery ₹32/order; other ₹12/order; fixed ₹35,000/day.
analysis: - Metro: contribution = 100 − 35 − 15 = ₹50/order × 2,000 = ₹1 lakh/day − ₹60,000 fixed = +₹40,000/day.
- Tier-2: contribution = 76 − 32 − 12 = ₹32/order × 700 = ₹22,400/day − ₹35,000 = −₹12,600/day.
- Breakeven at tier-2 economics: 35,000 ÷ 32 ≈ 1,100 orders/day, 57% above the estimate.
- If AOV rises to ₹480: contribution = 96 − 44 = ₹52 → breakeven ≈ 670 orders/day, below the estimate.
- So what: tier-2 works only with bigger baskets, not just more orders.
reco: Expand selectively, not to all 30 cities at once.
1. Pilot in the 5 largest tier-2 cities with a modified model: fewer, larger stores, wider assortment (home, electronics, pharmacy) to lift AOV, plus a minimum order value or small delivery fee.
2. Kill or scale on clear month-6 criteria: ≥900 orders/day and AOV ≥ ₹450.
3. Consider asset-light partnerships with local kirana stores in smaller cities.
Risks: competitor subsidies, lower ad income in tier-2, rider availability.
tests: Unit economics, breakeven, finding the one lever that flips the answer.
traps: Copying metro assumptions; ignoring fixed costs; recommending "expand everywhere" on growth alone.
fingertips: AOV, contribution per order, breakeven = fixed costs ÷ contribution per unit.

## Two-wheeler maker: grow EV revenue from ₹1,500 crore to ₹5,000 crore
type: Growth strategy
firm: Candidate-led
lvl: 2
time: 30
prompt: A leading Indian two-wheeler maker sells about 1.4 lakh electric scooters a year (₹1,500 crore revenue). The board wants ₹5,000 crore of EV revenue in four years. Is it achievable, and how?
clarify: - Market: India electric two-wheelers ≈ 14 lakh units a year (~6.5% of two-wheeler retail); client share ~10%.
- Average selling price ≈ ₹1.07 lakh, expected to fall to ~₹1.0 lakh as battery costs decline.
structure: Revenue bridge = market growth + share gain + new products/segments + new markets + services. Use the Ansoff matrix to generate levers.
data: - Two-wheeler market grows ~3% a year; EV penetration expected to reach ~15% in four years.
- Client's dealer touchpoints: 600 (competitor leader: 1,200).
- Exports of electric scooters: pilot shipments only.
- Services (extended warranty, connected features): ~₹1,500 per vehicle a year across the installed base (~13 lakh vehicles by year 4).
analysis: - Market in 4 years ≈ 2.14 crore × 1.03⁴ ≈ 2.4 crore two-wheelers × 15% ≈ 36 lakh EVs.
- At 10% share and ₹1.0 lakh ASP → ₹3,600 crore (+₹2,100 crore from market growth alone).
- Share to 12.5% → 4.5 lakh units → ₹4,500 crore (+₹900 crore).
- Exports ~₹300 crore + services ~₹200 crore (₹1,500 × ~13 lakh installed base) → ~₹5,000 crore.
- So what: achievable only if the client gains ~2.5 points of share while the market grows; market growth alone gets to ~₹3,600 crore.
reco: Yes, with a clear growth bridge:
1. Penetration: double touchpoints to 1,200 in tier-2/3 towns; financing partnerships (EMIs, battery warranties) to cut ownership barriers.
2. Product: a sub-₹80,000 model and a cargo variant for delivery fleets.
3. Markets: exports to Southeast Asia and Latin America via the existing petrol-scooter network.
4. Services: connected features and extended warranties.
Risks: subsidy changes, price war, battery supply. Track share by state monthly.
tests: Building a quantified bridge; separating market growth from share gain.
traps: Assuming the market growth alone delivers the target; ignoring falling ASPs.
fingertips: Revenue = units × ASP. FY26: ~2.17 crore two-wheelers sold (wholesale); e-2W share ~6.5% of retail.

# Deals & Pricing

## PE fund: buy a 12-hospital chain for ₹6,000 crore?
type: Private equity / M&A
firm: Interviewer-led
lvl: 3
time: 30
prompt: A PE fund is considering buying a 12-hospital chain in western India for an enterprise value of ₹6,000 crore. It targets at least 20% IRR over five years. Should it invest?
clarify: - Funding: 50% debt (₹3,000 crore), 50% equity (₹3,000 crore).
- Exit planned in year 5 via sale or IPO.
structure: 1. Market: demand growth, payer mix, regulation.
2. Target: beds, occupancy, revenue per occupied bed, margins, doctor retention.
3. Value-creation plan: occupancy, pricing and case mix, cost.
4. Returns: entry multiple, exit value, MOIC and IRR, sensitivities.
5. Risks and conditions.
data: - 3,000 beds, 62% occupancy; average revenue per occupied bed-day (ARPOB) ₹35,000.
- Revenue ₹2,400 crore; EBITDA ₹480 crore (20%).
- Mature hospitals in the network run at 75% occupancy.
- Comparable deals: 13–16× EBITDA.
- Plan: occupancy to 72%, ARPOB +7%/yr (cardiac and oncology mix), margin to 23%; net debt falls to ₹2,000 crore by exit.
analysis: - Entry multiple = 6,000 ÷ 480 = 12.5×, below comparables.
- Year-5 ARPOB = 35,000 × 1.07⁵ ≈ ₹49,100.
- Revenue = 3,000 × 72% × 365 × ₹49,100 ≈ ₹3,870 crore; EBITDA at 23% ≈ ₹890 crore.
- Exit at a conservative 13× ≈ ₹11,570 crore EV − ₹2,000 crore debt = ₹9,570 crore equity.
- MOIC = 9,570 ÷ 3,000 ≈ 3.2× → IRR ≈ 26%.
- Downside 1: occupancy stays at 62% → EBITDA ≈ ₹770 crore → MOIC ≈ 2.7× (IRR ≈ 22%).
- Downside 2: occupancy stalls and the exit multiple falls to 10× → ₹7,700 crore − ₹2,000 crore → MOIC ≈ 1.9× (IRR ≈ 14%).
- Break-even exit multiple for 20% IRR in the base plan ≈ 10.6× (needs MOIC 1.2⁵ ≈ 2.5×).
reco: Invest, bidding up to ~₹6,500 crore, conditional on due diligence:
1. Doctor retention (key surgeons on long-term contracts).
2. Payer mix and exposure to government price caps.
3. Credible occupancy ramp plan by hospital.
Returns clear 20% in the base case and even if occupancy stalls; they fall below 20% only if the exit multiple drops under ~10.6×, so don't pay for multiple expansion.
tests: LBO logic (MOIC → IRR), value-creation levers, sensitivity analysis.
traps: Assuming multiple expansion as the main value driver; ignoring leverage in the returns.
fingertips: MOIC 2× in 5 years ≈ 15% IRR; 2.5× ≈ 20%; 3× ≈ 25%. Hospital KPIs: occupancy, ARPOB, ALOS (average length of stay).

## Pricing a GenAI copilot for small businesses
type: Pricing
firm: Candidate-led
lvl: 2
time: 25
prompt: A SaaS company has built an AI copilot that drafts GST-compliant invoices, chases late payments and reconciles bank entries for small businesses. How should it be priced?
clarify: - Target: ~20 lakh small businesses already using accounting software.
- Goal: grow paid users quickly with healthy gross margins (≥70%).
structure: Price between a floor and a ceiling:
- Floor: cost to serve (model tokens, infra, support).
- Reference: competitor prices for plain accounting software.
- Ceiling: customer value (time saved, faster collections).
Then choose the model: flat, tiered, usage-based or hybrid; packaging and trial.
data: - Value: saves ~6 hours/month of accountant time at ₹300/hour = ₹1,800; faster collections worth ~₹500/month → ~₹2,300/month.
- Competing software: ₹500–800/month.
- Cost to serve: ~₹120/user/month average; heavy users up to ₹600.
analysis: - Value ceiling ≈ ₹2,300/month; SMBs typically accept paying 30–40% of value → ₹700–900.
- Plan "Pro" at ₹899: gross margin at average cost = (899 − 120) ÷ 899 ≈ 87%; at heavy-user cost ₹600, margin falls to 33%, so usage caps are needed.
- Tiers: Basic ₹499 (50 invoices, no reconciliation), Pro ₹899 (300 invoices + reconciliation), Business ₹2,499 (unlimited, multiple users).
- At 5% adoption: 1 lakh users × ~₹899 × 12 ≈ ₹108 crore annual recurring revenue.
reco: Good–better–best tiers anchored on hours saved, with fair-use caps and paid top-ups for heavy usage. 14-day free trial; annual plans at two months free. Test prices in three cities before national launch; track conversion, churn and cost per user.
tests: Value-based pricing, cost-to-serve risk of AI usage, packaging.
traps: Cost-plus pricing for a value-heavy product; flat unlimited plans when the marginal cost of AI usage is real.
fingertips: Price elasticity; good-better-best; LTV/CAC; AI gross margins depend on usage.

# Operations & Cost

## Fulfilment centre misses dispatch cut-off on sale days
type: Operations
firm: Interviewer-led
lvl: 2
time: 25
prompt: An e-commerce fulfilment centre near Mumbai misses its same-day dispatch cut-off on 30% of days during sale events. Diagnose and fix it before the next sale in six weeks.
clarify: - Cut-off: all orders released by 8 am must be dispatched by 6 pm (10 hours).
- Normal days: 10,000 orders. Sale days: 20,000 orders.
structure: Process: receive → put-away → pick → pack → sort → dispatch.
- Find each step's capacity, compare with required throughput, identify the bottleneck.
- Then levers: add capacity, raise productivity, reduce or shift demand.
data: Capacity (orders/hour): pick 1,600 (120 pickers); pack 1,200 (40 stations × 30); sort 2,000; dispatch loading 1,800.
- ~30% of sale-day orders are single-unit orders of the top 50 SKUs.
analysis: - Required throughput on sale days = 20,000 ÷ 10 h = 2,000 orders/hour. Takt time = 36,000 s ÷ 20,000 ≈ 1.8 s per order.
- Bottleneck: packing at 1,200/hour → only 12,000 orders in 10 hours, an 8,000-order backlog. Picking (1,600) is also short.
- Normal days need only 1,000/hour, so the problem appears only at peak.
- Pre-packing the top-50 single-unit orders the day before removes ~6,000 orders from the line → remaining 14,000 ÷ 10 h = 1,400/hour → 47 pack stations needed (7 more).
- Batch picking (+25% productivity) lifts picking to 2,000/hour.
reco: 1. Pre-pack the top 50 SKUs before the sale (cuts pack load 30%).
2. Add 7 temporary pack stations with trained temps.
3. Switch to batch/zone picking for sale days.
4. Real-time dashboard of work-in-progress between pick and pack, to rebalance staff hourly.
5. Check the next bottleneck: dispatch loading (1,800/hour) now caps the line at 18,000 orders in 10 hours, so add one loading bay or book a later final carrier pickup for the last ~2,000 orders.
tests: Bottleneck logic, throughput maths, Little's Law intuition, quick-win orientation.
traps: Adding pickers, which doesn't help if packing is the constraint; ignoring the next bottleneck.
fingertips: Throughput = bottleneck rate. Takt time = available time ÷ demand. Little's Law: WIP = throughput × lead time.

## Life insurer: cut servicing cost 25% without hurting NPS
type: Cost reduction / CX
firm: Candidate-led
lvl: 2
time: 30
prompt: A life insurer's customer-servicing cost has grown 15% a year to ₹400 crore. The COO wants a 25% reduction (₹100 crore) within two years without hurting NPS.
clarify: - Scope: branches, contact centre, customer communications, back-office processing.
- Constraint: regulatory communications must still reach customers; some customers lack digital access.
structure: Cost = volume × unit cost, by channel.
- Demand levers: avoid the contact (proactive updates, fixing root causes).
- Channel levers: shift to cheaper self-service.
- Productivity levers: AI assist and automation.
- Communications: print → digital with consent.
data: - Branches ₹150 crore: ~30 lakh service requests a year at ~₹500 each; 60% are simple (address change, bank-detail update, premium certificates).
- Contact centre ₹110 crore: 1.1 crore calls at ₹100; 35% are "where is my request?" status calls.
- Communications ₹90 crore: ~4 crore physical letters at ~₹22.
- Back office ₹50 crore.
analysis: - Status calls: 38.5 lakh; proactive WhatsApp/SMS updates deflect 60% → ~23 lakh × ₹100 ≈ ₹23 crore.
- Branch simple requests: 18 lakh; move half to self-service (₹15 each) → 9 lakh × ₹485 ≈ ₹44 crore, but only if branch capacity is actually reduced or redeployed (semi-fixed cost).
- Communications: halve physical letters through consented digital delivery → ~2 crore × ₹22 ≈ ₹44 crore.
- GenAI agent assist and auto-summaries in the contact centre: −20% handle time on remaining ~₹87 crore ≈ ₹17 crore.
- Back-office automation (document AI, rules) at 20% ≈ ₹10 crore.
- Total ≈ ₹138 crore gross (~34%), enough buffer to deliver ₹100 crore net.
reco: Three waves over 24 months:
1. Quick wins (0–6 months): proactive status updates; consent-driven digital statements.
2. Channel shift (3–12 months): self-service for the top 10 request types with low-effort journeys (measure CES).
3. AI productivity (6–24 months): agent assist, auto-summaries, document AI.
Protect NPS: keep assisted channels for complex cases and seniors; track NPS and effort by journey. Investment ~₹35 crore; payback under a year.
tests: Volume × unit-cost thinking, fixed vs variable savings realisation, CX guardrails.
traps: Counting channel-shift savings that never materialise because branch staff stay; ignoring regulatory communication requirements.
fingertips: Cost-to-serve by channel; contact deflection; NPS vs CES; semi-fixed costs.

## Courier: cut cost per parcel by 15%
type: Operations / logistics
firm: Interviewer-led
lvl: 2
time: 25
prompt: A courier company delivering e-commerce parcels has a cost per parcel of ₹48 while its main competitor is near ₹40. Find at least 15% savings.
clarify: - Volume stable; service levels (delivery time) must not worsen.
structure: Cost per parcel = line-haul + hub sorting + last mile + returns (RTO).
- Last mile = rider cost per day ÷ successful deliveries per day, plus the cost of failed attempts.
data: - Line-haul ₹12 (truck load factor 70%); sorting ₹6 (manual); last mile ₹26; returns ₹4.
- Rider cost ₹1,100/day (incl. ₹250 fuel); 45 deliveries/day; first-attempt success 82%.
analysis: - Last mile: 1,100 ÷ 45 ≈ ₹24.4 + failed-attempt overhead ≈ ₹1.6 = ₹26.
- Route clustering raises drops to 55/day; EV two-wheelers cut fuel cost by ~₹150/day → (1,100 − 150) ÷ 55 ≈ ₹17.3.
- Time-slot booking and OTP pickup points lift first-attempt success to 90% → overhead ≈ ₹0.8 → last mile ≈ ₹18.1.
- Line-haul load factor 70% → 85% → ₹12 × 70/85 ≈ ₹10.
- Automated sorting → ₹4.5.
- New total ≈ 10 + 4.5 + 18.1 + 4 ≈ ₹36.6 (−24%).
reco: Prioritise last-mile density (route optimisation, delivery slots, pickup points), then EV conversion and line-haul consolidation, then sorting automation (capex, ~2-year payback). Pilot in 3 cities; track cost per parcel, first-attempt rate and on-time delivery weekly.
tests: Decomposing unit cost; density economics; sequencing by speed and capex.
traps: Cutting rider pay (hurts retention and service) instead of raising productivity.
fingertips: Cost per drop = cost per hour ÷ drops per hour; OTIF; hub-and-spoke vs point-to-point.

# AI & Transformation

## Health insurer: where should GenAI agents go in claims?
type: AI strategy
firm: Candidate-led
lvl: 2
time: 30
prompt: A health insurer processes 25 lakh claims a year. The CEO asks: should we deploy GenAI and agents in claims, where, and what is the business case?
clarify: - Objectives: lower handling cost, faster turnaround, less leakage, better customer experience.
- Constraints: regulatory expectations, fairness, data privacy (DPDP Act).
structure: 1. Map the claims journey: intimation → documents → pre-authorisation/adjudication → fraud checks → payment → communication.
2. List use cases per step; score value vs feasibility vs risk.
3. Business case for the top use cases; operating model and guardrails; roadmap.
data: - Handling cost ₹1,200 per claim (₹300 crore a year).
- Reimbursement turnaround: 6 days average.
- Claims paid ₹12,000 crore; estimated fraud, waste and abuse leakage ~8%.
- 40% of adjudicator time goes on reading documents and checking policy clauses.
analysis: - Quick wins: document intake and extraction (bills, discharge summaries); proactive status and missing-document messages.
- Strategic: adjudicator copilot that checks policy clauses with citations; fraud signals combining models with GenAI reading of notes.
- Avoid for now: fully autonomous claim denials (regulatory, fairness, reputational risk).
- Value: handling cost −25% ≈ ₹75 crore; leakage −1 percentage point of claims paid ≈ ₹120 crore; turnaround 6 → 3 days lifts retention.
- Cost: ~₹40 crore a year to build and run → net ≈ ₹155 crore a year.
reco: Yes, in three steps:
1. Pilot in 8–10 weeks: document AI plus adjudicator copilot, measured against a golden dataset of ~2,000 past claims (accuracy, turnaround, override rate).
2. Scale to all reimbursement claims with human approval for every denial and for high-value claims.
3. Add fraud signals and selective straight-through processing for low-value, clean claims.
Guardrails: grounding in policy documents with citations, PII controls, bias testing, audit trails, clear escalation.
tests: Use-case prioritisation, quantified business case, responsible-AI judgement.
traps: Leading with technology instead of the claims journey; automating denials.
fingertips: Value vs feasibility 2×2; human-in-the-loop; evals with a golden dataset; cost per claim.

## Core-banking programme: 9 months in, behind and over budget
type: Programme rescue / PM
firm: Interviewer-led
lvl: 2
time: 25
prompt: A bank's ₹200 crore core-banking upgrade is 9 months into an 18-month plan. The steering committee suspects trouble. Diagnose the situation and recommend actions.
clarify: - Budget at completion (BAC) ₹200 crore; plan was 50% complete at month 9.
- Vendor contract: time and materials.
structure: 1. Quantify status with earned value.
2. Find root causes: scope, estimates, resources, dependencies, governance.
3. Options: re-baseline, de-scope, phase, change the contract or vendor.
data: - Planned value (PV) = ₹100 crore; earned value (EV, 35% complete) = ₹70 crore; actual cost (AC) = ₹95 crore.
- 140 change requests approved (40 were planned for).
- Data migration estimated at 8% of effort, now tracking at 20%.
- 30% churn in the vendor's team; sign-offs take three weeks on average.
analysis: - CV = EV − AC = −₹25 crore; SV = EV − PV = −₹30 crore.
- CPI = 70 ÷ 95 ≈ 0.74; SPI = 70 ÷ 100 = 0.70.
- EAC (typical) = BAC ÷ CPI ≈ ₹271 crore; VAC ≈ −₹71 crore.
- TCPI = (200 − 70) ÷ (200 − 95) ≈ 1.24: the remaining work must be 24% more efficient than planned to stay in budget, which is unrealistic.
- Schedule: at SPI 0.70, roughly 18 ÷ 0.7 ≈ 26 months.
- So what: this is a scope and governance problem (change requests, slow decisions), compounded by underestimated data migration.
reco: 1. Re-baseline honestly: ~₹270–290 crore and ~24–26 months, or cut scope to hold the budget.
2. Scope triage with MoSCoW; defer "could-haves" to phase 2; a change control board with a business-case threshold.
3. Separate data-migration workstream with mock migrations every month.
4. Convert remaining modules to fixed-price milestones; key-person clauses for vendor staff.
5. Decision log and 48-hour sign-off rule; weekly EVM reporting.
6. Phase the go-live by product line to reduce cut-over risk.
tests: EVM fluency, root-cause thinking, realistic recovery options.
traps: Promising to "catch up" without changing scope or resources (TCPI 1.24 says no).
fingertips: CPI = EV ÷ AC; SPI = EV ÷ PV; EAC = BAC ÷ CPI; TCPI = (BAC − EV) ÷ (BAC − AC).

# Unconventional

## Reduce peak-hour traffic congestion in Pune
type: Public sector / unconventional
firm: Candidate-led
lvl: 1
time: 20
prompt: The city wants to cut average peak-hour travel time in Pune by 20% within three years. What would you recommend?
clarify: - Objective: travel time at peak hours, not total traffic volume.
- Budget: moderate; a mix of quick wins and structural projects is acceptable.
structure: Congestion = demand for road space at peak ÷ effective road capacity.
- Demand: number of trips, timing, mode (car, two-wheeler, bus, metro).
- Supply: lanes, junction throughput, signal timing, bottlenecks, parking on roads.
- Management: pricing, enforcement, information.
data: Assumptions for the case:
- ~60% of delay occurs at about 40 junctions.
- Buses carry ~12 lakh trips a day; frequency on key routes is 15–20 minutes.
- On-street parking takes one lane on ~30% of arterial roads.
- Metro stations lack feeder connectivity.
analysis: - 80/20: fixing the 40 worst junctions addresses most delay quickly (signal coordination, adaptive signals, junction redesign).
- Removing on-street parking from arterials adds effective capacity at low cost, but needs off-street alternatives and enforcement.
- Mode shift: bus priority lanes and higher frequency plus metro feeders cut car and two-wheeler trips at peak.
- Demand smoothing: staggered office hours and work-from-home days with large employers in IT parks.
reco: Phase 1 (0–12 months): adaptive signals at the 40 worst junctions, arterial no-parking enforcement with paid off-street parking, staggered hours with IT parks.
Phase 2 (1–3 years): bus priority corridors, frequency to under 8 minutes on top routes, metro feeders (e-buses, shared autos).
Measure: GPS-based travel-time index on 20 corridors, published monthly.
tests: Structuring a fuzzy problem, prioritisation, stakeholder awareness.
traps: Proposing only flyovers and road widening, which induce more traffic over time.
fingertips: 80/20 rule; induced demand; capacity vs demand framing.
