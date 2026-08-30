# Skylark Drones — Founder Copilot

A conversational Business Intelligence agent that helps founders and executives ask questions about sales pipeline, revenue, receivables, sector performance, and project execution using live data from Monday.com.

## Overview

Founders often need answers that require combining information from multiple business systems. This project provides a conversational interface that connects to Monday.com, retrieves data from Deals and Work Orders boards, normalizes inconsistent records, and generates business-focused insights.

The agent is designed to:

* Retrieve live data from Monday.com
* Handle missing and inconsistent data
* Normalize dates, numbers, statuses, and text fields
* Understand founder-level business questions
* Perform deterministic business calculations
* Provide insights instead of only raw numbers
* Surface data-quality caveats
* Support cross-board analysis
* Generate leadership-oriented business updates
* Operate in read-only mode

## Architecture

```text
                    ┌─────────────────────┐
                    │     Founder/User    │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Conversational UI  │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │    Query Planner    │
                    │  Intent + Filters   │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │    Monday.com API   │
                    │     GraphQL API     │
                    └──────────┬──────────┘
                               │
                    ┌──────────┴──────────┐
                    ▼                     ▼
             ┌─────────────┐       ┌─────────────┐
             │    Deals    │       │ Work Orders │
             │    Board    │       │    Board    │
             └──────┬──────┘       └──────┬──────┘
                    │                     │
                    └──────────┬──────────┘
                               ▼
                    ┌─────────────────────┐
                    │ Data Normalization  │
                    │ + Quality Checks     │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Deterministic BI    │
                    │      Engine         │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Founder-Level       │
                    │ Answer + Insights   │
                    │ + Caveats           │
                    └─────────────────────┘
```

## Key Capabilities

### 1. Monday.com Integration

The application connects to Monday.com using its GraphQL API.

It reads data from two boards:

* **Deals**
* **Work Orders**

The application is read-only and does not modify Monday.com data.

Board IDs and authentication credentials are supplied through environment variables rather than being hardcoded.

### 2. Data Resilience

Business data may contain incomplete or inconsistent records. The normalization layer handles:

* Missing values
* Null values
* Placeholder values such as `N/A`, `null`, `none`, and `-`
* Different date formats
* Excel serial dates
* Currency and numeric formatting
* Percentage/probability values
* Inconsistent sector and status naming
* Missing financial fields

Data-quality issues are surfaced as caveats instead of silently being treated as valid data.

### 3. Query Understanding

The agent interprets founder-level questions and routes them to the appropriate analysis.

Examples include:

```text
How is our pipeline looking this quarter?

How much revenue did we generate?

What does receivables risk look like?

Which sector has the strongest pipeline?

How are our work orders performing?

Are Mining sales translating into execution?

Give me a leadership update.
```

When a question is too ambiguous to answer reliably, the agent can request clarification rather than making an unsupported assumption.

### 4. Business Intelligence

The BI layer provides analysis across areas such as:

* Sales pipeline
* Weighted pipeline
* Deal probability
* Revenue-related operational metrics
* Billed value
* Collected value
* Receivables
* Work-order execution
* Sector performance
* Cross-board sales-to-execution analysis
* Leadership priorities

Business calculations are performed deterministically in the application rather than relying on the language model to calculate financial figures.

## Technology Stack

* **Next.js**
* **React**
* **TypeScript**
* **Monday.com GraphQL API**
* **OpenAI API**
* **CSS**
* **Vercel** for hosting/deployment

## Project Structure

```text
app/
├── api/
│   ├── chat/
│   │   └── route.ts
│   └── health/
│       └── route.ts
│
components/
└── ChatPanel.tsx
│
lib/
├── ai/
│   └── planner.ts
│
├── bi/
│   └── engine.ts
│
├── monday/
│   ├── client.ts
│   └── semantic.ts
│
└── normalization/
    └── normalize.ts
│
public/
│
README.md
DECISION_LOG.md
.env.example
package.json
package-lock.json
tsconfig.json
```

## Environment Variables

Create a `.env.local` file locally.

```env
MONDAY_API_TOKEN=your_monday_api_token
MONDAY_DEALS_BOARD_ID=your_deals_board_id
MONDAY_WORK_ORDERS_BOARD_ID=your_work_orders_board_id
MONDAY_API_VERSION=2026-07

OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-5-mini
```

### Important

Never commit `.env.local` or real API keys to GitHub.

The repository contains `.env.example` as a safe configuration template.

## Monday.com Setup

### Step 1 — Create the Deals Board

Import the provided Deals dataset into a Monday.com board.

Configure the columns so that the relevant fields are available, including fields corresponding to:

* Deal name
* Owner
* Client
* Deal status
* Deal stage
* Sector/service
* Product
* Deal value
* Closure probability
* Tentative close date
* Actual close date
* Created date

### Step 2 — Create the Work Orders Board

Import the provided Work Orders dataset into a separate Monday.com board.

Relevant fields include:

* Deal name
* Customer
* Serial number
* Sector
* Nature of work
* Type of work
* Execution status
* Order value
* Billed value
* Collected value
* Receivable
* Balance to bill
* PO/LOI date
* Start date
* End date
* Collection date
* Billing status
* Collection status
* Work-order status

### Step 3 — Create a Monday.com API Token

Create a Monday.com API token with permission to read the required boards.

Add the token to:

```env
MONDAY_API_TOKEN=
```

### Step 4 — Add Board IDs

Add the IDs of the Deals and Work Orders boards:

```env
MONDAY_DEALS_BOARD_ID=
MONDAY_WORK_ORDERS_BOARD_ID=
```

## Local Setup

### Requirements

* Node.js
* npm
* Monday.com account with access to the required boards
* Monday.com API token
* OpenAI API key

### Installation

Clone the repository and install dependencies:

```bash
npm install
```

Create `.env.local` using `.env.example`:

```bash
cp .env.example .env.local
```

Add the required credentials and board IDs.

Start the development server:

```bash
npm run dev
```

The application will then be available on the local development URL shown by Next.js.

## Deployment

The application can be deployed to a hosting platform such as Vercel.

Configure the same environment variables in the deployment platform:

```text
MONDAY_API_TOKEN
MONDAY_DEALS_BOARD_ID
MONDAY_WORK_ORDERS_BOARD_ID
MONDAY_API_VERSION
OPENAI_API_KEY
OPENAI_MODEL
```

After deployment, the application can be accessed through its public URL without requiring local setup.

## Error Handling

The application is designed to handle:

* Missing environment variables
* Invalid Monday.com configuration
* Monday.com API failures
* Empty board results
* Missing data fields
* Invalid dates
* Invalid numeric values
* Incomplete deal records
* Incomplete work-order records
* Ambiguous founder questions

Instead of exposing raw technical errors, the application attempts to return understandable messages and data-quality caveats.

## Leadership Updates

For this prototype, a leadership update is interpreted as a concise executive summary containing:

* Current pipeline position
* Important sector trends
* Revenue/collection context
* Execution status
* Receivables concerns
* Material data-quality issues
* Areas requiring leadership attention
* Recommended actions where supported by the available data

The goal is to provide decision-oriented context rather than simply displaying raw board records.

## Data Privacy & Security

* Monday.com credentials are stored in environment variables.
* API credentials are not included in source code.
* `.env.local` should never be committed.
* The integration is read-only.
* Business data is retrieved dynamically from Monday.com rather than being used as a hardcoded application dataset.

## Example Questions

Try asking:

```text
How is our pipeline looking this quarter?

Show open pipeline by sector.

What does receivables risk look like?

How are our work orders performing?

Are Mining sales translating into execution?

Which sectors need leadership attention?

Give me a leadership update.
```

## Assignment Deliverables

This repository supports the Skylark Drones technical assignment deliverables:

1. **Hosted Prototype** — deployed conversational BI agent
2. **Decision Log** — assumptions, trade-offs, leadership-update interpretation, and future improvements
3. **Source Code** — complete application source and setup documentation

## Future Improvements

With additional development time, the following could be added:

* OAuth-based Monday.com connection flow
* More robust entity matching between Deals and Work Orders
* Historical trend analysis
* Automated regression tests
* More advanced anomaly detection
* Exportable leadership reports
* Additional business metrics and dashboards
* Improved conversational memory for multi-turn analysis
