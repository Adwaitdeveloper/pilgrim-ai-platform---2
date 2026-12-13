# Pilgrim AI — Formulation & Catalog Intelligence Copilot

A **Dual-Mode B2B/B2C Formulation & Catalog Intelligence Engine** engineered for high-growth Indian D2C active beauty brands (**Pilgrim**). Built on a **Deterministic Chemical Rule Engine** decoupled from **Gemini 2.5 Flash** structured generation so prices, active percentages, INR bundle math, and safety interactions are 100% hallucination-free.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Surfaces["Dual Product Surfaces (One Core Engine)"]
        B2B["Surface 1: Internal Ops Console (B2B)<br/>1A. CX Conflict Triage · 1B. ASCI Bundle & Ad Architect"]
        B2C["Surface 2: Consumer Storefront Engine (B2C)<br/>Guided Routine Builder · Live Cart Safety Interceptor"]
    end

    API["Unified Server Endpoint<br/>POST /api/analyze"]

    subgraph Deterministic["Deterministic Core (Pure TypeScript — Zero Hallucination)"]
        Catalog["data/skus.ts<br/>16 Real Pilgrim SKUs (INR, INCI, Climate, ASCI Claims)"]
        Rules["data/conflictRules.ts<br/>Pairwise Conflict & Synergy Graph"]
        Engine["lib/ruleEngine.ts<br/>evaluateSafety() · resolveSchedule() · calculateEconomics()"]
    end

    subgraph LLM["Structured Reasoning Layer"]
        Gemini["lib/llmService.ts<br/>Gemini 2.5 Flash (Strict JSON Schema + Context Stuffing)"]
        Fallback["Deterministic Fallback Cache<br/>Zero-Downtime Demo Resilience"]
    end

    B2B --> API
    B2C --> API
    B2C -. "Instant Client-Side Cart Guard" .-> Engine
    API --> Engine
    Catalog --> Engine
    Rules --> Engine
    Engine --> Gemini
    Catalog --> Gemini
    Gemini -. "If key missing or 429" .-> Fallback
```

---

## Unit Economics (INR / Query)

Context-stuffing the 16-SKU catalog (~1,600 input tokens) into **Gemini 2.5 Flash** beats vector RAG in both latency (zero embedding hop) and precision (100% SKU recall):

| Metric | Estimate | Notes |
| :--- | ---: | :--- |
| Input Tokens / Query | ~1,650 | Full 16-SKU JSON + deterministic safety findings + user brief |
| Output Tokens / Query | ~350 | Strictly schema-validated JSON payload |
| Cost per 1,000 Queries | **₹19.44** | `((1650 * $0.075 + 350 * $0.30) / 1e6) * ₹85 * 1000` |
| Cost per Single Query | **₹0.019** | Sub-2 paise per CX ticket triage or routine generation |
| Monthly Cost @ 100k Sessions | **~₹1,944** | Pays for itself after preventing ~4 product returns (₹545 AOV) |

---

## 3-Phase Enterprise Rollout Plan

1. **Phase 1 — Internal Shadow Mode (Weeks 1–2, Zero Brand Risk):** Deploy Surface 1A directly inside Pilgrim's CX desk (Freshdesk / Zendesk sidebar) to auto-triage active-misuse tickets and cut average handling time (AHT) by 60%. Deploy Surface 1B for Performance Marketing to audit Meta/Instagram ad hooks against ASCI cosmetic guidelines before launch.
2. **Phase 2 — Guided Storefront & Cart Safety Interceptor (Weeks 3–6, AOV Protection):** Embed Surface 2 on `discoverpilgrim.com` PDP and Cart Drawer. Catch pairwise conflicts (e.g., *25% AHA/BHA/PHA Peel* + *0.5% Retinol Night Cream*) live in the cart and preserve 100% of AOV via the **1-Click Smart Schedule Fix** (`AM / PM Night A / PM Night B / Weekly PM`) instead of telling shoppers to remove items.
3. **Phase 3 — Closed-Loop Retention & Catalog Graph Expansion (Weeks 7–12):** Feed real CX irritation tickets and post-purchase WhatsApp check-ins back into `conflictRules.ts` and scale from 16 hero SKUs to Pilgrim's full 150+ SKU catalog with automated formulation QA.
