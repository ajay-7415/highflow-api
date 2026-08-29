# HighFlow API — Frontier AI Training Data & Model Evaluation Guide
### For AI Training Data Providers, RLHF Vendors & Evaluation Platforms (e.g. DataFactor, Scale AI, Surge AI, Mercor)

---

## 🎯 Executive Summary: Why HighFlow is a High-Value Training & Evaluation Asset

Frontier AI companies (OpenAI, Anthropic, Google DeepMind, Meta) and AI data platforms (such as **DataFactor**, **Scale AI**, **Surge AI**, and **Mercor**) require production-grade, reproducible code repositories to train and evaluate next-generation models on **SWE-bench**, **FrontierCode**, and **Agentic Tool Calling**.

Most open-source repos fail data vendor standards because they have flaky tests, lack type safety, or require paid third-party API keys.

**HighFlow API** is purposefully engineered to exceed frontier AI training and evaluation requirements:

| AI Vendor Requirement | HighFlow Implementation | Evaluation Benefit |
| :--- | :--- | :--- |
| **Verifiable Reward Signals (RLHF / RLAIF)** | **166 tests across 41 suites passing 100%** with automated test runners (`npm test`, `npm run test:e2e`). | Immediate, deterministic pass/fail reward signals for agent reinforcement learning. |
| **Deterministic Offline Execution** | Built-in in-memory adapters (`MockGhlClient`, `InMemoryEventRepository`) with zero external network dependencies. | Safe, isolated execution inside Docker sandboxes without leaking credentials or incurring API costs. |
| **Strict Type Safety & Clean Architecture** | Clean Architecture with `tsyringe` DI, strict TypeScript 5.7, and zero lint errors. | Teaches models production design patterns (Domain-Driven Design, Hexagonal Ports & Adapters). |
| **Agentic Tool Calling & Self-Healing** | Standardized OpenAI JSON Schemas (`HIGHFLOW_AI_TOOL_SPECS`) and Dead-Letter Queue (DLQ) replay. | Evaluates long-horizon agent reasoning, idempotency handling, and automated error recovery. |
| **Pre-Curated Fine-Tuning Data** | Multi-turn instruction pairs in [`datasets/highflow_agent_training.jsonl`](../datasets/highflow_agent_training.jsonl). | Immediate Supervised Fine-Tuning (SFT) for Llama 3, Mistral, and Qwen models. |

---

## 🏗️ 3 Core Ingestion Workflows for Training Platforms

### 1. 🤖 Supervised Fine-Tuning (SFT) on Real-World CRM Automation
Data platforms can immediately ingest [`datasets/highflow_agent_training.jsonl`](../datasets/highflow_agent_training.jsonl) into tokenization and training pipelines:
* **Format**: Standard OpenAI / ChatML multi-turn messages with `tool_calls` and `tool` responses.
* **Domain Expertise**: Teaches open-source models how to structure complex JSON arguments, validate E.164 phone numbers, apply tag segmentation, and manage sales pipelines.

### 2. 🎯 Reinforcement Learning (RLHF / RLAIF) & Verifiable Code Generation
Use the **166 tests** as an automated reward model:
1. Provide the model with a task from [`eval/benchmark_tasks.json`](../eval/benchmark_tasks.json).
2. The model generates or modifies code in the repository.
3. The evaluation harness runs the designated validation test (e.g. `npm --prefix backend run test:e2e`).
4. **Binary Reward**: Code passes test suite $\rightarrow +1.0$; fails $\rightarrow 0.0$.

---

## 🚀 Sandbox Setup for Automated Training Harnesses

```bash
# 1. Install workspace dependencies
npm install

# 2. Build SDK and Backend
npm run build

# 3. Execute all 166 tests (completely offline, zero API keys required)
npm test

# 4. Run dedicated End-to-End Suite
npm run test:e2e
```
