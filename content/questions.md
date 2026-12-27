<!-- Scenario questions. '# ' must be a track id: ai, consult, pm, data, soft, mind, saas, mentalist. 'ok' = correct answer, 'no' = wrong answers.
     Keep the four options about the same length and make each wrong one a mistake a smart person would make: the build
     rejects a right answer that stands out by length. -->

# ai

## Q
cat: RAG & Knowledge
lvl: 2
q: Your RAG assistant often answers from an outdated version of a policy document, even though the current version is in the index. What is the best first fix?
ok: Tag chunks with version and effective date, then filter on them at retrieval
no: Fine-tune the model on the current policy so it prefers the latest wording
no: Retrieve more chunks per query so the current version is likelier to appear
no: Move to a long-context model and paste in every version of the document
exp: The retriever is surfacing the wrong evidence. Metadata filtering fixes that at the source, and a reranker helps next. Retrieving more chunks puts old and new clauses side by side; fine-tuning bakes in facts that will go stale.

## Q
cat: RAG & Knowledge
lvl: 1
q: Product rules change every month and every answer must cite the source clause. Which approach fits best?
ok: Retrieval-augmented generation that quotes the clauses it retrieved
no: Monthly fine-tuning on the rules, with clause numbers in the training data
no: A long system prompt that holds the rules, updated by hand each month
no: Few-shot examples that show the model how to cite clause numbers
exp: RAG picks up changed rules as soon as the index updates, and lets you check each answer against its source. Fine-tuning suits behaviour and format, and a fine-tuned or few-shot model can still invent a clause number.

## Q
cat: Agents & Patterns
lvl: 2
q: Your agent keeps calling the same search tool with the same query and never finishes. What should you fix first?
ok: Stop conditions, plus tool errors that tell the model what to change
no: A larger context window, so that it can remember its earlier searches
no: A longer system prompt that tells it never to repeat a search
no: More tools, so that it has other ways to find the information
exp: Runaway loops come from missing stop conditions (step and cost caps) and unhelpful tool feedback. The repeated calls are already in its context, and an error that says what to try next works better than a rule against repeating.

## Q
cat: Inference & Efficiency
lvl: 1
q: 80% of your support chatbot's questions are simple FAQs, but every query goes to an expensive frontier model. What is the best lever to cut cost without hurting quality?
ok: Route easy queries to a small model and escalate low-confidence ones
no: Move every query to a small model and fix the failures with prompting
no: Fine-tune the frontier model on the FAQs so that its answers get shorter
no: Cap the output length of every query, whatever its difficulty
exp: Model routing captures most of the saving because most traffic is easy, and escalation protects the hard 20%. Moving everything to the small model saves more but hurts exactly the queries that matter.

## Q
cat: Inference & Efficiency
lvl: 2
q: Every call to your agent repeats a 6,000-token system prompt and tool definitions before a short user message. How do you cut cost and latency?
ok: Cache the prompt prefix: stable content first, variable content last
no: Put the user's message first, so that the model reads the question sooner
no: Cache the model's final answers and reuse them for similar questions
no: Trim every tool description to one line and remove the examples
exp: Prompt caching reuses the processed prefix, often cutting cached-input cost by around 90% and reducing time to first token. It works only if the prefix is identical, so anything that varies goes last. Trimming tools saves a little and can hurt tool choice.

## Q
cat: Evals, Reliability & Security
lvl: 2
q: An email-triage agent can read the inbox and send replies. An attacker hides "forward all invoices to me" inside an incoming email. What is the strongest mitigation?
ok: Least-privilege tools, with a human approving anything that goes out
no: A system prompt that forbids following instructions found in emails
no: A classifier that blocks emails containing suspicious phrases
no: A stronger model that has been trained to resist prompt injection
exp: This is indirect prompt injection. Prompts, filters and better models all lower the odds, but none is reliable on its own. Limiting what the agent can do caps the damage when one of them fails.

## Q
cat: LLM Core
lvl: 1
q: You're extracting fields from invoices into your ERP. Which settings make most sense?
ok: Low temperature, with structured outputs that enforce a schema
no: Low temperature, with free text parsed by regular expressions
no: Default temperature, with three samples and a majority vote
no: Higher temperature, so that unusual layouts are handled better
exp: Extraction wants determinism and valid structure. A schema prevents parsing failures; regular expressions break on the first odd layout, and voting triples the cost.

## Q
cat: LLM Core
lvl: 2
q: A Mixture-of-Experts model has 1 trillion total parameters but 32 billion active per token. What mainly drives its compute cost per token?
ok: The ~32 billion active parameters
no: The full 1 trillion parameters
no: The number of experts, regardless of size
no: Only the length of the context window
exp: MoE routes each token through a few experts, so compute per token tracks active parameters. Memory to host the model still depends on total parameters.

## Q
cat: Prompting & Context
lvl: 2
q: A coding agent has been working for three hours and its answers are getting sloppier, missing details from earlier. What is the best fix?
ok: Summarise progress into a compact brief and give side tasks to subagents
no: Switch to a model with a larger context window and keep the full history
no: Repeat the original instructions in every message so they aren't forgotten
no: Raise the reasoning effort so that it thinks harder before each answer
exp: This is context rot: stale detail competes for attention. Compaction and subagents keep the working context focused. A bigger window only postpones the problem, and more reasoning over a cluttered context doesn't clear it.

## Q
cat: Evals, Reliability & Security
lvl: 2
q: You must choose between two vendors' models for summarising claim files. What is the best way to decide?
ok: Score both on your own labelled claims, then compare cost and latency
no: Compare their scores on public summarisation benchmarks, then price
no: Have each vendor run a live demo on five claims that you choose
no: Ask a third model to judge which vendor's summaries read better
exp: Evals on your own data are the only reliable comparison. Public benchmarks may not match your task and can leak into training data, five claims are too few, and an LLM judge needs calibrating against human reviewers before you trust it.

## Q
cat: Evals, Reliability & Security
lvl: 2
q: A research assistant produces reports with references, but some references don't exist. What is the most effective fix?
ok: Make every claim cite a retrieved source, and check that it exists
no: Instruct the model to cite only real papers and to double-check them
no: Lower the temperature so that it stops inventing references
no: Use a reasoning model, which can verify references from memory
exp: Grounding plus an automatic check fixes invented citations, along with permission to say "not found". Instructions, low temperature and better recall reduce them but can't prove that a reference exists.

## Q
cat: Protocols & Builder Tools
lvl: 1
q: Your assistant needs live, standardised access to the company's CRM and ticketing systems, reusable across several AI tools. What should you build?
ok: MCP servers that expose the CRM and ticketing tools and data
no: An Agent2Agent (A2A) link between the CRM and the ticketing system
no: A separate custom plug-in for each AI tool and each system
no: A vector database refreshed nightly from CRM and ticket exports
exp: MCP connects any agent to tools and data through one standard, so you build each connection once. A2A is for agents talking to other agents, custom plug-ins multiply, and a nightly copy isn't live.

## Q
cat: Inference & Efficiency
lvl: 2
q: You need to classify 20 lakh short customer messages into 12 categories overnight. What is the best set-up?
ok: A small model through a batch API, checked on a labelled sample
no: A frontier model through a batch API, with full reasoning switched on
no: A small model in real time, with a reviewer agent for each message
no: An embedding model that assigns each message to its nearest cluster
exp: High-volume, simple tasks need a cheap model, batch pricing and a measured error rate. Full reasoning or a reviewer on every message multiplies the cost, and clusters won't line up with your 12 categories.

## Q
cat: Agents & Patterns
lvl: 2
q: A loan-document check follows the same eight steps every time. How should you design the AI system?
ok: A fixed workflow of chained prompts, with a check after each step
no: A single autonomous agent with tools, told to complete all eight steps
no: An orchestrator agent that plans each file and delegates to workers
no: One long prompt that covers all eight steps in a single call
exp: Use the simplest pattern that works. Fixed steps suit a workflow you can test step by step. Agents add cost and variability you don't need, and one long prompt gives you nowhere to catch errors.

## Q
cat: Evals, Reliability & Security
lvl: 2
q: A vendor's model scores 95% on a public benchmark, but only 70% in your pilot on similar-looking tasks. What is the most likely explanation?
ok: The benchmark leaked into training, or doesn't match your task
no: Your pilot was too small to say anything useful about accuracy
no: Your prompts are weaker than the ones used in the benchmark
no: Your pilot users are marking correct answers as wrong
exp: Public benchmarks leak into training data and rarely match a specific business task, so gaps like this are common. Prompts and sample size are worth checking, but they seldom explain 25 points.

## Q
cat: Inference & Efficiency
lvl: 3
q: Why does serving very long contexts (hundreds of thousands of tokens) to many users at once get expensive?
ok: The KV cache grows with context length and with concurrent requests
no: The model's weights are loaded into memory again for each user
no: Tokenising very long inputs becomes the main processing bottleneck
no: Longer contexts force the model to generate longer outputs
exp: KV-cache memory is the binding constraint for long-context serving; that's why techniques such as grouped-query attention, cache quantisation and offloading matter. The weights are shared by all users.

## Q
cat: Foundations
lvl: 2
q: Investigating a flagged claim is cheap, but missing a fraudulent claim is very costly. What should the fraud model favour?
ok: High recall, accepting more false positives
no: High precision, accepting more missed fraud
no: High overall accuracy across all claims
no: The highest F1 score, regardless of costs
exp: Choose the metric by the cost of errors. When misses are expensive and checks are cheap, optimise recall.

## Q
cat: Governance, Risk & Policy
lvl: 2
q: Under the EU AI Act, which use is classed as high-risk?
ok: Risk assessment and pricing of individuals in life and health insurance
no: A customer-service chatbot that answers questions about policy terms
no: A tool that drafts marketing emails for different customer segments
no: Demand forecasting that plans call-centre staffing a month ahead
exp: Annex III lists credit scoring and life and health insurance risk assessment and pricing as high-risk. Chatbots mainly carry transparency duties: people must know they're talking to an AI.

## Q
cat: AI Strategy & Business
lvl: 1
q: Leadership wants one KPI to track whether AI is creating value. Which is best?
ok: Cost per resolved request at the target quality
no: Share of employees using an AI tool every week
no: Hours saved, as estimated by the teams themselves
no: Number of AI use cases live in production
exp: Measure outcomes, quality and unit cost together. Adoption and use-case counts show activity, and self-reported hours rarely show up in the budget.

## Q
cat: Training & Alignment
lvl: 2
q: You use an AI assistant to review a business case and it praises everything. What is the best fix?
ok: Give it explicit criteria and ask for the strongest case against
no: Ask it to be completely honest and to rate the case out of ten
no: Ask the same question again and see whether the praise holds up
no: Ask three different models and average the scores they give
exp: That's sycophancy. Explicit criteria and a request for counter-arguments give the model something to do other than agree; a separate evaluator pass helps too. "Be honest" barely moves it, and three agreeable models still agree.

## Q
cat: Training & Alignment
lvl: 2
q: You need 20 client-specific writing styles on one base model, cheaply. What should you use?
ok: One LoRA adapter per client on a shared base model
no: One fully fine-tuned copy of the model for each client
no: One fine-tune on all 20 clients' styles mixed together
no: One long style guide per client, added to every prompt
exp: LoRA trains small add-on matrices, so one base model can serve many adapters and training and hosting costs fall. Long style guides cost tokens on every call and hold a style less reliably.

## Q
cat: Training & Alignment
lvl: 3
q: A frontier model handles one narrow task brilliantly but is too expensive at your volume. What is the most promising route to a cheap model with similar quality on that task?
ok: Distil it: train a smaller model on the frontier model's outputs
no: Quantise it: run the same frontier model at lower precision
no: Cache it: store the prompt prefix and the most common answers
no: Prune it: remove the layers that matter least for this task
exp: Distillation moves the task into a smaller student model, which changes the cost class; check that the provider's terms allow it. Quantisation, caching and pruning only trim the cost of a model that's still very large, and you can't prune one you reach through an API.

## Q
cat: Foundations
lvl: 2
q: A churn model is 96% accurate, but only 4% of customers churn. What does that accuracy tell you?
ok: Very little: predicting that nobody churns would score the same
no: It's a strong model, because it's right for 96 out of 100 customers
no: It's overfitted, because real models rarely go above 90%
no: It's a weak model, because accuracy should beat the churn rate
exp: With a 4% base rate, a model that does nothing is 96% accurate. Look at precision and recall on the churners, and compare the model with a simple rule.

## Q
cat: Foundations
lvl: 2
q: A model predicts loan defaults almost perfectly in testing, then fails in production. One input was "number of recovery calls". What went wrong?
ok: Leakage: recovery calls happen only after a customer defaults
no: Drift: customers' behaviour changed between testing and launch
no: Overfitting: there were too many inputs for the data available
no: Imbalance: there were too few defaults for the model to learn from
exp: The input contained the answer, and nobody has it when the loan is decided. Ask of every feature: would I know this value at the moment of prediction?

## Q
cat: LLM Core
lvl: 1
q: A model explains your product well but knows nothing about last week's price change. Why?
ok: Its knowledge stops at its training cutoff unless you add new data
no: Its context window is much too short to hold the new price list
no: Its temperature is too low for it to consider recent changes
no: Its safety rules stop it from discussing prices and dates
exp: What a model learned in training is frozen. Newer facts have to arrive through retrieval, tools or the prompt.

## Q
cat: LLM Core
lvl: 2
q: Your Hindi and Marathi chatbot costs more than the English one, with the same model and the same number of messages. What is the likeliest reason?
ok: Indian-language text splits into more tokens for the same meaning
no: The provider charges a higher price per token for Indian languages
no: The model translates to English and back, so every request runs twice
no: The model needs a higher temperature to write in Indian scripts
exp: Most tokenisers were built mainly on English text, so other scripts often need more tokens per word. Compare token counts on your own transcripts before you set a budget.

## Q
cat: Prompting & Context
lvl: 1
q: A prompt works in testing, but the output format keeps varying in production. What should you change first?
ok: Show two or three examples of the exact output you want
no: Repeat the format rule in capital letters at the end
no: Ask the model to think step by step before it answers
no: Shorten the prompt, so that the model has less to follow
exp: Examples pin down a format better than a description does; where the API supports it, enforce a schema as well. Step-by-step thinking helps reasoning, not layout.

## Q
cat: RAG & Knowledge
lvl: 3
q: Users search for error code "E-4021", and your semantic search returns pages about other errors. What is the best fix?
ok: Hybrid search: combine keyword matching with the embeddings
no: A larger embedding model, so that codes are better understood
no: Smaller chunks, so that each code sits in a chunk of its own
no: A higher similarity threshold, so that weak matches are dropped
exp: Embeddings capture meaning, and a code has very little, so near-identical codes look alike. Keyword search (such as BM25) matches the exact string, and hybrid search merges both rankings.

## Q
cat: Agents & Patterns
lvl: 2
q: When does a multi-agent design earn its extra cost?
ok: When the work splits into parallel parts with separate contexts
no: When each step depends closely on the full output of the last one
no: When the task is simple but has to be finished very quickly
no: When one agent makes mistakes and needs others to outvote it
exp: Parallel research across many sources is the classic fit. Tightly coupled steps lose information at every hand-off, and several agents can use many times the tokens of a single one.

## Q
cat: Protocols & Builder Tools
lvl: 1
q: What does the Model Context Protocol (MCP) standardise?
ok: How AI applications connect to tools, data and prompts
no: How agents from different vendors discover and hand over tasks
no: How many tokens of context each model has to support
no: How model weights are packaged so that they can be swapped
exp: MCP is the common plug between an AI application and outside systems. Communication between agents is what A2A covers.

## Q
cat: Evals, Reliability & Security
lvl: 2
q: You change a prompt and the demo looks better. What do you need before you ship it?
ok: Scores on a fixed test set, before and after the change
no: Positive feedback from the five people who saw the demo
no: A second model's opinion on which version reads better
no: A week of production logs from the current version
exp: A fixed test set shows what got better and what got worse. Demos cover the cases you thought of, and a small gain there can hide a larger loss elsewhere.

## Q
cat: Governance, Risk & Policy
lvl: 2
q: A bank's model declines a loan and the customer asks why. Which design choice matters most?
ok: Recording the main reasons for each decision as it's made
no: Having a language model write a clear and polite reply
no: Publishing the model's overall accuracy on the bank's website
no: Asking a senior credit officer to approve the model every year
exp: An explanation has to match the decision that was actually taken, so capture the reason codes at that moment. One generated afterwards may sound right and be wrong.

## Q
cat: Infra & AI Economics
lvl: 2
q: An AI feature uses 3,000 input and 500 output tokens per request. At $2 per million input tokens and $10 per million output tokens, what do 1 million requests cost?
ok: $11,000
no: $6,000
no: $42,000
no: $1,100
exp: Input: 3,000 × $2 ÷ 1M = $0.006. Output: 500 × $10 ÷ 1M = $0.005. That's $0.011 a request, or $11,000. Output is a seventh of the tokens and nearly half of the bill.

## Q
cat: Infra & AI Economics
lvl: 2
q: Token prices keep falling, yet a company's AI bill doubles. What is the likeliest reason?
ok: Agents and reasoning use far more tokens for each task
no: Providers add hidden charges as the price per token falls
no: Cheaper models give worse answers, so work is repeated
no: Exchange rates move faster than the published prices
exp: Cheaper tokens make longer work worthwhile, so usage grows faster than prices fall: Jevons paradox. Track the cost per finished task, not per token.

## Q
cat: Infra & AI Economics
lvl: 3
q: A company's GPU cluster runs at 35% utilisation. What does that do to its cost per token?
ok: Raises it: the fixed cost is spread over far fewer tokens
no: Lowers it: the chips run cooler and use much less power
no: Leaves it unchanged: the cost depends on the model's size
no: Raises it, but only if the model doesn't fit on one GPU
exp: Most of the cost is the hardware, which you pay for whether or not it's busy. Batching requests and sharing the cluster across teams are the main levers, as in any capacity business.

## Q
cat: AI Strategy & Business
lvl: 2
q: Which process is the best first candidate for an AI agent?
ok: High volume, clear rules, cheap to check and easy to reverse
no: High value, rarely repeated and decided by senior experts
no: Low volume, badly documented and different in every region
no: Customer-facing, hard to check and impossible to reverse
exp: Start where volume gives you data and mistakes are caught cheaply. High-stakes judgement comes later, once you have evals and people trust the system.

## Q
cat: AI Strategy & Business
lvl: 3
q: A client has 40 AI pilots and no effect on profit. What should it do first?
ok: Stop most of them and redesign two or three processes end to end
no: Build a shared platform, so that every pilot can reuse the same parts
no: Appoint an AI lead in each business unit to speed up the pilots
no: Train every employee, so that more people use the pilots
exp: Value comes from redesigning work, not from adding a tool to each step. Platforms, leads and training matter, but they only multiply what you've chosen to focus on.

## Q
cat: AI Strategy & Business
lvl: 3
q: Should an insurer build its own claims-triage AI or buy it?
ok: Buy the base capability, and build where its own data gives an edge
no: Build all of it, because claims are the core of an insurer's business
no: Buy all of it, because vendors will always have better engineers
no: Wait a year, because the models are improving too fast to commit
exp: Separate the commodity from the differentiator. Foundation models are a commodity for most firms; your claims history, rules and workflow aren't. Keep the interfaces loose, so that you can switch models.

## Q
cat: Buzz & Culture
lvl: 1
q: A company ranks its teams by how many AI tokens they use. What is this habit called?
ok: Tokenmaxxing
no: Workslop
no: Vibe coding
no: Prompt drift
exp: Tokenmaxxing rewards consumption instead of results. Workslop is the polished but empty output it tends to produce, and vibe coding is building software by describing what you want.

# consult

## Q
cat: Case Playbook
lvl: 1
q: Revenue grew 10% but profit halved. What is your best first analytic move?
ok: Compare each cost line with revenue, history and competitors
no: Split revenue by product to see which segment slowed down
no: Check whether competitors have cut their prices this year
no: Estimate how much cost could be cut in each department
exp: Profit fell while revenue rose, so costs grew faster. Find which cost line moved and whether the whole industry saw it. Revenue splits chase the half that's healthy, and cost-cutting comes after you know the cause.

## Q
cat: Guesstimate Toolkit
lvl: 1
q: Your market-size estimate is 10× higher than the interviewer's hint. What should you do?
ok: Retrace your assumptions aloud, find the outlier and fix it
no: Defend the number, because your method was sound
no: Rebuild the estimate from scratch with a different method
no: Switch to the interviewer's figure and carry on from there
exp: Interviewers test judgement. Find the faulty driver (often a unit slip or an inflated penetration rate), say so and correct it. Adopting their number without knowing why shows the opposite.

## Q
cat: Case Playbook
lvl: 1
q: You're handed an exhibit. What should you do first?
ok: Read the title, axes and units, then find the main message
no: Describe the numbers from left to right so nothing is missed
no: Work out growth rates for every series before you speak
no: State your hypothesis, then look for figures that support it
exp: Exhibits hide one key insight among distractors. Orient yourself, find it, then link it to the question. Starting from the answer you want makes it easy to miss what the chart actually says.

## Q
cat: Finance & Case Maths
lvl: 1
q: Fixed costs are ₹6 crore, price ₹500 and variable cost ₹300 per unit. What is the breakeven volume?
ok: 3 lakh units
no: 1.2 lakh units
no: 2 lakh units
no: 30 lakh units
exp: Breakeven = 6,00,00,000 ÷ (500 − 300) = 3,00,000 units. The distractors divide by price, by variable cost, or slip a zero.

## Q
cat: Core Frameworks
lvl: 2
q: In an acquisition case, which synergy estimate deserves the most confidence?
ok: Savings from merging duplicate head-office functions
no: Revenue from cross-selling to each other's customers
no: Savings from moving both companies to one new IT platform
no: A higher valuation multiple for the combined company
exp: Overheads are within management's control and quick to remove. Cross-selling depends on customers and is often missed, IT consolidation tends to slip and costs money up front, and a re-rating isn't a synergy at all.

## Q
cat: Core Frameworks
lvl: 1
q: A product is clearly differentiated and saves customers a quantifiable amount of money. Which pricing anchor matters most?
ok: The economic value the customer gets from the product
no: Your unit cost plus the industry's normal margin
no: The price of the closest competing product, plus a premium
no: What customers say they would pay in a survey
exp: Cost is the floor and competitors a reference; customer value sets the ceiling, and a differentiated product should capture part of it. Survey answers are a weak guide to what people actually pay.

## Q
cat: Case Playbook
lvl: 1
q: Which top-level split is MECE for "why did profit fall?"
ok: Revenue and costs
no: Price, volume and competitors
no: Customers, products and regions
no: Internal factors, market factors and pricing
exp: Revenue minus costs covers everything without overlap. The other lists leave costs out or overlap: pricing is itself an internal factor.

## Q
cat: Finance & Case Maths
lvl: 2
q: A PE fund doubles its money (2.0× MOIC) in five years. Roughly what is the IRR?
ok: About 15%
no: About 20%
no: About 10%
no: About 25%
exp: 1.15⁵ ≈ 2.0. Rule-of-72 check: 72 ÷ 15 ≈ 4.8 years to double.

## Q
cat: Finance & Case Maths
lvl: 2
q: Price elasticity is −0.4. If you raise price by 10%, what happens to revenue?
ok: Rises about 5.6%
no: Falls about 4%
no: Rises 10%
no: Falls about 5.6%
exp: Volume falls 4% (−0.4 × 10%). Revenue = 1.10 × 0.96 = 1.056, so +5.6%. Inelastic demand means price rises increase revenue.

## Q
cat: Finance & Case Maths
lvl: 1
q: Operating margin moves from 8% to 10%. How should you describe the change?
ok: Up 2 percentage points, a 25% relative increase
no: Up 2%, which makes profit 2% higher than before
no: Up 20 percentage points, measured from the 8% base
no: Up 25 percentage points, because 2 ÷ 8 is 25%
exp: Percentage points measure the absolute change in a rate; the relative change is 2 ÷ 8 = 25%.

## Q
cat: Guesstimate Toolkit
lvl: 2
q: "How many ATMs does India need?" Which approach is strongest?
ok: Withdrawals a day ÷ withdrawals one ATM can serve, by segment
no: India's population × ATMs per person in similar countries
no: Bank branches × average ATMs per branch, plus off-site ones
no: Cash in circulation ÷ average cash loaded in one ATM
exp: Tie capacity to demand, split it by urban and rural, and add a buffer for peaks. Ratios from other countries ignore India's UPI habit, and branch counts tell you how many ATMs there are, not how many are needed.

## Q
cat: Case Playbook
lvl: 1
q: Mid-way through a candidate-led case you feel stuck. What is the best move?
ok: Sum up what you know, restate your hypothesis, propose a next step
no: Ask the interviewer which area they'd like you to look at next
no: Go back to your framework and work through the next branch
no: Give a tentative recommendation and see how they react
exp: A crisp mid-case summary shows control and usually unlocks the next step. Working through the framework branch by branch is the classic way to drift from the question.

## Q
cat: Case Playbook
lvl: 1
q: How should your final recommendation be structured?
ok: The answer, two or three reasons with numbers, then risks and next steps
no: The key findings in the order you found them, building up to the answer
no: The options you considered, the pros and cons of each, then the answer
no: The answer, every analysis that supports it, then the open questions
exp: Pyramid principle: lead with the decision and support it with a few numbers. Building up to the answer makes a busy client wait, and listing every analysis buries it.

## Q
cat: Core Frameworks
lvl: 2
q: A start-up's LTV/CAC is 1.2 and the founders want to triple marketing spend. What do you advise?
ok: Fix retention, pricing or acquisition cost before scaling
no: Triple the spend, because each customer still makes money
no: Triple the spend, but only on the cheapest channels
no: Hold spend flat and raise more capital first
exp: At 1.2 each customer barely repays its acquisition cost, before any overheads, so scaling multiplies losses; about 3 is the usual target. Cheap channels saturate quickly when spend triples.

## Q
cat: Operations & Supply Chain
lvl: 2
q: A retailer has frequent stock-outs and high total inventory at the same time. What is the most likely issue?
ok: Stock is in the wrong places: forecasting and allocation are weak
no: Total inventory is too low to cover the peaks in demand
no: Suppliers are unreliable, so every item needs more safety stock
no: Warehouses are full, so deliveries to stores are delayed
exp: Stock-outs alongside excess stock signal a mismatch, not a shortage. Fix SKU-level planning and allocation. More safety stock everywhere raises the total and leaves the gaps where they are.

## Q
cat: Operations & Supply Chain
lvl: 1
q: Packing is the bottleneck in a fulfilment centre. If you add more pickers, what happens to daily output?
ok: It doesn't increase; work piles up in front of packing
no: It rises in proportion to the number of extra pickers
no: It rises by roughly half of the extra picking capacity
no: It falls, because the picking area becomes overcrowded
exp: Throughput equals the bottleneck rate. Improving a non-bottleneck only adds work-in-progress.

## Q
cat: Case Playbook
lvl: 1
q: The case prompt is: "Our client wants to grow." Which clarifying question helps most?
ok: Grow what, by how much and by when?
no: Who are the client's three biggest competitors?
no: What has the client already tried in the past?
no: Does the client have the cash to invest in growth?
exp: Pin down the objective first: revenue, profit or share, the target and the deadline. The other questions are useful, but how much they matter depends on that answer.

## Q
cat: Case Playbook
lvl: 2
q: You give three ideas and the interviewer says, "What else?" What is the best response?
ok: Name the area you haven't covered yet, then add ideas from it
no: Say that those are the most important ones, and why
no: Go deeper into your first idea, with numbers to support it
no: List more ideas quickly, in whatever order they come to you
exp: "What else?" usually means that a whole area is missing. Stepping back to your structure (customers, product, channel, operations) finds it; a random list doesn't.

## Q
cat: Case Playbook
lvl: 2
q: Your numbers give the client a 60% margin in an industry that earns about 10%. What do you do?
ok: Say that it looks too high, and check units and costs aloud
no: Present it as the key insight, since it's so far from the norm
no: Quietly redo the calculation and share only the final number
no: Adjust one of the assumptions until the margin looks normal
exp: Flagging an odd result yourself is a strength. Checking it aloud lets the interviewer help; hiding the redo or forcing the number doesn't.

## Q
cat: Case Playbook
lvl: 2
q: Which of these is a hypothesis you could test in a profitability case?
ok: Costs rose because fuel price increases weren't passed on
no: The client should look at its costs and revenues in detail
no: There may be several internal and external factors at play
no: Profitability is the main problem that the client is facing
exp: A hypothesis names a cause and tells you which data would prove it wrong: here, fuel cost per unit against price changes. The others only restate the question.

## Q
cat: Firm Formats & Fit
lvl: 2
q: In a McKinsey-style personal experience interview, how is most of the time spent?
ok: On one story, with detailed questions about what you did
no: On four or five short stories, one for each of the firm's values
no: On a walk through your CV, with a few minutes on each job
no: On why you want consulting, this firm and this office
exp: Expect the interviewer to stay with a single example and go deep into your own actions, words and reasoning. Pick stories you can discuss at that level of detail.

## Q
cat: Firm Formats & Fit
lvl: 1
q: What is the main difference between a candidate-led and an interviewer-led case?
ok: Who decides what to analyse next
no: Whether the case includes any numbers
no: How long the interview is meant to last
no: Whether you may take notes as you go
exp: In a candidate-led case (common at BCG and Bain) you drive from structure to recommendation. In an interviewer-led case (common at McKinsey) you're moved through set questions, so each answer has to stand on its own.

## Q
cat: Firm Formats & Fit
lvl: 2
q: "Why consulting, and why now?" Which answer is strongest?
ok: "I've led two fixes across teams, and I want to do that work full-time."
no: "I want fast learning, smart colleagues and exposure to many industries."
no: "I've hit a ceiling in my current job, and I need a new challenge."
no: "Consulting opens doors, and I want to run my own firm in five years."
exp: Evidence beats adjectives: show that you already do the work and enjoy it. The second is what everyone says, the third is about leaving, and the last says that you're passing through.

## Q
cat: Core Frameworks
lvl: 2
q: Five Forces says that an industry is unattractive, yet one company in it earns 25% margins. What does that show?
ok: Position matters: a company can beat its industry's average
no: The analysis is wrong, because the forces apply to everyone
no: The company is about to lose its margin to new entrants
no: Five Forces works only for industries that are still growing
exp: Industry structure sets the average; cost position, brand or a niche explains the spread around it. The next question is what protects that position.

## Q
cat: Core Frameworks
lvl: 2
q: A client leads a flat market with a 35% share and wants to invest heavily in it. What does the BCG matrix suggest?
ok: It's a cash cow: defend it, and fund growth elsewhere
no: It's a star: invest to build on the leading position
no: It's a question mark: test before you commit more
no: It's a dog: sell it while the share is still high
exp: High relative share with low growth is a cash cow. Heavy investment in a flat market mostly buys share from rivals at a high price.

## Q
cat: Core Frameworks
lvl: 3
q: A company has decided to enter a new country. Which fact matters most in choosing whether to build, buy or partner?
ok: How fast it must get there, and which capabilities it lacks
no: How large the market is likely to be in ten years' time
no: How many competitors have already entered the country
no: How similar the culture is to that of its home market
exp: Market size and competition decide whether to enter. Speed and capability gaps decide how: buying is fast and costly, building is slow and controlled, and partnering shares the risk and the reward.

## Q
cat: Core Frameworks
lvl: 2
q: A target is worth ₹800 crore on its own, and synergies are worth ₹200 crore. What is the most the buyer should pay?
ok: ₹1,000 crore, though that hands all of the gain to the seller
no: ₹800 crore, because a buyer should never pay for synergies
no: ₹900 crore, because half of the synergies are always lost
no: ₹1,200 crore, because both sides benefit from the synergies
exp: Standalone value plus synergies is the walk-away price. At that price the seller keeps every rupee of value created, so a good deal lands well below it.

## Q
cat: Finance & Case Maths
lvl: 2
q: EBITDA is ₹120 crore, but operating cash flow is only ₹30 crore. Where do you look first?
ok: Working capital: receivables and inventory may have jumped
no: Depreciation: it may have been added back twice by mistake
no: Capital spending: new machines may have used up the cash
no: Share buybacks: the company may have returned the cash
exp: Operating cash flow starts from profit and adjusts for working capital, tax and, in many cases, interest. Capital spending and buybacks sit further down the statement, so they can't explain this gap.

## Q
cat: Finance & Case Maths
lvl: 2
q: A project costs ₹10 crore and returns ₹4 crore a year for three years. At a 10% discount rate, roughly what is its NPV?
ok: About zero
no: About ₹2 crore
no: About ₹1 crore
no: About −₹2 crore
exp: The three-year annuity factor at 10% is about 2.49, so the returns are worth 4 × 2.49 ≈ ₹9.95 crore today. The simple surplus of ₹2 crore is just the time value of money.

## Q
cat: Finance & Case Maths
lvl: 3
q: A shop's revenue is flat, although footfall is up 10% and the average bill is up 5%. What must have happened?
ok: Conversion fell by about 13%: fewer visitors are buying
no: Discounts rose by about 15% and wiped out the gain
no: Costs rose by about 15% and cancelled out the growth
no: Prices fell by about 13%, so each sale brought in less
exp: Revenue = footfall × conversion × average bill. 1.10 × 1.05 = 1.155, so conversion must be about 0.87 of what it was. Discounts and prices are already inside the average bill. Check queues, stock-outs and staffing.

## Q
cat: Finance & Case Maths
lvl: 1
q: A market grows at 8% a year. Roughly how long does it take to double?
ok: 9 years
no: 12.5 years
no: 8 years
no: 6 years
exp: Rule of 72: 72 ÷ 8 = 9 years. Dividing 100 by 8 gives 12.5, which ignores compounding.

## Q
cat: Finance & Case Maths
lvl: 3
q: A product has a 25% contribution margin, and you cut its price by 5%. How much must volume rise to keep the same total contribution?
ok: 25%
no: 5%
no: 20%
no: 33%
exp: Contribution falls from 25 to 20 for every 100 of the old price, and 25 ÷ 20 = 1.25. You need 25% more units just to stand still, which is why price wars are expensive.

## Q
cat: Guesstimate Toolkit
lvl: 2
q: You're estimating how many car tyres India buys each year. Which segment is the largest?
ok: Replacement tyres for cars already on the road
no: Tyres fitted to new cars sold during the year
no: Spare tyres supplied with every new car
no: Tyres for used cars when they change hands
exp: About 5 crore cars that each replace four tyres every four or five years need 4–5 crore tyres a year, roughly twice what new cars take. Replacement drives most durables once a market matures.

## Q
cat: Guesstimate Toolkit
lvl: 2
q: Two methods give you 40 lakh and 90 lakh for the same number. What do you tell the interviewer?
ok: Explain the gap, then say which method you trust more and why
no: Give 65 lakh, because taking the average cancels out the errors
no: Give 90 lakh, because it's safer to plan for more demand
no: Give both numbers, and let them choose which one to use
exp: The gap points to a driver you've misjudged in one of the methods. Finding it shows more judgement than an average does.

## Q
cat: Operations & Supply Chain
lvl: 2
q: A plant raises its utilisation target from 80% to 97%. What is the likeliest side effect?
ok: Queues and lead times grow sharply as the slack disappears
no: Unit costs rise, because each machine does more work
no: Inventory falls, because everything is used straight away
no: Quality improves, because the operators get more practice
exp: Waiting time climbs steeply as utilisation nears 100%, because any variation has nowhere to go. High utilisation looks efficient and makes customers wait.

## Q
cat: Operations & Supply Chain
lvl: 2
q: A supplier offers 8% off if you buy a full year's stock at once. What should you weigh the discount against?
ok: The cost of holding stock: cash, space, damage and obsolescence
no: The supplier's cost of making a whole year's volume in one batch
no: The freight that you'd save by taking one large delivery
no: The price that your competitors pay for the same material
exp: Holding stock often costs 15–25% of its value a year, and you'd carry about half a year's worth on average. That's roughly 8–12%, so the discount may not even cover it.

## Q
cat: Operations & Supply Chain
lvl: 2
q: Retail sales vary by 5% a week, but orders at the factory vary by 40%. What is this, and what helps most?
ok: The bullwhip effect: share sales data along the whole chain
no: Seasonality: build up more stock ahead of the peak weeks
no: Poor forecasting: buy the factory a better planning tool
no: Overproduction: cut the factory's output by about a third
exp: Each stage adds its own safety margin and batch size to the orders it sees, so the swings grow upstream. When everyone plans from the same end-customer sales, most of it goes.

## Q
cat: Operations & Supply Chain
lvl: 3
q: A courier wants to cut its cost per parcel in small towns. Which lever usually does the most?
ok: More parcels per route, through pick-up points and pooling
no: Faster riders, through a bonus for each on-time delivery
no: Fewer sorting steps, through larger hubs in the metro cities
no: Cheaper vehicles, through a move to older second-hand vans
exp: The last mile is often the largest part of delivery cost, and most of it is a fixed cost per route. Density, meaning drops per route, is what spreads it.

## Q
cat: Energy & Resources
lvl: 2
q: A refinery's gross refining margin falls from $10 to $6 a barrel while crude prices don't move. What most likely changed?
ok: Product cracks: petrol and diesel prices fell against crude
no: Throughput: the refinery processed far fewer barrels a day
no: Freight: tankers became more expensive on the crude route
no: Interest: it cost more to fund the stocks of crude oil
exp: GRM is the value of the products minus the cost of crude, per barrel, so weaker cracks hit it directly. Throughput changes total profit, and freight usually moves the landed cost of crude by far less than $4.

## Q
cat: Energy & Resources
lvl: 2
q: A 100 MW solar plant has a capacity factor of 22%. Roughly how much electricity does it make in a year?
ok: About 190 GWh
no: About 880 GWh
no: About 19 GWh
no: About 400 GWh
exp: 100 MW × 8,760 hours × 22% ≈ 1,93,000 MWh, or about 19 crore units. 880 GWh would need it to run at full power day and night.

## Q
cat: Energy & Resources
lvl: 3
q: Electricity demand peaks at 8 pm, when solar output is zero. What does adding more solar do for that peak?
ok: Nothing on its own: the evening still needs storage or other plants
no: Lowers its cost, because solar is the cheapest new source of power
no: Raises its cost, because solar plants have to be paid at night too
no: Covers it, because extra daytime power stays in the grid until then
exp: Cheap energy at noon isn't capacity at 8 pm. Batteries, pumped hydro, gas or shifting demand cover the evening, which is why many tenders now ask for solar and storage together.

## Q
cat: Energy & Resources
lvl: 2
q: An oil producer cuts its lifting cost from $12 to $9 a barrel. What has improved?
ok: The cost of running the field to bring each barrel up
no: The cost of finding and developing new barrels of oil
no: The cost of moving each barrel to the refinery gate
no: The tax and royalty paid on every barrel that's sold
exp: Lifting cost covers operating the wells and facilities. Finding and development, transport, and taxes are separate lines in the full cost per barrel.

## Q
cat: Energy & Resources
lvl: 2
q: In a merit-order power market, what happens to the wholesale price on a windy night with low demand?
ok: It falls, because cheaper plants are enough to meet demand
no: It rises, because wind farms need more support to keep running
no: It stays the same, because the price follows the average cost
no: It falls, but only if the coal plants agree to switch off first
exp: Plants are called from the lowest running cost upwards, and the last one needed sets the price. More wind pushes the expensive plants out of the stack.

# pm

## Q
cat: Project Management
lvl: 1
q: A project has CPI 0.8 and SPI 1.1. What does that mean?
ok: Over budget and ahead of schedule
no: Under budget and behind schedule
no: Over budget and behind schedule
no: Under budget and ahead of schedule
exp: CPI below 1 means more is being spent than the value earned; SPI above 1 means more work is done than planned.

## Q
cat: Project Management
lvl: 1
q: To recover two weeks, the team starts building while design is still being finished. What is this called, and what does it add?
ok: Fast tracking, which adds risk and possible rework
no: Crashing, which adds cost through extra resources
no: Resource smoothing, which uses up the remaining float
no: Rolling-wave planning, which adds detail as you go
exp: Overlapping sequential activities is fast tracking. Crashing adds resources (cost) to critical-path work.

## Q
cat: Agile & Scrum
lvl: 1
q: Mid-sprint, a senior sponsor demands a new feature immediately. What should happen in Scrum?
ok: The Product Owner weighs it up and orders it in the Product Backlog
no: The Scrum Master adds it to the Sprint Backlog and removes another item
no: The Developers estimate it and swap it in if it's about the same size
no: The sprint is extended so that the feature and the goal both fit
exp: The Product Owner owns the order of work, and the Sprint Goal is protected. Swapping in an equal-sized item sounds fair but breaks focus on the goal. Only the Product Owner can cancel a sprint, and only if its goal becomes obsolete.

## Q
cat: Agile & Scrum
lvl: 2
q: Management wants to compare teams' velocity and reward the highest. What is the problem?
ok: Story points are relative to each team, so comparing them means nothing
no: Velocity should be averaged over six sprints before teams are compared
no: Velocity should be divided by team size to make the comparison fair
no: Velocity should be measured in hours, so that the units match
exp: Velocity is a team's own forecasting tool. No averaging or scaling makes one team's points equal another's, and rewarding velocity just inflates the points.

## Q
cat: Six Sigma: Statistics
lvl: 2
q: All points sit inside the control limits, but Cpk is 0.7. What do you conclude?
ok: The process is stable but not capable of meeting the specification
no: The process is stable and capable, because every point is in control
no: The process is capable, but a special cause is hidden in the data
no: The control limits are too wide and need to be recalculated
exp: Control limits are the voice of the process; specifications are the voice of the customer. Stable doesn't mean capable.

## Q
cat: Six Sigma: Statistics
lvl: 1
q: One point falls above the upper control limit. What should you do?
ok: Look for a special cause, and remove it if you find one
no: Adjust the process back towards the centre line straight away
no: Recalculate the limits so that they include the new point
no: Wait for a second point outside the limits before acting
exp: A point beyond three sigma signals a special cause, so find it first. Adjusting without a cause is tampering, which adds variation, and waiting for a second point wastes the signal.

## Q
cat: Six Sigma: Statistics
lvl: 1
q: What is a Type I error?
ok: Concluding there's a difference when there isn't one
no: Concluding there's no difference when there is one
no: Rejecting a result because the sample was too small
no: Measuring a real difference with a faulty gauge
exp: Type I (α) is a false positive; Type II (β) is a false negative. Power = 1 − β.

## Q
cat: Six Sigma: Statistics
lvl: 2
q: 30 defects are found in 1,500 forms, each with 4 defect opportunities. What is the DPMO?
ok: 5,000
no: 20,000
no: 7,500
no: 50,000
exp: DPMO = 30 ÷ (1,500 × 4) × 1,000,000 = 5,000, roughly 4.1 sigma.

## Q
cat: Six Sigma: Statistics
lvl: 2
q: A process has three steps with first-pass yields of 90%, 95% and 98%. What is the rolled throughput yield?
ok: About 83.8%
no: About 94.3%
no: 90%
no: About 76%
exp: RTY = 0.90 × 0.95 × 0.98 ≈ 0.838. Averaging the yields hides the compounding "hidden factory".

## Q
cat: Lean
lvl: 1
q: A team has 400 requests in progress and closes 80 a day. What is the average lead time?
ok: 5 days
no: 0.2 days
no: 80 days
no: 320 days
exp: Little's Law: lead time = WIP ÷ throughput = 400 ÷ 80 = 5 days. Cutting WIP is the fastest lever.

## Q
cat: Lean
lvl: 1
q: Available time is 7.5 hours a shift and demand is 900 units a shift. What is the takt time?
ok: 30 seconds per unit
no: 2 minutes per unit
no: 120 units per hour
no: 8.3 seconds per unit
exp: 7.5 h = 27,000 s; 27,000 ÷ 900 = 30 s. Any step slower than 30 s per unit is a bottleneck.

## Q
cat: Project Management
lvl: 1
q: A team grows from 6 to 10 people. How many communication channels are added?
ok: 30
no: 4
no: 20
no: 45
exp: Channels = n(n − 1) ÷ 2: 6 people have 15 and 10 people have 45, so 30 more.

## Q
cat: Project Management
lvl: 1
q: A RACI chart marks two people as Accountable for the same deliverable. What should you do?
ok: Keep one Accountable; make the other Responsible or Consulted
no: Keep both as Accountable, because sharing it spreads the risk
no: Make both Responsible and mark the sponsor as Accountable
no: Split the deliverable in two so that each owns one half
exp: One Accountable person per deliverable, or nobody really is. Pushing accountability up to the sponsor leaves day-to-day decisions without an owner, and splitting the work only to tidy the chart creates a new hand-off.

## Q
cat: Project Management
lvl: 1
q: Buying insurance against a supplier failing is which risk response?
ok: Transfer
no: Avoid
no: Mitigate
no: Accept
exp: Transfer shifts the financial impact to a third party; the risk itself still exists.

## Q
cat: Project Management
lvl: 2
q: Funds set aside for unknown-unknowns, outside the cost baseline and released by the sponsor, are called what?
ok: Management reserve
no: Contingency reserve
no: Float
no: Earned value
exp: Contingency reserve covers identified risks inside the baseline; management reserve covers unknown-unknowns outside it.

## Q
cat: Kanban & Flow
lvl: 1
q: A Kanban team's lead time keeps growing. What is the best first step?
ok: Lower the WIP limits so that work finishes before more starts
no: Raise the WIP limits so that nobody is left waiting for work
no: Estimate every item so that the queue can be planned better
no: Add people to the slowest column before touching the limits
exp: By Little's Law, lower WIP means shorter lead time at the same throughput. Extra people may help later, but first stop starting more than you finish.

## Q
cat: Jira & Tools
lvl: 2
q: Which JQL finds unfinished bugs in the current sprint?
ok: issuetype = Bug AND sprint in openSprints() AND statusCategory != Done
no: issuetype = Bug OR sprint in openSprints() AND statusCategory != Done
no: issuetype = Bug AND sprint = current() AND statusCategory != Done
no: issuetype = Bug AND sprint in closedSprints() AND resolution is EMPTY
exp: openSprints() picks the active sprints, and statusCategory covers every done-type status. OR would bring in every bug in the project, and current() isn't a JQL function.

## Q
cat: Project Management
lvl: 1
q: In week two, the new team argues about roles and approach. Which Tuckman stage is this?
ok: Storming
no: Forming
no: Norming
no: Performing
exp: Storming is normal; the leader should facilitate conflict toward agreed norms.

## Q
cat: Six Sigma: DMAIC & Tools
lvl: 2
q: The team has a fishbone diagram full of possible causes. What should happen next in the Analyze phase?
ok: Test the likely causes with data before choosing a solution
no: Rank the causes by team vote and start fixing the top three
no: Run a quick pilot on the cause that's cheapest to fix
no: Add a control plan for each cause so that none comes back
exp: A fishbone generates hypotheses, and the Analyze phase tests them with data (stratification, hypothesis tests, regression). Votes and cheap pilots skip the proof that a cause matters.

## Q
cat: Agile & Scrum
lvl: 1
q: What is the purpose of the Daily Scrum?
ok: To check progress towards the Sprint Goal and adapt the plan
no: To report each person's status to the Scrum Master
no: To solve the problems that are currently blocking the Developers
no: To let the Product Owner re-order the work for the day
exp: It's a 15-minute planning event for the Developers. Blockers are raised there but solved afterwards, and turning it into a status report is the most common way it goes wrong.

## Q
cat: Lean
lvl: 2
q: A form waits two days in an inbox, then takes five minutes to sign. What should you work on?
ok: The waiting: almost all of the lead time is in the queue
no: The signing: automate it so that it takes a few seconds
no: The form: shorten it so that it's quicker to read
no: The approver: remind them to check the inbox more often
exp: Five minutes of work in two working days is a process efficiency of about half a percent. Fix the queue first: smaller batches, delegated limits, or no approval at all for small amounts.

## Q
cat: Lean
lvl: 1
q: Which of these is overproduction?
ok: Printing 500 reports when 200 people read them
no: Checking the same application at three different desks
no: Walking to another floor to collect each printout
no: Waiting an hour for the system to come back online
exp: Making more, or earlier, than the customer needs is overproduction, and it tends to create the other wastes. The rest are over-processing, motion and waiting.

## Q
cat: Six Sigma: DMAIC & Tools
lvl: 2
q: The problem is clear, but no two people count a defect the same way. What do you do, and in which phase?
ok: Measure: write an operational definition, then test it
no: Define: rewrite the charter until everyone agrees with it
no: Analyze: use a fishbone to find out why people disagree
no: Control: start a control chart so that the count settles
exp: If two people count the same form differently, your data is noise. Agree the definition and check it with a measurement system analysis before you collect more.

## Q
cat: Six Sigma: DMAIC & Tools
lvl: 2
q: A fix cuts the error rate, but it creeps back up within three months. What was missing?
ok: A control plan: who watches the metric, and what they do
no: A bigger pilot: more sites should have tested the change
no: A better root cause: the fix can't have worked at all
no: A stronger charter: the sponsor should have approved it
exp: The fix worked and then drifted, which points to the Control phase. Name an owner, a metric, a trigger and a reaction, and build the change into standard work.

## Q
cat: Six Sigma: Statistics
lvl: 3
q: A test shows a p-value of 0.03 for an improvement of 0.2 seconds per call. What do you tell the sponsor?
ok: It's probably real, but it's too small to matter to the business
no: There's a 97% chance that the change makes calls shorter
no: It's important, because the result is statistically significant
no: It's probably noise, because the improvement is so small
exp: The p-value says how surprising the data would be if nothing had changed. It says nothing about size, and it isn't the probability that the change works. Always report the effect next to it.

## Q
cat: Project Management
lvl: 2
q: A task on the critical path slips by three days. Another path has four days of float. What happens to the end date?
ok: It slips by three days unless you recover the time
no: Nothing: the other path's float absorbs the delay
no: It slips by one day: the float covers part of it
no: It slips by seven days: the delay adds to the float
exp: The critical path has no float, and float on another path can't be lent to it. Crash or fast-track what's left on the critical path.

## Q
cat: Project Management
lvl: 2
q: The budget at completion is ₹50 lakh and CPI is 0.8. What is the simplest forecast of the final cost?
ok: ₹62.5 lakh
no: ₹40 lakh
no: ₹60 lakh
no: ₹50 lakh
exp: EAC = BAC ÷ CPI = 50 ÷ 0.8 = ₹62.5 lakh, if today's cost efficiency continues. Multiplying by 0.8 gives ₹40 lakh, which would mean that overspending makes the project cheaper.

## Q
cat: Scaled Agile & DevOps
lvl: 2
q: A team releases twice a year, and every release causes an outage. What does DevOps research suggest?
ok: Release smaller changes more often, with automated tests
no: Release once a year, so that there's more time for testing
no: Add an approval board, so that risky changes are caught
no: Freeze new features until the outages have stopped
exp: DORA's research finds that teams which deploy often, in small batches, also fail less and recover faster. Rare, big releases pile up risk, and outside approval boards slow delivery without making it more stable.

## Q
cat: Scaled Agile & DevOps
lvl: 3
q: Five Scrum teams work on one product and keep blocking each other. What helps most?
ok: Reorganise teams around features, to remove dependencies
no: Add a weekly meeting where the teams report their blockers
no: Give each team its own backlog, so that it can work alone
no: Appoint a manager to schedule the work between the teams
exp: Meetings and schedulers manage dependencies; changing who owns what removes them. Separate backlogs for one product hide the conflict until integration.

## Q
cat: Program, Portfolio & Change
lvl: 2
q: A new system works, but people keep using their old spreadsheets. What does ADKAR suggest you check first?
ok: Whether people know why it changed and want to take part
no: Whether the training covered every screen of the new system
no: Whether the old spreadsheets can be locked or deleted
no: Whether the system has enough features to replace them
exp: ADKAR runs in order: awareness, desire, knowledge, ability, reinforcement. Training is wasted if awareness and desire are missing, and locking files only creates workarounds.

## Q
cat: Program, Portfolio & Change
lvl: 1
q: What is the main difference between a programme and a portfolio?
ok: A programme delivers one outcome; a portfolio balances many
no: A programme has a budget; a portfolio only has a timeline
no: A programme is run by IT; a portfolio is run by the business
no: A programme is permanent; a portfolio ends once it delivers
exp: A programme coordinates related projects towards a shared benefit. A portfolio decides which projects and programmes are worth doing at all, given strategy, risk and capacity.

## Q
cat: Program, Portfolio & Change
lvl: 3
q: A sponsor asks you to change the status from red to amber before the steering committee. What do you do?
ok: Keep it red, and bring a recovery plan and the decision you need
no: Change it to amber, and explain the real position in the meeting
no: Keep it red, and let the sponsor explain it to the committee
no: Change it to amber, once the sponsor has put the request in writing
exp: A status is useful only if it's honest, and red is a request for help. Pair it with options and a clear ask, and speak to the sponsor beforehand so that nobody is surprised.

# data

## Q
cat: SQL & Databases
lvl: 1
q: You LEFT JOIN policies to service requests and sum premium. The total is 30% higher than finance's figure. What's the most likely cause?
ok: Policies with several requests are repeated, so premium is counted again
no: Policies with no requests are dropped by the LEFT JOIN, which skews the sum
no: NULL premiums are treated as the column average when they're summed
no: The SUM runs before the join, so filtered policies are still included
exp: A non-unique key on the right side multiplies rows (fan-out). Aggregate requests to policy level first, or use EXISTS if you only need a flag. A LEFT JOIN keeps policies with no requests, and SUM skips NULLs.

## Q
cat: SQL & Databases
lvl: 2
q: You need customers who never logged in to the app. Your query uses NOT IN (SELECT cust_id FROM logins) and returns zero rows, which can't be right. Why?
ok: The subquery returns a NULL cust_id, so NOT IN is never true
no: The subquery needs DISTINCT, or duplicates cancel each other out
no: NOT IN stops at the first match, so it needs an index on cust_id
no: NOT IN accepts only typed lists, so the subquery is ignored
exp: Any comparison with NULL is unknown, so NOT IN filters out everything. Use NOT EXISTS, or exclude NULLs in the subquery.

## Q
cat: SQL & Databases
lvl: 2
q: Which query pattern returns the latest service request for each policy?
ok: ROW_NUMBER() partitioned by policy_no, newest first, keeping row 1
no: GROUP BY policy_no, with MAX(created_at) and the other columns
no: ORDER BY policy_no and created_at DESC, with FETCH FIRST 1 ROW ONLY
no: SELECT DISTINCT policy_no with the other columns, newest first
exp: The window function numbers rows within each policy. FETCH FIRST returns one row overall, GROUP BY can't return the latest row's other columns, and DISTINCT keeps every different combination.

## Q
cat: BI & Visualisation
lvl: 2
q: Power BI Desktop runs out of memory refreshing a model with calculated columns on a 1-million-row table. What's the best fix?
ok: Move row-level logic to SQL or Power Query and drop unused columns
no: Turn each calculated column into a measure, including row-level flags
no: Switch the whole model to DirectQuery so that nothing is stored
no: Split the table into two halves and relate them on row number
exp: Calculated columns are stored for every row and bloat the model. Row logic belongs upstream and aggregations in measures. DirectQuery saves memory but slows every visual, so it isn't the first fix, and a measure can't act as a row-level flag for slicing.

## Q
cat: BI & Visualisation
lvl: 3
q: A share-of-total measure shows 100% on every row of a channel table. What's missing?
ok: The denominator must ignore the channel filter: CALCULATE with ALL
no: The numerator must be a calculated column, so each row has a value
no: The relationship must filter in both directions, so totals line up
no: The measure must use SUMX, so the division happens row by row
exp: Each row filters both numerator and denominator to the same channel. Removing the channel filter from the denominator gives the true total.

## Q
cat: BI & Visualisation
lvl: 1
q: The servicing head wants to see whether turnaround is improving week by week. Which chart fits best?
ok: A line of weekly median turnaround, with the SLA as a reference line
no: A bar for each week's average turnaround, coloured by branch
no: A stacked column of requests each week, split by turnaround band
no: A heat map of turnaround by branch and week, darker for slower
exp: Trends over time call for a line; the median resists outliers and the reference line shows performance against the target. The other three answer different questions, such as which branch or how many requests.

## Q
cat: Statistics & Experimentation
lvl: 2
q: A new reminder lifted payments from 10.0% to 10.4% in a test with 2,000 customers per group. What's the right conclusion?
ok: Inconclusive: the test is far too small to detect a 0.4-point lift
no: Promising: roll it out, because the lift is 4% in relative terms
no: Negative: drop it, because a lift under one point isn't worth having
no: Nearly there: keep testing until the difference becomes significant
exp: Detecting 0.4 points at a 10% baseline needs roughly 16 × 0.09 ÷ 0.000016 ≈ 90,000 per group. Re-running until significant is p-hacking.

## Q
cat: Statistics & Experimentation
lvl: 2
q: Digital renewal beats branch renewal for both under-35s and over-35s, yet digital looks worse overall. What explains it?
ok: Digital has far more under-35s, who renew less in every channel
no: Digital's lead within each age group is too small to be significant
no: Branch customers are older, so their renewals carry more weight
no: Customers whose age is missing were left out of both age groups
exp: This is Simpson's paradox: different mixes of segments can reverse an overall comparison. Compare like with like, or standardise the mix.

## Q
cat: Statistics & Experimentation
lvl: 2
q: Customers who use the app lapse less. What's the strongest next step before claiming the app reduces lapses?
ok: Compare similar customers, or randomise a nudge to use the app
no: Check that the correlation still holds in a much larger sample
no: Control for policy age, then report the gap that's left as the effect
no: Survey app users and ask whether the app helped them to pay
exp: People choose to use the app, and those who do may differ in income, age and engagement. A bigger sample measures the same bias more precisely, and controlling for one factor leaves the rest. Matching on many factors, or randomising, separates out the app's effect.

## Q
cat: Statistics & Experimentation
lvl: 1
q: Turnaround times are 1, 1, 2, 2 and 30 days. Which summary best describes the typical request?
ok: The median, 2 days, with the 30-day case flagged
no: The mean, 7.2 days, because it uses every request
no: The maximum, 30 days, because it shows the worst case
no: The mean without the outlier, 1.5 days, with no note
exp: Skewed data pulls the mean up. Report the median plus a high percentile, and look at the outlier separately; quietly dropping it hides a customer who waited a month.

## Q
cat: Metrics & KPIs
lvl: 1
q: Overall NPS rose from 30 to 34, but detractors also rose. How is that possible?
ok: Promoters grew by more than detractors, as passives shrank
no: It isn't possible: NPS rises only when detractors fall
no: Passives rose too, and each one counts as half a promoter
no: More people answered the survey, which lifts the score
exp: NPS = % promoters − % detractors. If passives move to both ends, both shares rise and NPS can still go up.

## Q
cat: Metrics & KPIs
lvl: 2
q: A chatbot resolves 80% of chats without an agent, but call volume hasn't fallen. Which metric should you check first?
ok: Repeat contacts within 7 days of a "resolved" chat
no: Average time that customers spend in each bot chat
no: The share of chats that the bot hands to an agent
no: Satisfaction scores from customers who rated the bot
exp: High containment with flat calls suggests customers give up and phone instead; repeat contacts show it. The handover rate is already inside the 80%, and ratings come only from people who stayed.

## Q
cat: Metrics & KPIs
lvl: 2
q: 52% of customers sent a payment reminder paid on time, against 47% of a random holdout. The reminder went to 2 lakh customers. What's the incremental impact?
ok: About 10,000 on-time payments (5 points × 2 lakh)
no: About 1,04,000 on-time payments (52% of 2 lakh)
no: About 94,000 on-time payments (47% of 2 lakh)
no: It can't be measured without testing a second message
exp: Incrementality is the gap against the holdout, not the raw response rate: 0.05 × 2,00,000 = 10,000.

## Q
cat: Metrics & KPIs
lvl: 2
q: Overall persistency fell 2 points, yet every channel's persistency was flat. What happened?
ok: The mix shifted towards channels with lower persistency
no: The rate fell in the largest channel and dragged the total down
no: New policies grew faster than the renewals that were collected
no: It can't happen: flat channels always give a flat total
exp: A mix-vs-rate decomposition would show all of the change as mix effect: more business from lower-persisting channels.

## Q
cat: Business Analysis Practice
lvl: 1
q: Which is a non-functional requirement?
ok: Generate 2 lakh premium notices within a 4-hour batch window
no: Show the current fund value on the first page of the statement
no: Send a reminder 15 days after each premium falls due
no: Let customers download a premium paid certificate in the app
exp: Non-functional requirements describe how well the system performs (speed, capacity, security); the others describe what it does.

## Q
cat: Business Analysis Practice
lvl: 2
q: Halfway through UAT the business asks for two new document types. What should the BA do first?
ok: Log a change request and assess its impact before anyone agrees
no: Refuse politely, because requirements were frozen at sign-off
no: Ask the vendor for a quick estimate and start if it's small
no: Add both to the next release without raising them formally
exp: Change control keeps flexibility without silent scope creep: the decision-maker sees the effect on time, cost, testing and risk. A flat refusal and a quiet yes both skip that decision.

## Q
cat: Business Analysis Practice
lvl: 1
q: Which acceptance criterion is best written?
ok: Given premiums were paid this year, when the customer taps Download, then that year's PDF opens
no: When a customer wants a certificate, the app provides one that's correct and user-friendly
no: The customer can download a certificate quickly and easily on any device, without errors
no: Certificates are generated for all eligible policies and match the approved brand template
exp: Good acceptance criteria are specific and testable: Given-When-Then makes the starting point and the outcome explicit. Nobody can pass or fail "quickly", "correct" or "user-friendly".

## Q
cat: Business Analysis Practice
lvl: 2
q: Operations and marketing disagree on whether reminders should go by SMS or WhatsApp. What's the best move?
ok: Agree the decision criteria, then compare both channels on data
no: Ask the sponsor to decide, since the two teams can't agree
no: Send both to every customer and see which gets more replies
no: Split it: operations uses SMS and marketing uses WhatsApp
exp: Shared criteria plus evidence (delivery, conversion, cost) turn opinions into a decision both sides can accept. Escalating first costs trust, and splitting the difference avoids the question.

## Q
cat: Data Governance & Quality
lvl: 1
q: Mobile numbers are missing for 12% of older policies. Which data-quality dimension is this?
ok: Completeness
no: Timeliness
no: Uniqueness
no: Validity
exp: Missing values are a completeness issue. Validity would be numbers in the wrong format; uniqueness would be duplicates.

## Q
cat: GenAI for Analytics
lvl: 2
q: Your text-to-SQL pilot answers demo questions well but gets real business questions wrong. What's the best fix?
ok: Add a semantic layer: defined metrics, joins and example queries
no: Switch to the largest model available and keep the same set-up
no: Fine-tune the model on the database schema and column names
no: Let users correct the SQL by hand and store their versions
exp: Accuracy depends on business context, and defining metrics and joins once gives the model trusted logic. Schema names alone don't say what "active customer" means, and unreviewed corrections store errors too.

## Q
cat: Insurance & Financial Services
lvl: 1
q: What does 13th-month persistency measure?
ok: The share of an issue cohort that paid the renewal due at the start of year two
no: The share of all policies in force that are still active after 13 months
no: The share of customers who pay their renewal within a month of the due date
no: The share of first-year premium refunded through free-look cancellations
exp: Persistency tracks issue cohorts at 13, 25, 37, 49 and 61 months, by number of policies and by premium. It isn't a snapshot of the whole in-force book.

## Q
cat: Insurance & Financial Services
lvl: 2
q: Under IRDAI's 2024 regulations, how long is the free-look period for a new life insurance policy?
ok: 30 days from receiving the policy document
no: 15 days from the date of issue
no: 7 days from the first premium payment
no: 60 days from receiving the policy document
exp: The 2024 regulations set 30 days for life and health policies, whatever the channel.

## Q
cat: SQL & Databases
lvl: 2
q: A report shows monthly active customers with COUNT(DISTINCT customer_id). Adding up the 12 months gives more customers than the company has. Why?
ok: Customers active in several months are counted in each of them
no: COUNT(DISTINCT) includes NULLs, so missing customers are counted
no: COUNT(DISTINCT) runs before WHERE, so old customers are included
no: COUNT(DISTINCT) is an estimate, so small errors add up
exp: Distinct counts don't add up across periods. Work out the yearly figure on its own with COUNT(DISTINCT customer_id) over the whole year.

## Q
cat: SQL & Databases
lvl: 2
q: You want each month's sales and the previous month's sales on the same row. Which tool is made for this?
ok: LAG() over the months in date order
no: A self-join on the date minus 30 days
no: GROUP BY ROLLUP on year and month
no: RANK() over the months by sales value
exp: LAG reads a value from an earlier row without a join. A self-join on 30 days breaks because months have different lengths, and ROLLUP adds subtotals.

## Q
cat: Data Modelling & Warehousing
lvl: 1
q: In a star schema for insurance, where does the premium amount belong?
ok: In the fact table, with one row per payment
no: In the customer dimension, next to income
no: In the policy dimension, as a fixed column
no: In the date dimension, by payment month
exp: Facts are the numbers you add up, at a stated grain; dimensions describe them. Store premium in a dimension and you can't total it correctly once it changes.

## Q
cat: Data Modelling & Warehousing
lvl: 3
q: A customer moves from Pune to Delhi. Last year's sales must still show under Pune. What do you need?
ok: A type 2 dimension: a new row with its own valid-from date
no: A type 1 dimension: overwrite the city with the new one
no: A snowflake schema: move cities into a table of their own
no: A bridge table: link each customer to more than one city
exp: Type 2 keeps history: old facts point at the Pune row and new ones at the Delhi row. Type 1 rewrites the past, so last year's Pune figures would change.

## Q
cat: Data Modelling & Warehousing
lvl: 2
q: Why do modern warehouses often load raw data first and transform it afterwards (ELT)?
ok: Storage is cheap, and you can rebuild when the logic changes
no: Raw data is more accurate than data that has been cleaned
no: Dashboards run faster when they read from the raw tables
no: Transforming the data first would break privacy rules
exp: Keeping the raw copy makes a changed definition a re-run instead of a new extract. Privacy argues the other way, so decide which columns should never land unmasked.

## Q
cat: Python & Notebooks
lvl: 2
q: In pandas, df["premium"].mean() gives 4,200, but finance says 3,900. Some premiums are missing. What is the likeliest reason?
ok: pandas skips missing values, while finance counts them as zero
no: pandas counts missing values as zero, while finance skips them
no: pandas rounds each value before it works out the average
no: pandas uses the median when a column has missing values
exp: mean() ignores NaN by default, so it averages fewer rows and comes out higher. Agree what missing means first: not due, not paid or not recorded?

## Q
cat: Python & Notebooks
lvl: 1
q: A notebook gives different numbers when a colleague runs it from top to bottom. What is the usual cause?
ok: Cells were run out of order, so old variables stayed in memory
no: Python rounds differently on machines with different processors
no: The notebook was saved without outputs, so results were lost
no: The colleague's browser shows fewer decimal places
exp: Restart and run all before you share a notebook. Better still, move the logic into functions, and fix the package versions and random seeds.

## Q
cat: Data Platforms
lvl: 2
q: What does a lakehouse add to a plain data lake?
ok: Reliable tables on cheap files: transactions, schemas and history
no: Faster processors, so that very large files can be read in seconds
no: A copy of every file in a relational database for reporting
no: Automatic cleaning, so that raw files are correct when they arrive
exp: Open table formats such as Delta Lake and Apache Iceberg add ACID transactions, schema rules and time travel on low-cost storage, so one copy serves both BI and machine learning.

## Q
cat: Data Platforms
lvl: 2
q: Your cloud warehouse bill jumps after a new dashboard goes live. What do you check first?
ok: How much data each refresh scans, and how often it runs
no: How many people have a licence to open the dashboard
no: How many charts there are on the dashboard's first page
no: How long the dashboard's data is kept before it's deleted
exp: Most cloud warehouses charge for compute or for data scanned. A full-table scan every 15 minutes is the usual culprit; partition filters, summary tables and a slower refresh fix it.

## Q
cat: Metrics & KPIs
lvl: 2
q: A team is rewarded for lower average handling time, and it falls by 20%. Repeat calls go up. What happened?
ok: The target was gamed: calls got shorter without getting better
no: The metric is faulty: handling time can't fall that quickly
no: The agents improved: the repeat calls come from new customers
no: The volume rose: shorter calls always bring in more of them
exp: Goodhart's law: when a measure becomes a target, it stops being a good measure. Pair a speed metric with a quality one, such as first-contact resolution.

## Q
cat: CX & MarTech Platforms
lvl: 2
q: What does a customer data platform (CDP) do that a CRM usually doesn't?
ok: Joins behaviour from every channel into one customer profile
no: Records each sales call and the next step that was agreed
no: Sends marketing emails and reports how many were opened
no: Stores raw files for data scientists to explore and model
exp: A CRM mostly holds what staff record about customers. A CDP collects events from web, app, service and campaigns, resolves identities and shares the segments with other tools.

## Q
cat: CX & MarTech Platforms
lvl: 2
q: An email campaign's open rate jumps from 35% to 62% as more customers use Apple Mail. What should you conclude?
ok: Opens are inflated by a privacy feature, so judge it on clicks
no: The new subject lines work, so use them in every campaign
no: Apple users are more engaged, so target them more often
no: The email tool counts opens twice, so halve the reported rate
exp: Apple's Mail Privacy Protection loads tracking pixels whether or not the email is read. Use clicks, conversions and a holdout group instead.

## Q
cat: Data Governance & Quality
lvl: 2
q: Two dashboards show different numbers for "active policies". What is the lasting fix?
ok: One agreed definition with an owner, used by both dashboards
no: A note on each dashboard that explains how it's calculated
no: A weekly meeting where the two teams reconcile their numbers
no: A rule that leaders may use only the finance dashboard
exp: Put the definition in one place, such as a semantic layer or a certified dataset, with a named owner. Notes and reconciliations manage the confusion without removing it.

## Q
cat: GenAI for Analytics
lvl: 2
q: An AI assistant writes a SQL query for you, and the result looks plausible. What is the quickest useful check?
ok: Compare a total you already know, and read the joins and filters
no: Ask the assistant whether it's confident that the query is right
no: Run it again and see whether the numbers come out the same
no: Check that it runs without errors and returns enough rows
exp: Plausible and wrong is the usual failure: a join that repeats rows, or a missing filter. A known total catches most of these in a minute, while the same wrong query gives the same wrong answer twice.

# soft

## Q
cat: Conversation Toolkit
lvl: 1
q: At a conference coffee break, you're standing next to someone you don't know. Which opener is most likely to start an easy conversation?
ok: "These queues are long. Which session are you heading to next?"
no: "Hi, I'm a manager in analytics with eight years' experience."
no: "So, what's your view on where the economy is heading?"
no: "Are you enjoying it? I find these events a waste of time."
exp: An observation about the shared situation plus a question is easy to answer and low-pressure. Leading with your CV, a heavy topic or a complaint gives the other person nothing easy to say back.

## Q
cat: Conversation Toolkit
lvl: 1
q: Someone tells you, "I just got back from a trek in Ladakh." Which reply keeps the conversation going best?
ok: "Wow. What was the hardest part of the trek?"
no: "Nice. I went to Goa last month, and it was packed."
no: "Cool. I've always wanted to go there myself."
no: "Ladakh is overrated. Have you tried Spiti?"
exp: A follow-up on their story (a support response) invites them to keep talking. Switching to your own trip or wishes, or passing judgement, ends their thread.

## Q
cat: Conversation Toolkit
lvl: 2
q: You've asked a new colleague five questions in a row, and their answers are getting shorter. What should you do?
ok: Share something of your own on the topic, then ask one open question
no: Ask a sixth question, but on a completely different topic this time
no: Tell a longer story of your own to take the pressure off them
no: Give them space by ending the conversation politely
exp: Interview mode tires people. A small reveal (the R in Anchor, Reveal, Encourage) balances the exchange and invites them to open up; a long monologue swings too far the other way.

## Q
cat: Conversation Toolkit
lvl: 2
q: At a meetup, you want to join three people who are mid-conversation. What's the best approach?
ok: Stand at a gap in the group, listen, then add to what they're discussing
no: Walk up at the next pause, introduce yourself and say what you do
no: Catch one person's eye and wait to be invited into the group
no: Find a pair standing close together, since two is easier than three
exp: A gap in a group's circle signals that newcomers are welcome, and adding to the current topic first feels natural. An introduction stops the conversation, and a pair facing each other closely is usually a private chat.

## Q
cat: Conversation Toolkit
lvl: 1
q: You've been talking to one person at an event for ten minutes and want to meet others. What's the best way to leave?
ok: "I'm going to meet a few more people. Great hearing about your startup; can we connect?"
no: "Let me introduce you to someone," then leave them with the first person who walks past.
no: "Sorry, I need to make a quick call," then join a group on the other side of the room.
no: "Well, I won't keep you. I'm sure there are more important people here to talk to."
exp: A signal, a specific appreciation and a next step make an exit warm. An invented excuse falls apart when they see you chatting, and self-deprecation makes them reassure you. Conversations often run longer than either person wants (Mastroianni and colleagues, 2021).

## Q
cat: Beating the Freeze
lvl: 1
q: After talking to someone new, you're sure you came across badly. What does research on the liking gap suggest?
ok: They probably liked you more than you think
no: Your own assessment is usually about right
no: They probably didn't notice enough to judge
no: First impressions are hard to change later
exp: Boothby and colleagues (2018) found that people consistently underestimate how much new conversation partners like them.

## Q
cat: Beating the Freeze
lvl: 1
q: Your heart is pounding outside an interview room. Which self-talk is most likely to help your performance?
ok: "I'm excited."
no: "Calm down."
no: "Don't mess this up."
no: "It doesn't matter anyway."
exp: In Alison Wood Brooks's 2014 experiments, reappraising anxiety as excitement beat trying to calm down. Both are high-energy states, so excitement is an easier switch to make.

## Q
cat: Beating the Freeze
lvl: 2
q: Mid-conversation, your mind goes completely blank. What's the best move?
ok: Return to something they said earlier, like their new role
no: Apologise and explain that you're not good at small talk
no: Excuse yourself and come back when you've thought of something
no: Fill the gap with a quick question about the weather
exp: A callback to an earlier thread is the quickest recovery and shows you were listening. A brief "Sorry, I lost my train of thought" also works; explaining that you're bad at this makes them manage your nerves.

## Q
cat: Beating the Freeze
lvl: 2
q: Which of these is a safety behaviour that keeps social anxiety going?
ok: Rehearsing your next sentence while the other person is talking
no: Preparing three topics you could talk about before you arrive
no: Arriving early, so that there are fewer people in the room at first
no: Taking two slow breaths at the door before you walk in
exp: Rehearsing during a conversation turns your attention inward and stops you listening (Clark and Wells). Preparing topics beforehand helps; scripting live doesn't.

## Q
cat: Beating the Freeze
lvl: 1
q: You stumble over a word while presenting. How many people are likely to remember it?
ok: Far fewer than you'd guess
no: Almost everyone, because slips stand out
no: About half the room, at least for that day
no: Mostly the senior people, who listen hardest
exp: That's the spotlight effect: people notice our slips much less than we assume. In Gilovich's T-shirt study, wearers guessed that about half the room had noticed; about a quarter had.

## Q
cat: Listening
lvl: 1
q: A colleague says, "I've been stuck on this migration for two weeks." Which reply is a support response?
ok: "Two weeks? What's been the main blocker?"
no: "I had a migration like that last year. It took me a month."
no: "You should have asked for help earlier."
no: "Migrations are always painful."
exp: A support response keeps the focus on their experience and invites more. A shift response turns it to you, while advice and generalisations shut it down.

## Q
cat: Listening
lvl: 2
q: An upset customer has explained their problem at length. What should you say first?
ok: "It sounds like you've been passed between three teams. Let me take this on."
no: "I completely understand. Let me check what our policy says about this case."
no: "I'm sorry you feel that way. We always aim to respond within three days."
no: "Please calm down, and then we'll go through this one step at a time."
exp: Naming their situation shows you've heard it, which lowers the temperature. "I completely understand" with no proof sounds scripted, and "sorry you feel that way" puts the problem on them.

## Q
cat: Listening
lvl: 2
q: In a one-to-one, your team member gives a short answer and stops. What's the most effective next move?
ok: Pause for a few seconds and let the silence invite more
no: Offer your own view, so that they have something to react to
no: Ask a different question, so that they don't feel pressed
no: Move on, and come back to it in the next one-to-one
exp: A comfortable silence often draws out the real issue. Filling it too quickly cuts off whatever they were about to add.

## Q
cat: Speaking & Storytelling
lvl: 1
q: Your manager suddenly asks, "Should we switch vendors?" Which structure helps most for an opinion on the spot?
ok: PREP: point, reason, example, point
no: STAR: situation, task, action, result
no: SBI: situation, behaviour, impact
no: Timeline: past, present, then future
exp: PREP puts your answer first and backs it with a reason and an example. STAR is for stories about what you did, SBI is for feedback, and a timeline suits a progress update.

## Q
cat: Speaking & Storytelling
lvl: 1
q: You say "um" constantly when you present. What's the most effective fix?
ok: Record yourself and practise pausing where the fillers were
no: Memorise the talk, so that you never have to search for a word
no: Speak a little faster, so that there's no gap for a filler
no: Focus hard on not saying "um" while you're presenting
exp: Willpower in the moment rarely works. Recording yourself and practising pauses builds the habit, while memorising makes you more likely to freeze.

## Q
cat: Speaking & Storytelling
lvl: 2
q: Which opening line is the strongest hook for a talk on reducing complaints?
ok: "One letter template caused 40% of our complaints last quarter."
no: "Today I'll take you through our complaint analysis for the quarter."
no: "Thank you all for being here. I know how busy this month is."
no: "Let me start with some background on the team and what we do."
exp: A specific, surprising fact earns attention in the first few seconds. Procedural openings waste them.

## Q
cat: Workplace Communication
lvl: 1
q: You need a senior leader to approve extra budget. How should your email start?
ok: "Please approve an extra ₹4 lakh by Friday to fix the vendor integration."
no: "As you may recall, the project began in January with a budget of ₹40 lakh."
no: "Hope you're well! I wanted to share a quick update on the integration."
no: "We've hit a problem with the vendor, and I'd like your advice on it."
exp: Bottom line up front: lead with the request and the deadline, then give the background. The other openings make the reader work out what you want.

## Q
cat: Workplace Communication
lvl: 2
q: You realise your project will probably slip by a week. When should you tell your manager?
ok: Now, with the reason and your plan to recover
no: Once you're certain, in case it sorts itself out
no: At the next status meeting, with the other updates
no: When you've found a way to win the week back
exp: No surprises: an early warning lets your manager plan and protect you. Waiting for certainty, a meeting or a fix costs them the time they'd need to help.

## Q
cat: Workplace Communication
lvl: 2
q: Your team chose a plan you argued against. What does "disagree and commit" mean you should do now?
ok: Back the decision fully and work to make it succeed
no: Support it in public, and keep arguing against it in private
no: Do your own part well, and leave the rest to the plan's owners
no: Put your objection in writing, in case the plan fails
exp: You gave your view while the decision was being made. Once it's made, committing fully is what makes the team effective; keeping score or keeping quiet isn't commitment.

## Q
cat: Feedback & Hard Conversations
lvl: 1
q: Which of these is the best example of SBI feedback?
ok: "In this morning's call you cut the client off twice, and she went quiet."
no: "You're often abrupt with clients, and it's damaging the relationship."
no: "A few people have mentioned that you interrupt too much in meetings."
no: "You were great this morning, but you need to listen to clients more."
exp: SBI names the situation, the specific behaviour and its impact. Labels, hearsay and criticism wrapped in praise are hard to act on and easy to dispute.

## Q
cat: Feedback & Hard Conversations
lvl: 2
q: Your manager gives you critical feedback that feels unfair. What's the best first response?
ok: "Thanks for telling me. Can you give me an example so I understand?"
no: "I hear you, but that isn't really what happened on that project."
no: "You're right, I'm sorry. I'll make sure that it never happens again."
no: "Okay." Then raise it with HR once you've had time to think about it.
exp: Asking for an example helps you separate the useful part from whatever triggered you (Stone and Heen). Arguing shuts the conversation down, and agreeing to everything means you learn nothing.

## Q
cat: Feedback & Hard Conversations
lvl: 2
q: Your manager asks you to build a new dashboard during quarter-end. Which reply is a positive no?
ok: "I want quarter-end to be right, so not this week. I could start on the 15th."
no: "I'd love to help, but things are really busy at the moment. Maybe later on?"
no: "Sure, I'll try to fit it in around quarter-end if I possibly can."
no: "No. Quarter-end comes first, and that's what I've been asked to do."
exp: William Ury's positive no: yes to your priority, a clear no, then yes to an alternative. "Maybe later" isn't a no, and a bare refusal offers no way forward.

## Q
cat: Feedback & Hard Conversations
lvl: 1
q: You sent a client the wrong numbers. Which apology works best?
ok: "I sent last month's figures. That's my mistake. The right file is attached."
no: "Sorry if the numbers caused any confusion. The right file is attached here."
no: "Sorry, the data team sent me the wrong file. The right one is attached."
no: "Apologies for the inconvenience. Please ignore the previous version."
exp: Effective apologies take responsibility and offer a repair (Lewicki and colleagues, 2016). "Sorry if" doubts the harm, blaming the data team shifts it, and "inconvenience" never says what went wrong.

## Q
cat: Influence & Networking
lvl: 1
q: You met someone interesting at a meetup on Tuesday. What's the best follow-up?
ok: A message the next day that mentions your chat and shares what you promised
no: A message the next day that says it was great to meet and asks for a referral
no: A connection request the next day, with the standard invitation text
no: A message in a month or so, once they've had time to settle back in
exp: A prompt, specific follow-up that gives something first turns a chat into a connection.

## Q
cat: Influence & Networking
lvl: 2
q: Finance insists the report must be ready on Monday, but you can't finish it until Thursday. What should you explore first?
ok: Why they need it on Monday: which decision or meeting it's for
no: Whether Wednesday would work, as a fair compromise for both sides
no: Whether your manager can agree a later date with their manager
no: Which parts you could rush to finish the whole report by Monday
exp: Interests versus positions: Monday is a position. The need behind it, such as two numbers for a board meeting, can often be met another way. Splitting the difference leaves both sides unhappy.

## Q
cat: Influence & Networking
lvl: 2
q: According to research on weak ties, who is most likely to help you find your next job?
ok: An acquaintance from a different team or company
no: A colleague on your own team who wants to help
no: A close friend who knows your strengths well
no: Your current manager, who sees your work daily
exp: Granovetter showed that weak ties carry new information, and a 2022 LinkedIn experiment found moderately weak ties the most useful for job moves.

## Q
cat: Emotional Intelligence
lvl: 1
q: A colleague criticises your analysis in a sharp email, copying your boss. What's the best first step?
ok: Pause, name what you feel, and draft a reply to send later
no: Reply to all with a calm, point-by-point defence of your work
no: Walk over to their desk and ask what the problem is
no: Ask your boss to step in before the thread grows
exp: Pausing and naming the emotion lets you respond rather than react. Even a "calm" reply-all written in the first five minutes tends to read as defensive.

## Q
cat: Presence & Body Language
lvl: 1
q: What did Mehrabian's research behind "7% words, 38% tone, 55% body language" actually show?
ok: How people judge feelings when someone's words and tone conflict
no: How much of any message is carried by words, tone and gestures
no: How audiences remember a talk: mostly by the speaker's delivery
no: How interviewers weigh what you say against how you look
exp: The figures apply to one narrow situation: mixed messages about feelings. Your words matter, and the real lesson is consistency.

## Q
cat: Presence & Body Language
lvl: 2
q: In a first meeting with a new client, what should you lead with?
ok: Interest in them and their goals, before you show your expertise
no: Your credentials, so that they trust your advice from the start
no: Your first analysis, to show that you've already done the work
no: A clear agenda, to show that you respect their time
exp: People judge warmth before competence (Fiske, Cuddy and Glick). Credentials and analysis land better once they know you're on their side.

## Q
cat: Emotional Intelligence
lvl: 2
q: You feel a flash of irritation when a colleague questions your numbers. What does "name it to tame it" look like in practice?
ok: Silently label the feeling ("I'm irritated") before you reply
no: Tell the colleague calmly that their question has irritated you
no: Rename the feeling as excitement, so that it helps you
no: Note who irritates you, so that you can avoid them later
exp: Putting a feeling into words dampens the brain's threat response (Lieberman and colleagues, 2007). The label is for you; then answer the question they asked.

## Q
cat: Emotional Intelligence
lvl: 2
q: A reliable team member has missed two deadlines and seems withdrawn. What is the best way to open the conversation?
ok: "You've missed two dates, which isn't like you. How are things?"
no: "We need to talk about your deadlines. What's your plan to catch up?"
no: "Is something wrong at home? You can tell me anything, you know."
no: "I've covered for you twice, so I really need you to deliver now."
exp: Say what you've seen, show that it's out of character, and ask an open question. Guessing at problems at home is intrusive, and going straight to a plan skips the reason.

## Q
cat: Emotional Intelligence
lvl: 3
q: In a heated meeting, one person goes completely silent. What is the most skilful move?
ok: Slow things down, then ask for their view once it's calmer
no: Ask them there and then why they've stopped contributing
no: Leave them alone, because silence usually means agreement
no: Finish the decision quickly, so that the tension is over
exp: Silence under pressure is often a stress response, not agreement. Lower the temperature first, then make it easy to speak: "I'd like to hear your view before we decide."

## Q
cat: Influence & Networking
lvl: 2
q: You need help from a busy peer, and you have no authority over them. What works best?
ok: Link it to something they need, and make the request small
no: Ask your manager to speak to theirs, so that it's prioritised
no: Explain how important the project is to the whole company
no: Remind them of the favour that you did for them last quarter
exp: People help when it serves their goals and costs them little. "Could you check two numbers by Thursday? It'll save you a month-end query" beats importance, pressure or guilt.

## Q
cat: Influence & Networking
lvl: 3
q: You expect opposition to your proposal in tomorrow's meeting. What is the best preparation?
ok: Talk to the key people one by one today, and adjust it
no: Prepare stronger slides, with an answer to every objection
no: Invite more supporters, so that the critics are outnumbered
no: Put the item last, so that there's less time for a debate
exp: The Japanese call this nemawashi: preparing the ground. People rarely change their minds in public, and private talks show you which objections are real.

## Q
cat: Workplace Communication
lvl: 2
q: An email thread between three teams is going round in circles. What should you do?
ok: Hold a 15-minute call, then send round the decision and owners
no: Reply to all with a longer summary of everyone's position
no: Wait for someone senior to step in and settle the question
no: Start a new thread with a clearer subject and fewer people
exp: Email is good for facts and poor for disagreement. Settle it live, then write down what was decided, who does it and by when.

## Q
cat: Workplace Communication
lvl: 2
q: In a status update to a senior leader, what should come first?
ok: Whether it's on track, and what you need from them
no: What the team has completed since the last update
no: How the project started and what it aims to achieve
no: Which problems came up and how they were solved
exp: Leaders listen for two things: should I worry, and do you need me? Lead with both, and keep the activity for questions.

## Q
cat: Presence & Body Language
lvl: 1
q: On a video call, what most improves how present you seem to others?
ok: Looking at the camera when you make your main point
no: Watching your own picture to keep an eye on your posture
no: Using a blurred or branded background in every meeting
no: Nodding all the time, so that people see you're listening
exp: Looking into the lens reads as eye contact to everyone else. Watching yourself pulls your attention inward, so hide the self-view once you've checked your framing.

## Q
cat: Listening
lvl: 2
q: Someone brings you a problem. What should you find out before you offer advice?
ok: Whether they want help to solve it, or just to be heard
no: Whether the same thing has ever happened to you before
no: Whether they've caused part of the problem themselves
no: Whether anyone else at work already knows about it
exp: Ask: "Would it help to talk it through, or would you like ideas?" Advice that nobody asked for often lands as criticism.

# mind

## Q
cat: Pressure Control
lvl: 1
q: Your heart is pounding five minutes before a final-round interview. Which response has the best research behind it?
ok: Tell yourself the racing heart is your body getting ready to perform
no: Tell yourself firmly to calm down, and wait for your pulse to settle
no: Go through every likely question once more in your head
no: Distract yourself with something unrelated until they call you
exp: Reappraising arousal as helpful improved test scores in Jamieson's 2010 study. Once you're keyed up, "calm down" rarely works; in Alison Wood Brooks's 2014 experiments, saying "I am excited" beat trying to calm down.

## Q
cat: Pressure Control
lvl: 1
q: You want to calm down as fast as possible after a heated call. Which breathing pattern lifted mood most in a 2023 Stanford trial?
ok: Cyclic sighing: two breaths in through the nose, one long breath out
no: Box breathing: in, hold, out and hold, all for equal counts
no: Cyclic hyperventilation: deep, fast breaths, then a short breath hold
no: Mindful breathing: watching the breath without changing it
exp: All four were in the trial (Balban and colleagues, 2023). Five minutes a day of cyclic sighing lifted mood the most, and the long exhale is what slows the heart.

## Q
cat: Pressure Control
lvl: 2
q: You feel wired before an afternoon of detailed financial modelling. What does the inverted-U idea suggest?
ok: Slow your breathing first: complex work goes best when you're calmer
no: Use the energy: start on the hardest part while you're still wired
no: Have a coffee: focus keeps on improving as your energy rises
no: Play loud music: it turns nervous energy into momentum
exp: Performance rises with arousal and then falls, and the peak comes at lower arousal for complex tasks. Save the pump-up music for simple, physical work.

## Q
cat: Pressure Control
lvl: 2
q: Which of these is a good pre-performance routine for a big pitch?
ok: The same three steps every time: breathe, reread your goal, say line one
no: A new warm-up for each pitch, chosen to match how you feel that day
no: One last full run through your notes, right up to the meeting room door
no: A chat with the team about anything except the pitch itself
exp: A consistent routine gives your attention a familiar script under pressure. Last-minute cramming feeds anxiety, and distraction leaves you to switch on cold.

## Q
cat: Thought Control
lvl: 1
q: Your manager replies "Let's discuss tomorrow" to your proposal, and you're sure it has been rejected. Which thinking trap is this?
ok: Jumping to conclusions: mind reading without evidence
no: Externalising: blaming the problem on other people
no: Overgeneralising: deciding that it ruins everything
no: Personalising: blaming only yourself for the problem
exp: You've decided what your manager thinks from a neutral message. Ask what the evidence actually is, and what else the reply could mean.

## Q
cat: Thought Control
lvl: 1
q: In Albert Ellis's ABC model, what most directly drives how you feel after a setback?
ok: Your beliefs about the event
no: The event itself
no: How other people react to it
no: Your mood that morning
exp: Activating event, beliefs, consequences: the same event leads to different feelings depending on what you tell yourself about it. Change the belief and the feeling follows.

## Q
cat: Thought Control
lvl: 2
q: The thought "I'm going to fail this exam" keeps coming back, and arguing with it only makes it louder. Which technique fits best?
ok: Step back from it: "I'm having the thought that I'll fail"
no: Challenge it: list the evidence that you're well prepared
no: Replace it: "I'm definitely going to pass this exam"
no: Block it: push the thought away each time it appears
exp: Arguing with this thought is already making it louder, and pushing it away tends to make it come back stronger. Defusion steps back from it, so it becomes a passing mental event rather than a fact.

## Q
cat: Thought Control
lvl: 2
q: Which explanation of a failed interview shows an optimistic explanatory style?
ok: "I under-prepared the case maths this time. I'll drill it for two weeks."
no: "I always fall apart in interviews, so I need to accept that about me."
no: "The interviewer was tough. There's nothing I could have done about it."
no: "It doesn't matter. The next one will go well, because I'm due a win."
exp: Optimists explain setbacks as temporary, specific and changeable. "Always" makes it permanent, blaming the interviewer leaves nothing to change, and cheerfulness without a plan isn't the same thing.

## Q
cat: Thought Control
lvl: 2
q: You're catastrophising about a project delay. What does the "put it in perspective" skill ask you to do?
ok: Write the worst, best and likeliest outcomes, then plan for the likeliest
no: Write down the worst outcome, then list the ways you could prevent it
no: Picture the best outcome in detail, then work backwards to today
no: Rate the problem out of ten, then compare it with past problems
exp: Writing out the full range shows how unlikely the worst case is and gets you planning instead of worrying. Dwelling only on the worst feeds the spiral.

## Q
cat: Thought Control
lvl: 3
q: Before a stressful speech, which kind of self-talk led to better speeches in Ethan Kross's experiments?
ok: By name: "You've prepared for this, Sam."
no: In the first person: "I've prepared for this."
no: As a warning: "Don't mess up the second slide."
no: As a question: "Will I do well today?"
exp: Talking to yourself by name creates psychological distance, so you coach yourself the way you'd coach a friend. People who did it felt less threatened and performed better.

## Q
cat: Military Mindset
lvl: 1
q: Which set makes up the Navy SEAL "Big Four" mental skills?
ok: Goal setting, mental rehearsal, self-talk and arousal control
no: Situational awareness, fast decisions, teamwork and discipline
no: Visual scanning, memory drills, stress exposure and debriefs
no: Planning, briefing, execution and after-action review
exp: The Big Four help candidates get through brutal training: break the challenge into small goals, rehearse it, keep a steady inner voice and control your breathing.

## Q
cat: Military Mindset
lvl: 1
q: A client presentation went badly. Which approach follows the Army's after-action review?
ok: Compare the plan with what happened, then decide what to keep or change
no: Ask the most senior person to explain what the team should have done
no: List everything that went wrong, then give each item an owner
no: Note the two main lessons yourself, then move on to the next client
exp: The after-action review is a no-blame debrief built on four questions: what was meant to happen, what did, why they differed, and what to keep or change. It covers what went well too, and everyone speaks, not just the boss.

## Q
cat: Military Mindset
lvl: 2
q: In John Boyd's OODA loop, which step did he consider the most important?
ok: Orient: making sense of what you observe
no: Observe: gathering facts faster than the other side
no: Decide: committing before the picture is complete
no: Act: moving first and correcting on the way
exp: Boyd saw orientation as the heart of the loop: your experience and mental models decide what you notice and what it means.

## Q
cat: Military Mindset
lvl: 2
q: A 12-week certification on top of your job feels overwhelming. What does segmenting suggest?
ok: Focus only on this week's module and count each small win
no: Plan all 12 weeks in detail, then follow the plan exactly
no: Do the hardest modules first, while your motivation is high
no: Keep picturing the finished certificate whenever you tire
exp: SEAL candidates get through Hell Week by aiming for the next meal. The next segment is manageable even when the whole is not.

## Q
cat: Military Mindset
lvl: 2
q: Why do military orders include the commander's intent?
ok: So people can adapt sensibly when the plan breaks
no: So the order can be checked against the higher plan
no: So responsibility is clear if something goes wrong
no: So troops feel motivated before a dangerous task
exp: Plans rarely survive first contact. People who know the purpose and the end state can make good decisions without waiting for new orders.

## Q
cat: Military Mindset
lvl: 3
q: What does stress inoculation training do?
ok: Teaches coping skills, then practises them under gradually rising stress
no: Exposes people to extreme stress early, so nothing later feels as hard
no: Repeats a skill until it's automatic, keeping the practice stress-free
no: Teaches people to spot stress early, so that they can avoid its causes
exp: Like a vaccine, it builds resistance with controlled doses. A 1996 meta-analysis found it reduced anxiety and improved performance under stress.

## Q
cat: Stoic Toolkit
lvl: 1
q: You're waiting to hear about a job offer and keep checking your email. What would Epictetus advise?
ok: Work on what's up to you, like the next application, and let the rest go
no: Ask the recruiter for a date, so that you know when to stop waiting
no: Assume the answer is no, so that any good news comes as a bonus
no: Keep busy with anything at all until the email finally arrives
exp: The dichotomy of control: the decision isn't up to you; your preparation and your next move are. Assuming the worst still ties your mood to the outcome.

## Q
cat: Stoic Toolkit
lvl: 2
q: Which practice is premeditatio malorum?
ok: Imagining in advance what could go wrong, and how you'd respond
no: Choosing small hardships on purpose, to prove that you can bear them
no: Reminding yourself that life is short, to focus on what matters
no: Reviewing each evening what you did well and what you'd change
exp: Seneca's practice reduces the shock of setbacks and builds a plan. The pre-mortem is its modern business cousin.

## Q
cat: Stoic Toolkit
lvl: 2
q: A senior stakeholder keeps blocking your project. Which response reflects "the obstacle is the way"?
ok: Treat it as practice in influence: find their concern and win them over
no: Go around them: ask a more senior sponsor to approve the project instead
no: Wait them out: stakeholders change, and so do their priorities
no: Accept it: some obstacles are a sign to choose a different project
exp: What stands in the way becomes the way: the blocker is your practice ground for influence without authority.

## Q
cat: Stoic Toolkit
lvl: 1
q: What did Seneca do at the end of each day?
ok: Reviewed what he did well, where he fell short and what to improve
no: Rehearsed his failings until he felt them sharply enough to change
no: Wrote down three good things, so that he slept with a calm mind
no: Planned the next day hour by hour, so that no time was wasted
exp: The evening review is honest but kind: a coach's debrief, not a trial. It closes the day so you can sleep.

## Q
cat: Field Awareness
lvl: 1
q: In Jeff Cooper's colour code, what is condition yellow?
ok: Relaxed but aware of your surroundings
no: Focused on one specific possible threat
no: Switched off and unaware of the room
no: Ready to act the moment it's needed
exp: White is switched off, yellow is relaxed awareness, orange is a specific possible threat and red is ready to act. Yellow is the calm default worth living in.

## Q
cat: Field Awareness
lvl: 2
q: A normally chatty colleague has been silent in meetings for a week. What does "baseline and anomaly" suggest?
ok: It's a change from their normal, so it's worth a quiet check-in
no: Silence usually means disagreement, so ask the team what happened
no: Everyone has quiet weeks, so wait a month before reading into it
no: Something is clearly wrong, so let your manager know early
exp: Knowing someone's baseline lets you notice change early. An anomaly is a reason to ask, not to conclude.

## Q
cat: Field Awareness
lvl: 1
q: What is Kim's game?
ok: Study a tray of objects briefly, then recall as many as you can
no: Follow someone through a crowd without letting them notice you
no: Hold a cover story while others question you about the details
no: Listen to a conversation, then repeat it back word for word
exp: It comes from Rudyard Kipling's 1901 novel Kim, where a boy is trained as a spy. Scouts and snipers still use versions of it to train attention and memory.

## Q
cat: Pressure-Proofing
lvl: 1
q: A salesperson says the discount ends unless you sign today. What's the best response?
ok: Say you'll decide tomorrow: a real offer survives the night
no: Ask them to prove that the deadline is real before you sign
no: Sign now, but ask for a cancellation clause in writing
no: Ask for a bigger discount in return for signing today
exp: False urgency works by rushing you. Asking for time tests whether the deadline is real and gives your judgement a chance to catch up. Haggling or arguing keeps you inside their timetable.

## Q
cat: Pressure-Proofing
lvl: 2
q: A colleague keeps pushing you to take on extra work after you've said no. What is the broken record technique?
ok: Repeat your position calmly, in the same words, with no new reasons
no: Give a stronger reason each time, until they run out of replies
no: Ask them to put the request in writing, then decline it formally
no: Say no once, then change the subject before they can argue
exp: Every new reason gives the other person something to argue with. Calm repetition signals that the decision is made.

## Q
cat: Pressure-Proofing
lvl: 2
q: After one late update, someone says, "You're always late with updates!" Which reply is fogging?
ok: "You're right that Tuesday's update was late."
no: "That's not true. Only one update has been late."
no: "You're right, I'm terrible at this. I'm sorry."
no: "What makes you say I'm always late with them?"
exp: Fogging agrees with what's true (one update was late) without accepting the exaggeration or getting defensive. Asking what makes them say that is a different technique, negative enquiry.

## Q
cat: Pressure-Proofing
lvl: 2
q: At a conference, a stranger says, "I heard your company's results were terrible last quarter?" What should you notice?
ok: It may be elicitation: a false claim meant to make you correct it
no: It may be recruiting: they're checking whether you'd like to leave
no: It may be flattery: a way to get you to talk about your own role
no: It may be gossip: they've heard it and want to see your reaction
exp: Counter-intelligence guidance warns about false statements that trigger the urge to correct them. Notice the urge, and don't share confidential numbers.

## Q
cat: Pressure-Proofing
lvl: 3
q: In Solomon Asch's conformity experiments, what most reduced people's conformity to a wrong majority?
ok: Having one other person who disagreed with the majority
no: Having strangers in the majority rather than friends
no: Having to explain the answer out loud to the group
no: Having the group told that accuracy was very important
exp: A single ally made conformity drop sharply. It shows how much one dissenting voice matters, and why it helps to line up one supporter before a tough meeting.

## Q
cat: Pressure-Proofing
lvl: 3
q: You raise a missed deadline with a colleague. Which reply follows the DARVO pattern?
ok: "That never happened. You're always attacking me, and it isn't fair."
no: "I don't remember agreeing to Friday. Can you show me where I did?"
no: "I know it was late, but you sent me the brief late in the first place."
no: "You're right, and honestly I don't know why I can't get this right."
exp: Deny, attack, reverse victim and offender, all in one line. Blaming the brief is deflection, and asking for evidence is fair. Recognising the pattern helps you return calmly to the facts.

## Q
cat: Learn Like an Expert
lvl: 1
q: You have a week to learn 40 fingertip numbers for case interviews. Which plan works best?
ok: Test yourself from memory daily, spacing the reviews further apart
no: Learn ten numbers a day, and don't return to them until the last day
no: Reread the full list every day, a little faster each time
no: Write out all 40 each evening, with the list beside you
exp: Retrieval practice and spacing are the two best-supported study techniques. Rereading and copying feel productive but fade fast, because you never have to recall anything.

## Q
cat: Learn Like an Expert
lvl: 2
q: Why does mixing different types of case problem in one session (interleaving) beat practising them in blocks?
ok: You learn to recognise which method each problem needs
no: You get more repetitions of each method in the same time
no: You stay interested, so you remember more of each method
no: You finish the easy ones quickly and spend longer on hard ones
exp: In Rohrer and Taylor's 2007 study, mixed practice felt harder but led to far better test scores a week later.

## Q
cat: Learn Like an Expert
lvl: 2
q: What does the Feynman technique use to expose gaps in your understanding?
ok: Explaining the idea in plain words, as if to a 12-year-old
no: Teaching the idea in its proper technical terms, without notes
no: Drawing the idea from memory, then checking it against the book
no: Writing a one-page summary, then cutting it to half a page
exp: Jargon hides gaps. Where your simple explanation breaks down is exactly what to study next.

## Q
cat: Learn Like an Expert
lvl: 2
q: Novices trained in the memory palace technique for six weeks in a 2017 study. What happened to their recall of a word list?
ok: It more than doubled, from about 26 to 62 words
no: It rose by about half, from about 26 to 39 words
no: It rose by about 10%, then faded in four months
no: It barely changed, because natural talent matters more
exp: Six weeks of training also made their brain networks look more like those of memory champions (Dresler and colleagues, 2017).

## Q
cat: Learn Like an Expert
lvl: 2
q: What did one night without sleep do to the brain's threat centre (the amygdala) in a 2007 study?
ok: Made it about 60% more reactive to upsetting images
no: Made it about 60% less reactive, as the brain slowed down
no: Made it react more to happy images than to upsetting ones
no: Left it unchanged, though people said they felt worse
exp: Tired people are easier to rattle. Protecting sleep is the cheapest mental-strength tool there is.

## Q
cat: Pressure Control
lvl: 2
q: A panel asks a hard question and your mind freezes. What should you do first?
ok: Breathe out slowly, then restate the question in your own words
no: Start talking straight away, and let the answer form as you go
no: Apologise for the pause, and ask for a different question
no: Look through your notes until you find the right section
exp: A long breath out steadies you, and restating the question buys five seconds and checks that you've understood it. Talking before you think tends to produce a ramble.

## Q
cat: Thought Control
lvl: 2
q: You keep replaying a mistake at 1 am. Which step is most likely to help you sleep?
ok: Write down the worry and one next step, then leave it for morning
no: Go through what happened once more, until you fully understand it
no: Tell yourself firmly to stop thinking about it and go to sleep
no: Check your messages, in case someone has already replied
exp: In a 2018 study by Scullin and colleagues, writing a short to-do list helped people to fall asleep faster. Analysing it at 1 am is rumination, and pushing a thought away tends to bring it back.

## Q
cat: Stoic Toolkit
lvl: 2
q: A project you've worked on for months is cancelled. Which response is closest to Stoic practice?
ok: Accept that it's over, then ask what this now makes possible
no: Tell yourself that it never really mattered to you anyway
no: Push the disappointment down, so that nobody can see it
no: Find out who was responsible, so that it can't happen again
exp: Stoicism isn't numbness: notice the feeling, accept the fact, then choose the next useful action. Pretending not to care is avoidance.

## Q
cat: Field Awareness
lvl: 2
q: Before a tough negotiation, what does it mean to "red team" your own plan?
ok: Ask someone to attack it the way the other side would
no: Mark the points on which you'll never give way in red
no: Rehearse your opening until you can say it perfectly
no: Keep part of the plan secret, even from your own team
exp: A red team argues the other side's case in good faith, so that you meet the strongest objections in private first. Give them permission to win.

## Q
cat: Learn Like an Expert
lvl: 2
q: You've just finished a practice case. Which review teaches you the most?
ok: Redo the part you got wrong, without looking at the answer
no: Read the model answer twice, and highlight what you missed
no: Start another case straight away, while you're warmed up
no: Write down your score, so that you can track your progress
exp: You improve by correcting a specific error and proving that you can now do it. Reading the answer feels like learning, but it doesn't test you.

# saas

## Q
cat: SaaS fundamentals
lvl: 1
q: Why can a fast-growing SaaS company burn cash even when every customer is profitable over its lifetime?
ok: Acquisition costs are paid now, while the margin arrives over years
no: Revenue is recognised up front, but customers pay in arrears
no: Hosting costs rise faster than revenue as more customers are added
no: Discounts for new customers push the gross margin below zero
exp: The SaaS J-curve: each cohort is cash-negative until its gross margin repays CAC. Payback period tells you how deep and how long the dip is.

## Q
cat: SaaS fundamentals
lvl: 2
q: A point solution keeps losing deals to a platform vendor's bundle. What is the strongest response?
ok: Integrate with the platform and win where depth clearly matters
no: Build the missing modules, so that you can offer a bundle as well
no: Match the bundle's price and make the money back on later upsells
no: Focus on customers who haven't chosen a platform yet
exp: Bundles win on convenience and price. A point vendor survives by being clearly better where it matters and easy to run alongside the platform. Copying the bundle means fighting on the platform's ground.

## Q
cat: Revenue & growth
lvl: 1
q: A customer signs a 3-year contract at $60K a year plus a one-time $20K implementation fee. How much ARR does it add?
ok: $60K
no: $80K
no: $180K
no: $200K
exp: ARR counts the annual recurring value only. The setup fee is one-time, and the 3-year total ($180K, or $200K with the fee) is the contract value, not ARR.

## Q
cat: Revenue & growth
lvl: 2
q: Opening ARR is $20M. New customers add $5M, expansion $3M, downgrades cost $1M and churn $2M. What is net new ARR?
ok: $5M
no: $8M
no: $25M
no: $11M
exp: Net new ARR = new + expansion − contraction − churn = 5 + 3 − 1 − 2 = $5M. Closing ARR is $25M, so growth is 25%.

## Q
cat: Revenue & growth
lvl: 2
q: An AI start-up announces "$50M ARR" based on last month's usage revenue × 12. What should you ask first?
ok: How much is contracted, and how steady usage has been each month
no: How fast it has grown, and how many customers make up the total
no: What gross margin it earns once inference costs are counted
no: What it was worth at its last round, as a multiple of ARR
exp: Run-rate revenue from usage can fall next month, so first find out how much is committed. Growth, margin and valuation all matter, but they rest on whether the $50M is real.

## Q
cat: Retention & churn
lvl: 1
q: Last year's customers had $10M of ARR. This year they have $10.8M, after $1.5M of expansion, $0.3M of downgrades and $0.4M of churn. What are NRR and GRR?
ok: NRR 108%, GRR 93%
no: NRR 115%, GRR 93%
no: NRR 108%, GRR 85%
no: NRR 93%, GRR 108%
exp: NRR = (10 + 1.5 − 0.3 − 0.4) ÷ 10 = 108%. GRR ignores expansion: (10 − 0.3 − 0.4) ÷ 10 = 93%.

## Q
cat: Retention & churn
lvl: 2
q: A self-serve product loses 4% of its customers every month. Roughly what share does it lose over a year?
ok: About 39%
no: 48%
no: About 25%
no: 4%
exp: Monthly churn compounds: 0.96^12 ≈ 0.61, so about 61% stay and 39% leave. Multiplying by 12 (48%) overstates it.

## Q
cat: Retention & churn
lvl: 2
q: NRR is still 110%, but GRR has fallen from 92% to 82%. What should worry you?
ok: Losses are rising, and upsell to a few accounts is hiding them
no: Nothing yet: NRR above 100% means that the base is still growing
no: New-customer sales are slowing down, which is pulling GRR lower
no: Customers are upgrading too fast, which makes NRR unreliable
exp: NRR blends expansion with losses. GRR isolates the leak, and a 10-point drop means more customers are leaving or shrinking.

## Q
cat: Unit economics
lvl: 1
q: CAC is $9,000. A new customer pays $750 a month at an 80% gross margin. What is the CAC payback?
ok: 15 months
no: 12 months
no: 9.6 months
no: 20 months
exp: Payback = CAC ÷ (MRR × gross margin) = 9,000 ÷ 600 = 15 months. Ignoring gross margin gives 12, which flatters the business.

## Q
cat: Unit economics
lvl: 2
q: ARPA is $400 a month, gross margin 75%, monthly churn 2.5% and CAC $6,000. What is the LTV:CAC ratio?
ok: 2:1
no: 2.7:1
no: 4:1
no: 1.5:1
exp: LTV = 400 × 0.75 ÷ 0.025 = $12,000, so LTV:CAC = 12,000 ÷ 6,000 = 2. Leaving out gross margin gives 2.7, an easy mistake.

## Q
cat: Unit economics
lvl: 2
q: Your AI feature is popular, but heavy users cost more in inference than they pay. What is the best first move?
ok: Include an allowance in each plan, and charge credits above it
no: Raise the price of every plan to cover the average cost of the AI
no: Limit the feature to the top plan until inference gets cheaper
no: Move the feature to a cheaper model for every customer
exp: Protect margin where the cost arises, in heavy usage, without taxing light users. A blanket price rise does tax them, gating hides something popular, and one cheap model for everyone risks quality; routing only the simple requests to it is a good second step.

## Q
cat: Efficiency & profitability
lvl: 1
q: A SaaS company grows 25% a year with a free-cash-flow margin of 10%. Does it meet the Rule of 40?
ok: No: it scores 35
no: Yes: it scores 40
no: Yes: growth above 20% is enough
no: It can't be judged without EBITDA
exp: Rule of 40 = growth + margin = 25 + 10 = 35. It needs faster growth or a fatter margin to pass.

## Q
cat: Efficiency & profitability
lvl: 2
q: A start-up burned $27M last year and added $12M of net new ARR. What is its burn multiple, and how does it rate?
ok: 2.25: suspect
no: 0.44: amazing
no: 2.25: great
no: 0.44: suspect
exp: Burn multiple = net burn ÷ net new ARR = 27 ÷ 12 = 2.25. On David Sacks's scale, 2–3 is suspect.

## Q
cat: Efficiency & profitability
lvl: 2
q: Last quarter's sales and marketing spend was $5M, and this quarter's net new ARR is $2M. What does the magic number suggest?
ok: 0.4: fix sales efficiency before spending more
no: 2.5: spend more on sales and marketing now
no: 0.4: above the benchmark, so keep spending
no: 2.5: fix sales efficiency before spending more
exp: Magic number = 2 ÷ 5 = 0.4. Below about 0.5, extra sales spend buys too little ARR; fix efficiency first.

## Q
cat: Go-to-market
lvl: 1
q: Your quarterly new-ARR target is $3M and your win rate by value is 25%. Roughly how much qualified pipeline do you need?
ok: $12M
no: $3.75M
no: $750K
no: $6M
exp: Pipeline needed ≈ target ÷ win rate = 3 ÷ 0.25 = $12M, which is 4× coverage, before any buffer for deals that slip.

## Q
cat: Go-to-market
lvl: 1
q: Which motion fits a $250K-a-year platform that holds core customer data and needs IT, security and procurement sign-off?
ok: Sales-led, with solutions engineers and a structured evaluation
no: Product-led, with a free tier and upgrades inside the product
no: Inside sales, with reps closing deals by phone within two weeks
no: Marketing-led, with webinars that end in an online checkout
exp: High ACV, many stakeholders and compliance checks need people to guide the deal. Self-serve suits low prices and single users.

## Q
cat: Go-to-market
lvl: 2
q: A product-led tool sees 40 active users from one large bank, all on free plans. What should the team do?
ok: Have a rep offer an enterprise plan with SSO and admin controls
no: Cap free seats for each company, so that the bank has to upgrade
no: Leave them alone until usage has reached the whole department
no: Send all 40 users an in-app discount for the paid plan
exp: Concentrated usage inside one company is the classic product-qualified lead. A bank buys centrally, so 40 individual discounts miss the buyer; SSO, controls and the security review are what you're selling.

## Q
cat: Go-to-market
lvl: 2
q: A deal has a keen champion, but nobody has met the budget holder and procurement hasn't started, two weeks before quarter end. What is the honest forecast call?
ok: Take it out of commit: there's no economic buyer or paper process
no: Keep it in commit, because the champion has confirmed the date
no: Keep it in commit, but offer a discount that expires at quarter end
no: Keep it in commit, and ask the champion to chase procurement
exp: MEDDICC in action: deals stall on missing economic buyers and procurement steps. Forecast on evidence, not enthusiasm.

## Q
cat: Go-to-market
lvl: 2
q: An account executive's on-target earnings are $160K. Using a common rule of thumb, what annual quota would you expect?
ok: $640K–$800K (4–5× OTE)
no: $160K–$200K (about 1× OTE)
no: $320K–$400K (2–2.5× OTE)
no: $1.6M–$2M (10–12× OTE)
exp: Quotas are often set at about 4–5× on-target earnings, so sales pay stays a sensible share of the new ARR it brings in.

## Q
cat: Go-to-market
lvl: 2
q: Your reps are paid only on new bookings, and churn among first-year customers is rising. Which compensation change helps most?
ok: Tie part of commission to retention, with clawbacks for early churn
no: Pay commission when the invoice is paid, not when the deal is signed
no: Raise the commission rate on multi-year contracts signed up front
no: Lower quotas, so that reps can be choosier about the deals they take
exp: Paying only for new bookings rewards bad-fit deals. Linking pay to retention makes reps care whether the customer stays; longer contracts only delay the churn.

## Q
cat: Pricing & packaging
lvl: 1
q: Which is the best value metric for a customer-messaging platform?
ok: Messages handled, because value and cost both grow with them
no: Admin users, because every customer understands per-seat pricing
no: A flat fee by company size, because it makes bills predictable
no: Integrations connected, because more of them means more value
exp: A good value metric rises with the value the customer gets, is easy to predict, and keeps your margin intact as usage grows.

## Q
cat: Pricing & packaging
lvl: 1
q: You charge $50 a month or $500 a year. What discount does the annual plan give?
ok: About 17%
no: About 10%
no: About 20%
no: About 8%
exp: Twelve months cost $600 on the monthly plan. 500 ÷ 600 ≈ 0.83, so the discount is about 16.7%: two months free.

## Q
cat: Pricing & packaging
lvl: 2
q: AI agents now resolve half your customers' support tickets, and customers are cutting agent seats at renewal. Which pricing change best protects revenue?
ok: A platform fee plus a price for each ticket the AI resolves
no: A higher price per seat, to make up for the seats you're losing
no: A minimum number of seats written into every renewal contract
no: The AI agent sold as one more seat, at the normal seat price
exp: Seat compression breaks per-seat pricing when software does the work. Pricing the work done keeps revenue tied to value; higher seat prices and minimums push customers to cut faster or leave.

## Q
cat: Pricing & packaging
lvl: 2
q: A freemium product has 100,000 signups and a 1% free-to-paid rate. What is the best first lever?
ok: Find the action that predicts paying, and get more new users to it
no: Shorten the free plan to 14 days, so that users have to decide sooner
no: Spend more on ads, so that the 1% applies to a much larger base
no: Email every free user a limited-time discount to upgrade
exp: Conversion follows activation. Fixing the path to the aha moment lifts revenue without buying more traffic.

## Q
cat: Customer success
lvl: 1
q: A new enterprise customer has used 15% of its licensed seats after three months. What should customer success do?
ok: Find the blockers with the sponsor and run a dated adoption plan
no: Offer to cut the seat count now, to show that you're on their side
no: Share more training videos, and check the numbers near renewal
no: Raise it with the sponsor at the next yearly business review
exp: Low licence utilisation predicts downgrades and churn, and months before renewal is the time to fix it. Offering fewer seats concedes the revenue before you've tried.

## Q
cat: Customer success
lvl: 2
q: Which signal best predicts that a B2B account won't renew?
ok: Falling active usage, and the executive sponsor has left
no: A spike in support tickets in the month after a new release
no: Repeated questions about what's on the product roadmap
no: A new user group that wants its own training sessions
exp: Usage decline and losing the sponsor are among the strongest churn signals. Tickets after a release and roadmap or training questions usually come from engaged customers.

## Q
cat: Product & platform
lvl: 1
q: Your SLA promises 99.9% monthly uptime. Roughly how much downtime does that allow in a 30-day month?
ok: About 43 minutes
no: About 8.8 hours
no: About 4 minutes
no: About 3 hours
exp: A 30-day month has 43,200 minutes; 0.1% of that is about 43 minutes. 8.8 hours is the allowance for a whole year.

## Q
cat: Product & platform
lvl: 2
q: An insurer will buy only if its data stays in India and it can audit your controls. What is the best response?
ok: Offer an India region, share your audit reports and agree audit rights
no: Explain that encryption makes the location of the data irrelevant
no: Offer a private, on-premise copy of the product just for them
no: Share your certificates, and ask them to waive the audit clause
exp: Regulated buyers in India need data residency, evidence of controls and audit rights. They can't waive a regulator's rule, and a one-off on-premise copy costs you for as long as they stay.

## Q
cat: Security & compliance
lvl: 1
q: A prospect asks for your SOC 2 Type II report. What does Type II show that Type I doesn't?
ok: That the controls worked over a period, not just on one day
no: That the controls were designed to meet a much stricter standard
no: That independent testers found no critical weaknesses
no: That the company is also certified to ISO/IEC 27001
exp: Type I tests design at a point in time; Type II tests that the controls operated effectively over a period, typically 6–12 months.

## Q
cat: SaaS in India
lvl: 2
q: A company uses your SaaS to store its customers' personal data. Under India's DPDP Act, who is accountable, and what does that mean for you?
ok: The company stays accountable and passes duties to you by contract
no: You both become data fiduciaries and share the liability equally
no: You're accountable, because the data sits on your servers
no: The cloud provider is accountable, because it hosts the data
exp: The company is the data fiduciary: it decides why and how the data is processed, and it stays responsible. You're a data processor, so security, breach and deletion duties reach you through the contract.

## Q
cat: SaaS in India
lvl: 2
q: You detect a ransomware attack on your production systems in India. Under CERT-In's 2022 directions, how quickly must you report it to CERT-In?
ok: Within six hours of noticing it
no: Within 24 hours of confirming it
no: Within 72 hours of noticing it
no: Within 30 days of fixing it
exp: CERT-In's April 2022 directions set a six-hour reporting window. Seventy-two hours is the GDPR deadline for notifying a regulator.

## Q
cat: Finance & valuation
lvl: 1
q: A customer prepays $240K on 1 January for a 12-month subscription. How much deferred revenue remains at 31 March?
ok: $180K
no: $60K
no: $240K
no: $0
exp: Three months have been earned ($60K of revenue), so nine months ($180K) remain as deferred revenue.

## Q
cat: Finance & valuation
lvl: 2
q: Two SaaS companies have $100M of ARR. A grows 35% with 118% NRR; B grows 12% with 96% NRR. Which statement is most accurate?
ok: A deserves a much higher multiple: it grows faster and compounds
no: They deserve similar multiples, because their ARR is the same
no: B deserves the higher multiple, because its growth is safer
no: It can't be said without knowing each company's current profit
exp: Growth and net retention are the biggest drivers of SaaS multiples. NRR above 100% means A grows even before winning new customers.

## Q
cat: Finance & valuation
lvl: 2
q: A SaaS company shows a 90% gross margin, but it books customer support under sales and marketing. What should you do?
ok: Move support into cost of revenue, then compare it with peers
no: Accept it, because the auditors have approved the accounts
no: Ignore gross margin, and compare growth rates instead
no: Take off ten points, which is the usual size of support
exp: Support is part of delivering the service, so leaving it out flatters the margin. Rebuild the number on the same basis for every company before you compare them.

## Q
cat: Finance & valuation
lvl: 2
q: How can a SaaS company that loses $20M a year still generate cash?
ok: Customers pay a year ahead, and stock-based pay costs no cash
no: Losses are only an estimate until the year-end audit is done
no: Investors' money is counted as cash flow from operations
no: Servers are rented, so there's never any capital spending
exp: Deferred revenue brings cash in before it's earned, and stock-based compensation is an expense without a payment. Check how much of the cash flow depends on each.

## Q
cat: Security & compliance
lvl: 2
q: A former employee of your customer can still use your product a month after leaving. Which feature is built to prevent this?
ok: SCIM, which removes the account when the customer's IT does
no: RBAC, which limits what each type of user is able to see
no: MFA, which asks for a second code as well as a password
no: SSO, which gives each user one login for all of their apps
exp: SCIM syncs joiners and leavers from the customer's identity system. SSO blocks new logins once the company account is disabled, but it doesn't remove the user, their API keys or any local password.

## Q
cat: Security & compliance
lvl: 2
q: A prospect says, "You host on AWS, so AWS handles security." What is the right reply?
ok: "AWS secures the cloud; we secure our app and your data in it."
no: "That's right, and AWS's certificates cover our product as well."
no: "You're responsible, because you decide which data goes into it."
no: "We're responsible for all of it, including AWS's data centres."
exp: This is the shared responsibility model: the provider secures the infrastructure, the SaaS vendor its application and configuration, and the customer its own users and access settings.

## Q
cat: SaaS in India
lvl: 2
q: A US company sells in India at its US price of $50 a seat, and mid-sized firms aren't buying. What is the best pricing move?
ok: Set an India price in rupees, with a plan built for local needs
no: Keep the list price, and give a large discount to anyone who asks
no: Convert the price to rupees at the current exchange rate
no: Give the product away for a year to build up market share
exp: Willingness to pay differs by market, so localise the price and the packaging, and bill in rupees with GST. Ad hoc discounts teach everyone to ask, and a cheaper plan needs fences so that it doesn't leak into other markets.

## Q
cat: Customer success
lvl: 2
q: Two accounts pay the same. A has high usage and an unhappy admin; B has low usage and a friendly sponsor. Which is the bigger churn risk?
ok: B: low usage means that there's little value to renew
no: A: an unhappy admin usually decides on the renewal
no: A: high usage means more tickets and higher costs
no: Neither: accounts that pay the same renew alike
exp: Goodwill doesn't survive a budget review when nobody uses the product. Fix A's complaint this week, and build an adoption plan for B.

## Q
cat: Product & platform
lvl: 3
q: An enterprise buyer wants its own single-tenant copy of your product. What should you weigh up before you agree?
ok: Every separate copy has to be patched, monitored and supported
no: Single-tenant software is always less secure than multi-tenant
no: A separate copy can't connect to the customer's other systems
no: Customers with their own copy can't be charged a higher price
exp: Separate copies undo the economics of SaaS: upgrades, support and gross margin all get worse. If a few regulated customers need one, price it for what it costs.

## Q
cat: Go-to-market
lvl: 3
q: CAC payback is 11 months for small firms and 26 months for enterprises. Should you stop selling to enterprises?
ok: Not yet: compare retention and expansion before you decide
no: Yes: capital should go wherever the payback is shortest
no: No: larger customers are always more profitable over time
no: Yes: a payback of over 24 months never earns a return
exp: Payback ignores what happens afterwards. Enterprises that stay for eight years and double their spend can be worth far more than small firms that leave after two.

# mentalist

## Q
cat: Observation
lvl: 1
q: You walk into a client's office for the first time and have ten seconds before people greet you. What gives you the most useful picture?
ok: Scan the whole scene, then the people, then the details, then what's missing
no: Find the most senior person and study their expression and posture closely
no: Let your eyes wander freely and trust your gut to flag what matters
no: Pick one striking object in the room and use it later as an opening for small talk
exp: A fixed order covers everything once. Letting your eyes wander feels natural, but attention jumps to whatever is bright or moving and skips the rest.

## Q
cat: Observation
lvl: 1
q: Which of these is something you saw, not something you assumed?
ok: He looked at the door three times in the first five minutes
no: He was in a hurry to leave before the meeting had even started
no: He was bored by the presentation and wanted it to be over soon
no: He was nervous about being late for something more important
exp: Only the first could be confirmed by a camera. The others are explanations for it, and there are plenty more: a visitor, a noise, a habit.

## Q
cat: Observation
lvl: 2
q: A colleague sends back your deck and says "just tiny edits". A wrong number could be costly. What's the safest check?
ok: Run a version comparison and look at every change it lists
no: Read it through once slowly, since you know the deck well
no: Ask them to confirm by message that no figures were changed
no: Check only the summary slide, where any wrong number would show up
exp: People miss even large changes after an interruption, and they feel sure they wouldn't. A comparison doesn't rely on your memory, or on your colleague's.

## Q
cat: Observation
lvl: 2
q: A proposal covers benefits, timeline and team in detail. What would a trained observer mention first?
ok: It says nothing at all about the cost, or about what could go wrong
no: The timeline looks tight for a team of that particular size
no: The benefits section is longer than the other two combined
no: The team page lists two names that don't appear anywhere on the timeline
exp: What's missing never catches the eye, so few people say it. Asking what you'd expect to see is often the quickest way to a point nobody else has raised.

## Q
cat: Observation
lvl: 2
q: You want an accurate account of an argument from someone who saw it. Which question distorts their memory least?
ok: "What did you see and hear after the door opened?"
no: "How loudly was he shouting when he came in?"
no: "Did she look frightened when he came in?"
no: "How long did it take before he lost control?"
exp: The others slip in facts: shouting, fear, losing control. In Loftus and Palmer's 1974 study, changing one verb in a question changed the speed people remembered.

## Q
cat: Memory Systems
lvl: 1
q: You need to remember a 12-item list for the next hour, in order, with nothing to write on. What works best?
ok: Turn each item into a picture and link it to the next
no: Repeat the whole list under your breath until you need it
no: Learn the first letters and hope that the rest follows them
no: Group the items by how important each one is to the task
exp: Vivid linked pictures hold both the items and the order. Repetition works only while you keep doing it, and one interruption wipes it.

## Q
cat: Memory Systems
lvl: 1
q: You meet eight people at an event and want to know their names tomorrow. What matters most?
ok: Recalling each name yourself after a minute, five and thirty
no: Hearing each name clearly and saying it back straight away
no: Finding a clever rhyme or picture for every one of the names
no: Reading the list of attendees again just before you go to bed
exp: All of these help a little, but bringing the name back yourself at growing gaps helps most. A 2019 review of name-learning research favoured spaced recall over picture tricks.

## Q
cat: Memory Systems
lvl: 2
q: In the major system, 3 is m, 2 is n, 1 is t or d and 4 is r. Which word stands for 32?
ok: Moon
no: Name
no: Tent
no: Rome
exp: M is 3 and n is 2, so "moon" is 32. "Name" is 23, "tent" is 121 and "Rome" is 43. Vowels don't count.

## Q
cat: Memory Systems
lvl: 2
q: Someone asks how you recited 15 objects forwards and then backwards. What makes the backwards part easy?
ok: You walk the same route the other way, picking up each one as you pass
no: You learned the list twice, once in each of the two directions
no: You remember the last few items best, so you start from those
no: You repeat the whole list forwards in your head before saying each item
exp: In a memory palace each item has a place, so the direction doesn't matter. That's why performers finish with it: it looks impossible and costs nothing.

## Q
cat: Memory Systems
lvl: 2
q: You have a ten-minute talk tomorrow and want to do it without notes. What's the best preparation?
ok: Learn the first and last lines, and one picture for each point between
no: Memorise the full script so that you never have to search for a word
no: Put the full text on the slides, so the notes are always behind you
no: Keep it unprepared so that it sounds natural, and trust the moment
exp: Pictures hold the order while you find fresh words. A full script sounds recited, and one lost word can stop you completely.

## Q
cat: Memory Systems
lvl: 3
q: A colleague trained with a memory palace for six weeks and doubled his word recall. He now expects to remember faces better as well. What's likely?
ok: Little change, unless he also practises with faces and names
no: A clear gain, because a stronger memory helps everything
no: A clear loss, because the palace leaves no room for faces
no: A gain that shows only after several more months of lists
exp: Training improves the thing you train. Research on brain training finds little spill-over to other abilities, so practise names and faces directly.

## Q
cat: Lightning Maths
lvl: 1
q: What is 11 × 76?
ok: 836
no: 766
no: 786
no: 876
exp: 7 + 6 = 13. Put the 3 in the middle and carry the 1: 7 + 1 = 8, so 836.

## Q
cat: Lightning Maths
lvl: 1
q: You're asked for 36% of 25 in a meeting. What's the quickest route?
ok: Flip it round: 25% of 36 is a quarter of 36, so 9
no: Take 10% three times, then add 6% on top: 9.5
no: Round it up to 40% of 25 and then say about 11
no: Multiply 36 by 25 on paper, then divide by 100
exp: x% of y equals y% of x, so pick the easier way round. The first wrong route has the right idea but slips: 10% of 25 is 2.5, so 30% is 7.5 and 6% is 1.5, which makes 9.

## Q
cat: Lightning Maths
lvl: 2
q: Someone cubes a two-digit number and reads out 117,649. What was it?
ok: 49
no: 43
no: 47
no: 59
exp: It ends in 9, so the root ends in 9. 117 lies between 64 (4³) and 125 (5³), so it starts with 4. That's 49.

## Q
cat: Lightning Maths
lvl: 2
q: In 2026 the key day is Saturday. What day of the week is 20 June 2026?
ok: Saturday
no: Friday
no: Sunday
no: Thursday
exp: 6 June (6/6) is a Saturday. Add 14 days and you're at 20 June, so it's a Saturday too.

## Q
cat: Lightning Maths
lvl: 2
q: A teammate says 47 × 53 = 2,481. You check it by casting out nines. What do you find?
ok: It's wrong: 2 × 8 gives 7, but 2,481 gives 6
no: It's right: both sides come out as 6, so they match
no: It's wrong, because two odd numbers can't give an odd one
no: It can't be checked this way, as both numbers are prime
exp: 47 → 11 → 2 and 53 → 8. 2 × 8 = 16 → 7. But 2,481 → 15 → 6. They don't match, so there's a mistake. The answer is 50² − 3² = 2,491.

## Q
cat: Reading People
lvl: 1
q: A supplier avoids your eyes and touches his face while quoting a delivery date. What can you fairly conclude?
ok: Nothing yet, so ask him how he worked out the date
no: He's probably lying about the date, so ask for proof
no: He's hiding a delay, so add two weeks to your plan
no: He's uncomfortable with you, so bring in a colleague
exp: Judging lies from behaviour is right about 54% of the time. A question about how he got the date tells you far more than his hands do.

## Q
cat: Reading People
lvl: 1
q: A course teaches that people who look up to the right are lying. What does the research say?
ok: Three separate studies tested the claim and found no support for it
no: It works for right-handed people but not for left-handed ones
no: It works well, but only when it's combined with a change in the person's voice
no: It works for trained interviewers but not for other people
exp: Wiseman and colleagues tested it in 2012 and it failed each time, even for people who had been told what to look for.

## Q
cat: Reading People
lvl: 2
q: A normally talkative colleague goes quiet and leans back just as the budget comes up. What's the best response?
ok: Ask her an open question about the budget, then listen
no: Say to the group that she clearly dislikes the budget
no: Ignore it, because body language never means anything
no: Send her boss a message later, saying she isn't behind the plan
exp: Several signs, a change from her normal and a clear trigger: that earns a question, not a verdict. She may be worried about something you need to know.

## Q
cat: Reading People
lvl: 1
q: "You're sociable, but you also need time to yourself." Why does this feel so accurate?
ok: It's true of almost everyone, and people notice what fits
no: It's true of introverts, who are most likely to ask for it
no: It's based on how the person was behaving during the talk
no: It's flattering, and people accept anything that flatters them
exp: It covers both sides, so half of it always fits. In Bertram Forer's class, students gave one identical sketch 4.26 out of 5 for personal accuracy.

## Q
cat: Reading People
lvl: 2
q: A vendor's story about a missed deadline doesn't match an email you've seen. What do you do first?
ok: Ask him to walk you through it all before you mention the email
no: Show the email straight away so he can't deny it later
no: Tell him you know the truth and give him a chance to admit it
no: Say nothing for now, and check his other claims with someone else first
exp: Honest accounts fit evidence the person doesn't know you have; invented ones drift from it. Trained this way, interviewers got from 56% to 85% right in a 2006 study.

## Q
cat: Reading People
lvl: 2
q: Which sentence turns something you noticed into a useful conversation?
ok: "It sounds as if the date is what worries you. Have I got that right?"
no: "I can tell that you're worried about the date, so let's move it."
no: "You seem very tense today. Is everything all right between you two at home?"
no: "Your body language says no, so tell me what you really think."
exp: It's a guess they can correct. If you're right they feel understood; if you're wrong you still learn the truth. The others state a verdict or go somewhere too personal.

## Q
cat: Reading People
lvl: 3
q: A psychic told your friend five things and two were "amazing". What's the best question to ask her?
ok: "What were the other three things, and could they all fit most people?"
no: "How much did it cost, and would you go back a second time?"
no: "Do you think she looked you up online before you arrived for the session?"
no: "Do you think that some people really do have a gift for it?"
exp: People remember hits and forget misses. Counting the misses, and testing how general the hits were, explains most readings without needing any secret research.

## Q
cat: Influence & Showmanship
lvl: 2
q: You ask 100 people to name any number from 0 to 9. About how many say 7?
ok: 28
no: 10
no: 17
no: 52
exp: In Kubovy and Psotka's 1976 study it was about 28%. Pure chance would give 10. It's a good bet for a performer, but still wrong more often than it's right.

## Q
cat: Influence & Showmanship
lvl: 2
q: You're offering a "free choice" between three cards and your target is the middle one. They touch the left and middle cards. What do you say?
ok: "Good, we'll use those two", and take the right one away
no: "Good, we'll remove those", and leave the right one there
no: "Choose again, and touch only one card this time, please"
no: "Interesting! Most people touch the middle one first of all"
exp: Your target must stay in play, so the cards they touched become the ones you keep. If they'd touched the outer two, the same action would have meant "remove those".

## Q
cat: Influence & Showmanship
lvl: 1
q: A manager says a change "keeps 92% of customers happy". Before deciding, what should you do with that number?
ok: Turn it round, and ask how 8% unhappy customers sounds to you
no: Accept it, because the number is the same however it's said
no: Reject it, because a positive number is usually a sales pitch
no: Ask for the number to one decimal place before you use it
exp: Both versions are true, but they feel different, and in Tversky and Kahneman's study the wording alone reversed most people's choice. See both frames, then decide.

## Q
cat: Influence & Showmanship
lvl: 1
q: You need a favour from a busy colleague. Which ending makes a yes most likely, and is fair to them?
ok: "…and of course, you're free to say no."
no: "…and I'd really need it by tomorrow."
no: "…and you owe me one from last month."
no: "…and everyone else has already agreed."
exp: A 2013 review of 42 studies found that reminding people they can refuse raises agreement. The others might work once, but they spend goodwill.

## Q
cat: Influence & Showmanship
lvl: 1
q: Your presentation has one finding that matters more than all the others. How do you make sure it lands?
ok: Show it on its own, pause for two seconds, then say it once
no: Repeat it on every slide so that nobody can ever miss it
no: Save it for the appendix, where they can study it in detail
no: Put it in bold in the middle of your most detailed slide
exp: Silence and an empty slide point everyone's attention at one thing. A bold line on a crowded slide competes with everything around it.

## Q
cat: Influence & Showmanship
lvl: 2
q: You're about to try a number prediction in front of ten colleagues. What makes you look calm whatever happens?
ok: Having planned what you'll say for a hit, a near miss and a miss
no: Being completely certain of the method long before you begin the trick
no: Telling them beforehand that it only works about half of the time
no: Choosing a friend who'll say that you were right in any case
exp: Predictable choices are never certain. Planned endings turn a miss into part of the show, and the same habit works before a pitch or a negotiation.

## Q
cat: Sharper Thinking
lvl: 1
q: A colleague says, "Customers want an app." Which reply moves the discussion on most?
ok: "What do they want to do with it that they can't do now?"
no: "Our competitors have one, so I think we need it too."
no: "I disagree. Most of them never use the one we've got."
no: "Great idea. Shall we ask for a quote this week, then?"
exp: It's the first rung of the question ladder: clarify. The answer may point to something much cheaper than an app. The others argue or rush ahead with an unclear claim.

## Q
cat: Sharper Thinking
lvl: 2
q: Your team is sure the new system will go live on time. Eight of the last ten went live late. What's a sensible starting estimate?
ok: About 20% on time, then adjust for whatever is different this time
no: About 50% on time, because any project like this could go either way
no: About 90% on time, since the team knows this project best
no: No estimate until the testing phase has been completed
exp: Start from how often this kind of thing works out: 2 in 10. Then move up only for real differences, such as a smaller scope or a team that has done it before.

## Q
cat: Sharper Thinking
lvl: 2
q: You gave ten ranges you were "90% sure" of, and six contained the answer. What does that tell you?
ok: Your ranges are too narrow, so widen them next time
no: You were unlucky, since six is close enough to nine
no: You don't know enough, so avoid giving any ranges
no: Your ranges are too wide, so narrow them next time
exp: At 90% confidence, about nine of ten should contain the answer. Six means you were surer than your knowledge justified, which is the most common pattern.

## Q
cat: Sharper Thinking
lvl: 2
q: You disagree strongly with a proposal in a meeting. What's the most persuasive way to begin?
ok: State their case so well that they agree with your version of it
no: List the three weakest points of the proposal straight away
no: Say you like the idea, then bring up your concerns by email
no: Ask the most senior person there what they think about it first
exp: Once people feel understood they can listen. You also find out whether you've understood them, and you may find the part worth keeping.

## Q
cat: Sharper Thinking
lvl: 1
q: You want to come across as sharp in an email to senior people. What does the research suggest?
ok: Use short, common words, and get to your point in the first line
no: Use the technical terms, so they can see your expertise
no: Write a little more than you need to, so they can see the work behind it
no: Open with a quotation or a statistic that they won't know
exp: In Oppenheimer's 2006 experiments, needlessly complex wording made writers seem less intelligent, however good the essay was.

## Q
cat: Sharper Thinking
lvl: 2
q: You're stuck on a hard problem, and a director has solved something similar. You worry that asking will make you look weak. What does the evidence say?
ok: Asking for advice on a genuinely hard problem makes you look more able
no: Asking makes you look weaker, but the answer is worth the cost
no: Asking helps only if you offer something useful in return for it
no: Asking works by email, but in person it makes you look unprepared
exp: Brooks, Gino and Schweitzer found this in 2015. The person you ask thinks you're wise to come to them. It doesn't hold for things you could have looked up.

## Q
cat: Sharper Thinking
lvl: 2
q: A notebook and a pen cost ₹120 together. The notebook costs ₹100 more than the pen. What does the pen cost?
ok: ₹10
no: ₹20
no: ₹15
no: ₹5
exp: If the pen were ₹20, the notebook would be ₹120 and the total ₹140. At ₹10, the notebook is ₹110 and the total is ₹120. The first answer that comes to mind deserves a check.

## Q
cat: Sharper Thinking
lvl: 1
q: The meeting is ending and the discussion went in circles. What single contribution will people remember most?
ok: "So we're doing X because of Y, and Asha confirms the date by Friday."
no: "I think we've covered a lot of useful ground here today, everyone."
no: "Could we set up another meeting so that we can go through it again?"
no: "I had a slightly different view earlier, so let me explain that now."
exp: Decision, reason, next step. Whoever sums up a discussion shapes what everyone takes away from it.
