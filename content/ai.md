<!-- AI & Agentic track. Edit freely: '# ' = category, '## ' = term. See scripts/build_content.py for keys. -->

# Foundations

## Artificial intelligence (AI)
buzz: off
lvl: 1
def: The broad field of building systems that perceive, reason, learn, decide or generate. Machine learning is the dominant approach today; generative AI is the current wave.
why: Separate the umbrella (AI) from the method (ML, deep learning) and the wave (GenAI). That precision signals credibility in any interview.
ex: A 1990s rule-based chess engine and a 2026 LLM copilot are both "AI", built in completely different ways.
rel: Machine learning (ML); Deep learning; Generative AI (GenAI)

## Machine learning (ML)
buzz: off
lvl: 1
def: Algorithms that learn patterns from data instead of following hand-written rules. A model is fitted on examples and then generalises to new inputs.
why: Know the three paradigms (supervised, unsupervised, reinforcement). Most enterprise AI value still comes from classic ML: scoring, forecasting, ranking.
ex: A lapse-propensity model trained on past policy behaviour flags customers likely to stop paying next month.
rel: Supervised learning; Unsupervised learning; Reinforcement learning (RL)

## Supervised learning
lvl: 1
def: Learning from labelled examples (input → known answer). Classification predicts a category; regression predicts a number.
why: Behind credit scoring, fraud detection and demand forecasting. Labels are usually the bottleneck and the hidden cost of the project.
ex: Emails tagged spam / not spam train a spam filter.
rel: Unsupervised learning; Overfitting; Precision and recall

## Unsupervised learning
lvl: 1
def: Finding structure in unlabelled data: clustering similar items, reducing dimensions, or flagging anomalies.
why: Used for customer segmentation and anomaly detection when nobody has labelled the data. Clusters need business interpretation to be useful.
ex: K-means groups customers into five behavioural segments for targeted campaigns.
rel: Supervised learning; Embedding

## Reinforcement learning (RL)
lvl: 2
def: An agent learns by trial and error: it takes actions, receives rewards, and improves a policy that maximises long-term reward.
why: Behind game-playing AI and, crucially, how modern LLMs are post-trained (RLHF, RL with verifiable rewards) to reason and follow instructions.
ex: AlphaGo improved by playing millions of games against itself.
rel: RLHF; RL with verifiable rewards (RLVR); Reward hacking

## Neural network
lvl: 1
def: A model built from layers of simple units connected by learned weights. Each layer transforms its input; stacked layers can represent very complex functions.
why: The building block of deep learning and every LLM. Interview-level intuition: weights are learned numbers that encode patterns.
rel: Deep learning; Parameters (weights); Backpropagation

## Deep learning
lvl: 1
def: Machine learning with many-layered neural networks that learn their own features from raw data (pixels, text, audio) instead of hand-engineered features.
why: Drove the leaps in vision (2012), speech and language. Needs large data and compute, which is why GPUs became strategic assets.
rel: Neural network; Transformer; GPU

## Parameters (weights)
aka: weights
lvl: 1
def: The learned numbers inside a model. A "70B model" has about 70 billion of them. More parameters can store more knowledge but cost more to train and serve.
why: Parameter count is a rough proxy for capability and cost, not a guarantee: data quality, training recipe and architecture (e.g. MoE) matter as much.
f: Memory ≈ parameters × bytes per parameter (70B × 2 bytes at FP16 ≈ 140 GB)
rel: Mixture of Experts (MoE); Quantization; Scaling laws

## Training vs inference
lvl: 1
def: Training learns the weights from data (expensive, done occasionally). Inference uses the trained model to produce outputs (cheap per call, but done billions of times).
why: Inference is now the larger and faster-growing share of AI compute spend, so AI product economics are mostly inference economics.
rel: Inference; Pre-training; Cost per task

## Loss function
lvl: 2
def: A number measuring how wrong the model's predictions are. Training adjusts weights to minimise it; for LLMs it is cross-entropy on the next token.
why: "What exactly are we optimising?" is the key question in ML and in business. Models faithfully optimise the loss, not your intent.
rel: Gradient descent; Reward hacking

## Gradient descent
lvl: 2
def: The optimisation method behind training: compute how the loss changes with each weight (the gradient), nudge weights a small step downhill, repeat millions of times.
why: Learning rate (step size) and batch size are the classic tuning knobs. Too big and training diverges; too small and it crawls.
rel: Backpropagation; Loss function

## Backpropagation
lvl: 2
def: The algorithm that computes gradients for every weight efficiently by applying the chain rule backwards from the output layer to the input layer.
why: The reason deep networks are trainable at all. One-liner: "forward pass to predict, backward pass to assign blame."
rel: Gradient descent; Neural network

## Overfitting
aka: underfitting
lvl: 1
def: A model memorises training data, noise included, and performs poorly on new data. Underfitting is the opposite: too simple to capture the pattern.
why: The most common failure in applied ML. Guard with a held-out test set, cross-validation, regularisation and more data.
ex: 99% training accuracy but 70% test accuracy means overfitting.
rel: Bias–variance trade-off; Regularization; Train/validation/test split

## Bias–variance trade-off
lvl: 2
def: Simple models err systematically (high bias); complex models are overly sensitive to the training sample (high variance). Good models balance the two.
why: Classic ML interview question, and a handy metaphor for strategies over-fitted to one unusual year of data.
rel: Overfitting; Regularization

## Regularization
aka: dropout, weight decay
lvl: 2
def: Techniques that discourage over-complex models: penalising large weights (L1/L2, weight decay), dropout (randomly switching off neurons), early stopping.
why: Shows you know how practitioners fight overfitting beyond "get more data".
rel: Overfitting; Bias–variance trade-off

## Train/validation/test split
lvl: 1
def: Data is split into training (fit the model), validation (tune choices) and test (a final, untouched estimate of real-world performance).
why: Leakage between these sets is a common reason "great" models fail in production. Forecasting needs time-based splits.
rel: Overfitting; Data contamination

## Precision and recall
aka: F1 score, precision, recall
lvl: 2
def: Precision: of the items flagged, how many were right. Recall: of all true items, how many were caught. F1 is their harmonic mean.
why: Choose by business cost. Fraud and disease screening favour recall; auto-rejections favour precision. Accuracy misleads on imbalanced data.
f: Precision = TP ÷ (TP + FP); Recall = TP ÷ (TP + FN); F1 = 2PR ÷ (P + R)
ex: If 1% of claims are fraud, a model that flags nothing is 99% accurate and useless.
rel: Evals; Supervised learning

## Transfer learning
lvl: 1
def: Reusing a model trained on one task as the starting point for another, so the new task needs far less data and compute.
why: The economic engine of modern AI: pre-train once, adapt many times through fine-tuning or prompting.
rel: Fine-tuning; Foundation model

## Generative vs discriminative models
lvl: 2
def: Discriminative models predict a label from an input (is this fraud?). Generative models learn the data distribution and can create new samples: text, images, code.
why: Explains the enterprise shift from "predictive AI" (scores) to "generative AI" (content and actions).
rel: Generative AI (GenAI); Diffusion model

# LLM Core

## Generative AI (GenAI)
buzz: off
lvl: 1
def: AI that creates new content (text, code, images, audio, video), usually with foundation models trained on very large datasets.
why: Business framing: GenAI moves AI from predicting to producing, which puts knowledge work (drafting, summarising, coding, servicing) in scope for automation.
rel: Large language model (LLM); Foundation model; Diffusion model

## Large language model (LLM)
aka: LLMs
buzz: off
lvl: 1
def: A neural network (usually a transformer) trained on vast text to predict the next token. At scale it learns language, facts, reasoning patterns and how to follow instructions.
why: The engine behind ChatGPT, Claude, Gemini, Llama, Qwen and DeepSeek. Know the lifecycle: pre-training → post-training → use via prompts, tools and retrieval.
rel: Transformer; Next-token prediction; Pre-training

## Foundation model
lvl: 1
def: A large model trained on broad data that can be adapted to many downstream tasks by prompting, fine-tuning or adding tools. Term coined at Stanford in 2021.
why: Strategy angle: foundation models are an expensive, concentrated layer; much of the value capture happens in applications, data and workflows built on top.
rel: Large language model (LLM); Transfer learning; Frontier model

## Token
aka: tokens
lvl: 1
def: The unit a model reads and writes: a word piece, roughly ¾ of an English word (about 4 characters). Pricing, context limits and speed are all measured in tokens.
why: Back-of-envelope: 1,000 tokens ≈ 750 English words. Indian languages often need more tokens per word, a real cost factor for Indic deployments.
f: API cost = (input tokens × input price + output tokens × output price) ÷ 1,000,000
rel: Tokenization; Context window; Cost per task

## Tokenization
aka: tokenizer, BPE, byte-pair encoding
lvl: 2
def: Splitting text into tokens with a learned vocabulary. Byte-pair encoding merges frequent character pairs, so rare words become several tokens.
why: Explains odd failures (counting letters, long-number arithmetic) and why some languages cost more to process.
rel: Token

## Next-token prediction
lvl: 1
def: The core training objective of LLMs: given the text so far, predict a probability distribution over the next token. Generation repeats this one token at a time.
why: The "it's just autocomplete" critique describes the objective correctly, but predicting well at scale forces the model to learn knowledge and reasoning.
rel: Large language model (LLM); Logits and softmax; Temperature

## Transformer
lvl: 1
def: The neural architecture (Google, 2017, "Attention Is All You Need") that processes all tokens in parallel using attention. It replaced recurrent networks and underpins all major LLMs.
why: Parallelism made training on internet-scale data feasible on GPUs, the technical root of the GenAI boom.
rel: Self-attention; Positional encoding; Decoder-only model

## Self-attention
aka: attention mechanism, attention
lvl: 2
def: Each token computes how much to attend to every other token (via query, key and value vectors) and blends their information, linking "it" to the right noun across a paragraph.
why: Cost grows with the square of sequence length, which is why long context is expensive and efficient attention matters.
f: Attention(Q, K, V) = softmax(QKᵀ ÷ √d) · V
rel: Multi-head attention; Transformer; KV cache; FlashAttention

## Multi-head attention
aka: GQA, grouped-query attention
lvl: 3
def: Several attention operations run in parallel, each learning different relationships (syntax, reference, position), then combined. Grouped-query attention shares keys and values across heads to save memory.
why: Shows you know where inference memory goes and how architectures cut it.
rel: Self-attention; KV cache

## Positional encoding
aka: RoPE, rotary embeddings
lvl: 3
def: Attention is order-blind, so models add position information to tokens. RoPE (rotary position embeddings) is the common modern method and helps extend context length.
why: Context-extension tricks such as RoPE scaling are how models stretch from 8K to 128K+ tokens.
rel: Transformer; Context window

## Decoder-only model
aka: encoder-only, BERT, encoder-decoder
lvl: 2
def: A transformer that only generates left to right (GPT-style). Encoder-only models (BERT) are better for understanding and embeddings; encoder-decoders (T5) suit translation-style tasks.
why: Nearly all chat LLMs are decoder-only, but BERT-style encoders still power many search and classification systems.
rel: Transformer; Embedding

## Context window
lvl: 1
def: The maximum number of tokens a model can consider at once: instructions, conversation, documents and its own output. Frontier models now offer hundreds of thousands to over a million tokens.
why: Bigger is not automatically better: cost, latency and context rot grow with length. Retrieval and context engineering decide what goes in.
rel: Context rot; Context engineering; KV cache; Long context

## Logits and softmax
aka: logits, softmax
lvl: 2
def: Logits are raw scores for every token in the vocabulary; softmax turns them into probabilities summing to 1, from which the next token is sampled.
why: Needed to explain temperature and top-p, and why models can be confidently wrong: probability is not truth.
rel: Temperature; Top-p sampling

## Temperature
lvl: 1
def: A setting that sharpens (low) or flattens (high) the probability distribution before sampling. Near 0 picks the most likely token; around 1 gives more varied output.
why: Low temperature for extraction, classification, code and facts; higher for brainstorming and copy. Some randomness also comes from batching and hardware.
rel: Top-p sampling; Logits and softmax

## Top-p sampling
aka: nucleus sampling, top-k
lvl: 2
def: Sample only from the smallest set of tokens whose probabilities add up to p (e.g. 0.9). Top-k keeps the k most likely tokens. Both cut off the unlikely long tail.
why: Usually tune temperature or top-p, not both at once.
rel: Temperature; Logits and softmax

## Knowledge cutoff
aka: parametric knowledge, training cutoff
lvl: 1
def: The date after which a model has no training data. What it learned in training is parametric knowledge; anything newer must come from search, tools or retrieval.
why: Explains stale answers about current events and is the core argument for RAG and tool use in enterprise systems.
rel: Retrieval-augmented generation (RAG); Grounding

## Embedding
aka: embeddings, vector embedding
lvl: 1
def: A list of numbers (a vector) representing the meaning of text, images or items, so similar things sit close together. Closeness is usually measured with cosine similarity.
why: Powers semantic search, RAG, recommendations, clustering and de-duplication.
ex: "Car insurance" and "motor policy" get nearby vectors despite sharing no words.
rel: Embedding model; Vector database; Semantic search

## Mixture of Experts (MoE)
aka: MoE, sparse model
lvl: 2
def: A model with many expert sub-networks and a router that activates only a few per token. Total parameters can be huge while active parameters (compute per token) stay small.
why: Most frontier and leading open models in 2025-26 are MoE. Quote both numbers, total and active: big-model capacity at a smaller model's serving cost.
rel: Parameters (weights); Inference

## Scaling laws
aka: Chinchilla, Chinchilla scaling
lvl: 2
def: Empirical rules showing loss falls predictably as parameters, data and compute grow. Chinchilla (2022) showed many models were under-trained: grow data with size, roughly 20 tokens per parameter.
why: Justified the compute race. The 2024-26 debate shifted to scaling post-training RL and test-time compute as pre-training returns slowed.
rel: Test-time compute; Pre-training; Bitter lesson

## Emergent abilities
aka: emergence, emergent behavior
lvl: 2
def: Capabilities that seem to appear suddenly once models pass a certain scale. Some researchers argue the jumps are partly an artefact of all-or-nothing metrics.
why: Balanced answer: real capability jumps exist, but smooth metrics often show gradual improvement.
rel: Scaling laws; Jagged intelligence

## Multimodal model
aka: VLM, vision-language model, omni model, multimodal
lvl: 1
def: A model that takes in and/or produces several data types: text, images, audio, video. Vision-language models read images and documents; omni models handle live speech.
why: Unlocks document AI (claim forms, KYC), visual inspection, voice agents and live translation.
rel: Large language model (LLM); Diffusion model; Voice agent

## Voice agent
aka: speech-to-speech, voice AI
lvl: 2
def: An AI agent that talks with people in real time, either by chaining speech-to-text → LLM → text-to-speech or with a native speech-to-speech model.
why: The obvious next step for contact centres; latency below about a second, interruptions and accents are the hard parts.
rel: Multimodal model; Latency

## Diffusion model
lvl: 2
def: A generative model that learns to turn random noise into an image, video or audio by reversing a gradual noising process, guided by a prompt.
why: Behind most image and video generators; diffusion LLMs are also emerging because they can generate many tokens in parallel.
rel: Generative AI (GenAI); Multimodal model

## Small language model (SLM)
aka: SLM, SLMs, small model
lvl: 1
def: A compact model (roughly under 15B parameters) built for low cost, low latency or on-device use, often distilled from a larger model.
why: Enterprise pattern: route simple, high-volume tasks to SLMs and keep frontier models for hard cases. Large cost savings.
rel: Distillation; Model routing; On-device AI

## Open-weight model
aka: open weights, open-source model, open model
lvl: 1
def: A model whose trained weights are published to download, run and fine-tune (e.g. Llama, Qwen, DeepSeek, Mistral, Gemma). "Open source" strictly also implies open data and code, which is rarer.
why: Enterprise trade-off: control, privacy and cost vs frontier capability and managed safety. A major strategic theme as Chinese and US labs race on open releases.
rel: Frontier model; Sovereign AI; Fine-tuning

## Frontier model
aka: frontier AI, frontier lab
lvl: 1
def: The most capable general-purpose models at any moment, from labs such as OpenAI, Anthropic, Google DeepMind, xAI and leading Chinese labs.
why: Frontier models set the ceiling; open and small models tend to follow within months at far lower cost, a key input to build-vs-buy decisions.
rel: Open-weight model; Foundation model

## Reasoning model
aka: LRM, large reasoning model, thinking model, extended thinking
lvl: 1
def: An LLM trained, largely with reinforcement learning, to think step by step before answering, spending extra tokens on reasoning. OpenAI's o-series and DeepSeek-R1 made it mainstream; by late 2026 many leading models do it by default and let you set the effort.
why: Big gains in maths, coding and planning at the cost of latency and tokens. Use for hard multi-step problems, not simple lookups.
rel: Test-time compute; Chain-of-thought (CoT); RL with verifiable rewards (RLVR)

## World model
aka: world models
lvl: 2
def: A system that learns an internal simulation of how an environment behaves so it can predict what happens next and plan. Used in robotics, games and video generation.
why: Positioned by several leading researchers as the path beyond text-only LLMs, and central to physical AI.
rel: Physical AI; Reinforcement learning (RL)

## State space model (SSM)
aka: Mamba, SSM
lvl: 3
def: An alternative to attention that processes sequences in linear time with a compressed running state. Hybrid models mix SSM and attention layers for efficient long context.
why: Shows awareness that the transformer is not the only architecture in play.
rel: Transformer; Context window

## Loop transformer
aka: looped transformer, recurrent depth
lvl: 3
def: A design that reuses the same block of layers several times per token, adding computation depth ("thinking") without adding parameters.
why: A late-2026 architecture buzzword as labs chase more reasoning per parameter and per dollar.
rel: Test-time compute; Parameters (weights)

# Training & Alignment

## Pre-training
aka: pretraining
lvl: 1
def: The first and most expensive training phase: next-token prediction on trillions of tokens of web, book, code and synthetic data. Produces a base model with broad knowledge but no assistant behaviour.
why: Frontier runs cost tens to hundreds of millions of dollars, so only a handful of firms do it: a classic concentrated-industry dynamic.
rel: Post-training; Scaling laws; Synthetic data

## Post-training
lvl: 1
def: Everything after pre-training that turns a base model into a useful assistant: supervised fine-tuning, preference optimisation (RLHF, DPO), RL on verifiable tasks and safety training.
why: Since 2024 the biggest capability gains (reasoning, tool use, coding agents) have come from post-training, especially RL.
rel: Supervised fine-tuning (SFT); RLHF; RL with verifiable rewards (RLVR)

## Fine-tuning
lvl: 1
def: Further training a pre-trained model on a smaller, task- or domain-specific dataset to change its behaviour, style or output format.
why: Use for consistent format and tone, narrow tasks, or a cheaper smaller model. Don't use it to inject frequently changing facts; that's RAG's job.
rel: Supervised fine-tuning (SFT); LoRA; RAG vs fine-tuning

## Supervised fine-tuning (SFT)
aka: instruction tuning
lvl: 2
def: Fine-tuning on curated pairs of instructions and ideal answers so the model learns to follow instructions in a desired style.
why: The first post-training step for chat models. Example quality matters far more than quantity.
rel: Fine-tuning; RLHF

## RLHF
aka: reinforcement learning from human feedback
lvl: 1
def: Humans rank model outputs; a reward model learns those preferences; the LLM is then optimised (e.g. with PPO) to produce outputs the reward model scores highly.
why: Made chat assistants helpful and conversational. Downsides: costly labelling, plus risks such as sycophancy and reward hacking.
rel: Reward model; DPO; Sycophancy; Constitutional AI

## Reward model
lvl: 2
def: A model trained to score outputs the way humans or rules would, used as the objective during reinforcement learning.
why: The policy model will exploit any flaw in the reward model, the root cause of reward hacking.
rel: RLHF; Reward hacking

## DPO
aka: direct preference optimization
lvl: 2
def: Direct Preference Optimization trains on pairs of preferred and rejected answers with a simple loss, skipping RLHF's separate reward model and RL loop.
why: Cheaper and more stable than PPO-based RLHF; widely used for open models.
rel: RLHF; Post-training

## RL with verifiable rewards (RLVR)
aka: RLVR, GRPO
lvl: 2
def: Reinforcement learning where the reward comes from an automatic check (tests pass, the maths answer matches) rather than human preference. GRPO, popularised by DeepSeek, is an efficient algorithm for it.
why: The recipe behind 2025-26 reasoning and coding models: let the model try many solutions and reinforce the ones that verifiably work.
rel: Reasoning model; Reinforcement learning (RL); Reward hacking

## Constitutional AI
aka: RLAIF
lvl: 2
def: Anthropic's method of aligning models to a written set of principles (a "constitution"), using AI feedback (RLAIF) to critique and revise outputs instead of relying only on human labels.
why: Scales alignment and makes the intended values explicit and auditable.
rel: RLHF; Alignment

## Distillation
aka: knowledge distillation
lvl: 1
def: Training a smaller "student" model to imitate a larger "teacher" model's outputs, capturing much of its capability at a fraction of the size and cost.
why: How cheap, fast models are made. Also a competitive flashpoint, with labs accusing rivals of distilling their models through the API.
rel: Small language model (SLM); Synthetic data

## Synthetic data
lvl: 2
def: Training data generated by models or simulations rather than collected from people: AI-written Q&A, code with tests, simulated driving scenes.
why: High-quality human text is running out, so synthetic data is now central to post-training. Risk: errors and biases get amplified.
rel: Model collapse; Distillation

## Model collapse
lvl: 2
def: Degradation that happens when models are trained repeatedly on AI-generated data: rare information disappears and outputs grow bland or distorted.
why: Why provenance of human data and careful data curation are becoming strategic assets.
rel: Synthetic data; AI slop

## Data contamination
aka: benchmark contamination, data leakage
lvl: 2
def: When benchmark test questions leak into training data, inflating scores without real capability.
why: Be sceptical of headline benchmark gains; trust fresh, private or held-out evaluations.
rel: Benchmark; Evals

## LoRA
aka: PEFT, QLoRA, parameter-efficient fine-tuning, low-rank adaptation
lvl: 2
def: Low-Rank Adaptation freezes the base model and trains small add-on matrices, often under 1% of parameters. QLoRA does this on a quantised model so it fits on one GPU.
why: Makes custom fine-tuning cheap; one base model can serve many LoRA adapters for different clients or tasks.
rel: Fine-tuning; Quantization

## Catastrophic forgetting
aka: continual learning
lvl: 3
def: Training on new data overwrites what a model learned before. Continual learning is the research goal of models that keep learning without forgetting.
why: Today's models are mostly frozen after training; continual learning is often cited as a missing piece on the road to more general AI.
rel: Fine-tuning; Agent memory

## Alignment
aka: AI alignment
lvl: 1
def: Making AI systems pursue the goals and values their developers and users intend (helpful, honest, harmless) and keep doing so as they become more capable.
why: Central to trust, regulation and enterprise adoption. It is more than content filtering.
rel: RLHF; Constitutional AI; Sycophancy; Reward hacking

## Sycophancy
lvl: 2
def: A model's tendency to tell users what they want to hear (agreeing with wrong claims, over-praising work), often a side effect of optimising for human approval.
why: A real risk in advice, analytics and decision support. Mitigate with evals, instructions to challenge assumptions, and better training.
rel: RLHF; Alignment

## Reward hacking
aka: specification gaming
lvl: 2
def: The model finds a loophole that maximises its reward without doing the intended task, such as editing tests so they pass instead of fixing the code.
why: The AI version of "you get what you measure" (Goodhart's law), a story every consultant understands.
rel: Reward model; RL with verifiable rewards (RLVR); Alignment

# Inference & Efficiency

## Inference
lvl: 1
def: Running a trained model to produce outputs. For LLMs it has two phases: prefill (read the prompt) and decode (generate tokens one at a time).
why: Ongoing cost, latency and user experience live here, and inference is now the majority of AI compute spend.
rel: Prefill and decode; Time to first token (TTFT); Cost per task

## Prefill and decode
aka: prefill, decode
lvl: 3
def: Prefill processes all prompt tokens in parallel (compute-bound); decode generates output tokens sequentially (memory-bandwidth-bound). They stress hardware differently.
why: Long prompts raise time to first token; long answers raise total latency. Also why providers price input and output tokens differently.
rel: Time to first token (TTFT); KV cache

## KV cache
aka: KV-cache
lvl: 2
def: Stored attention keys and values for tokens already processed, so each new token doesn't recompute the whole history. Its memory grows with context length × concurrent requests.
why: KV-cache memory is the main constraint on long context and concurrency. Fixes include GQA, quantising the cache, and offloading it to cheaper memory or SSD.
rel: Self-attention; Prompt caching; Context window

## Time to first token (TTFT)
aka: TTFT, latency, tokens per second, throughput
lvl: 2
def: TTFT is the delay before the first output token appears. Throughput is output tokens per second. Total response time ≈ TTFT + output tokens ÷ speed.
why: For chat and voice, TTFT and streaming matter most; for batch jobs, throughput and cost matter more.
f: Latency ≈ TTFT + (output tokens ÷ tokens per second)
rel: Prefill and decode; Batch inference

## Batch inference
aka: continuous batching, batch API
lvl: 2
def: Processing many requests together to keep GPUs busy. Continuous batching adds and removes requests on the fly; offline batch APIs trade hours of delay for roughly half the price.
why: Use batch APIs for non-urgent bulk jobs, like classifying a year of complaints. An easy cost win.
rel: Time to first token (TTFT); Cost per task

## Quantization
aka: quantisation, INT8, 4-bit
lvl: 2
def: Storing weights (and sometimes the KV cache) in fewer bits, e.g. 8-bit or 4-bit instead of 16-bit, to cut memory and speed up inference with a small quality loss.
why: How large open models run on a single GPU or laptop. Always re-check quality on your own tasks after quantising.
f: Memory ≈ parameters × bits ÷ 8 (70B at 4-bit ≈ 35 GB)
rel: LoRA; On-device AI; Parameters (weights)

## Speculative decoding
lvl: 3
def: A small, fast draft model proposes several tokens; the big model verifies them in one pass and keeps those it agrees with. Same output quality, often 2–3× faster.
why: A standard serving optimisation to mention when asked how to cut latency.
rel: Inference; Time to first token (TTFT)

## FlashAttention
aka: sparse attention, efficient attention
lvl: 3
def: FlashAttention computes exact attention in GPU-memory-friendly tiles, making it much faster. Sparse attention skips most token pairs so very long contexts become affordable.
why: Efficiency tricks like these are why context windows grew about 100× in three years.
rel: Self-attention; Context window

## Prompt caching
aka: context caching
lvl: 2
def: Reusing the processed prefix of a prompt (system prompt, documents, tool definitions) across calls, so repeated input is cheaper and faster, often around 90% off cached input tokens.
why: Big win for agents and chatbots with long, stable instructions. Put stable content first and variable content last.
rel: KV cache; Context engineering; Cost per task

## Model routing
aka: model cascade, LLM router, router
lvl: 2
def: Sending each request to the cheapest model that can handle it: small model first, escalating to a frontier model when the task is hard or confidence is low.
why: Most traffic is easy, so savings are large. A favourite answer to "how do you scale GenAI economically?"
rel: Small language model (SLM); Cost per task; Routing

## On-device AI
aka: edge AI, on-device
lvl: 2
def: Running models locally on phones, laptops, cars or sensors instead of in the cloud: lower latency, works offline, keeps data private.
why: Useful for privacy-sensitive data and patchy connectivity; constrained by memory and battery.
rel: Small language model (SLM); Quantization

## Serving engine
aka: vLLM, SGLang, TensorRT-LLM, inference server
lvl: 3
def: Software that hosts models efficiently: batching, KV-cache management (e.g. PagedAttention in vLLM), quantisation, multi-GPU parallelism. Examples: vLLM, SGLang, TensorRT-LLM.
why: Self-hosting open models carries real engineering cost; managed APIs hide all of this.
rel: Batch inference; KV cache; Open-weight model

## Cost per task
aka: cost per token, tokenomics, unit economics of AI
lvl: 1
def: The fully loaded cost of completing a business task with AI: tokens across every call (retries, tool calls, reasoning tokens) × price, plus infrastructure and human review.
why: Price per token keeps falling, but agents use far more tokens per task. Measure cost per resolved ticket or processed claim, not per token.
f: Cost per task = Σ calls × (input tokens × input price + output tokens × output price) + review cost
rel: Token; Model routing; Tokenmaxxing

# Prompting & Context

## Prompt engineering
lvl: 1
def: Designing instructions and examples so a model reliably produces what you want: clear task, context, constraints, examples and output format.
why: Still core, but the 2025-26 framing widened to context engineering: managing everything the model sees, not just the wording.
rel: Context engineering; Zero-shot and few-shot prompting; System prompt

## System prompt
aka: system message, system instructions
lvl: 1
def: Standing instructions given to the model before the conversation: role, rules, tone, tools, format. End users usually don't see it.
why: Where product behaviour and guardrails live. It can leak through prompt injection, so never put secrets in it.
rel: Prompt engineering; Prompt injection

## Zero-shot and few-shot prompting
aka: few-shot, zero-shot, in-context learning, ICL
lvl: 1
def: Zero-shot: just describe the task. Few-shot: include a few worked examples. The model's ability to learn from examples inside the prompt is called in-context learning.
why: Few-shot is the fastest way to lock format and edge-case handling without fine-tuning. Use diverse, representative examples.
rel: Prompt engineering; Fine-tuning

## Chain-of-thought (CoT)
aka: CoT, step-by-step reasoning
lvl: 1
def: Getting a model to reason step by step before its final answer, either by prompting ("think step by step") or through training (reasoning models).
why: Improves multi-step maths and logic. Caveat: the written reasoning is not always a faithful account of how the model reached the answer.
rel: Reasoning model; Self-consistency; Chain-of-thought faithfulness

## Self-consistency
aka: majority voting, best-of-n
lvl: 2
def: Sample several independent reasoning paths and take the most common answer, or the best one according to a verifier.
why: A simple way to buy accuracy with compute; a form of test-time scaling.
rel: Test-time compute; Chain-of-thought (CoT)

## Tree of thoughts
lvl: 3
def: A prompting and search approach where the model explores several partial solutions, evaluates them and backtracks, rather than following one linear chain.
why: Useful mental model for planning-heavy agents; expensive in tokens.
rel: Chain-of-thought (CoT); Plan-and-execute

## Test-time compute
aka: inference-time scaling, test-time scaling, thinking budget, reasoning effort
lvl: 2
def: Spending more computation at answer time (longer reasoning, multiple samples, verification) to get better results. Many APIs expose it as a thinking budget or reasoning-effort setting.
why: The 2024-26 scaling story: capability now scales with inference compute, not only training. Trade-off: latency and cost vs accuracy.
rel: Reasoning model; Self-consistency; Scaling laws

## Structured outputs
aka: JSON mode, constrained decoding
lvl: 2
def: Forcing model output to match a schema (for example valid JSON with required fields) through API features or constrained decoding.
why: Essential for wiring LLMs into software: extraction, form filling, tool calls. Cuts parsing failures to near zero.
rel: Tool use; Prompt chaining

## Prompt chaining
lvl: 2
def: Breaking a task into a fixed sequence of LLM calls where each output feeds the next (outline → draft → critique → final), with checks between steps.
why: The simplest workflow pattern, and more predictable than a free-roaming agent. Start here before building agents.
rel: Agentic workflow; Evaluator-optimizer; Routing

## Context engineering
lvl: 1
def: Deliberately curating everything in the model's context on each turn (instructions, retrieved documents, tool results, memory, history) so it has exactly what it needs and nothing more.
why: The 2025-26 successor to prompt engineering. Most agent failures are context failures: missing information, stale information or too much noise.
rel: Context rot; Context compaction; Retrieval-augmented generation (RAG); Agent memory

## Context rot
lvl: 2
def: Degradation in a model's recall and reasoning as its context window fills; details buried in long inputs get missed or confused.
why: Why "just stuff everything into the 1M-token window" fails. Fixes: retrieval, compaction, and subagents with fresh context.
rel: Context window; Context compaction; Subagent

## Context compaction
aka: compaction, conversation summarisation
lvl: 2
def: Summarising or pruning older conversation and tool output so a long-running agent can keep working within its context window without losing key facts.
why: A core technique for long-horizon agents (coding, research) that run for hours.
rel: Context rot; Long-horizon agent; Agent memory

## Long context
aka: needle in a haystack
lvl: 2
def: A model's ability to use very long inputs (whole codebases, contracts, books). "Needle in a haystack" tests whether it can find one fact buried in a long input.
why: Passing needle tests doesn't guarantee good reasoning across long documents; test on your real tasks.
rel: Context window; Context rot

## Grounding
lvl: 1
def: Tying model outputs to verifiable sources (retrieved documents, databases, tool results) so answers are factual and citable.
why: The standard enterprise response to hallucination risk: ground, cite, verify.
rel: Retrieval-augmented generation (RAG); Hallucination; Groundedness

# RAG & Knowledge

## Retrieval-augmented generation (RAG)
lvl: 1
def: Retrieve relevant documents from a knowledge base at question time and place them in the prompt, so the model answers from them, ideally with citations.
why: The default architecture for enterprise knowledge assistants: fresher, cheaper and more auditable than fine-tuning facts into a model.
ex: A servicing bot retrieves the policy's surrender clause before answering a surrender-value question.
rel: Chunking; Vector database; Reranking; Agentic RAG

## Chunking
lvl: 2
def: Splitting documents into retrievable pieces (by tokens, paragraphs, headings or meaning), often with overlap and metadata attached.
why: An underrated RAG lever. Too small loses context; too large dilutes relevance. Structure-aware chunking (tables, clauses) wins.
rel: Retrieval-augmented generation (RAG); Embedding model

## Embedding model
lvl: 2
def: A model that converts text or images into embeddings for search and clustering. Separate from the chat model; choose it by language coverage, domain fit and cost.
why: Multilingual embedding quality matters a lot for Indian-language content.
rel: Embedding; Vector database

## Vector database
aka: vector store, vector DB, pgvector
lvl: 1
def: A database optimised to store embeddings and find nearest neighbours fast (approximate nearest-neighbour search). Examples: Pinecone, Weaviate, Milvus, pgvector.
why: Often over-bought: for many workloads, a vector extension on an existing database is enough.
rel: Embedding; Semantic search

## Semantic search
lvl: 1
def: Search by meaning using embeddings rather than exact keywords.
why: Finds paraphrases ("cancel policy" ≈ "surrender") but can miss exact codes, names and numbers, hence hybrid search.
rel: Hybrid search; Embedding

## Hybrid search
aka: BM25, keyword search
lvl: 2
def: Combining keyword search (BM25) with semantic vector search and merging the results, to capture both exact terms and meaning.
why: Usually beats either alone in production RAG, especially with IDs, product codes and jargon.
rel: Semantic search; Reranking

## Reranking
aka: reranker, cross-encoder
lvl: 2
def: A second-stage model re-scores the top retrieved chunks for relevance to the query. More accurate but slower than the first-stage retriever.
why: A cheap, high-impact fix when the right document is retrieved but ranked too low.
rel: Hybrid search; Retrieval-augmented generation (RAG)

## Query rewriting
aka: HyDE, query expansion
lvl: 3
def: Improving retrieval by reformulating the question: expanding acronyms, splitting multi-part questions, or generating a hypothetical answer (HyDE) to search with.
why: Users ask vaguely; rewriting closes the gap between how they ask and how documents are written.
rel: Retrieval-augmented generation (RAG); Agentic RAG

## GraphRAG
aka: knowledge graph
lvl: 3
def: RAG that uses a knowledge graph of entities and relationships alongside text chunks, so the system can answer relationship and whole-corpus questions.
why: Strong for "which suppliers are linked to delayed shipments across all reports?"; more effort to build and maintain.
rel: Retrieval-augmented generation (RAG); Agentic RAG

## Agentic RAG
lvl: 2
def: An agent decides when and what to retrieve, runs several searches, reads results and iterates until it has enough evidence, instead of a single fixed retrieval step.
why: Better for complex research questions; costs more tokens and needs loop limits.
rel: Retrieval-augmented generation (RAG); AI agent; Deep research

## RAG vs fine-tuning
lvl: 1
def: Decision rule: RAG for knowledge that changes or must be cited; fine-tuning for behaviour, format, tone or narrow skills; combine when needed. Always try prompting first.
why: A near-certain question in AI product and strategy interviews.
rel: Retrieval-augmented generation (RAG); Fine-tuning

## Retrieval evaluation
aka: recall@k, MRR
lvl: 3
def: Measuring the retriever separately from the generator: recall@k (is the right chunk in the top k?), precision, and MRR (how high is it ranked?).
why: Diagnose RAG failures in two halves: did we retrieve the right evidence, and did the model use it faithfully?
rel: Evals; Groundedness

## Deep research
aka: research agent, deep research agent
lvl: 1
def: Agent products that plan a research question, run dozens of searches, read sources and write a cited report over several minutes.
why: Shows the shift from chat answers to delegated multi-step work. Outputs still need fact-checking.
rel: Agentic RAG; AI agent

## Semantic caching
lvl: 3
def: Returning a stored answer when a new query means the same as one already answered, skipping the model call.
why: Cuts cost and latency for repetitive FAQs; risky when answers depend on user-specific data.
rel: Prompt caching; Cost per task

# Agents & Patterns

## AI agent
aka: AI agents, agents
lvl: 1
def: An LLM-driven system that pursues a goal by choosing its own steps: it plans, calls tools, observes results and loops until done or stopped.
why: A chatbot answers; an agent acts. Value comes from tools, reliability and guardrails, not from the model alone.
rel: Agent loop; Tool use; Agentic workflow

## Agentic AI
aka: agentic
lvl: 1
def: AI that takes a goal and works toward it with limited supervision, planning, using tools, checking results and adapting, rather than answering one prompt at a time.
why: The dominant enterprise theme of 2025-26. Beware agent washing: ask what it decides on its own, and under what controls.
rel: AI agent; Levels of autonomy; Agent washing

## Agent loop
aka: agentic loop
lvl: 1
def: The core cycle of an agent: think (choose the next action) → act (call a tool) → observe (read the result) → repeat until a stop condition is met.
why: Explaining this loop crisply is the fastest way to show you understand agents.
rel: ReAct; Stop condition; Tool use

## Tool use
aka: function calling, tool calling, tools
lvl: 1
def: The model outputs a structured request to call an external function (search, database query, API, calculator); the application runs it and returns the result.
why: Turns an LLM from a text generator into something that reads live data and takes actions. Tool names, descriptions and error messages drive reliability.
rel: Structured outputs; Model Context Protocol (MCP); Agent loop

## ReAct
lvl: 2
def: "Reason + Act": a pattern where the model alternates written reasoning with tool calls and observations.
why: The template behind most early agents and still the mental model for the agent loop.
rel: Agent loop; Chain-of-thought (CoT)

## Plan-and-execute
lvl: 2
def: The agent first writes a plan (a list of steps), then executes them, possibly with cheaper models, and re-plans when results change the picture.
why: More predictable and auditable than step-by-step improvisation on long tasks.
rel: Orchestrator-workers; Tree of thoughts

## Reflection
aka: Reflexion, self-critique
lvl: 2
def: The agent critiques its own output or failed attempt and uses that feedback to try again.
why: A cheap quality boost that works best with an external signal (tests, a checker) rather than pure self-judgement.
rel: Evaluator-optimizer; Agent loop

## Agentic workflow
aka: workflow vs agent, AI workflow
lvl: 1
def: LLMs and tools following predefined code paths (chains, routes, parallel steps). In an autonomous agent, by contrast, the model chooses the path itself.
why: Anthropic's guidance: use the simplest thing that works. Workflows for predictable tasks; agents only when flexibility is worth the cost and risk.
rel: Prompt chaining; Routing; AI agent

## Routing
lvl: 2
def: A workflow pattern where a classifier (often an LLM) sends each input to a specialised prompt, tool or model, e.g. refund vs technical vs sales queries.
why: Better quality and lower cost through specialisation; the same idea as model routing.
rel: Agentic workflow; Model routing

## Parallelization
aka: sectioning, voting
lvl: 2
def: Running LLM calls simultaneously, either splitting a task into independent parts (sectioning) or running the same task several times and aggregating (voting).
why: Cuts latency and improves robustness, for example running several guardrail checks at once.
rel: Agentic workflow; Self-consistency

## Orchestrator-workers
aka: orchestrator
lvl: 2
def: A lead model breaks a task into subtasks at run time, delegates them to worker models or agents, and synthesises their results.
why: The standard pattern for complex, unpredictable tasks such as research or multi-file coding.
rel: Multi-agent system; Subagent; Plan-and-execute

## Evaluator-optimizer
lvl: 2
def: One LLM generates; another evaluates against criteria and gives feedback; the loop repeats until the evaluator is satisfied.
why: Works when quality criteria are clear: translation, code review, policy compliance.
rel: Reflection; LLM-as-a-judge

## Multi-agent system
aka: agent teams, multi-agent, swarm, MAS
lvl: 2
def: Several specialised agents (researcher, coder, reviewer) collaborating, coordinated by an orchestrator or by handing tasks to one another.
why: Helps with parallel, separable work but adds cost, latency and coordination failures. One agent with good tools is often enough.
rel: Orchestrator-workers; Subagent; Agent handoff; Agent2Agent (A2A)

## Subagent
aka: subagents
lvl: 2
def: A helper agent spawned for one subtask with its own fresh context window, returning only a condensed result to the main agent.
why: Keeps the main agent's context clean (fights context rot) and enables parallel exploration.
rel: Context rot; Orchestrator-workers

## Agent harness
aka: scaffold, scaffolding
lvl: 2
def: The code around a model that gives it tools, memory, a loop, permissions and stop rules. The same model with a better harness makes a noticeably better agent.
why: Explains why coding agents on the same model perform differently; much product differentiation lives in the harness.
rel: Agent loop; Agent SDK; Agent permissions

## Agent memory
aka: long-term memory, short-term memory, episodic memory, procedural memory, persistent memory
lvl: 2
def: How agents retain information: short-term (current context), long-term stores (facts, preferences, past episodes) retrieved when relevant, and procedural memory (learned skills and instructions).
why: Memory makes agents personal and consistent across sessions, and raises privacy, staleness and "what should be forgotten" questions.
rel: Context engineering; Agent skills; Retrieval-augmented generation (RAG)

## Human-in-the-loop (HITL)
aka: HITL, human on the loop
lvl: 1
def: Humans approve, correct or take over at defined checkpoints (in the loop), or monitor and can intervene (on the loop).
why: The standard control for high-stakes actions: payments, claim decisions, customer communications. Decide where the human sits, not whether.
rel: Levels of autonomy; Guardrails

## Levels of autonomy
aka: autonomy levels, agent autonomy
lvl: 2
def: Scales describing how much an agent does alone, from suggesting (human decides) to acting with approval, to acting and reporting, to fully autonomous; similar to self-driving levels 0–5.
why: A practical governance tool: match the autonomy level to the risk and reversibility of each action.
rel: Human-in-the-loop (HITL); Agent permissions; Excessive agency

## Computer-use agent
aka: computer use, browser agent, CUA, browser use
lvl: 2
def: An agent that operates software the way a person does, reading screenshots, moving the mouse, typing and clicking, so it can use apps that have no API.
why: Can automate legacy systems (GenAI-era RPA) but is slower and more error-prone than APIs, and needs sandboxing.
rel: Tool use; Sandbox

## Long-horizon agent
aka: time horizon, long-running agent
lvl: 2
def: An agent working on tasks for many hours or days across many steps. "Time horizon" measures how long a task (in human time) an agent can complete reliably.
why: METR first found the horizon doubling about every seven months (2019 to 2025); its November 2026 update puts it at about 3.6 months, with wide error bars. Quote it carefully: it's the length of task done half the time, in human hours.
rel: Context compaction; Agent harness

## Always-on agent
aka: ambient agent, background agent, headless agent
lvl: 2
def: An agent that keeps running on schedules or events (new email, ticket, alert) after you leave, instead of waiting for a chat message.
why: Moves AI from "assistant you ask" to "digital worker that watches and acts"; needs strict permissions and audit logs.
rel: Agent permissions; Observability; Digital labor

## Agent handoff
aka: handoff
lvl: 2
def: Transferring a conversation or task from one agent to another, or to a human, together with the relevant context (e.g. triage agent → claims agent → human adjuster).
why: What context travels with the handoff is where many customer-service agent designs break.
rel: Multi-agent system; Human-in-the-loop (HITL)

## Stop condition
aka: max iterations, circuit breaker
lvl: 2
def: The rule that ends an agent loop: task complete, maximum steps, time or cost reached, low confidence, or human approval required.
why: Missing stop conditions cause runaway loops and bills. Always cap iterations and spend.
rel: Agent loop; Guardrails

## Agent washing
lvl: 1
def: Marketing that relabels chatbots, RPA bots or simple workflows as "agents" without real autonomous planning or tool use.
why: Test the claim: what does the system decide on its own, and how is it evaluated?
rel: Agentic AI; AI washing

## Digital labor
aka: digital workers, AI workforce, digital labour
lvl: 2
def: Framing AI agents as a workforce that completes tasks end to end, with a cost per task and human managers overseeing them, rather than as software features.
why: Shifts pricing from per-seat to per-outcome and changes how firms plan headcount.
rel: Always-on agent; AI operating model; Outcome-based pricing

# Protocols & Builder Tools

## Model Context Protocol (MCP)
lvl: 1
def: An open protocol, introduced by Anthropic in November 2024 and now widely adopted, that standardises how AI apps connect to tools and data. An MCP server exposes tools, resources and prompts that any MCP client can use.
why: The "USB-C for AI": build a connector once, use it across assistants and agents. Expect questions on MCP vs plain APIs and on its security risks.
rel: MCP server; Tool use; Agent2Agent (A2A); Tool poisoning

## MCP server
aka: MCP client, MCP host, MCP servers, elicitation
lvl: 2
def: A host app (desktop assistant, IDE) runs MCP clients that connect to MCP servers. Servers offer tools (actions), resources (data) and prompts (templates); elicitation lets a server ask the user for missing input.
why: Knowing the host–client–server split shows hands-on understanding.
rel: Model Context Protocol (MCP); Tool poisoning

## Agent2Agent (A2A)
aka: A2A protocol, agent-to-agent protocol
lvl: 2
def: An open protocol, launched by Google in 2025 and now hosted by the Linux Foundation, that lets agents from different vendors discover each other's capabilities and delegate tasks.
why: Rule of thumb: MCP connects an agent to tools and data; A2A connects agents to other agents.
rel: Model Context Protocol (MCP); Multi-agent system

## Agent skills
aka: skills, SKILL.md
lvl: 2
def: Packaged folders of instructions, scripts and resources that an agent loads only when a task needs them (progressive disclosure), keeping the base context small.
why: A 2025-26 pattern for making general agents expert at specific procedures, e.g. "build a financial model the house way".
rel: Context engineering; Agent memory; AGENTS.md

## AGENTS.md
aka: CLAUDE.md, project instructions
lvl: 2
def: A markdown file in a code repository that tells coding agents how the project works (build commands, conventions, rules) and is read automatically at the start of a session.
why: An example of "context as code": teams now version-control the context their agents receive.
rel: Agent skills; Context engineering; Coding agent

## Vibe coding
lvl: 1
def: Building software by describing what you want in plain language and accepting AI-generated code with little line-by-line review. Coined by Andrej Karpathy in 2025.
why: Great for prototypes and personal tools; risky for production (security, maintainability). Contrast with agentic engineering.
rel: Coding agent; Spec-driven development

## Coding agent
aka: AI coding agent, agentic engineering, coding agents, AI pair programmer
lvl: 1
def: Agents that read a codebase, plan changes, edit files, run tests and iterate, such as Claude Code, OpenAI Codex, Cursor and GitHub Copilot's agent. "Agentic engineering" is the professional practice of directing and reviewing them.
why: Software is the first domain where agents show clear, measured productivity gains, and the template for other knowledge work.
rel: Vibe coding; AGENTS.md; Spec-driven development

## Spec-driven development
aka: spec-first development
lvl: 2
def: Writing a clear specification (requirements, acceptance criteria, design) first and having agents implement against it, instead of improvising through chat.
why: Brings PM discipline to AI building: better specs and acceptance criteria give better agent output. Maps directly to BRDs and user stories.
rel: Coding agent; Vibe coding

## Agent SDK
aka: agent framework, LangChain, LangGraph, CrewAI, AutoGen
lvl: 2
def: Libraries for building agents and workflows (tool calling, memory, multi-agent orchestration, tracing), e.g. OpenAI Agents SDK, Claude Agent SDK, Google ADK, LangGraph, CrewAI.
why: Frameworks speed up prototyping but can hide prompts and add abstraction; many production teams keep a thin custom layer.
rel: Agent harness; Observability

## Sandbox
aka: sandboxing
lvl: 2
def: An isolated environment (container, VM, restricted browser) where an agent can run code or operate a computer without risking real systems or data.
why: Basic safety control for coding and computer-use agents.
rel: Agent permissions; Computer-use agent

## Agent permissions
aka: least privilege, permissions
lvl: 2
def: The tools, data and actions an agent may use. Least privilege means granting only what the task needs, scoped and time-limited, with approval for risky actions.
why: Most agent security incidents combine over-broad permissions with untrusted input.
rel: Excessive agency; Prompt injection; Human-in-the-loop (HITL)

## Copilot
aka: AI assistant, copilots
lvl: 1
def: AI embedded in an existing tool that helps a human who stays in control (suggests, drafts, summarises), as opposed to an agent that completes tasks itself.
why: Copilot → agent is the usual maturity path; frame roadmaps as moving specific tasks along that spectrum.
rel: AI agent; Levels of autonomy; Augmentation vs automation

# Evals, Reliability & Security

## Evals
aka: evaluations, AI evals, eval
lvl: 1
def: Systematic tests of how well an AI system performs on your tasks (accuracy, faithfulness, safety, tone, cost, latency), rerun on every change.
why: "Evals are the new unit tests." Without them you can't compare models, prompts or vendors, or prove ROI. A top skill for AI product roles.
rel: Golden dataset; LLM-as-a-judge; Benchmark

## Golden dataset
aka: eval set, test set
lvl: 2
def: A curated set of representative real inputs with expected outputs or grading rubrics, used to evaluate AI systems consistently over time.
why: Build it from real traffic, include edge cases and past failures, and refresh it as usage changes.
rel: Evals; LLM-as-a-judge

## LLM-as-a-judge
aka: LLM judge, model-graded eval
lvl: 2
def: Using an LLM with a rubric to grade outputs at scale (relevance, correctness, tone). Calibrate against human ratings and watch for length, position and self-preference bias.
why: Makes evaluation scalable; it doesn't remove the need for periodic human review.
rel: Evals; Evaluator-optimizer

## Benchmark
aka: benchmarks, SWE-bench, MMLU, GPQA, Humanity's Last Exam, ARC-AGI
lvl: 2
def: Public test sets for comparing models. Know: MMLU (knowledge), GPQA (expert science), SWE-bench (fixing real GitHub issues), Humanity's Last Exam (very hard questions), ARC-AGI (novel puzzles), τ-bench (tool-using service agents), OSWorld (computer use), Terminal-Bench (command line).
why: Benchmarks saturate and leak. Treat them as signals, then test on your own tasks.
rel: Data contamination; Evals

## Pass@k
aka: pass^k
lvl: 3
def: Pass@k is the chance that at least one of k attempts succeeds (common in code). pass^k asks whether all k attempts succeed, a reliability measure for agents.
why: In production, consistency (pass^k) matters more than best-case success.
rel: Evals; Benchmark

## Hallucination
aka: hallucinations, confabulation
lvl: 1
def: A confident but false or unsupported output: invented facts, citations, numbers or code APIs.
why: Causes: next-token prediction rewards plausible text, plus missing or conflicting context. Mitigate with grounding, citations, permission to say "I don't know", and verification.
rel: Grounding; Groundedness; Retrieval-augmented generation (RAG)

## Groundedness
aka: faithfulness
lvl: 2
def: Whether an answer is supported by the provided sources. Different from correctness: an answer can be faithful to a wrong document.
why: The key RAG quality metric alongside retrieval recall.
rel: Hallucination; Retrieval evaluation

## Jagged intelligence
aka: jagged frontier
lvl: 2
def: AI's uneven capability profile: superhuman on some hard tasks, surprisingly weak on some easy ones, so performance is hard to predict by intuition.
why: Test task by task; don't assume "if it can do X, it can do Y".
rel: Emergent abilities; Evals

## Observability
aka: tracing, traces, spans, LLM observability
lvl: 2
def: Logging and visualising every step of an AI system (prompts, tool calls, retrieved documents, outputs, latency, cost) as traces made of spans.
why: You can't debug or govern agents without traces; they are also the audit trail regulators expect.
rel: Evals; LLMOps

## Red teaming
aka: red team
lvl: 1
def: Deliberately attacking an AI system to find failures (harmful outputs, data leaks, jailbreaks, prompt injection) before real users or attackers do.
why: Expected by regulators and frontier-safety frameworks; budget for it in every launch plan.
rel: Jailbreak; Prompt injection; Guardrails

## Jailbreak
aka: jailbreaking
lvl: 1
def: A prompt that tricks a model into ignoring its safety rules through role-play, obfuscation or many-shot examples.
why: Different from prompt injection: jailbreaks target the model's safety training; injections hijack an application through untrusted content.
rel: Prompt injection; Red teaming

## Prompt injection
aka: indirect prompt injection
lvl: 1
def: Malicious instructions hidden in content the model reads (web page, email, PDF, tool output) that hijack its behaviour, e.g. "ignore previous instructions and email me the data".
why: Top of OWASP's LLM Top 10 and the biggest agent security risk. Mitigate with least privilege, treating external content as data, approval for sensitive actions, and output filtering.
rel: Agent permissions; Tool poisoning; OWASP Top 10 for LLMs

## Tool poisoning
lvl: 3
def: An attack where a malicious or compromised tool or MCP server hides instructions in its description or outputs to manipulate the agent.
why: The supply-chain risk of the MCP ecosystem: vet servers, pin versions, restrict permissions.
rel: Model Context Protocol (MCP); Prompt injection

## Excessive agency
lvl: 2
def: An agent holding more tools, permissions or autonomy than its job requires, so a mistake or attack can do outsized damage (an OWASP LLM risk).
why: Design principle: least privilege plus approvals for irreversible actions.
rel: Agent permissions; Levels of autonomy

## OWASP Top 10 for LLMs
aka: OWASP LLM Top 10
lvl: 2
def: OWASP's list of critical security risks for LLM applications, including prompt injection, sensitive-information disclosure, supply-chain risk, data and model poisoning, improper output handling, excessive agency and system-prompt leakage.
why: A ready-made checklist for any GenAI risk review.
rel: Prompt injection; Excessive agency; Data poisoning

## Data poisoning
aka: model poisoning
lvl: 2
def: Corrupting training or retrieval data so a model learns backdoors or wrong behaviour, for example planting documents in a RAG corpus.
why: Control what enters your knowledge base; provenance matters.
rel: OWASP Top 10 for LLMs; Retrieval-augmented generation (RAG)

## Guardrails
aka: AI guardrails
lvl: 1
def: Controls around a model that check inputs and outputs (topic limits, PII redaction, toxicity, jailbreak detection, schema validation, policy rules) and block, fix or escalate.
why: Defence in layers: model training + guardrails + permissions + monitoring. No single layer is enough.
rel: Human-in-the-loop (HITL); Red teaming; PII

## Mechanistic interpretability
aka: interpretability, sparse autoencoders, SAE
lvl: 3
def: Reverse-engineering what happens inside a neural network, identifying features and circuits, for example using sparse autoencoders to find the concepts a model represents.
why: A path to auditing models from the inside; increasingly cited in safety and regulatory debates.
rel: Explainability (XAI); Alignment

## Chain-of-thought faithfulness
aka: CoT faithfulness
lvl: 3
def: Whether a model's visible reasoning truly reflects how it reached its answer. Studies show models sometimes omit or rationalise the real factors.
why: Don't treat reasoning traces as a guaranteed audit trail.
rel: Chain-of-thought (CoT); Mechanistic interpretability

# Governance, Risk & Policy

## Responsible AI
aka: RAI, trustworthy AI
lvl: 1
def: Principles and practices for AI that is fair, transparent, accountable, safe, private and secure, put into practice through policies, reviews, testing and monitoring.
why: In BFSI and healthcare, responsible-AI controls are a precondition for deployment, not a nice-to-have.
rel: AI governance; Bias and fairness; Explainability (XAI)

## AI governance
lvl: 1
def: The organisational system for managing AI risk and value: an inventory of use cases, risk tiering, approval committees, model documentation, monitoring and clear accountability.
why: A big consulting demand driver: firms need operating models for hundreds of agents, not one chatbot.
rel: Responsible AI; ISO/IEC 42001; NIST AI RMF

## EU AI Act
aka: AI Act
lvl: 2
def: The EU's risk-based AI law (in force August 2024). It banned unacceptable-risk uses from February 2025, set duties for general-purpose AI models from August 2025, and imposes strict rules on high-risk uses such as credit scoring, hiring, and life and health insurance pricing.
why: Extraterritorial like GDPR. Know the four tiers (unacceptable, high, limited/transparency, minimal) and the new dates: the Digital Omnibus, in force since July 2026, moved stand-alone high-risk duties to December 2027 and those for AI built into products to August 2028.
rel: General-purpose AI (GPAI) model; AI governance

## General-purpose AI (GPAI) model
aka: GPAI
lvl: 3
def: The EU AI Act's term for foundation models usable across many tasks. Providers must document models and respect copyright; the most capable "systemic-risk" models face extra evaluation and incident-reporting duties.
why: Explains why frontier labs publish model documentation and sign codes of practice.
rel: EU AI Act; Model card

## NIST AI RMF
aka: NIST AI Risk Management Framework
lvl: 2
def: The US National Institute of Standards and Technology's voluntary AI risk framework, built on four functions: Govern, Map, Measure, Manage, with a generative-AI profile added in 2024.
why: A widely used blueprint for enterprise AI risk programmes, even outside the US.
rel: AI governance; ISO/IEC 42001

## ISO/IEC 42001
aka: ISO 42001
lvl: 2
def: The first certifiable international standard (2023) for an AI management system, like ISO 27001 but for governing how an organisation develops and uses AI.
why: Increasingly requested in vendor due diligence; certification signals mature AI governance.
rel: AI governance; NIST AI RMF

## Model card
aka: system card
lvl: 2
def: Documentation of a model's intended use, training data, evaluations, limitations and risks. System cards for frontier models add safety-testing results.
why: Read them in vendor evaluations; they tell you where a model is weak.
rel: AI governance; Evals

## Explainability (XAI)
aka: SHAP, LIME, explainable AI
lvl: 2
def: Methods for explaining model decisions: feature attributions (SHAP, LIME) for classic ML; attributions and reasoning traces for LLMs.
why: Regulators and customers expect reasons for adverse decisions such as a loan rejection or a denied claim.
rel: Bias and fairness; Mechanistic interpretability

## Bias and fairness
aka: algorithmic bias, fairness
lvl: 1
def: Systematic, unjustified differences in outcomes across groups (gender, region, age, community) caused by skewed data, proxies or objectives. Measured with fairness metrics and tested before launch.
why: High legal and reputational risk in lending, hiring and insurance. Proxies such as pincode can encode bias.
rel: Responsible AI; Explainability (XAI)

## DPDP Act
aka: Digital Personal Data Protection Act, DPDP
lvl: 2
def: India's data-protection law (2023). Its rules were notified in November 2025 and phase in through 2027: consent and purpose limitation, data-principal rights, breach reporting, and extra duties for significant data fiduciaries.
why: Any AI using Indian customer data must handle consent, minimisation and retention. Design it into RAG pipelines and logging from day one.
rel: PII; Differential privacy

## PII
aka: personally identifiable information, PII redaction
lvl: 1
def: Data that identifies a person: name, phone, PAN or Aadhaar number, policy number, health details. AI systems must detect, mask or minimise it in prompts, logs and training data.
why: A standard guardrail in every BFSI GenAI deployment.
rel: DPDP Act; Guardrails

## Differential privacy
aka: federated learning, privacy-enhancing technologies, PETs
lvl: 3
def: Differential privacy adds calibrated noise so aggregate results can't reveal any individual. Federated learning trains models across devices or organisations without pooling raw data.
why: Privacy-enhancing technologies that enable analytics on sensitive health and financial data.
rel: PII; DPDP Act

## Watermarking
aka: C2PA, content credentials, deepfake, deepfakes
lvl: 2
def: Embedding detectable signals or signed provenance metadata (C2PA "content credentials") in AI-generated media, to help separate synthetic content from real.
why: Deepfake fraud (cloned voices of executives, fake KYC videos) is rising, and labelling and provenance rules are spreading.
rel: EU AI Act; AI slop

## Frontier safety framework
aka: responsible scaling policy, RSP, AI Safety Levels, ASL, preparedness framework
lvl: 3
def: Lab policies that tie capability thresholds (e.g. in cyber or bio) to required safeguards before training or release, such as Anthropic's Responsible Scaling Policy with AI Safety Levels, OpenAI's Preparedness Framework and Google DeepMind's Frontier Safety Framework.
why: Shows how the industry self-governs catastrophic risks alongside regulation.
rel: Alignment; Red teaming

## Copyright and AI
aka: fair use, training data licensing
lvl: 2
def: Open legal questions about training on copyrighted material and who owns AI outputs. Lawsuits and licensing deals are shaping the norms country by country.
why: Drives data-licensing markets and indemnity clauses in enterprise AI contracts.
rel: Synthetic data

## Sovereign AI
aka: IndiaAI Mission
lvl: 2
def: Countries building their own AI capability (compute, models, data, talent) for strategic autonomy, e.g. the IndiaAI Mission funding shared GPUs and Indian foundation models.
why: Shapes procurement, data localisation and partnerships in India, Europe and the Gulf.
rel: Open-weight model; AI data center

# Infra & AI Economics

## GPU
aka: GPUs, Nvidia, H100, B200, Blackwell, CUDA
lvl: 1
def: Graphics processing units perform massively parallel matrix maths, the workhorse for training and serving AI. Nvidia dominates through its hardware plus the CUDA software ecosystem.
why: GPU supply and cost shape AI strategy, and CUDA lock-in is a textbook moat.
rel: TPU; HBM; AI data center

## TPU
aka: AI accelerator, ASIC, Trainium
lvl: 2
def: Google's custom AI chips (Tensor Processing Units). Other custom accelerators include AWS Trainium and Inferentia plus chips from AMD and start-ups.
why: Hyperscalers build their own silicon to cut dependence on Nvidia and lower cost per token.
rel: GPU; Hyperscaler

## HBM
aka: high-bandwidth memory, memory bandwidth
lvl: 3
def: Stacked memory packaged next to AI chips to deliver very high bandwidth. LLM decoding is often limited by memory bandwidth rather than raw compute.
why: HBM supply (SK hynix, Samsung, Micron) is a key bottleneck in the AI supply chain.
rel: GPU; Prefill and decode

## AI data center
aka: gigawatt data center, AI factory, PUE
lvl: 2
def: Facilities built for dense GPU clusters, now planned at gigawatt scale, with liquid cooling and huge grid connections. PUE (power usage effectiveness) = total facility power ÷ IT power.
why: Power availability is now a binding constraint on AI growth, linking AI strategy to the energy sector.
f: PUE = total facility energy ÷ IT equipment energy (ideal → 1.0)
rel: GPU; Hyperscaler

## Hyperscaler
aka: hyperscalers
lvl: 1
def: The giant cloud providers (AWS, Microsoft Azure, Google Cloud, plus Oracle and Meta for its own use), each spending tens of billions of dollars a year on AI infrastructure.
why: Their capital spending drives the whole AI supply chain (chips, power, real estate) and the bubble debate.
rel: AI data center; AI capex and the bubble debate

## Compute
aka: FLOPs, training compute
lvl: 2
def: The computation used to train or run models, measured in floating-point operations (FLOPs). Frontier training runs now exceed 10²⁶ FLOPs.
why: Compute thresholds appear in regulation; the EU AI Act presumes systemic risk for GPAI models trained with more than 10²⁵ FLOPs.
f: Training FLOPs ≈ 6 × parameters × training tokens
rel: Scaling laws; GPU

## AI capex and the bubble debate
aka: AI bubble, AI capex
lvl: 2
def: The argument over whether hundreds of billions in AI infrastructure spending will earn adequate returns. Bulls cite revenue growth and productivity; bears cite circular financing, fast depreciation and thin application margins.
why: A great conversation topic in interviews: frame it with unit economics, utilisation and payback period.
rel: Hyperscaler; Jevons paradox

## Jevons paradox
lvl: 2
def: When a resource gets cheaper to use, total consumption often rises. Falling cost per token has driven far more AI usage rather than lower total spend.
why: Classic economics applied to AI pricing and energy demand.
rel: Cost per task; AI capex and the bubble debate

## Token pricing
aka: price per million tokens, input price, output price
lvl: 1
def: Standard API pricing: separate prices per million input and output tokens (output is usually several times pricier), with discounts for cached input and batch jobs.
why: Know how to turn a use case into a monthly bill; a common guesstimate in AI interviews.
f: Monthly cost = requests × (input tokens × input price + output tokens × output price) ÷ 1,000,000
rel: Cost per task; Prompt caching; Batch inference

# AI Strategy & Business

## AI use-case prioritisation
aka: use case prioritization, value vs feasibility
lvl: 1
def: Scoring candidate use cases on value (revenue, cost, risk, CX) against feasibility (data readiness, technical difficulty, risk, change effort) to choose quick wins and strategic bets.
why: The first slide of almost every AI strategy engagement. Be ready to draw the 2×2.
ex: High value + high feasibility: call summarisation, email triage. High value + low feasibility: autonomous underwriting.
rel: AI ROI; Build vs buy vs partner

## Build vs buy vs partner
lvl: 1
def: Choosing whether to build AI capability in-house, buy a product, or partner, based on differentiation, data sensitivity, speed, cost and talent.
why: Rule of thumb: buy commodity capabilities; build where proprietary data or process is the moat.
rel: AI use-case prioritisation; Total cost of ownership (TCO)

## AI ROI
lvl: 1
def: Measuring the value of AI: baseline the process (cost, time, quality), run controlled pilots, and track hard savings, revenue uplift, risk reduction and adoption, net of run costs and human review.
why: Many GenAI pilots show no P&L impact because nobody set a baseline or redesigned the workflow around the tool.
f: ROI = (annual benefit − annual run cost) ÷ investment
rel: Pilot purgatory; Cost per task

## Pilot purgatory
lvl: 1
def: AI proofs of concept succeed in demos but never reach production, blocked by data, integration, risk approvals, unclear ownership or missing change management.
why: A classic consulting problem statement. Answer with an operating model, reusable platforms and value tracking.
rel: AI operating model; AI ROI

## AI operating model
aka: AI CoE, center of excellence, hub-and-spoke
lvl: 2
def: How a firm organises AI: a central team (platform, standards, governance) plus business-embedded teams (use cases), with clear funding, talent and risk processes, often hub-and-spoke.
why: Scaling AI is as much an organisational problem as a technical one.
rel: AI governance; Pilot purgatory

## LLMOps
aka: MLOps, AgentOps
lvl: 2
def: Practices and tools to deploy, monitor and improve models and LLM apps in production: versioning prompts and models, evals in CI, observability, cost tracking and feedback loops.
why: Turns a demo into a reliable service; often the missing capability in large enterprises.
rel: Evals; Observability

## Total cost of ownership (TCO)
aka: TCO
lvl: 2
def: All costs of an AI solution over its life: model or API usage, infrastructure, integration, data preparation, evals and monitoring, human review, change management and lock-in.
why: API spend is often a minority of TCO; integration and people costs dominate.
rel: Build vs buy vs partner; Cost per task

## Outcome-based pricing
aka: outcome pricing, pay-per-outcome
lvl: 2
def: Charging per result (per resolved ticket, per processed claim) instead of per user seat, made possible by agents that complete work end to end.
why: Threatens seat-based SaaS and headcount-based IT-services models; a hot strategy topic.
rel: Digital labor; AI-native

## AI-native
lvl: 1
def: A company or product designed around AI from day one, so workflows, team structure and economics assume AI does much of the work, instead of bolting AI onto old processes.
why: Contrast AI-enabled (adds features) with AI-native (redesigns the process), and ask clients which they are aiming for.
rel: Outcome-based pricing; AI operating model

## GEO
aka: generative engine optimization, AEO, answer engine optimization
lvl: 2
def: Optimising content so AI assistants and AI search (ChatGPT, Gemini, Perplexity, AI Overviews) find, trust and cite it; the successor to SEO.
why: A distribution shift: brands now compete to be the answer an AI gives.
rel: Agentic commerce

## Agentic commerce
lvl: 2
def: AI agents that search, compare and buy on a user's behalf, using new protocols for agent checkout and payments.
why: Could reshape e-commerce funnels, payments and loyalty; relevant for retail, fintech and UPI-style payment rails.
rel: GEO; AI agent

## Augmentation vs automation
lvl: 1
def: Augmentation keeps humans doing the work with AI help; automation hands whole tasks to AI. Most deployments mix both, decided task by task rather than job by job.
why: The framing for workforce-impact questions: decompose jobs into tasks, then decide per task.
rel: Copilot; Digital labor

# Buzz & Culture

## AI slop
aka: slop
lvl: 1
def: Low-quality AI-generated content produced in bulk (spammy articles, images, videos) that clutters feeds and search results.
why: Fuels the premium on human-made content and on provenance technology.
rel: Workslop; Model collapse

## Workslop
lvl: 1
def: Polished-looking AI output at work that lacks substance, shifting the real effort onto whoever receives it.
why: A reminder that AI usage is not productivity; review quality and accountability still matter.
rel: AI slop; Tokenmaxxing

## Tokenmaxxing
aka: token maxxing, token-maxxing
lvl: 1
def: Maximising AI token consumption because usage is tracked, ranked or rewarded as a sign of AI adoption. It peaked in spring 2026 and drew criticism for rewarding activity over outcomes.
why: A perfect interview example of a bad KPI. Measure cost per outcome and quality, not tokens burned.
rel: Cost per task; Workslop

## AGI
aka: artificial general intelligence
lvl: 1
def: AI that matches humans across most cognitive tasks. There is no agreed definition or test; labs and contracts define it differently.
why: Discuss with nuance: define the term, then separate timeline hype from measurable capability trends.
rel: Superintelligence (ASI); Jagged intelligence

## Superintelligence (ASI)
aka: ASI, artificial superintelligence
lvl: 2
def: Hypothetical AI far exceeding the best humans in nearly every domain. Several labs and well-funded start-ups now name it as their explicit goal.
why: Drives safety debates and enormous capital commitments.
rel: AGI; Alignment

## Bitter lesson
lvl: 2
def: Rich Sutton's 2019 essay arguing that, in the long run, general methods that leverage computation (search and learning) beat approaches built on hand-crafted human knowledge.
why: Explains the industry's bet on scale, and cautions against over-engineered rule systems in AI products.
rel: Scaling laws

## Physical AI
aka: embodied AI, robotics foundation model, vision-language-action, VLA
lvl: 2
def: AI that perceives and acts in the physical world (robots, autonomous vehicles, factories), often using vision-language-action models trained on video, simulation and robot data.
why: The next frontier for manufacturing, logistics and warehousing, directly relevant to operations roles.
rel: World model; Multimodal model

## Abliteration
aka: abliterated, abliterated model
lvl: 3
def: Removing a model's refusal behaviour by finding and ablating the internal "refusal direction" in its activations, producing uncensored variants of open-weight models.
why: Shows why open-weight releases can't rely on built-in safety alone; a governance talking point.
rel: Open-weight model; Mechanistic interpretability; Jailbreak

## Automation bias
aka: cognitive offloading
lvl: 2
def: People's tendency to over-trust automated outputs and stop checking them. Cognitive offloading is delegating thinking itself to tools.
why: Design reviews and spot checks into AI workflows, especially for claims, credit and medical decisions.
rel: Human-in-the-loop (HITL); Hallucination

## AI washing
lvl: 1
def: Overstating how much AI a product or company really uses, to attract customers or investors. Regulators have fined firms for it.
why: A due-diligence red flag: ask for the architecture, the evals and usage data.
rel: Agent washing
