# AutoCurriculo

## Overview
AutoCurriculo is a system designed to centralize resume data and automate the process of filling job application forms across multiple platforms.

The system consists of two main components:
1. A web application that acts as the single source of truth for user resume data.
2. A browser extension that retrieves this data and automatically fills forms on job platforms.

This document defines the structure, behavior, and expected functionality of the system for implementation purposes.

---

## Problem Definition

Users applying for jobs face the following issues:

- Repetitive manual data entry across multiple platforms
- Lack of synchronization between job portals
- Time-consuming application processes
- Frequent need to update the same information in different systems

Target platforms include:
- LinkedIn
- Gupy
- Catho
- InfoJobs

There is no unified system that allows centralized resume management and automatic propagation of updates.

---

## Proposed Solution

The system provides:

- A centralized data model for resume information
- Persistent storage of structured user data
- A browser extension capable of:
  - Reading stored user data
  - Detecting form fields in job platforms
  - Automatically filling those fields

The goal is to reduce the time required to apply for jobs and eliminate redundant data entry.

---

## System Architecture

### Components

1. Web Application (Frontend + Backend integration)
2. Browser Extension (Chrome Extension - Manifest v3)
3. Backend Service (Supabase)

### Data Flow

1. User inputs and updates data in the Web Application
2. Data is stored in Supabase (PostgreSQL)
3. Browser extension authenticates user and retrieves data
4. Extension injects scripts into job platform pages
5. Scripts map and populate form fields using stored data

---

## Technology Stack

### Web Application
- React
- Vite
- TailwindCSS

### Backend
- Supabase
  - PostgreSQL (database)
  - Auth (user authentication)
  - Realtime (optional for sync updates)

### Browser Extension
- JavaScript or TypeScript
- Chrome Extensions API (Manifest v3)

### Communication
- Supabase client (REST / RPC / Realtime)
- Secure user authentication (JWT via Supabase Auth)

---

## Data Model

Example structure:

```json
{
  "user": {
    "id": "uuid",
    "name": "string",
    "email": "string",
    "phone": "string"
  },
  "resume": {
    "summary": "string",
    "skills": ["string"],
    "experiences": [
      {
        "company": "string",
        "role": "string",
        "description": "string",
        "startDate": "date",
        "endDate": "date"
      }
    ],
    "education": [
      {
        "institution": "string",
        "degree": "string",
        "startDate": "date",
        "endDate": "date"
      }
    ]
  }
}
```

---

## Core Features (MVP Scope)

### Web Application

- User authentication (sign up / login)
- Resume creation and editing
- Structured data input (forms for experiences, skills, etc.)
- Data persistence using Supabase
- Data validation and normalization

---

### Browser Extension

- User authentication via Supabase
- Fetch user resume data from backend
- Inject content scripts into active pages
- Identify input fields in job application forms
- Automatically fill fields using mapping rules
- Provide a manual trigger (button: "Autofill")

---

## Form Detection and Autofill Logic

### Field Identification Strategies

- Input `name` attribute
- Input `placeholder`
- Associated `label`
- Input `type` (e.g., email, tel)

### Mapping Strategy

Define a mapping dictionary:

```js
const fieldMap = {
  name: ["nome", "name", "full name"],
  email: ["email", "e-mail"],
  phone: ["telefone", "phone", "celular"]
};
```

### Autofill Process

1. Retrieve all input elements from DOM
2. Normalize text (lowercase, remove accents)
3. Match field against mapping dictionary
4. Assign corresponding value from user data
5. Trigger input/change events if necessary

---

## Platform-Specific Adapters (Planned)

Initial support should include:

- Generic HTML forms
- Gupy (priority)

Adapter structure example:

```js
const adapters = {
  gupy: (data) => {
    // custom selectors and logic
  },
  generic: (data) => {
    // fallback logic
  }
};
```

---

## User Flows

### Flow 1: Account Setup

1. User accesses web application
2. Creates account using Supabase Auth
3. Completes resume form
4. Data is stored in database

---

### Flow 2: Autofill Usage

1. User installs browser extension
2. Authenticates with same account
3. Navigates to a job application page
4. Opens extension popup
5. Clicks "Autofill"
6. Extension fills detected fields

---

### Flow 3: Data Update

1. User updates resume data in web app
2. Data is persisted in Supabase
3. Extension fetches updated data on next use
4. Autofill uses latest data version

---

## Constraints and Limitations

- No direct integration with external job platforms APIs
- Reliance on DOM structure (subject to changes)
- Some fields (dropdowns, dynamic components) may require custom handling
- CAPTCHA and anti-bot protections are not handled

---

## Non-Goals (MVP)

- Full automation of job applications
- AI-based resume optimization (future scope)
- Cross-platform synchronization beyond autofill
- Mobile support

---

## Future Enhancements

- Advanced field detection using NLP
- AI-assisted resume customization per job
- Support for additional platforms
- Resume versioning
- PDF upload and parsing
- Smart suggestions based on job descriptions

---

## Development Notes

- Do not use LocalStorage for persistence in this version
- All user data must be stored and retrieved from Supabase
- Ensure secure handling of authentication tokens
- Structure code to allow easy addition of new platform adapters

---

## Status

MVP / Alpha - under development
