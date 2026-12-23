#  JanVaani AI: Grievance Intake Operator Tool

**Live demo:** https://gurudeep306.github.io/Janvaani/

> Student project. This is not a government website. The live demo runs in your browser with the built-in rules; the AI models work only when you run the server with your own keys.

**JanVaani** (Voice of the People) is an advanced, AI-driven grievance redressal system designed for helpdesk operators. It allows operators to seamlessly record citizen complaints via voice or text in multiple Indian languages, automatically categorizes them, sets Service Level Agreement (SLA) deadlines, and routes them to the appropriate department using an innovative **8-Layer AI Language Detection Engine**.

## Key Features

### Frontend (Operator Portal)
* **Multilingual UI:** Native interface support for English, Hindi, Telugu, Tamil, Kannada, Bengali, Marathi, and Odia.
* **Speech-to-Text Integration:** Native browser speech recognition capturing citizen voices in 22 scheduled Indian languages + Auto-detect.
* **Smart Geolocation:** Automatic fetching and reverse-geocoding of the citizen's location (Lat/Long to District/State) using OpenStreetMap.
* **Live Ticket Tracking:** Real-time tracking of SLA status, escalation chains, and nodal officer assignments.

### Backend (AI & NLP Engine)
* **8-Layer Language Detection:** a weighted vote that handles code-mixed and transliterated Indian languages:
  1. *L1 Unicode script ranges*
  2. *L3 N-gram signature matching*
  3. *L4 Franc statistical detection*
  4. *L5 Word-level analysis* (custom dictionaries)
  5. *L6 GPT-OSS 20B* (Groq)
  6. *L11 XLM-RoBERTa* (Hugging Face)
  7. *L12 GPT-OSS 120B* (Groq)
  8. *L13 Qwen 3.8 27B* (Groq)
* **AI Synthesis Agent:** Automatically translates raw multilingual grievances into formal English, assigns severity (CRITICAL to LOW), calculates SLA deadlines, and generates a localized confirmation script for the operator to read to the citizen.
* **Local SQLite Database:** Fast, WAL-mode enabled database (`better-sqlite3`) tracking tickets, status histories, language vote weights, and word-level detections.

---

##  Tech Stack

**Frontend:** React.js, Web Speech API, Geolocation API
**Backend:** Node.js, Express.js
**Database:** SQLite3 (`better-sqlite3`)
**AI/ML:** Groq SDK (GPT-OSS and Qwen models), HuggingFace Inference API, custom NLP heuristics.

---

## Installation & Setup

### Prerequisites
* Node.js 20 or newer
* Optional: free API keys from [Groq](https://console.groq.com) and [Hugging Face](https://huggingface.co/settings/tokens). Without them the app still works, using its built-in language detection and keyword rules.

### 1. Clone the repository
```bash
git clone https://github.com/Gurudeep306/Janvaani.git
cd Janvaani
```

### 2. Install and build
```bash
npm install --prefix frontend
npm run build --prefix frontend
npm install --prefix Backend
```

### 3. Add the keys (optional)
```bash
cp Backend/.env.example Backend/.env
```
Then fill in `GROQ_API_KEY` and `HUGGINGFACE_TOKEN`. Never commit `.env`.

### 4. Start
```bash
npm start --prefix Backend
```
* Operator page: http://localhost:4000
* Admin page: http://localhost:4000/admin

Run the tests with `npm test --prefix Backend`.

## Put it online

The live demo is built by `demo/build.sh` and published from `main` by GitHub Actions. To host the full server with the AI models, use Render:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Gurudeep306/Janvaani)

This uses `render.yaml`. On the free plan the site sleeps when idle, so the first visit is slow, and new tickets are lost on a restart. The admin page has no login, so use it for demos only and never enter real people's details.
