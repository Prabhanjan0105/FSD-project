# 🅿️ Parkwise — Campus Parking Enforcement & Appeals Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-1B222D?style=flat&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Parkwise is a modern, web-based campus parking management platform designed for college campuses. It streamlines the reporting of parking violations by authorized field officers, enables independent reviewer verification with photographic evidence, notifies vehicle owners, and provides an accessible, fair appeals process.

> **Pilot Phase:** Operating as a **Warning-Only Pilot**. Human verification is strictly required for every violation report before a warning is issued. Automatic fines and unreviewed enforcement are explicitly excluded.

---

## 🌟 Key Features

### 1. 👮 Field Enforcement (Mobile-First)
- **Photo Evidence Capture:** Camera capture and photo upload with live preview.
- **Instant Permit Lookup:** Real-time lookup of vehicle plate against campus registration database.
- **Duplicate Prevention:** Automatic warning if the vehicle was already cited in the same zone within the last 2 hours.
- **Draft & Submit:** Save field drafts or submit directly to the verification queue.
- **Officer History:** Full chronological log of submitted reports and reviewer outcomes.

### 2. 🔍 Reviewer Queue & Verification
- **Evidence Inspector:** Side-by-side verification of photos, plate numbers, and campus zone markers.
- **Independent Decisions:** Approve & Issue Warning, Reject (with mandatory reason), or Request Clarification.
- **Conflict of Interest Protection:** Officers are strictly prevented from reviewing or approving their own submissions.
- **Appeals Adjudication:** Independent review panel to uphold (waive notice) or reject student/staff appeals.

### 3. 🚗 Vehicle Owner Portal (Students & Staff)
- **Permit Overview:** View registered vehicles and permit allocations.
- **Active Notices:** View verified warnings with clear location, timestamp, and violation details.
- **Due-Process Appeals:** File formal appeals directly from the dashboard before configured deadlines.
- **Status Tracking:** Monitor appeal status (Pending, Upheld/Waived, Rejected).

### 4. ⚙️ Campus Administration & Governance
- **Zone Management:** Configure parking zones, descriptions, and campus map grid references.
- **Violation Rules:** Define infraction categories, severity tiers, and baseline fine policies.
- **Vehicle Registry & CSV Import:** Bulk import student/faculty vehicles with pre-validation and duplicate detection.
- **User & Role Administration:** Manage operators across 5 role scopes.
- **Immutable Audit Trail:** Append-only security and accountability log recording all state transitions.

---

## 👥 Role Permissions & Demo Credentials

The platform features built-in 1-click role switching for testing:

| Role | Email | Password | Access Scope |
|---|---|---|---|
| **Admin** | `admin@parkwise.edu` | `admin123` | Full system configuration, user management, audit logs, zones, vehicles |
| **Enforcement** | `officer@parkwise.edu` | `officer123` | Mobile infraction reporting, photo uploads, field submission history |
| **Reviewer** | `reviewer@parkwise.edu` | `reviewer123` | Verification queue, evidence inspection, warnings issuance, appeals |
| **Vehicle Owner** | `student@parkwise.edu` | `student123` | Registered permits, active notices, filing formal appeals |
| **Finance** | `finance@parkwise.edu` | `finance123` | Payment auditing and external reference reconciliation (post-pilot) |

---

## 🏗️ Technology Stack

- **Framework:** Next.js 16 (App Router with Turbopack)
- **Language:** TypeScript (Strict Mode)
- **Database & ORM:** PostgreSQL + Prisma ORM (v6)
- **Styling:** Tailwind CSS v4 + Radix-inspired accessible component primitives
- **Authentication:** NextAuth.js v5 (JWT sessions, credentials provider, SSO-ready)
- **Validation:** Zod schema contracts
- **Icons:** Lucide React
- **Dev Resiliency:** Built-in in-memory fallback store for zero-friction local development without database dependencies

---

## 📁 Repository Structure

```
.
├── PARKWISE_PROJECT_DOCUMENT.docs   # Full technical and product specification
├── README.md                        # Project documentation
├── .gitignore                       # Git ignore rules
└── parkwise/                        # Next.js Application Root
    ├── prisma/
    │   ├── schema.prisma            # 10 core tables & Prisma enums
    │   └── seed.ts                  # Database seeder
    ├── public/                      # Static assets
    ├── src/
    │   ├── app/
    │   │   ├── (protected)/
    │   │   │   ├── admin/           # Zones, Violation Types, Vehicles, Users, Audit
    │   │   │   ├── dashboard/       # Vehicle Owner portal & appeals
    │   │   │   ├── enforcement/     # Field reporting & submission history
    │   │   │   ├── finance/         # Finance audit view
    │   │   │   └── review/          # Reviewer queue & appeals adjudication
    │   │   ├── api/                 # REST Route Handlers (Auth, Zones, Violations, etc.)
    │   │   ├── login/               # Authentication page with 1-click role switcher
    │   │   ├── globals.css          # Tailwind CSS styles
    │   │   └── layout.tsx           # Root application shell
    │   ├── components/
    │   │   ├── layout/sidebar.tsx   # Role-based dynamic navigation sidebar
    │   │   └── ui/                  # Accessible UI primitives (Card, Button, Input, etc.)
    │   ├── lib/
    │   │   ├── auth/                # NextAuth configuration, permissions, demo users
    │   │   ├── services/            # Business logic layer (violations, appeals, audit)
    │   │   ├── violations/          # State machine & transition rules
    │   │   ├── db.ts                # Prisma client singleton
    │   │   ├── mock-data.ts         # In-memory development store
    │   │   └── validations.ts       # Zod validation schemas
    │   └── middleware.ts            # Role-based route guard middleware
    ├── docker-compose.yml           # Local PostgreSQL container configuration
    ├── package.json                 # Dependencies and scripts
    └── tsconfig.json                # TypeScript configuration
```

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.18+ or v20+)
- npm or pnpm
- (Optional) Docker for running local PostgreSQL

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Prabhanjan0105/FSD-project.git
   cd FSD-project/parkwise
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   ```bash
   cp .env.example .env
   ```

4. **Generate Prisma Client:**
   ```bash
   npx prisma generate
   ```

5. **(Optional) Run with PostgreSQL via Docker:**
   ```bash
   docker compose up -d
   npx prisma db push
   npx prisma db seed
   ```
   *(If PostgreSQL is not running, Parkwise automatically utilizes its built-in in-memory development state store for zero-configuration testing!)*

6. **Start the Development Server:**
   ```bash
   npm run dev
   ```

7. **Open Application:**
   Navigate to [http://localhost:3000](http://localhost:3000) (or `http://localhost:3001` if port 3000 is occupied).

---

## 🧪 Violation State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Officer creates draft
    DRAFT --> SUBMITTED: Officer submits
    SUBMITTED --> NEEDS_REVIEW: Auto queued
    NEEDS_REVIEW --> APPROVED: Reviewer verifies evidence
    NEEDS_REVIEW --> REJECTED: Reviewer rejects
    NEEDS_REVIEW --> SUBMITTED: Clarification requested
    APPROVED --> WARNING_ISSUED: Notice issued (Pilot)
    WARNING_ISSUED --> APPEALED: Owner submits appeal
    APPEALED --> APPEAL_UPHELD: Panel upholds appeal
    APPEALED --> APPEAL_REJECTED: Panel rejects appeal
    APPEAL_UPHELD --> WAIVED: Notice waived
    WARNING_ISSUED --> EXPIRED: 14 days passed
```

---

## 📄 License
This project is licensed under the MIT License.
