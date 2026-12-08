<!-- Data & Business Analysis track: platforms, systems and industry words. Facts checked December 2026.
     Interview questions for this track live in interview.md. -->

# SQL & Databases

## SQL order of execution
aka: logical query processing, query order
lvl: 1
def: SQL runs clauses in a different order from how you write them: FROM and JOIN, then WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, and finally LIMIT or FETCH.
why: It explains classic errors: you can't use a SELECT alias in WHERE, and filters on aggregates belong in HAVING.
ex: `WHERE total > 100` fails if `total` is a SELECT alias. Repeat the expression, or compute it in a CTE first.
rel: WHERE vs HAVING; Common table expression (CTE)

## WHERE vs HAVING
lvl: 1
def: WHERE filters rows before grouping; HAVING filters groups after aggregation.
why: Filtering early in WHERE is also faster, because fewer rows reach the GROUP BY.
ex: `SELECT channel, COUNT(*) FROM policies WHERE status = 'Lapsed' GROUP BY channel HAVING COUNT(*) > 500;`
rel: SQL order of execution

## SQL joins
aka: inner join, left join, full outer join, cross join
lvl: 1
def: INNER JOIN keeps rows that match in both tables; LEFT JOIN keeps every row of the left table, with NULLs where there's no match; FULL OUTER keeps all rows from both; CROSS JOIN returns every combination.
why: The most-tested SQL topic. Say which side you keep and why, and watch for duplicated rows when the join key isn't unique.
ex: `policies LEFT JOIN service_requests` keeps policies with no requests; `WHERE sr.policy_no IS NULL` then counts them.
rel: Anti-join and semi-join; Fan-out (join explosion)

## Anti-join and semi-join
aka: NOT EXISTS, EXISTS
lvl: 2
def: A semi-join keeps rows of A that have a match in B (EXISTS). An anti-join keeps rows of A with no match in B (NOT EXISTS, or LEFT JOIN … WHERE b.key IS NULL).
why: The pattern behind every "customers who never…" question. Prefer NOT EXISTS to NOT IN: NOT IN returns nothing if the subquery contains a NULL.
ex: Customers with no app login in 90 days: `SELECT c.id FROM customers c WHERE NOT EXISTS (SELECT 1 FROM logins l WHERE l.cust_id = c.id AND l.ts >= SYSDATE - 90);`
rel: SQL joins; NULL handling

## Fan-out (join explosion)
aka: row duplication, many-to-many join, double counting
lvl: 2
def: Joining on a key that repeats on both sides multiplies rows, so sums and counts come out inflated.
why: A top reason a dashboard disagrees with finance. Check row counts before and after each join, and aggregate to the join's grain first.
ex: Joining premiums (one row per policy) to service requests (many per policy) and then summing premium counts each policy once per request.
rel: SQL joins; Grain; Primary and foreign keys

## Window functions
aka: analytic functions, OVER clause, PARTITION BY
lvl: 2
def: Calculations across related rows that don't collapse them: `function() OVER (PARTITION BY … ORDER BY …)`. They include ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD, running SUM, moving averages and NTILE.
why: Interview favourites: top N per group, running totals, month-on-month change, first and last events, and de-duplication.
ex: Latest request per policy: `ROW_NUMBER() OVER (PARTITION BY policy_no ORDER BY created_at DESC) = 1`, filtered in an outer query.
rel: ROW_NUMBER vs RANK vs DENSE_RANK; LAG and LEAD

## ROW_NUMBER vs RANK vs DENSE_RANK
lvl: 2
def: They differ on ties. ROW_NUMBER gives 1, 2, 3, 4 (ties broken arbitrarily); RANK gives 1, 2, 2, 4 (skips a number); DENSE_RANK gives 1, 2, 2, 3 (no gaps).
why: "Second-highest salary" and "top 3 per region" depend on how ties should count. Say which one you chose and why.
ex: Second-highest premium, ties counted once: rank with `DENSE_RANK() OVER (ORDER BY premium DESC)` in a subquery and keep rank 2.
rel: Window functions

## LAG and LEAD
lvl: 2
def: Read a value from the previous row (LAG) or the next row (LEAD) in the window's order.
why: Month-on-month growth, time between events and repeat-contact detection, all without self-joins.
ex: Repeat requests within 7 days: `created_at - LAG(created_at) OVER (PARTITION BY policy_no ORDER BY created_at) <= 7`.
rel: Window functions; Repeat contact rate

## Common table expression (CTE)
aka: WITH clause, recursive CTE
lvl: 1
def: A named subquery defined with WITH at the start of a query. A recursive CTE can walk hierarchies such as an org chart.
why: It makes long analyses readable step by step, which interviewers notice, and lets you reuse a step.
ex: `WITH monthly AS (SELECT TRUNC(created_at, 'MM') m, COUNT(*) n FROM srs GROUP BY TRUNC(created_at, 'MM')) SELECT m, n, n - LAG(n) OVER (ORDER BY m) AS change FROM monthly;`
rel: SQL order of execution

## NULL handling
aka: COALESCE, NVL, IS NULL, three-valued logic
lvl: 1
def: NULL means unknown, so any comparison with NULL is neither true nor false. COUNT(column) skips NULLs while COUNT(*) doesn't, and AVG ignores them. COALESCE (or Oracle's NVL) swaps in a default.
why: Silent NULLs cause many wrong numbers: `WHERE channel <> 'Agency'` also drops rows where channel is NULL.
ex: Profile missing data with `SUM(CASE WHEN mobile IS NULL THEN 1 ELSE 0 END)` per source system.
rel: Data profiling; Anti-join and semi-join

## CASE WHEN
aka: conditional aggregation, CASE expression
lvl: 1
def: SQL's if-then-else. Inside SUM or COUNT it splits categories into columns, which is called conditional aggregation.
why: It builds funnels and segment splits in one pass instead of several queries.
ex: `SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) / COUNT(*) AS delivery_rate`
rel: Funnel analysis

## Oracle SQL essentials
aka: Oracle, PL/SQL, ROWNUM, FETCH FIRST, NVL, DECODE, SYSDATE
lvl: 2
def: Oracle's dialect: dates with SYSDATE, TRUNC(date, 'MM') and ADD_MONTHS; NVL and DECODE; FETCH FIRST n ROWS ONLY (12c and later) or the older ROWNUM for top N; DUAL for one-row selects; and PL/SQL for procedural code.
why: Interviews often use generic SQL, so translate fluently between dialects: LIMIT in PostgreSQL and MySQL, TOP in SQL Server, FETCH FIRST in Oracle.
ex: `SELECT * FROM srs ORDER BY created_at DESC FETCH FIRST 10 ROWS ONLY;`
rel: SQL order of execution; Date and time pitfalls

## Date and time pitfalls
aka: fiscal year, time zones, BETWEEN with dates
lvl: 2
def: Common traps: BETWEEN with timestamps misses most of the last day, month ends (31 January plus one month), time zones (UTC vs IST) and fiscal years (April to March in India).
why: Off-by-one-day errors are the most common cause of "your number doesn't match mine".
ex: For November use `created_at >= DATE '2026-11-01' AND created_at < DATE '2026-12-01'` rather than BETWEEN.
rel: Oracle SQL essentials; Time series basics

## Indexes
aka: index, B-tree index
lvl: 2
def: A sorted lookup structure that lets the database find rows without scanning the whole table. It speeds up reads but slows writes and takes space.
why: The first answer to "this query is slow": filter on indexed columns, don't wrap them in functions (which can stop the index being used) and check the plan.
ex: `WHERE TRUNC(created_at) = DATE '2026-12-01'` may skip an index on created_at; a range on created_at can use it.
rel: Query execution plan

## Query execution plan
aka: EXPLAIN PLAN, query plan
lvl: 3
def: The database's chosen strategy for a query: access paths (full scan or index), join methods (nested loop, hash, merge), and estimated rows and cost.
why: It shows why a query is slow instead of guessing.
ex: A full scan of a 50-million-row table inside a nested loop is the usual culprit.
rel: Indexes

## Normalisation
aka: normalization, 1NF, 2NF, 3NF, denormalisation
lvl: 2
def: Organising tables so each fact is stored once: atomic values (1NF), no dependency on part of a composite key (2NF) and no dependency between non-key columns (3NF). Analytics models often denormalise on purpose for speed.
why: It explains why operational systems have many narrow tables and warehouses have wide ones.
rel: OLTP vs OLAP; Star schema

## Primary and foreign keys
aka: primary key, foreign key, surrogate key, natural key
lvl: 1
def: A primary key uniquely identifies a row; a foreign key points to a primary key in another table. A surrogate key is a system-generated ID; a natural key is a business ID such as a policy number.
why: Knowing the true key is the first step in any join and the cure for fan-out.
rel: Fan-out (join explosion); Grain

## Views vs materialised views
aka: view, materialized view
lvl: 2
def: A view is a saved query that runs each time it's used; a materialised view stores the result and refreshes on a schedule or on change.
why: Materialised views make heavy dashboards fast; the trade-off is how fresh the data is.
rel: Import vs DirectQuery vs Direct Lake

# Data Modelling & Warehousing

## OLTP vs OLAP
lvl: 1
def: OLTP systems run the business: many small, fast writes on normalised tables. OLAP systems analyse it: large scans and aggregations, often on columnar, denormalised data.
why: Never point heavy analytics at the live policy or core banking database; use a warehouse or reporting copy.
rel: Data warehouse; Normalisation

## Star schema
aka: dimensional model, Kimball
lvl: 1
def: A central fact table of events or measurements surrounded by dimension tables (date, customer, product, channel) joined on keys.
why: The model Power BI and most BI tools are built for: simpler DAX, faster queries and fewer wrong totals.
ex: A service-request fact (date, policy, channel, request type, hours to close) with date, policy and channel dimensions.
rel: Fact vs dimension tables; Grain; Snowflake schema

## Fact vs dimension tables
aka: fact table, dimension table
lvl: 1
def: Fact tables hold numeric measures at a stated grain (premium, count, minutes). Dimension tables hold descriptive attributes to slice by (channel, region, product).
why: A clean split avoids many-to-many relationships and double counting.
rel: Star schema; Grain

## Grain
aka: granularity, level of detail
lvl: 1
def: What one row of a table represents: one policy, one payment, one service request, or one policy per month.
why: State the grain before you join or aggregate; most wrong totals come from mixing grains.
ex: Premium due per policy-month can't be added to request counts per request until both are aggregated to policy-month.
rel: Fan-out (join explosion); Fact vs dimension tables

## Snowflake schema
lvl: 2
def: A star schema whose dimensions are split into sub-dimensions, for example product into product and product category.
why: It saves storage but adds joins, so most BI teams flatten it back into a star.
rel: Star schema

## Slowly changing dimension (SCD)
aka: SCD type 1, SCD type 2
lvl: 2
def: Ways to handle attributes that change over time. Type 1 overwrites (no history); Type 2 adds a new row with valid-from and valid-to dates (full history); Type 3 keeps a previous-value column.
why: If a customer moves branch, Type 2 lets past requests stay with the branch that handled them at the time.
rel: Star schema; Fact vs dimension tables

## Data warehouse
aka: DWH, EDW, enterprise data warehouse
lvl: 1
def: A central, structured store of cleaned and integrated data from many source systems, built for reporting and analysis.
why: It's the single source of truth that dashboards should read from.
rel: Data lake; Lakehouse; ETL vs ELT

## Data lake
lvl: 1
def: Cheap storage for raw data in any format (files, logs, JSON, images), kept as it arrives until someone needs it.
why: Flexible, but it becomes a "data swamp" without a catalogue and governance.
rel: Lakehouse; Data catalogue

## Lakehouse
aka: data lakehouse
lvl: 2
def: Data-lake storage with warehouse features on top. Open table formats add transactions, schemas and versioning, so BI and AI can share one copy of the data.
why: It's the architecture behind Databricks, Microsoft Fabric's OneLake and Snowflake's support for Iceberg tables.
rel: Open table formats (Delta, Iceberg); Medallion architecture; Data warehouse

## Medallion architecture
aka: bronze silver gold
lvl: 2
def: Data organised in layers by quality: bronze (raw, as ingested), silver (cleaned and conformed) and gold (business-ready tables and aggregates).
why: Common vocabulary in Databricks and Fabric projects, and it tells you where a number came from.
rel: Lakehouse; Data pipeline

## ETL vs ELT
aka: ETL, ELT, extract transform load
lvl: 1
def: ETL transforms data before loading it into the warehouse. ELT loads raw data first and transforms it inside the warehouse with SQL, which is the usual pattern on cloud platforms.
why: It explains modern tool choices and where business logic lives.
rel: dbt; Fivetran; Data pipeline

## Data pipeline
aka: pipeline, orchestration, batch vs streaming
lvl: 1
def: Automated steps that move and transform data, either on a schedule (batch) or continuously (streaming), with monitoring and retries. Orchestrators such as Airflow or Fabric Data Factory run them.
why: "How does data get into your dashboard?" is a common question: describe the source, frequency, transformations, checks and owner.
rel: ETL vs ELT; Change data capture (CDC); Apache Airflow

## Change data capture (CDC)
lvl: 3
def: Copying only the rows that changed in a source system (inserts, updates and deletes), usually by reading the database log, instead of reloading everything.
why: It gives near-real-time dashboards without loading the source system.
rel: Data pipeline; Streaming data

## Semantic layer
aka: metrics layer, semantic model, headless BI
lvl: 2
def: A business-friendly layer over the data that defines metrics, dimensions and joins once (for example "13th-month persistency" or "active customer"), so every dashboard, spreadsheet and AI agent uses the same logic.
why: In 2026 it's also what grounds AI analytics: Power BI semantic models, Tableau Semantics, Snowflake Semantic Views and Databricks Metric Views all feed natural-language agents.
rel: Text-to-SQL (NL2SQL); Agentic analytics; Power BI semantic model

# BI & Visualisation

## Power BI
aka: Power BI Desktop, Power BI Service
lvl: 1
def: Microsoft's BI tool: Power Query to get and shape data, a semantic model with DAX measures, reports built in Desktop, and sharing, refresh and security in the Power BI Service, which now runs inside Microsoft Fabric.
why: The most requested BI skill alongside SQL and Excel. Its certification is PL-300 (Power BI Data Analyst Associate).
rel: DAX; Power Query (M); Power BI semantic model; Microsoft Fabric

## Power Query (M)
aka: Power Query, M language, Get & Transform
lvl: 1
def: The data-preparation engine in Power BI and Excel: a recorded series of steps (filter, merge, unpivot, change type) written in the M language and replayed on every refresh.
why: Do row-level cleaning here or in SQL rather than in DAX calculated columns. Query folding pushes steps back to the database for speed.
ex: Unpivot twelve month columns into rows so a date table can drive the report.
rel: Query folding; Power BI

## Query folding
lvl: 3
def: Power Query translating your steps into one native query (for example SQL) that the source database runs, instead of pulling every row into Power BI first.
why: The fix for slow refreshes and memory errors on big tables. Some steps break folding, so filter rows and remove columns early.
rel: Power Query (M); Incremental refresh

## DAX
aka: Data Analysis Expressions
lvl: 2
def: The formula language of Power BI, Analysis Services and Power Pivot, used for measures, calculated columns and calculated tables. Key functions include CALCULATE, FILTER, ALL, SUMX, DIVIDE and time intelligence such as DATESYTD and SAMEPERIODLASTYEAR.
why: Interviews test whether you understand evaluation context, not whether you remember syntax.
ex: `Persistency 13M = DIVIDE([Policies renewed at 13M], [Policies due at 13M])`
rel: Measure vs calculated column; CALCULATE and filter context

## Measure vs calculated column
aka: measures, calculated columns
lvl: 2
def: A calculated column is computed row by row at refresh and stored in the model, using memory. A measure is computed when a visual asks for it, for whatever filters apply.
why: Use measures for aggregations. Calculated columns over hundreds of thousands of rows bloat the model and can exhaust memory in Power BI Desktop; build static columns in SQL or Power Query instead.
ex: Ratios, percentage shares and year-on-year growth should be measures.
rel: DAX; Power Query (M)

## CALCULATE and filter context
aka: CALCULATE, filter context, row context, context transition
lvl: 3
def: Filter context is the set of filters on a calculation (slicers, the rows of a visual, filters inside CALCULATE). Row context is the current row in a calculated column or iterator. CALCULATE evaluates an expression under a modified filter context and turns row context into filter context (context transition).
why: The DAX concept interviewers probe most. Explain it with a simple example.
ex: `Share of total = DIVIDE([Requests], CALCULATE([Requests], ALL(Channel)))`: the denominator ignores the channel filter.
rel: DAX; LOD expressions

## Import vs DirectQuery vs Direct Lake
aka: storage mode, import mode, DirectQuery, Direct Lake
lvl: 2
def: Import copies data into Power BI's compressed in-memory engine: fastest, but needs scheduled refresh. DirectQuery queries the source live: fresh, slower, and the source must handle the load. Direct Lake (Fabric) reads Delta tables in OneLake directly at close to import speed.
why: A standard design question: how fresh must the data be, how big is it, and can the source take the load?
rel: Microsoft Fabric; Lakehouse; Views vs materialised views

## Row-level security (RLS)
aka: RLS, object-level security
lvl: 2
def: Rules in the semantic model that filter which rows each user can see, for example each zonal head sees only their zone. Object-level security hides whole tables or columns.
why: One report can safely serve many audiences. Test it with "View as role" before sharing.
rel: Data governance; PII masking and access control

## Incremental refresh
lvl: 3
def: Refreshing only recent partitions of a large table (say, the last three months) while older history stays stored.
why: It cuts refresh time and memory on big fact tables, and needs a date filter that folds to the source.
rel: Query folding

## Power BI semantic model
aka: dataset, semantic model
lvl: 2
def: The modelled data behind reports: tables, relationships, measures, hierarchies and security. It was called a dataset until late 2023. One model can feed many reports.
why: Shared, certified semantic models keep numbers consistent, and they're what Copilot and Fabric data agents read to answer questions.
rel: Semantic layer; DAX; Copilot in Power BI

## Copilot in Power BI
aka: Power BI Copilot, Fabric data agent
lvl: 2
def: Generative AI in Power BI that drafts report pages, writes DAX, summarises visuals and answers questions about data you can access. In 2026 a standalone "chat with your data" Copilot searches across semantic models, reports and Fabric data agents, and Power BI answers also appear in Microsoft 365 Copilot Chat.
why: Answers are only as good as the model: clear names, descriptions, synonyms and models marked "Approved for Copilot".
rel: Semantic layer; Text-to-SQL (NL2SQL); Copilot

## Tableau
aka: Tableau Desktop, Tableau Cloud, Tableau Next, Tableau Agent
lvl: 1
def: Salesforce's BI platform, known for visual exploration. Its 2026 direction is agentic analytics: Tableau Agent for conversational questions, Tableau Semantics as a shared semantic layer, and Tableau Next, an API-first product built on Salesforce's Data 360.
why: The second most common BI tool in job posts. Know LOD expressions and how it differs from Power BI.
rel: LOD expressions; Power BI; Agentic analytics

## LOD expressions
aka: level of detail expressions, FIXED, INCLUDE, EXCLUDE
lvl: 3
def: Tableau calculations at a different level of detail from the view: FIXED (a set level regardless of most filters), INCLUDE (finer) and EXCLUDE (coarser).
why: Tableau's counterpart to DAX's CALCULATE, used for cohort and per-customer metrics.
ex: `{FIXED [Customer ID] : MIN([Order Date])}` gives each customer's first purchase date.
rel: CALCULATE and filter context; Cohort analysis

## Excel for analysts
aka: Excel, pivot tables, VLOOKUP, INDEX MATCH, XLOOKUP, SUMIFS, Power Pivot
lvl: 1
def: Core skills: pivot tables, lookups (VLOOKUP, INDEX-MATCH, XLOOKUP), SUMIFS and COUNTIFS, conditional formatting, data validation, plus Power Query and Power Pivot for bigger models. XLOOKUP and dynamic arrays (FILTER, UNIQUE, SORT) need Excel 2021 or Microsoft 365, not Excel 2016.
why: Still the most-used analysis tool in business teams, and many interviews include a live Excel task.
ex: INDEX-MATCH works in every version: `=INDEX(Premium, MATCH(A2, PolicyNo, 0))`.
rel: Power Query (M); Power BI

## Dashboard design
aka: dashboard best practices, KPI tiles
lvl: 1
def: One audience and one question per page. Put the 3 to 5 KPIs that matter at the top, with targets and trend, then the drivers, then detail. Use position and length (bars) before colour, and avoid many-slice pies, 3D charts and misleading dual axes.
why: "Walk me through a dashboard you built" is near certain. Talk about the decision it supports, not the visuals.
rel: Choosing the right chart; Data storytelling; KPI tree

## Choosing the right chart
aka: chart selection
lvl: 1
def: Trend over time: line. Comparing categories: sorted bar. Part of a whole with few parts: stacked bar (or, rarely, a pie). Distribution: histogram or box plot. Relationship: scatter. Funnel stages: funnel or bar. Map only when location matters.
why: A wrong chart choice is an easy way to lose credibility in a case or take-home task.
rel: Dashboard design

## Data storytelling
aka: storytelling with data, insight communication
lvl: 2
def: Turning analysis into a decision: lead with the answer, back it with two or three pieces of evidence, quantify the impact and say what you want the audience to do.
why: Interviewers judge whether you can move a stakeholder, not just build a chart. It pairs naturally with the pyramid principle.
rel: Pyramid principle; SCQA; Dashboard design

## Other BI tools
aka: Looker, Qlik, ThoughtSpot, Metabase, Superset
lvl: 2
def: Looker (Google; models in LookML), Qlik Sense (associative engine), ThoughtSpot (search- and agent-first analytics), and open-source Metabase and Apache Superset.
why: Know one alternative to Power BI and Tableau and what makes it different. Skills transfer if you understand modelling and measures.
rel: Power BI; Tableau; Semantic layer

# Python & Notebooks

## Python for data analysis
aka: Python, pandas, NumPy, matplotlib
lvl: 1
def: The default language for analysis beyond spreadsheets: pandas for tables, NumPy for arrays, matplotlib or seaborn for charts and scikit-learn for basic models, usually in Jupyter notebooks.
why: It handles millions of rows and repeatable analyses that break Excel.
ex: `df.groupby('channel')['lapsed'].mean()` gives the lapse rate by channel.
rel: pandas essentials; Jupyter notebook

## pandas essentials
aka: DataFrame, groupby, merge, pivot_table
lvl: 2
def: The DataFrame operations every analyst should know: boolean filtering, merge (SQL-style joins), groupby with agg, pivot_table, value_counts, date handling and missing values (isna, fillna, dropna).
why: Take-home tests usually expect pandas. The logic mirrors SQL, so say the SQL equivalent out loud.
ex: `pd.merge(policies, srs, on='policy_no', how='left', validate='one_to_many')`: validate catches an accidental fan-out.
rel: SQL joins; Fan-out (join explosion); Python for data analysis

## Jupyter notebook
aka: notebook, Jupyter, Google Colab
lvl: 1
def: An interactive document that mixes code, results, charts and notes, run one cell at a time.
why: The standard way to explore and share analyses; Fabric, Databricks and Colab all use notebooks. Restart and run everything before you share one.
rel: Python for data analysis

## Git and version control
aka: Git, GitHub, version control
lvl: 1
def: Git tracks every change to code and text files, so you can branch, review and roll back. GitHub hosts repositories and runs automation (Actions).
why: Increasingly expected of analysts who write SQL, dbt or Python, and a public GitHub portfolio is concrete evidence of skill.
rel: dbt

## R
aka: R language, tidyverse, ggplot2
lvl: 2
def: A statistics-first language (tidyverse, ggplot2) popular in research, actuarial and pharma analytics.
why: Less requested than Python in most analyst roles, but actuarial and risk teams still use it.
rel: Python for data analysis

## APIs and JSON
aka: REST API, JSON, API
lvl: 2
def: An API lets systems exchange data over the web, usually as JSON (nested key-value data). Analysts call APIs to pull data from SaaS tools such as CRMs, engagement platforms and messaging providers.
why: Many campaign and app-analytics platforms share data through APIs rather than databases, and flattening JSON is a routine task.
rel: Customer engagement platform; Data pipeline

# Data Platforms

## Microsoft Fabric
aka: Fabric, OneLake
lvl: 2
def: Microsoft's all-in-one analytics platform: OneLake storage, lakehouses and warehouses, Data Factory pipelines, notebooks, real-time analytics and Power BI, billed through shared capacity, with Copilot and data agents across the workloads.
why: The natural next step for Power BI shops. Fabric's certifications are DP-600 (analytics engineer) and DP-700 (data engineer).
rel: Power BI; Lakehouse; Import vs DirectQuery vs Direct Lake

## Snowflake
aka: Snowflake Data Cloud, Cortex, Cortex Analyst
lvl: 2
def: A cloud data platform that separates storage from compute, so teams scale "virtual warehouses" independently and pay for what they use. Its AI layer, Cortex, includes Cortex Analyst (questions in plain English over Semantic Views) and Cortex Agents.
why: Common in fintech, retail and global capability centres. Know virtual warehouses, time travel and zero-copy cloning.
rel: Semantic layer; Text-to-SQL (NL2SQL); Data warehouse

## Databricks
aka: Databricks, Unity Catalog, AI/BI Genie
lvl: 2
def: A lakehouse platform built around Apache Spark and Delta Lake, with Unity Catalog for governance and AI/BI Genie for natural-language analytics on governed data.
why: Dominant where data engineering and machine learning meet. Genie spaces are set up by analysts with instructions and example queries.
rel: Lakehouse; Open table formats (Delta, Iceberg); Agentic analytics

## Google BigQuery
aka: BigQuery
lvl: 2
def: Google Cloud's serverless warehouse: you write SQL and pay for data scanned or for reserved capacity, with Gemini built in to help write SQL and analyse data.
why: Common with Google Analytics (GA4) exports and digital-first companies. Partition and cluster tables to cut scan costs.
rel: Data warehouse; Product analytics

## dbt
aka: data build tool, dbt Core, dbt Cloud, analytics engineering
lvl: 2
def: A tool that turns transformations into version-controlled SQL models with tests (unique, not null), documentation and lineage, run inside the warehouse. dbt Labs completed its merger with Fivetran in June 2026.
why: It created the "analytics engineer" role and is a strong signal of modern data practice.
rel: ETL vs ELT; Data quality dimensions; Git and version control

## Fivetran
aka: ELT connectors, Airbyte, data integration
lvl: 2
def: Managed connectors that copy data from SaaS apps and databases into a warehouse automatically; now one company with dbt Labs. Alternatives include Airbyte and Azure Data Factory.
why: It explains how CRM or marketing data reaches the warehouse without custom code.
rel: ETL vs ELT; dbt

## Apache Airflow
aka: Airflow, DAG
lvl: 3
def: An open-source orchestrator that schedules and monitors pipelines as DAGs (directed acyclic graphs) of tasks, with dependencies and retries.
why: The default answer to "how do your jobs run in the right order every night?"
rel: Data pipeline

## Apache Spark
aka: Spark, PySpark
lvl: 3
def: A distributed engine that processes big data in parallel across a cluster, with SQL and Python (PySpark) interfaces.
why: It runs underneath Databricks and Fabric notebooks: the tool for data too large for pandas.
rel: Databricks; Python for data analysis

## Open table formats (Delta, Iceberg)
aka: Delta Lake, Apache Iceberg, Apache Hudi, open table format
lvl: 3
def: Open formats that add database features (transactions, schema changes, time travel) to files in a data lake, so many engines can read and write the same tables.
why: The reason lakehouses work. Fabric uses Delta, and Snowflake and others support Iceberg.
rel: Lakehouse

## Streaming data
aka: Kafka, real-time analytics, event streaming
lvl: 3
def: Processing events continuously as they happen (app clicks, payments, delivery receipts) rather than in nightly batches. Apache Kafka is the usual backbone.
why: Needed for real-time alerts and journeys, such as a WhatsApp nudge seconds after a failed payment.
rel: Change data capture (CDC); Journey orchestration

## Data catalogue
aka: data catalog, Microsoft Purview, Unity Catalog, Collibra, Alation
lvl: 2
def: A searchable inventory of data assets with descriptions, owners, lineage, classifications and certification status.
why: It answers "which table is the right one?" and is the foundation for governance and for AI agents.
rel: Data lineage; Data governance; Data dictionary

## Reverse ETL
lvl: 3
def: Syncing modelled data from the warehouse back into operational tools (CRM, engagement platforms, service desks) so teams can act on it.
why: It's how a lapse-risk score reaches the call-centre screen or a campaign audience.
rel: Customer data platform (CDP); Propensity model

## Data observability
aka: data monitoring
lvl: 3
def: Monitoring pipelines and tables for freshness, volume, schema changes and anomalies, with alerts before users notice a broken dashboard.
why: It cuts "the dashboard is wrong again" incidents, and simple checks can cover most of it before you buy a tool.
rel: Data quality dimensions; Data contract

# Statistics & Experimentation

## Mean vs median
aka: average, skewed distribution
lvl: 1
def: The mean is pulled by extreme values; the median is the middle value. For skewed data such as income, claim size or handling time, report the median and percentiles.
why: "Average turnaround is 4 days" can hide that half the requests close in a day and a long tail takes weeks.
ex: Turnaround times of 1, 1, 2, 2 and 30 days: mean 7.2 days, median 2 days.
rel: Percentiles; Outliers

## Percentiles
aka: P50, P90, quartiles, IQR
lvl: 1
def: The value below which a given share of observations fall: P50 is the median and P90 is the value 90% of cases beat. The interquartile range (IQR) is P75 minus P25.
why: Service levels are better stated as P90 than as averages.
ex: "P90 turnaround for surrender payouts is 6 days" is a commitment you can manage.
rel: Mean vs median; Contact centre metrics

## Outliers
aka: outlier detection, IQR rule
lvl: 2
def: Values far from the rest. Common rules flag points more than 1.5 × IQR beyond the quartiles, or with a z-score above 3. Investigate before removing: they're often data errors, but sometimes the most important cases.
why: Interviewers want your judgement: cap them, exclude them with a note, or analyse them separately.
rel: Percentiles; Z-score

## Z-score
aka: standard score
lvl: 2
def: How many standard deviations a value sits from the mean.
f: z = (x − mean) ÷ standard deviation
why: It compares values on different scales and flags unusual ones.
ex: 1,450 requests in a day against a mean of 1,100 and a standard deviation of 120 gives z ≈ 2.9: an unusual day.
rel: Standard deviation; Outliers

## A/B testing
aka: AB test, split test, randomised controlled trial, experiment
lvl: 2
def: Randomly split users into control and variant, change one thing, and compare a pre-agreed primary metric with a significance test. Fix the sample size, duration and guardrail metrics before you start.
why: The cleanest way to prove cause and effect in digital journeys and campaigns, and a staple of analyst interviews.
ex: Test a new renewal reminder on half the base. Primary metric: on-time renewal rate; guardrail: opt-outs.
rel: Statistical power and sample size; Hypothesis testing; Holdout group

## Statistical power and sample size
aka: power, MDE, minimum detectable effect
lvl: 3
def: Power is the chance a test detects a real effect (80% is the usual target). The sample needed grows with variance and with one over the square of the effect you want to detect, the minimum detectable effect (MDE).
f: n per group ≈ 16 × p(1 − p) ÷ Δ²   (two-sided 5% significance, 80% power)
why: Most failed tests were too small to detect anything. State the MDE you can afford before launching.
ex: Baseline 10% conversion, detect +1 percentage point: 16 × 0.09 ÷ 0.0001 = 14,400 per group.
rel: A/B testing; Type I and Type II errors

## Peeking and multiple testing
aka: p-hacking, multiple comparisons, Bonferroni correction
lvl: 3
def: Checking results daily and stopping as soon as p < 0.05, or testing many metrics and segments, inflates false positives. Fix the sample size in advance (or use sequential methods) and adjust for multiple comparisons, for example Bonferroni: divide α by the number of tests.
why: A sharp follow-up question: "Your test hit significance on day 3. Do you ship?"
rel: A/B testing; p-value

## Simpson's paradox
lvl: 2
def: A trend that holds in every subgroup can reverse when the groups are combined, because the mix of groups differs.
why: Classic in channel comparisons, so always check the mix before concluding.
ex: Digital beats branch on renewal rate among both younger and older customers, yet looks worse overall because digital has far more younger, lower-renewing customers.
rel: Mix vs rate decomposition; Confounding variable

## Confounding variable
aka: confounder, omitted variable
lvl: 2
def: A third factor that drives both the supposed cause and the effect, creating a misleading correlation.
why: The standard challenge to any observational finding. Name the likely confounders yourself before the interviewer does.
ex: Customers on autopay lapse less, but autopay users may also be wealthier. Compare like with like, or find a natural experiment.
rel: Correlation vs causation; Difference-in-differences

## Selection and survivorship bias
aka: selection bias, survivorship bias, sampling bias, response bias
lvl: 2
def: Selection bias: the data isn't representative, for example only customers who answered a survey. Survivorship bias: looking only at what survived, for example only policies still in force.
why: Survey scores such as CSAT and NPS suffer from it, because unhappy customers often don't respond.
rel: Sampling; NPS, CSAT and CES

## Difference-in-differences
aka: DiD, diff-in-diff
lvl: 3
def: Estimates an effect by comparing the change over time in a treated group with the change in a similar untreated group, which removes trends that affect both.
f: Effect = (treated after − treated before) − (control after − control before)
why: The go-to method when you can't randomise, such as a new process launched in some branches first.
ex: Branches with the new process cut turnaround from 6 to 4 days while the others went from 6 to 5.5: effect ≈ −1.5 days.
rel: Holdout group; Confounding variable

## Holdout group
aka: control group, universal holdout, incrementality
lvl: 2
def: A random slice of the audience deliberately not sent a campaign or feature, so you can measure the extra effect against it.
why: Without a holdout, campaign "success" includes people who would have acted anyway.
ex: Send a payment reminder to 90% of due customers and hold out 10%. Incremental renewal = rate in the sent group − rate in the holdout.
rel: A/B testing; Attribution

## Regression for analysts
aka: linear regression, logistic regression
lvl: 2
def: Linear regression models a numeric outcome as a weighted sum of factors; logistic regression models the probability of a yes-or-no outcome such as lapse. Coefficients show the direction and size of each association, holding the others constant.
why: Lapse-propensity and driver analyses usually start with logistic regression. Explain coefficients in business terms.
rel: Regression; Correlation vs causation; Propensity model

## Propensity model
aka: propensity score, lapse prediction, churn model
lvl: 2
def: A model that scores each customer's likelihood of an action (lapse, renew, buy, complain) from past data, so teams can focus on the highest-risk or highest-value customers.
why: A common analytics use case in insurance, banking and telecom. Judge it by lift in the top deciles, not just accuracy.
rel: Regression for analysts; Lift and gains chart; Reverse ETL

## Lift and gains chart
aka: lift, decile analysis, gains chart
lvl: 3
def: Rank customers by model score into deciles and compare each decile's actual outcome rate with the overall rate. Lift = decile rate ÷ overall rate.
why: How business teams judge a model: "the top 10% captures 35% of lapses" is something they can act on.
ex: Lapse rate of 30% in the top decile against 10% overall is a lift of 3.
rel: Propensity model; Precision and recall

## Time series basics
aka: seasonality, trend, moving average, YoY, MoM
lvl: 2
def: Data over time has a trend, seasonality (weekly, monthly, fiscal year-end) and noise. Compare year on year to remove seasonality, smooth with moving averages, and watch calendar effects such as working days, holidays and month-end.
why: March year-end rushes and salary-week payment spikes are classic traps in Indian financial-services data.
rel: Date and time pitfalls; Mean vs median

## Bayesian vs frequentist
lvl: 3
def: Frequentist tests ask how surprising the data would be if there were no effect (p-values). Bayesian methods update a prior belief with the data to give the probability that the variant is better.
why: Some experimentation tools report "probability to beat control", so know how to read both.
rel: p-value; A/B testing

# Metrics & KPIs

## North star metric
lvl: 1
def: The single metric that best captures the value customers get and predicts long-term success, supported by a few input metrics teams can move.
why: It tests product sense: "What should be the north star for a servicing app?"
ex: For a self-service app: share of service requests completed digitally with no follow-up contact.
rel: KPI tree; Leading vs lagging indicators

## KPI tree
aka: metric tree, driver tree
lvl: 1
def: A top metric broken into the drivers that add or multiply up to it, down to things teams control.
why: The analyst's version of an issue tree, and the fastest way to structure "why did this metric fall?"
ex: Renewal premium = policies due × renewal rate × average premium. Renewal rate then splits by channel, payment mode and reminder reach.
rel: Issue tree; North star metric; Profitability tree

## Leading vs lagging indicators
lvl: 1
def: Lagging indicators report outcomes after the fact (persistency, revenue). Leading indicators move earlier and predict them (autopay registrations, reminder delivery, late first payments).
why: A good dashboard pairs each lagging KPI with leading ones teams can act on this month.
rel: KPIs vs OKRs; KPI tree

## Funnel analysis
aka: conversion funnel, drop-off
lvl: 1
def: Tracks how many users pass each step of a journey and where they drop off. Conversion can be measured step to step or end to end.
f: Step conversion = users at step n ÷ users at step n − 1; overall conversion = last step ÷ first step
why: It pinpoints the step to fix first. Segment funnels by channel, device or customer type.
ex: Sent 100k, delivered 92k, read 61k, clicked 9k, paid 4.5k: the biggest leak is between read and click.
rel: Cohort analysis; Communication delivery metrics; CASE WHEN

## Cohort analysis
aka: cohort, retention curve
lvl: 2
def: Groups customers by a shared start (sign-up month, policy issue month) and tracks their behaviour over time since that start.
why: It separates "newer customers behave differently" from "everyone changed this month". Persistency is a cohort metric.
ex: Policies issued each month, tracked for renewal at months 13, 25 and 37.
rel: Persistency; Retention and churn

## Retention and churn
aka: churn rate, retention rate
lvl: 1
def: Retention is the share of customers still active after a period; churn is the share who left (1 − retention). Define "active" precisely and keep the period fixed.
why: Small retention gains compound into much higher lifetime value.
rel: Customer lifetime value (CLV); Cohort analysis; Persistency

## Customer lifetime value (CLV)
aka: LTV, CLTV, LTV:CAC
lvl: 2
def: The present value of the margin a customer generates over the whole relationship, compared with what it cost to acquire them (CAC).
f: Simple CLV ≈ margin per year × retention ÷ (1 + discount rate − retention)
why: LTV:CAC above 3 is a common rule of thumb for healthy acquisition.
rel: Unit economics; Retention and churn

## DAU/MAU
aka: stickiness, daily active users, monthly active users
lvl: 2
def: Daily active users divided by monthly active users: how often monthly users come back.
why: A key engagement metric for apps. Define "active" as a meaningful action, not just opening the app.
ex: 120k DAU ÷ 600k MAU = 20% stickiness.
rel: Product analytics; Retention and churn

## NPS, CSAT and CES
aka: Net Promoter Score, TNPS, customer satisfaction score, customer effort score
lvl: 1
def: NPS = % promoters (9–10) − % detractors (0–6) on likelihood to recommend; transactional NPS (TNPS) asks right after an interaction. CSAT is the share satisfied (top two boxes). CES measures how easy it was to get something done.
f: NPS = % scoring 9–10 − % scoring 0–6   (range −100 to +100)
why: Know the formulas, their biases (who responds, and when) and how to link scores to operational drivers.
rel: Customer experience metrics; Selection and survivorship bias; Text analytics

## Contact centre metrics
aka: AHT, FCR, abandonment rate, service level, TAT, SLA
lvl: 1
def: Average handle time (AHT), first contact resolution (FCR), abandonment rate, service level (for example 80% of calls answered within 20 seconds), turnaround time (TAT) and SLA adherence.
why: Operations and CX roles are judged on these. FCR and repeat contacts usually matter more to customers than AHT.
rel: Repeat contact rate; Percentiles

## Repeat contact rate
aka: repeat SR rate, recontact rate
lvl: 2
def: The share of customers who contact you again about the same issue within a window, such as 7 days. A direct measure of unresolved problems and wasted cost.
f: Repeat rate = customers with a repeat contact within N days ÷ customers who contacted
why: A strong lens on self-service: a cheap digital channel with high repeats isn't actually cheap.
rel: Contact centre metrics; Digital adoption rate; LAG and LEAD

## Digital adoption rate
aka: self-service rate, digital share
lvl: 1
def: The share of transactions or service requests completed through digital self-service (app, portal, chatbot) instead of assisted channels (branch, call centre).
why: A core metric in digital-transformation cases. Pair it with completion rate and repeat contacts to show the shift is real.
rel: Funnel analysis; Cost to serve; Repeat contact rate

## Cost to serve
aka: cost per contact, cost per transaction
lvl: 2
def: Total servicing cost divided by customers or transactions, often split by channel.
why: It quantifies the business case for moving work to cheaper channels and removing avoidable demand.
ex: Illustrative: ₹180 per branch transaction vs ₹6 through a chatbot. Moving 100k transactions a year saves about ₹1.7 crore.
rel: Digital adoption rate; Business case

## Communication delivery metrics
aka: deliverability, open rate, read rate, click-through rate, CTR, bounce rate
lvl: 1
def: For email, SMS and WhatsApp: sent, delivered, opened or read, clicked and converted, plus bounces, opt-outs and complaints.
why: WhatsApp read rates are far higher than email opens, but cost depends on the message category. Measure conversion and incrementality, not opens.
rel: Funnel analysis; WhatsApp Business Platform; Holdout group

## Attribution
aka: last-touch attribution, multi-touch attribution, incrementality
lvl: 2
def: Assigning credit for a conversion to the touchpoints before it. Last-touch gives all the credit to the final one, multi-touch spreads it, and incrementality testing measures what wouldn't have happened without the touch.
why: When five channels all claim the same renewal, a holdout is the honest referee.
rel: Holdout group; Funnel analysis

## Mix vs rate decomposition
aka: mix effect, rate effect, shift-share
lvl: 2
def: Splits a change in an overall ratio into mix (the share of each segment changed) and rate (performance within segments changed).
f: Rate effect = Σ new mix × (new rate − old rate); mix effect = Σ (new mix − old mix) × old rate
why: It answers "did we do worse, or did the mix shift?", a frequent case-interview twist. Try it in the life-insurer persistency case on the Consult tab.
rel: Simpson's paradox; KPI tree

# Insurance & Financial Services

## Persistency
aka: persistency ratio, 13th month persistency, 61st month persistency
lvl: 1
def: The share of policies (or premium) still paying renewal premiums at set points: the 13th, 25th, 37th, 49th and 61st months after issue. Insurers disclose it both by number of policies and by premium.
f: 13th-month persistency = policies (or premium) renewed in month 13 ÷ policies (or premium) in that issue cohort
why: The headline quality metric for life-insurance sales and servicing. A fall signals mis-selling, affordability or servicing problems.
rel: Cohort analysis; Lapse, surrender and paid-up; Bancassurance vs agency

## Lapse, surrender and paid-up
aka: lapse, surrender value, paid-up policy, revival
lvl: 1
def: A policy lapses when premiums stop after the grace period; it can be revived within the revival period. Surrender ends the policy early for a surrender value. A paid-up policy stops premiums but continues with reduced benefits.
why: Each outcome has different revenue, customer and regulatory consequences, so retention teams target each differently.
rel: Persistency; Propensity model

## APE and new business premium
aka: annualised premium equivalent, APE, NBP, first-year premium
lvl: 2
def: APE annualises regular premiums and counts 10% of single premiums, putting both kinds of sale on one footing. New business premium is the premium actually collected on new policies in the period.
f: APE = annualised regular premium + 10% × single premium
why: Life insurers report growth in APE; know why single premiums are weighted at 10%.
rel: VNB and VNB margin

## VNB and VNB margin
aka: value of new business, embedded value, EV
lvl: 3
def: VNB is the present value of future profits from policies written in the period; VNB margin = VNB ÷ APE. Embedded value is the value of the existing book plus net worth.
f: VNB margin = VNB ÷ APE
why: How investors judge life insurers' profitability. Product mix (protection vs savings) drives the margin.
rel: APE and new business premium; ULIP vs traditional plans

## Claim settlement ratio
aka: CSR, claims ratio
lvl: 1
def: The share of claims an insurer settles out of the claims it receives in a year, reported by number and by amount.
why: A trust metric customers compare. Don't confuse it with the incurred claims ratio used in health and general insurance (claims ÷ premium earned).
rel: Grievances and complaints

## Grievances and complaints
aka: grievances per 10,000 policies, Bima Bharosa, IGMS, insurance ombudsman, Bima Lokpal
lvl: 2
def: Insurers track complaints, often per 10,000 policies, and how fast they're resolved. Unresolved complaints can go to IRDAI's Bima Bharosa portal (which replaced IGMS) and then to the Insurance Ombudsman (Bima Lokpal).
why: Complaint analytics links CX to persistency and regulatory risk, and root-cause categories show what to fix.
rel: 5 Whys; Persistency; Text analytics

## ULIP vs traditional plans
aka: ULIP, participating, non-participating, par, non-par, term insurance
lvl: 1
def: ULIPs invest premiums in market-linked funds, so the fund value moves. Traditional plans are participating (sharing profits through bonuses) or non-participating (guaranteed benefits). Term insurance is pure protection.
why: Product mix shapes persistency, margins and servicing needs, such as fund switches and fund-value statements for ULIPs.
rel: VNB and VNB margin

## Bancassurance vs agency
aka: bancassurance, agency channel, corporate agent, broker, direct channel
lvl: 1
def: Distribution channels: agency (individual agents), bancassurance (banks acting as corporate agents), brokers, and direct or online sales. Each has different costs, persistency and servicing patterns.
why: Channel is the first cut in almost every insurance analysis.
rel: Persistency; Mix vs rate decomposition

## Free-look period
lvl: 1
def: The window after receiving a policy in which the customer can cancel it for a refund, less allowed deductions. Under IRDAI's 2024 regulations it is 30 days for life and health policies.
why: Free-look cancellations are an early signal of mis-selling or poor onboarding communication.
rel: Persistency; IRDAI

## IRDAI
aka: Insurance Regulatory and Development Authority of India, insurance regulator
lvl: 1
def: India's insurance regulator. In 2024 it replaced dozens of older regulations with consolidated, principle-based regulations and master circulars, for example on policyholder protection, products and actuarial functions.
why: Regulation shapes communication timelines, disclosures and data retention, so mention it when you design processes.
rel: DPDP Act; Free-look period; Grievances and complaints

## Service request (SR)
aka: SR, servicing request, ticket
lvl: 1
def: A logged customer request (address change, fund switch, surrender, payment issue) with a type, channel, timestamps and status. The basic unit of servicing analytics.
why: SR data tells you what customers need, which channels they use, how fast you resolve and how often they come back.
rel: Contact centre metrics; Repeat contact rate

## Customer communication management (CCM)
aka: CCM, document composition, OpenText Exstream, Quadient Inspire, Messagepoint
lvl: 2
def: Platforms that design, generate and deliver personalised documents and messages at scale (policy kits, premium notices, statements) across print, email, SMS and WhatsApp, with templates, data mapping and archives.
why: In insurance and banking, CCM is where regulation, brand and data meet; improving it cuts both cost and complaints.
rel: Customer data platform (CDP); Communication delivery metrics; Data mapping

# Business Analysis Practice

## Business analysis (BABOK)
aka: BABOK, BABOK Guide, business analyst
lvl: 1
def: IIBA's BABOK Guide (version 3) describes business analysis as enabling change by defining needs and recommending solutions that deliver value. It has six knowledge areas: planning and monitoring; elicitation and collaboration; requirements life cycle management; strategy analysis; requirements analysis and design definition; and solution evaluation.
why: It gives you the vocabulary BA interviewers use. Map your own projects to the knowledge areas.
rel: IIBA certifications; Requirements types

## IIBA certifications
aka: ECBA, CCBA, CBAP, IIBA-CBDA, IIBA-AAC
lvl: 1
def: IIBA's core path: ECBA (entry level, no experience needed), CCBA (about 3,750 hours of BA work) and CBAP (senior, about 7,500 hours), plus specialised certifications such as Business Data Analytics (CBDA) and Agile Analysis (AAC). The ECBA exam was updated in July 2025 to cover all six BABOK knowledge areas.
why: CCBA or CBAP signals BA depth; ECBA is quick proof for career switchers.
rel: Business analysis (BABOK)

## Business analyst vs data analyst vs product owner
aka: BA vs DA, role differences
lvl: 1
def: A business analyst defines needs and requirements for change; a data analyst turns data into insight and reporting; a product owner owns a product's backlog and value. In practice the roles blend, especially in "business data analyst" jobs.
why: Interviewers ask how you see the role. Present your mix of requirements, analytics and delivery as a strength.
rel: Product Owner; Business analysis (BABOK)

## Requirements types
aka: business requirements, stakeholder requirements, solution requirements, transition requirements
lvl: 1
def: BABOK's four levels: business requirements (goals and objectives), stakeholder requirements (what each group needs), solution requirements (functional and non-functional) and transition requirements (what it takes to move to the new state, such as data migration or training).
why: It keeps the "why" connected to the "what", and gives a BRD its structure.
rel: Functional vs non-functional requirements; BRD vs FRD vs SRS

## Functional vs non-functional requirements
aka: FR, NFR, quality attributes
lvl: 1
def: Functional requirements say what the system must do ("send a renewal reminder 30 days before the due date"). Non-functional requirements say how well: performance, availability, security, usability, compliance and auditability.
why: Missed NFRs (volumes, retention, access control) cause late surprises in delivery, so always ask about them.
ex: NFR: generate 2 lakh premium notices within a 4-hour batch window and keep copies for the required retention period.
rel: Requirements types; User acceptance testing (UAT)

## BRD vs FRD vs SRS
aka: business requirements document, functional requirements document, software requirements specification, RSD
lvl: 1
def: A BRD states the business need, scope, objectives and high-level requirements. An FRD details functional behaviour: rules, screens, data and flows. An SRS is the full technical specification, including non-functional requirements. Organisations use their own names, and agile teams often replace these with epics and user stories.
why: "Walk me through a BRD you wrote" is a standard BA question: cover the problem, scope, stakeholders, requirements, acceptance criteria and sign-off.
rel: Requirements types; User story; Requirements traceability matrix

## Elicitation techniques
aka: requirements gathering, stakeholder interviews, observation, document analysis
lvl: 1
def: Ways to draw out requirements: interviews, workshops, observation (job shadowing), document and system analysis, surveys, prototyping and brainstorming. Match the technique to the stakeholder and to what's unknown.
why: Interviewers want to hear that you observe the real process, not just ask people what they want.
rel: Requirements workshop; Prototype and wireframe

## Requirements workshop
aka: JAD, joint application development, facilitation
lvl: 2
def: A facilitated session that brings business, operations, IT and compliance together to agree requirements and settle conflicts quickly, with a clear agenda, decision rules and written outcomes.
why: It shows facilitation skill. Say how you handled disagreement: data, prioritisation rules, escalation.
rel: Elicitation techniques; MoSCoW prioritisation

## Use case
aka: use case diagram, actor, main flow, alternate flow
lvl: 2
def: How an actor uses a system to reach a goal: preconditions, the main success flow, alternate and exception flows, and postconditions.
why: Exception flows are where most defects and complaints hide: payment failures, duplicate requests, partial data.
rel: User story; Process modelling (BPMN)

## Process modelling (BPMN)
aka: BPMN, swimlane diagram, flowchart
lvl: 1
def: Business Process Model and Notation is the standard notation for process diagrams: pools and swimlanes for roles, tasks, gateways for decisions, and events for start, end and timers.
why: A clear swimlane exposes handoffs, delays and controls. Tools include Visio, draw.io, Lucidchart and Signavio.
rel: Process map; As-is and to-be analysis; Value stream mapping (VSM)

## As-is and to-be analysis
aka: current state, future state, gap analysis
lvl: 1
def: Map the current process (as-is), design the target (to-be), and list the gaps in process, people, technology and data that must close to get there.
why: The backbone of transformation projects. Quantify the gap in time, cost and errors to build the business case.
rel: Process modelling (BPMN); Business case; Value stream mapping (VSM)

## Power-interest grid
aka: stakeholder map, stakeholder analysis
lvl: 1
def: Plots stakeholders by power and interest: manage closely (high power, high interest), keep satisfied (high power), keep informed (high interest) and monitor (low on both).
why: It shows you plan engagement rather than react. Pair it with a RACI for decisions.
rel: Stakeholder register; RACI matrix; Stakeholder engagement levels

## Prototype and wireframe
aka: mock-up, wireframe, prototype, Figma
lvl: 1
def: Wireframes sketch layout and content; prototypes add clickable flows. Both test understanding with users before anything is built.
why: The cheapest way to catch misunderstandings, especially for customer-facing documents and app journeys.
rel: Elicitation techniques; Minimum viable product (MVP)

## User acceptance testing (UAT)
aka: UAT, acceptance testing, test cases, sign-off
lvl: 1
def: Business users test the solution against requirements in realistic scenarios before go-live, using planned test cases, entry and exit criteria and defect triage, ending in sign-off.
why: BAs usually own UAT planning. Talk about covering edge cases and how you prioritised defects.
ex: For a new premium-notice template: test each product, payment mode, language and missing-data case, and compare the output with the approved design.
rel: Acceptance criteria; Requirements traceability matrix; Design vs build review

## Design vs build review
aka: design conformance, solution validation, vendor deliverable review
lvl: 2
def: Checking, item by item, that what a vendor or IT team built matches the approved design and requirements before UAT or release, with gaps logged and tracked to closure.
why: Common in outsourced delivery: it shows control over quality without owning the code.
rel: User acceptance testing (UAT); Requirements traceability matrix

## Change request and impact analysis
aka: change request, CR, impact assessment
lvl: 1
def: A formal request to change agreed scope or requirements, assessed for its impact on cost, timeline, risk, other systems and compliance before it's approved.
why: The BA's tool for controlling scope creep while staying flexible.
rel: Change control; Scope creep vs gold plating

## Business rules
aka: decision table, business rule
lvl: 2
def: Explicit statements of policy that constrain or calculate something ("if the premium is unpaid 15 days after the due date, send the second reminder"). Decision tables list every combination of conditions and its outcome so nothing is missed.
why: Keeping rules separate from process makes systems easier to change and to test.
ex: A decision table for the reminder channel by language preference, consent and which contact details exist.
rel: Use case; User acceptance testing (UAT)

## Data mapping
aka: source-to-target mapping, field mapping
lvl: 2
def: A document that maps each target field to its source system, source field, transformation rule and default value, used for integrations, migrations and document generation.
why: Most integration defects are mapping defects, so a good mapping sheet is a BA's best friend.
rel: Data dictionary; Data lineage

# CX & MarTech Platforms

## Customer data platform (CDP)
aka: CDP
lvl: 2
def: A system that unifies customer data from many sources into persistent profiles (identity resolution), builds segments and pushes them to engagement channels in near real time.
why: Different from a CRM (sales and service records) and a warehouse (analytics). CDP evaluations weigh identity resolution, real-time activation, consent handling and integration effort.
rel: Identity resolution; CRM; Reverse ETL; Customer engagement platform

## Identity resolution
lvl: 2
def: Matching records that belong to the same person across systems (policy number, mobile, email, device IDs) using exact (deterministic) and fuzzy (probabilistic) rules into one golden profile.
why: Without it, one customer gets five reminders and analytics counts them five times.
rel: Customer data platform (CDP); Master data management (MDM)

## CRM
aka: customer relationship management, Salesforce, Microsoft Dynamics 365
lvl: 1
def: Systems that manage customer interactions: leads, opportunities, cases, service requests and contact history. Salesforce and Microsoft Dynamics 365 lead the market.
why: The system of record for service and sales activity; much servicing analytics starts from CRM case data.
rel: Customer data platform (CDP); Service request (SR)

## Customer engagement platform
aka: marketing automation, MoEngage, CleverTap, Netcore, Braze, WebEngage
lvl: 2
def: Tools that send personalised messages across app push, in-app, email, SMS and WhatsApp, triggered by customer events, with journeys, segmentation, A/B tests and analytics.
why: Widely used in Indian consumer and financial-services companies. Know event tracking, journey design and how to measure incrementality.
rel: Journey orchestration; Holdout group; Customer data platform (CDP)

## Journey orchestration
aka: customer journey, journey builder, triggered campaigns
lvl: 2
def: Designing multi-step, event-triggered communication flows with waits, branches and exit rules, for example: premium due, then a reminder, then a WhatsApp nudge if unpaid, then a call.
why: It moves communication from calendar blasts to customer behaviour. Measure each branch against a holdout.
rel: Customer engagement platform; Omnichannel vs multichannel; Streaming data

## Omnichannel vs multichannel
lvl: 1
def: Multichannel means being present on many channels; omnichannel means the channels share context, so a customer can start on WhatsApp and finish at a branch without repeating themselves.
why: A frequent strategy buzzword. Back it up with the data that must be shared: case history, consent and preferences.
rel: Journey orchestration; Customer journey mapping

## WhatsApp Business Platform
aka: WhatsApp Business API, WhatsApp templates, Cloud API
lvl: 2
def: Meta's API for businesses to message customers through approved templates (marketing, utility, authentication) and free-form replies inside the 24-hour customer service window. Since July 2025 Meta charges per delivered message, and marketing templates cost several times more than utility ones.
why: Template category drives cost, so classify transactional reminders correctly and measure conversion, not just reads.
rel: Communication delivery metrics; Customer engagement platform

## SMS DLT registration (India)
aka: DLT, TRAI DLT, sender ID, SMS header, template registration
lvl: 2
def: In India, commercial SMS must go through TRAI's Distributed Ledger Technology (DLT) system: businesses register as entities, register sender IDs (headers) and message templates, and record customer consent.
why: Unregistered or mismatched templates get blocked, and that shows up as delivery failures in your funnel.
rel: Communication delivery metrics; Consent management

## Product analytics
aka: Mixpanel, Amplitude, Google Analytics 4, GA4, event tracking
lvl: 2
def: Tools that track user events in apps and websites to analyse funnels, retention, paths and feature use: Mixpanel, Amplitude, GA4, and the analytics inside engagement platforms.
why: A good tracking plan (event names, properties, user IDs) decides what you can ever analyse, so ask for it early.
rel: Funnel analysis; Cohort analysis; DAU/MAU

## Consent management
aka: consent, opt-in, opt-out, preference centre, consent manager
lvl: 2
def: Recording what each customer agreed to (purpose, channel, time), honouring withdrawals and preferences, and being able to prove it later. Under India's DPDP Act, consent must be free, specific, informed and withdrawable, and consent managers are a registered role.
why: Communication programmes now need consent and preference data as much as contact details.
rel: DPDP Act; Customer data platform (CDP); SMS DLT registration (India)

## Customer journey mapping
aka: journey map, moments of truth, pain points
lvl: 1
def: A visual of the customer's steps, channels, emotions and pain points across a journey (buying, onboarding, paying, claiming, leaving), often with the internal process behind each step.
why: It connects CX data such as complaints and NPS to process fixes. "Moments of truth" such as claims deserve the most attention.
rel: As-is and to-be analysis; NPS, CSAT and CES

# Data Governance & Quality

## Data governance
aka: data ownership, data stewardship, data owner, data steward
lvl: 1
def: The decision rights, policies and roles for data: owners accountable for a domain, stewards who maintain definitions and quality, and standards for access, retention and use.
why: Most "which number is right?" arguments are governance problems, not technical ones.
rel: Data catalogue; Data quality dimensions; Master data management (MDM)

## Data quality dimensions
aka: data quality, DQ
lvl: 1
def: Accuracy, completeness, consistency, timeliness, validity (fits format and rules) and uniqueness (no duplicates). Measure them with rules and track failures over time.
why: Name the dimension when you report an issue ("mobile numbers 12% incomplete for older policies") and propose a fix at the source.
rel: Data governance; Data profiling; dbt

## Data profiling
lvl: 1
def: A first pass over a dataset: row counts, distinct values, nulls, ranges, distributions, duplicates and outliers for each column.
why: Do it before any analysis. It saves embarrassment when a "trend" turns out to be a data-load problem.
ex: `SELECT channel, COUNT(*), COUNT(mobile), MIN(created_at), MAX(created_at) FROM srs GROUP BY channel;`
rel: Data quality dimensions; NULL handling

## Master data management (MDM)
aka: MDM, golden record
lvl: 2
def: Processes and tools that keep one trusted version (a golden record) of core entities such as customer, product, agent and branch across systems.
why: Without it, the same customer has different mobile numbers in different systems and communications go astray.
rel: Identity resolution; Data governance

## Data lineage
lvl: 2
def: The record of where data came from and how it changed on its way to a report: sources, pipelines, models and dashboards.
why: It lets you trace a wrong number to its cause and judge the impact of a change in a source system.
rel: Data catalogue; dbt; Data mapping

## Data dictionary
aka: business glossary, metadata
lvl: 1
def: A document or tool listing each field's name, meaning, type, allowed values, source and owner. A business glossary defines business terms and metrics in plain language.
why: The cheapest governance tool there is, and the context AI analytics tools need to answer correctly.
rel: Data catalogue; Semantic layer

## PII masking and access control
aka: data masking, tokenisation, role-based access control, RBAC, least privilege
lvl: 2
def: Protecting personal data by masking or tokenising it in analytics copies, granting access by role on a least-privilege basis, and logging who accessed what.
why: Analysts rarely need names and phone numbers. Aggregate or mask by default, especially before sharing extracts or using AI tools.
rel: PII; DPDP Act; Row-level security (RLS)

## Data retention
aka: retention policy, archival
lvl: 2
def: Rules for how long each type of data is kept, where, and how it's archived or deleted, balancing legal record-keeping requirements with privacy law's "keep only as long as needed".
why: It decides what history you can analyse and what you must delete.
rel: DPDP Act; Data governance

## Data contract
lvl: 3
def: An agreed, versioned specification between a data producer and its consumers covering schema, meaning, quality guarantees and how changes are made, ideally checked automatically.
why: It stops upstream system changes from silently breaking downstream dashboards.
rel: Data observability; Data governance

# GenAI for Analytics

## Text-to-SQL (NL2SQL)
aka: natural language to SQL, NL2SQL, chat with your data, conversational analytics
lvl: 2
def: A language model turns a plain-English question into a SQL query, runs it and explains the result. Reliability depends on context: a semantic layer or well-described schema, example queries, business definitions and guardrails.
why: The most common GenAI use case for analytics teams. Accuracy on messy real schemas is far lower than in demos unless there's a semantic layer.
rel: Semantic layer; Agentic analytics; Hallucination

## Agentic analytics
aka: AI analyst, analytics agent, AI/BI
lvl: 2
def: AI agents that go beyond answering one question: they plan an analysis, run several queries, check results, explain drivers, monitor metrics and can trigger actions. Gartner began tracking it as a market category in 2026.
why: Microsoft, Salesforce (Tableau), Snowflake, Databricks and ThoughtSpot all sell analytics agents now. The analyst's job shifts towards curating trusted definitions and checking answers.
rel: Text-to-SQL (NL2SQL); Semantic layer; AI agent

## AI-ready data
aka: AI readiness, data for AI
lvl: 2
def: Data that AI can use reliably: well-defined meaning, documented tables, quality checks, access controls and lineage, ideally exposed through a governed semantic layer.
why: The refrain across vendors in 2026: agent accuracy depends more on data context than on the model.
rel: Semantic layer; Data governance; Data catalogue

## Guardrails for AI analytics
aka: read-only access, query validation, answer verification
lvl: 3
def: Controls that keep AI analytics safe: read-only database roles, row-level security inherited from the semantic model, query validation and limits, showing the generated SQL, and checking answers against certified metrics.
why: A wrong but confident number destroys trust fast, so design for verification.
rel: Guardrails; Hallucination; Row-level security (RLS)

## AI for data preparation
aka: AI data cleaning, LLM extraction, AI classification
lvl: 2
def: Using language models to classify free text (complaint reasons, request notes), extract fields from documents, standardise names and addresses, and summarise feedback at scale.
why: It unlocks unstructured data analysts couldn't use before. Always validate on a hand-labelled sample and report the accuracy.
ex: Classify 50,000 complaint descriptions into root-cause categories, then check 300 by hand.
rel: Text analytics; Evals

## Text analytics
aka: sentiment analysis, topic modelling, NLP
lvl: 2
def: Turning free text (survey comments, call notes, complaints) into structure: categories, topics, sentiment and key phrases, now mostly done with language models.
why: It explains the "why" behind NPS and complaint numbers.
rel: AI for data preparation; NPS, CSAT and CES
