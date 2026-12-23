require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const express = require("express");
const cors    = require("cors");
const crypto  = require("crypto");
const https   = require("https");
const path    = require("path");
const Groq            = require("groq-sdk");
const { HfInference } = require("@huggingface/inference");
const Database = require("better-sqlite3");
const { synthesizeWithRules } = require("./rules");
const { UNICODE_RANGES, WORD_DICT, analyzeWordsDeep, detectUnicode, detectNgram, detectFranc, detectCodeMixing, detectLanguage } = require("./language");
const { DEPARTMENT_REGISTRY, getIST, getSLADeadline } = require("./departments");
const { buildTicket } = require("./ticket");
const app = express();
app.use(cors());
app.use((req, res, next) => {
    if (req.path === '/tickets' || req.path === '/stats' || req.path === '/health') {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.set('Pragma', 'no-cache');
    }
    next();
});
app.use(express.json({ limit: "50mb" }));
const REQUIRED_KEYS = {
    GROQ_API_KEY      : process.env.GROQ_API_KEY,
    HUGGINGFACE_TOKEN : process.env.HUGGINGFACE_TOKEN,
};
const missing = Object.entries(REQUIRED_KEYS).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
    console.warn(`\n⚠️  Missing env vars: ${missing.join(", ")}. Those AI layers are off; the built-in rules are used instead.\n`);
}
const groq = process.env.GROQ_API_KEY      ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
const hf   = process.env.HUGGINGFACE_TOKEN ? new HfInference(process.env.HUGGINGFACE_TOKEN) : null;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "janvaani.db");
const db      = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
        id                    INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id             TEXT    UNIQUE NOT NULL,
        created_at            TEXT    NOT NULL DEFAULT (datetime('now')),
        created_at_ist        TEXT    NOT NULL,
        citizen_name          TEXT,
        citizen_phone         TEXT,
        raw_text              TEXT    NOT NULL,
        token_count           INTEGER,
        latitude              REAL,
        longitude             REAL,
        full_address          TEXT,
        city                  TEXT,
        district              TEXT,
        state                 TEXT,
        pincode               TEXT,
        detected_language     TEXT    NOT NULL,
        language_confidence   INTEGER,
        detection_method      TEXT,
        active_layers         INTEGER,
        language_scores       TEXT,
        word_analysis         TEXT,
        department            TEXT    NOT NULL,
        official_dept_name    TEXT,
        severity              TEXT    NOT NULL,
        severity_reason       TEXT,
        nodal_officer         TEXT,
        portal_to_log         TEXT,
        reference_act         TEXT,
        inter_dept            TEXT,
        formal_grievance      TEXT,
        operator_script       TEXT,
        sla_deadline          TEXT,
        sla_status            TEXT    DEFAULT 'OPEN',
        last_updated_at       TEXT,
        last_updated_by       TEXT,
        processing_seconds    REAL,
        escalation_chain      TEXT
    );
    CREATE TABLE IF NOT EXISTS ticket_updates (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id   TEXT    NOT NULL REFERENCES tickets(ticket_id),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        status      TEXT    NOT NULL,
        note        TEXT,
        updated_by  TEXT DEFAULT 'operator',
        is_public   INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS language_votes (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id    TEXT NOT NULL REFERENCES tickets(ticket_id),
        layer        TEXT NOT NULL,
        voted_lang   TEXT NOT NULL,
        confidence   INTEGER,
        weight       INTEGER
    );
    CREATE TABLE IF NOT EXISTS word_detections (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id   TEXT NOT NULL REFERENCES tickets(ticket_id),
        word        TEXT NOT NULL,
        matched_lang TEXT NOT NULL,
        match_type  TEXT NOT NULL,
        score       REAL
    );
    CREATE INDEX IF NOT EXISTS idx_tickets_created   ON tickets(created_at);
    CREATE INDEX IF NOT EXISTS idx_tickets_dept      ON tickets(department);
    CREATE INDEX IF NOT EXISTS idx_tickets_severity  ON tickets(severity);
    CREATE INDEX IF NOT EXISTS idx_tickets_state     ON tickets(state);
    CREATE INDEX IF NOT EXISTS idx_tickets_language  ON tickets(detected_language);
    CREATE INDEX IF NOT EXISTS idx_tickets_status    ON tickets(sla_status);
    CREATE INDEX IF NOT EXISTS idx_updates_ticket    ON ticket_updates(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_word_ticket       ON word_detections(ticket_id);
`);
console.log(`✅ Database ready: ${DB_PATH}`);
const insertTicket = db.prepare(`
    INSERT INTO tickets (
        ticket_id, created_at_ist,
        citizen_name, citizen_phone, raw_text, token_count,
        latitude, longitude, full_address, city, district, state, pincode,
        detected_language, language_confidence, detection_method, active_layers,
        language_scores, word_analysis,
        department, official_dept_name, severity, severity_reason, nodal_officer,
        portal_to_log, reference_act, inter_dept,
        formal_grievance, operator_script,
        sla_deadline, processing_seconds, escalation_chain
    ) VALUES (
        @ticket_id, @created_at_ist,
        @citizen_name, @citizen_phone, @raw_text, @token_count,
        @latitude, @longitude, @full_address, @city, @district, @state, @pincode,
        @detected_language, @language_confidence, @detection_method, @active_layers,
        @language_scores, @word_analysis,
        @department, @official_dept_name, @severity, @severity_reason, @nodal_officer,
        @portal_to_log, @reference_act, @inter_dept,
        @formal_grievance, @operator_script,
        @sla_deadline, @processing_seconds, @escalation_chain
    )
`);
const insertUpdate = db.prepare(`
    INSERT INTO ticket_updates (ticket_id, status, note, updated_by, is_public)
    VALUES (@ticket_id, @status, @note, @updated_by, @is_public)
`);
const insertVote = db.prepare(`
    INSERT INTO language_votes (ticket_id, layer, voted_lang, confidence, weight)
    VALUES (@ticket_id, @layer, @voted_lang, @confidence, @weight)
`);
const insertWord = db.prepare(`
    INSERT INTO word_detections (ticket_id, word, matched_lang, match_type, score)
    VALUES (@ticket_id, @word, @matched_lang, @match_type, @score)
`);
function safeJSON(raw = "") {
    try { return JSON.parse(raw.replace(/```json|```/gi, "").trim()); }
    catch { return {}; }
}
function withTimeout(promise, ms = 8000, label = "") {
    return Promise.race([
        promise,
        new Promise((_, rej) =>
            setTimeout(() => rej(new Error(`${label || "call"} timed out after ${ms}ms`)), ms)
        ),
    ]);
}
// All models run on Groq. "options" holds the settings that differ per model family.
const GROQ_MODELS = [
    { id: "openai/gpt-oss-120b", label: "L12-gpt-oss-120b", weight: 9, options: { reasoning_effort: "low" } },
    { id: "qwen/qwen3.8-27b",    label: "L13-qwen3.8-27b",  weight: 8, options: { reasoning_effort: "none", reasoning_format: "hidden" } },
    { id: "openai/gpt-oss-20b",  label: "L6-gpt-oss-20b",   weight: 6, options: { reasoning_effort: "low" } },
];
async function askGroq(model, system, user, { temperature, maxTokens, timeoutMs }) {
    const res = await withTimeout(
        groq.chat.completions.create({
            model: model.id,
            response_format: { type: "json_object" },
            temperature,
            max_completion_tokens: maxTokens,
            ...model.options,
            messages: [
                { role: "system", content: system },
                { role: "user",   content: user },
            ],
        }),
        timeoutMs, model.label
    );
    return res.choices[0]?.message?.content || "";
}
function buildLangPrompt(text) {
    return `Identify the PRIMARY language in this text. The text may be in ANY language worldwide, including code-mixed (multiple languages mixed together) and romanised/transliterated text.
Output ONLY valid JSON.
TEXT: "${text.slice(0, 500)}"
INDIAN LANGUAGES REFERENCE:
Telugu:    neeru/ledu/undi/meeru/cheppandi/andi/garu/tundi
Hindi:     paani/bijli/nahi/hai/mein/karo/ghar/wala/hain
Tamil:     thanni/illa/enna/kodunga/pannunga/nga
Kannada:   neeru/illi/alla/bekku/haagu/thumba/nimma
Marathi:   paani/aahe/nahi/amhi/tumhi/dyaa/takda
Bengali:   jal/amader/hoyeche/jacche/korche/asheni
Odia:      pani/amo/ama/ghare/asuni/achi/kahiba
Gujarati:  pani/ame/tamne/nathi/che/farayad
Punjabi:   paani/saanu/tenu/janda/kithe
Malayalam: vellam/njangal/ningal/illa/kittunilla
Assamese:  paani/ase/nai/hobo/aamaar/apunar
Nepali:    paani/cha/chha/chhaina/huncha/mero/hamro
Maithili:  paani/acchi/achhi/hamar/tohar/ahaan
Konkani:   udak/hanv/mhaka/tuka/asa/naa
Dogri:     paani/ae/hai/nai/assi/tussi
Kashmiri:  aab/chhu/chhe/boh/tse/myon
Manipuri:  ishing/lei/leite/natte/eigi/nanggi
Sanskrit:  jalam/asti/naasti/bhavati/mama/tava
Santali:   daa/menae/baan/kanae/ing/am
Bodo:      dui/mwn/ang/nwng/nonga
English:   plain English
INTERNATIONAL: Also detect French, Spanish, Portuguese, German, Arabic, Russian, Chinese, Japanese, Korean, Thai, Italian, Dutch, Turkish, Indonesian, Vietnamese, and any other language.
If the text mixes multiple languages, identify the DOMINANT one.
Return: {"language":"<Language>","confidence":<0-100>,"isCodeMixed":<true|false>,"secondaryLanguage":"<or null>"}`;
}
function parseAIResponse(raw = "") {
    const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```json|```/gi, "").trim();
    let parsed = safeJSON(cleaned);
    if (!parsed.language) {
        const lm = cleaned.match(/"language"\s*:\s*"([^"]+)"/i);
        const cm = cleaned.match(/"confidence"\s*:\s*(\d+)/i);
        if (lm) parsed = { language: lm[1], confidence: cm ? parseInt(cm[1]) : 68 };
    }
    if (!parsed.language) return null;
    parsed.language   = parsed.language.trim().replace(/^(\w)/, c => c.toUpperCase());
    parsed.confidence = Math.min(100, Math.max(0, Number(parsed.confidence) || 68));
    return parsed;
}
// Asks one Groq model which language the text is in.
async function detectGroqModel(model, text, delayMs = 0) {
    if (!groq) return null;
    if (delayMs > 0) await new Promise(r => setTimeout(r, delayMs));
    try {
        const raw = await askGroq(
            model,
            "You are a multilingual language identification expert supporting all world languages including all 22 Indian scheduled languages, code-mixed text, and romanised/transliterated input. Output only valid JSON.",
            buildLangPrompt(text),
            { temperature: 0.05, maxTokens: 1024, timeoutMs: 15000 }
        );
        const data = parseAIResponse(raw);
        if (data) {
            console.log(`    ${model.label} ✅ ${data.language} (${data.confidence}%)`);
            return { ...data, method: model.label, weight: model.weight };
        }
    } catch (e) { console.log(`    ${model.label} ❌ ${e.message.slice(0, 70)}`); }
    return null;
}
const HF_LANG_MAP = {
    hi:"Hindi",te:"Telugu",ta:"Tamil",kn:"Kannada",ml:"Malayalam",
    bn:"Bengali",gu:"Gujarati",pa:"Punjabi",or:"Odia",ur:"Urdu",mr:"Marathi",
    as:"Assamese",ne:"Nepali",sa:"Sanskrit",sd:"Sindhi",ks:"Kashmiri",
    mni:"Manipuri",doi:"Dogri",mai:"Maithili",kok:"Konkani",sat:"Santali",
    brx:"Bodo",
    en:"English",
    hindi:"Hindi",telugu:"Telugu",tamil:"Tamil",kannada:"Kannada",
    malayalam:"Malayalam",bengali:"Bengali",gujarati:"Gujarati",punjabi:"Punjabi",
    odia:"Odia",urdu:"Urdu",marathi:"Marathi",english:"English",
    assamese:"Assamese",nepali:"Nepali",sanskrit:"Sanskrit",
    fr:"French",es:"Spanish",pt:"Portuguese",de:"German",
    it:"Italian",nl:"Dutch",pl:"Polish",sv:"Swedish",
    ru:"Russian",ar:"Arabic",fa:"Persian",he:"Hebrew",
    zh:"Chinese",ja:"Japanese",ko:"Korean",th:"Thai",
    vi:"Vietnamese",tr:"Turkish",id:"Indonesian",ms:"Malay",
    el:"Greek",ro:"Romanian",hu:"Hungarian",cs:"Czech",
    fi:"Finnish",da:"Danish",no:"Norwegian",uk:"Ukrainian",
    bg:"Bulgarian",hr:"Croatian",sk:"Slovak",sl:"Slovenian",
    et:"Estonian",lv:"Latvian",lt:"Lithuanian",
    sw:"Hindi",so:"Hindi",ha:"Hindi",zu:"Hindi",
};
// ╔══════════════════════════════════════════════════════════════════╗
// ║  🤖 LLM CALL #2 — HUGGINGFACE XLM-RoBERTa (Language Detection) ║
// ║  Model: papluca/xlm-roberta-base-language-detection             ║
// ║  Provider: HuggingFace Inference API  |  Weight: 3              ║
// ╚══════════════════════════════════════════════════════════════════╝
async function detectHuggingFace(text) {
    if (!hf) return null;
    try {
        const result = await withTimeout(
            hf.textClassification({ model: "papluca/xlm-roberta-base-language-detection", inputs: text.slice(0, 256) }),  // <--- 🔥 LLM CALL: HuggingFace API
            12000, "HuggingFace"
        );
        const top  = Array.isArray(result) ? result[0] : result;
        const code = (top?.label || "").toLowerCase().trim();
        const lang = HF_LANG_MAP[code] || HF_LANG_MAP[code.split("-")[0]];
        if (lang) {
            const conf = Math.min(99, Math.round((top.score || 0.7) * 100));
            console.log(`    HuggingFace XLM-RoBERTa ✅ ${lang} (${conf}%)`);
            return { language: lang, confidence: conf, method: "L11-hf-xlm-roberta", weight: 3 };
        }
    } catch (e) { console.log(`    HuggingFace ❌ ${e.message.slice(0, 70)}`); }
    return null;
}
// ╚══════════════════════════════════════════════════════════════════╝
async function askModels(text) {
    if (groq || hf) console.log(`  Firing AI layers in parallel...`);
    return Promise.all([
        detectHuggingFace(text),
        ...GROQ_MODELS.map((model, idx) => detectGroqModel(model, text, idx * 300)),
    ]);
}
async function reverseGeocode(lat, lon) {
    return new Promise((resolve) => {
        const options = {
            hostname : "nominatim.openstreetmap.org",
            path     : `/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`,
            headers  : { "User-Agent": "JanVaani_v11" },
        };
        https.get(options, (res) => {
            let raw = "";
            res.on("data", c => raw += c);
            res.on("end", () => {
                try {
                    const d = JSON.parse(raw);
                    resolve({
                        fullAddress : d.display_name || "Unknown",
                        city        : d.address?.city || d.address?.town || d.address?.village || "",
                        district    : d.address?.county || d.address?.state_district || "",
                        state       : d.address?.state || "",
                        pincode     : d.address?.postcode || "",
                    });
                } catch { resolve({ fullAddress: "Parse Failed", city: "", district: "", state: "", pincode: "" }); }
            });
        }).on("error", () => resolve({ fullAddress: "Network Error", city: "", district: "", state: "", pincode: "" }));
    });
}
async function operatorSynthesisAgent({ text, langResult, geoData, citizenName, citizenPhone, preDept }) {
    const deptList = Object.keys(DEPARTMENT_REGISTRY).join(", ");
    const locStr   = geoData
        ? `${geoData.city}${geoData.district ? ", " + geoData.district : ""}, ${geoData.state}`
        : "Location not captured";
    const citStr   = [
        citizenName  ? `Name: ${citizenName}`  : null,
        citizenPhone ? `Phone: ${citizenPhone}` : null,
    ].filter(Boolean).join(" | ") || "Not recorded";
    const wordSummary = langResult.wordAnalysis
        ? `Word analysis: ${langResult.wordAnalysis.coveredWords}/${langResult.wordAnalysis.totalWords} words matched (${langResult.wordAnalysis.language})`
        : "";
    const mixInfo = langResult.codeMixed
        ? `⚠️ Code-mixed text detected: ${langResult.mixPattern} (${langResult.mixedLanguages.map(l => `${l.language}:${l.percentage}%`).join(", ")})`
        : "";
    const scriptLang = langResult.codeMixed && langResult.mixedLanguages.length > 0
        ? langResult.mixedLanguages[0].language
        : langResult.language;
    const systemPrompt = `You are the AI core of JanVaani — a government operator grievance filing system.
Operators file grievances ON BEHALF of citizens. Output is INTERNAL.
NEVER tell the citizen to go anywhere or do anything.
The system supports ALL languages worldwide. The citizen may speak in any language or mix multiple languages.
DEPARTMENTS: ${deptList}
SEVERITY: CRITICAL=life danger, HIGH=major disruption, MEDIUM=inconvenience, LOW=minor.`;
    const userPrompt = `INTAKE:
Citizen: ${citStr}
Location: ${locStr}
Language: ${langResult.language} (${langResult.confidence}%)
${mixInfo}
${wordSummary}
Pre-assigned: ${preDept && preDept !== "Auto" ? preDept : "Auto-detect"}
Text: "${text}"
Return JSON:
{
  "department": "<exact name from list>",
  "nodalOfficerToNotify": "<officer title>",
  "severity": "<CRITICAL|HIGH|MEDIUM|LOW>",
  "severityReason": "<one sentence>",
  "formalGrievanceText": "<3-4 sentence formal English, third person, include location>",
  "operatorScript": "<2-3 sentences in ${scriptLang}, confirm filed, give ticket [TICKET_ID], promise resolution>",
  "portalToLog": "<portal name>",
  "referenceAct": "<relevant act>",
  "interDeptCoordination": "<other depts or None>",
  "logic": "<2 sentences explaining classification>",
  "suggestedFollowUpDate": "<ISO date 7 days from now>",
  "citizenActionNeeded": "<any document/info citizen must provide or None>"
}`;
    if (groq) {
        for (const model of GROQ_MODELS) {
            try {
                const raw = await askGroq(model, systemPrompt, userPrompt, { temperature: 0.2, maxTokens: 4000, timeoutMs: 25000 });
                const parsed = JSON.parse(raw.replace(/```json|```/gi, "").trim());
                if (!DEPARTMENT_REGISTRY[parsed.department]) throw new Error(`unknown department "${parsed.department}"`);
                if (!["CRITICAL","HIGH","MEDIUM","LOW"].includes(parsed.severity)) throw new Error(`unknown severity "${parsed.severity}"`);
                console.log(`  🧠 Synthesis: ${model.id} ✅`);
                parsed._synthesisModel = model.id;
                return parsed;
            } catch (e) { console.log(`  🧠 Synthesis: ${model.id} ❌ ${e.message.slice(0, 60)} — trying the next one`); }
        }
    }
    console.log(`  📏 Synthesis: using the built-in rules`);
    return synthesizeWithRules({ text, langResult, locStr: geoData ? locStr : null, preDept, departments: DEPARTMENT_REGISTRY });
}
// ╚══════════════════════════════════════════════════════════════════╝
app.post("/analyze", async (req, res) => {
    const { text, location, citizenName, citizenPhone, department: preDept, evidence } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "No grievance text provided." });
    const startTime = Date.now();
    const ticketId  = `JV-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    console.log(`\n${"─".repeat(65)}\n📋 [${ticketId}] "${text.slice(0, 70)}…"`);
    try {
        const langResult = await detectLanguage(text, askModels);
        let geoData = null, lat = null, lon = null;
        if (typeof location === "string" && location.includes(",")) {
            const parts = location.split(",").map(Number);
            if (!isNaN(parts[0]) && !isNaN(parts[1])) {
                lat = parts[0]; lon = parts[1];
                geoData = await reverseGeocode(lat, lon);
                console.log(`📍 ${geoData.city}, ${geoData.state}`);
            }
        }
        const ai = await operatorSynthesisAgent({ text, langResult, geoData, citizenName, citizenPhone, preDept });
        if (ai.operatorScript) ai.operatorScript = ai.operatorScript.replace(/\[TICKET_ID\]/g, ticketId);
        const elapsed         = ((Date.now() - startTime) / 1000).toFixed(2);
        const { row, response } = buildTicket({ ticketId, text, langResult, geoData, lat, lon, ai, citizenName, citizenPhone, elapsed });
        const saveTransaction = db.transaction(() => {
            insertTicket.run(row);
            insertUpdate.run({
                ticket_id  : ticketId,
                status     : "OPEN",
                note       : `Ticket filed via operator portal. Dept: ${ai.department}. Severity: ${ai.severity}.`,
                updated_by : "system",
                is_public  : 1,
            });
            for (const vote of (langResult.allVotes || [])) {
                if (vote.language) {
                    insertVote.run({
                        ticket_id  : ticketId,
                        layer      : vote.method || "unknown",
                        voted_lang : vote.language,
                        confidence : vote.confidence || 0,
                        weight     : vote.weight || 1,
                    });
                }
            }
            const topMatches = (langResult.wordAnalysis?.wordMatches || []).slice(0, 30);
            for (const wm of topMatches) {
                if (wm.word && !wm.word.startsWith("[")) {
                    insertWord.run({
                        ticket_id   : ticketId,
                        word        : wm.word,
                        matched_lang: wm.lang,
                        match_type  : wm.method,
                        score       : wm.score,
                    });
                }
            }
        });
        saveTransaction();
        console.log(`✅ [${ticketId}] ${elapsed}s | ${langResult.language} (${langResult.confidence}%) | ${ai.severity} | ${ai.department}`);
        console.log(`${"─".repeat(65)}\n`);
        return res.json(response);
    } catch (err) {
        console.error(`❌ [${ticketId}]:`, err.message);
        return res.status(500).json({ error: "Pipeline Failed", ticketId, detail: err.message });
    }
});
app.get("/tickets", (req, res) => {
    try {
        const {
            dept, severity, status, language, state, city,
            limit = 50, offset = 0, search,
            sort = "created_at", order = "DESC",
            from_date, to_date,
        } = req.query;
        const where = [], params = [];
        if (dept)      { where.push("department = ?");        params.push(dept); }
        if (severity)  { where.push("severity = ?");          params.push(severity); }
        if (status)    { where.push("sla_status = ?");        params.push(status); }
        if (language)  { where.push("detected_language = ?"); params.push(language); }
        if (state)     { where.push("state = ?");             params.push(state); }
        if (city)      { where.push("city LIKE ?");           params.push(`%${city}%`); }
        if (from_date) { where.push("date(created_at) >= ?"); params.push(from_date); }
        if (to_date)   { where.push("date(created_at) <= ?"); params.push(to_date); }
        if (search) {
            where.push("(raw_text LIKE ? OR citizen_name LIKE ? OR city LIKE ? OR ticket_id LIKE ?)");
            params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
        }
        const SAFE_SORT  = ["created_at","severity","sla_status","department","detected_language","processing_seconds"];
        const SAFE_ORDER = ["ASC","DESC"];
        const sortCol    = SAFE_SORT.includes(sort)  ? sort  : "created_at";
        const sortDir    = SAFE_ORDER.includes(order.toUpperCase()) ? order.toUpperCase() : "DESC";
        const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
        const total = db.prepare(`SELECT COUNT(*) as c FROM tickets ${whereClause}`).get(...params).c;
        const rows  = db.prepare(`
            SELECT ticket_id, created_at, created_at_ist, citizen_name, citizen_phone,
                   city, state, detected_language, language_confidence,
                   department, official_dept_name, severity, sla_status,
                   sla_deadline, processing_seconds, last_updated_at, last_updated_by
            FROM tickets ${whereClause}
            ORDER BY ${sortCol} ${sortDir}
            LIMIT ? OFFSET ?
        `).all(...params, parseInt(limit), parseInt(offset));
        res.json({
            total,
            limit   : parseInt(limit),
            offset  : parseInt(offset),
            pages   : Math.ceil(total / parseInt(limit)),
            tickets : rows,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/tickets/:id", (req, res) => {
    try {
        const ticket = db.prepare("SELECT * FROM tickets WHERE ticket_id = ?").get(req.params.id.toUpperCase());
        if (!ticket) return res.status(404).json({ error: "Ticket not found" });
        const updates    = db.prepare("SELECT * FROM ticket_updates WHERE ticket_id = ? ORDER BY updated_at DESC").all(req.params.id.toUpperCase());
        const votes      = db.prepare("SELECT * FROM language_votes WHERE ticket_id = ?").all(req.params.id.toUpperCase());
        const wordDets   = db.prepare("SELECT * FROM word_detections WHERE ticket_id = ? LIMIT 40").all(req.params.id.toUpperCase());
        ticket.language_scores  = safeJSON(ticket.language_scores  || "{}");
        ticket.escalation_chain = safeJSON(ticket.escalation_chain || "[]");
        ticket.word_analysis    = safeJSON(ticket.word_analysis    || "{}");
        res.json({ ...ticket, statusHistory: updates, languageVotes: votes, wordDetections: wordDets });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.patch("/tickets/:id/status", (req, res) => {
    const { id } = req.params;
    const { status, note, updated_by, is_public = true } = req.body;
    const VALID_STATUSES = ["OPEN","IN_PROGRESS","RESOLVED","ESCALATED","CLOSED","ON_HOLD","REOPENED"];
    if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
            error          : `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
            validStatuses  : VALID_STATUSES,
        });
    }
    try {
        const ticket = db.prepare("SELECT ticket_id, sla_status FROM tickets WHERE ticket_id = ?").get(id.toUpperCase());
        if (!ticket) return res.status(404).json({ error: "Ticket not found" });
        const prevStatus = ticket.sla_status;
        const nowIST     = getIST();
        const updater    = updated_by || "developer";
        db.prepare(`
            UPDATE tickets
            SET sla_status = ?, last_updated_at = ?, last_updated_by = ?
            WHERE ticket_id = ?
        `).run(status, nowIST, updater, id.toUpperCase());
        insertUpdate.run({
            ticket_id  : id.toUpperCase(),
            status,
            note       : note || `Status changed from ${prevStatus} to ${status}`,
            updated_by : updater,
            is_public  : is_public ? 1 : 0,
        });
        console.log(`🔄 [${id.toUpperCase()}] ${prevStatus} → ${status} by ${updater}`);
        res.json({
            success     : true,
            ticketId    : id.toUpperCase(),
            prevStatus,
            newStatus   : status,
            updatedAt   : nowIST,
            updatedBy   : updater,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.post("/tickets/:id/notes", (req, res) => {
    const { id } = req.params;
    const { note, updated_by, is_public = false } = req.body;
    if (!note?.trim()) return res.status(400).json({ error: "Note text is required." });
    try {
        const ticket = db.prepare("SELECT ticket_id, sla_status FROM tickets WHERE ticket_id = ?").get(id.toUpperCase());
        if (!ticket) return res.status(404).json({ error: "Ticket not found" });
        insertUpdate.run({
            ticket_id  : id.toUpperCase(),
            status     : ticket.sla_status,
            note       : note.trim(),
            updated_by : updated_by || "developer",
            is_public  : is_public ? 1 : 0,
        });
        res.json({ success: true, ticketId: id.toUpperCase(), note: note.trim() });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/stats", (req, res) => {
    try {
        const total        = db.prepare("SELECT COUNT(*) as c FROM tickets").get().c;
        const today        = db.prepare("SELECT COUNT(*) as c FROM tickets WHERE date(created_at) = date('now')").get().c;
        const thisWeek     = db.prepare("SELECT COUNT(*) as c FROM tickets WHERE created_at >= datetime('now', '-7 days')").get().c;
        const bySeverity   = db.prepare("SELECT severity, COUNT(*) as count FROM tickets GROUP BY severity ORDER BY count DESC").all();
        const byDept       = db.prepare("SELECT department, COUNT(*) as count FROM tickets GROUP BY department ORDER BY count DESC").all();
        const byLang       = db.prepare("SELECT detected_language, COUNT(*) as count FROM tickets GROUP BY detected_language ORDER BY count DESC").all();
        const byStatus     = db.prepare("SELECT sla_status, COUNT(*) as count FROM tickets GROUP BY sla_status").all();
        const byState      = db.prepare("SELECT state, COUNT(*) as count FROM tickets WHERE state != '' GROUP BY state ORDER BY count DESC LIMIT 10").all();
        const avgTime      = db.prepare("SELECT ROUND(AVG(processing_seconds), 2) as avg FROM tickets").get().avg;
        const recent10     = db.prepare(`
            SELECT ticket_id, created_at_ist, department, severity,
                   detected_language, city, sla_status, citizen_name
            FROM tickets ORDER BY created_at DESC LIMIT 10
        `).all();
        const criticalOpen = db.prepare("SELECT COUNT(*) as c FROM tickets WHERE severity = 'CRITICAL' AND sla_status NOT IN ('RESOLVED','CLOSED')").get().c;
        const overdueCount = db.prepare(`
            SELECT COUNT(*) as c FROM tickets
            WHERE sla_status NOT IN ('RESOLVED','CLOSED')
            AND sla_deadline IS NOT NULL
        `).get().c;
        const langAccuracy = db.prepare("SELECT AVG(language_confidence) as avg FROM tickets WHERE language_confidence > 0").get().avg;
        res.json({
            summary: {
                total, today, thisWeek,
                criticalOpen, overdueCount,
                avgProcessingSeconds : avgTime,
                avgLanguageConfidence: Math.round(langAccuracy || 0),
            },
            bySeverity, byDepartment: byDept, byLanguage: byLang,
            byStatus, byState, recentTickets: recent10,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/tickets/:id/word-analysis", (req, res) => {
    try {
        const ticket = db.prepare(
            "SELECT ticket_id, raw_text, detected_language, word_analysis FROM tickets WHERE ticket_id = ?"
        ).get(req.params.id.toUpperCase());
        if (!ticket) return res.status(404).json({ error: "Ticket not found" });
        const wordDets   = db.prepare("SELECT * FROM word_detections WHERE ticket_id = ?").all(req.params.id.toUpperCase());
        const wordByLang = {};
        const wordByType = {};
        for (const w of wordDets) {
            wordByLang[w.matched_lang] = (wordByLang[w.matched_lang] || []).concat(w.word);
            wordByType[w.match_type]   = (wordByType[w.match_type]   || 0) + 1;
        }
        const liveAnalysis = analyzeWordsDeep(ticket.raw_text || "");
        res.json({
            ticketId         : ticket.ticket_id,
            detectedLanguage : ticket.detected_language,
            storedAnalysis   : safeJSON(ticket.word_analysis || "{}"),
            wordsByLanguage  : wordByLang,
            wordsByMatchType : wordByType,
            totalWordDets    : wordDets.length,
            liveAnalysis     : {
                totalWords   : liveAnalysis.totalWords,
                coveredWords : liveAnalysis.coveredWords,
                topLanguage  : liveAnalysis.language,
                langScores   : liveAnalysis.langScores,
                sampleMatches: (liveAnalysis.wordMatches || []).slice(0, 25),
            },
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.post("/detect-language", async (req, res) => {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "text is required" });
    try {
        const wordAnalysis = analyzeWordsDeep(text);
        const l1  = detectUnicode(text);
        const l3  = detectNgram(text);
        const l4  = detectFranc(text);
        const codeMix = detectCodeMixing(text);
        res.json({
            wordAnalysis : {
                totalWords   : wordAnalysis.totalWords,
                coveredWords : wordAnalysis.coveredWords,
                topLanguage  : wordAnalysis.language,
                confidence   : wordAnalysis.confidence,
                langScores   : wordAnalysis.langScores,
                matches      : (wordAnalysis.wordMatches || []).slice(0, 20),
            },
            codeMixing: {
                isCodeMixed      : codeMix.isCodeMixed,
                mixPattern       : codeMix.mixPattern,
                languages        : codeMix.languages,
                dominantLanguage : codeMix.dominantLanguage,
                segments         : codeMix.segments,
            },
            layers: {
                L1_unicode   : l1,
                L3_ngram     : l3,
                L4_franc     : l4,
                L5_wordLevel : { language: wordAnalysis.language, confidence: wordAnalysis.confidence },
            },
            supportedLanguages: Object.keys(WORD_DICT).length,
            supportedScripts: UNICODE_RANGES.length,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/developer/dashboard", (req, res) => {
    try {
        const tickets = db.prepare(`
            SELECT ticket_id, created_at_ist, citizen_name, citizen_phone,
                   city, state, detected_language, language_confidence,
                   department, severity, sla_status, sla_deadline,
                   processing_seconds, last_updated_at, last_updated_by,
                   raw_text
            FROM tickets ORDER BY created_at DESC LIMIT 100
        `).all();
        const statusCounts   = db.prepare("SELECT sla_status, COUNT(*) as c FROM tickets GROUP BY sla_status").all();
        const langCounts     = db.prepare("SELECT detected_language, COUNT(*) as c FROM tickets GROUP BY detected_language ORDER BY c DESC").all();
        const severityCounts = db.prepare("SELECT severity, COUNT(*) as c FROM tickets GROUP BY severity").all();
        const total          = db.prepare("SELECT COUNT(*) as c FROM tickets").get().c;
        const avgConf        = db.prepare("SELECT ROUND(AVG(language_confidence),1) as a FROM tickets").get().a;
        res.json({
            meta: {
                total, avgLanguageConfidence: avgConf,
                generatedAt: getIST(),
            },
            statusCounts, langCounts, severityCounts, tickets,
            validStatuses: ["OPEN","IN_PROGRESS","RESOLVED","ESCALATED","CLOSED","ON_HOLD","REOPENED"],
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.delete("/tickets/:id", (req, res) => {
    const { reason, deleted_by } = req.body || {};
    const id = req.params.id.toUpperCase();
    try {
        const ticket = db.prepare("SELECT ticket_id FROM tickets WHERE ticket_id = ?").get(id);
        if (!ticket) return res.status(404).json({ error: "Ticket not found" });
        const nowIST = getIST();
        db.prepare("UPDATE tickets SET sla_status = ?, last_updated_at = ?, last_updated_by = ? WHERE ticket_id = ?")
          .run("CLOSED", nowIST, deleted_by || "developer", id);
        insertUpdate.run({
            ticket_id  : id,
            status     : "CLOSED",
            note       : reason || "Ticket closed by developer.",
            updated_by : deleted_by || "developer",
            is_public  : 0,
        });
        res.json({ success: true, ticketId: id, status: "CLOSED" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/health", (req, res) => {
    const dbStats = db.prepare("SELECT COUNT(*) as total FROM tickets").get();
    const dbSize  = (() => { try { return require("fs").statSync(DB_PATH).size; } catch { return 0; } })();
    res.json({
        status      : "ok",
        service     : "JanVaani Operator Engine v14 — LLM-First Universal",
        database    : { totalTickets: dbStats.total, sizeBytes: dbSize },
        llmApis     : {
            groq    : { active: !!groq, models: GROQ_MODELS.map(m => m.id) },
            huggingFace: { active: !!hf, model: "papluca/xlm-roberta-base-language-detection" },
        },
        synthesisModel: groq ? [...GROQ_MODELS.map(m => m.id), "built-in rules"].join(" → ") : "built-in rules",
        departments : Object.keys(DEPARTMENT_REGISTRY).length,
        langLayers  : [
            "L1-unicode", "L3-ngram(hint)", "L4-franc(hint)", "L5-word-analysis(hint)",
            "L11-hf-xlm-roberta",
            ...GROQ_MODELS.map(m => m.label),
            "code-mix-detector",
        ],
        weightHierarchy: "LLMs (6-9) >> Word Analysis (2) >> N-gram/Franc (1)",
        wordDictLanguages: Object.keys(WORD_DICT),
        unicodeScripts: UNICODE_RANGES.length,
        codeMixingSupport: true,
        francStatus : "loaded",
        timestamp   : new Date().toISOString(),
    });
});
app.get("/admin/analytics", (req, res) => {
    try {
        const dailyCounts = db.prepare(`
            SELECT date(created_at) as day, COUNT(*) as count
            FROM tickets
            WHERE created_at >= datetime('now', '-30 days')
            GROUP BY date(created_at)
            ORDER BY day ASC
        `).all();
        const deptBreakdown = db.prepare(`
            SELECT department,
                   COUNT(*) as total,
                   SUM(CASE WHEN sla_status = 'OPEN' THEN 1 ELSE 0 END) as open,
                   SUM(CASE WHEN sla_status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress,
                   SUM(CASE WHEN sla_status = 'RESOLVED' THEN 1 ELSE 0 END) as resolved,
                   SUM(CASE WHEN sla_status = 'ESCALATED' THEN 1 ELSE 0 END) as escalated,
                   SUM(CASE WHEN sla_status = 'CLOSED' THEN 1 ELSE 0 END) as closed,
                   SUM(CASE WHEN severity = 'CRITICAL' THEN 1 ELSE 0 END) as critical,
                   SUM(CASE WHEN severity = 'HIGH' THEN 1 ELSE 0 END) as high,
                   ROUND(AVG(processing_seconds), 2) as avg_processing
            FROM tickets
            GROUP BY department
            ORDER BY total DESC
        `).all();
        const severityDist = db.prepare(`
            SELECT severity, sla_status, COUNT(*) as count
            FROM tickets
            GROUP BY severity, sla_status
            ORDER BY severity, sla_status
        `).all();
        const langDist = db.prepare(`
            SELECT detected_language, COUNT(*) as count,
                   ROUND(AVG(language_confidence), 1) as avg_confidence
            FROM tickets
            GROUP BY detected_language
            ORDER BY count DESC
        `).all();
        const stateDist = db.prepare(`
            SELECT state, COUNT(*) as count
            FROM tickets
            WHERE state IS NOT NULL AND state != ''
            GROUP BY state
            ORDER BY count DESC
            LIMIT 15
        `).all();
        const hourlyToday = db.prepare(`
            SELECT strftime('%H', created_at) as hour, COUNT(*) as count
            FROM tickets
            WHERE date(created_at) = date('now')
            GROUP BY hour
            ORDER BY hour
        `).all();
        const resolutionMetrics = db.prepare(`
            SELECT
                COUNT(*) as total,
                SUM(CASE WHEN sla_status IN ('RESOLVED','CLOSED') THEN 1 ELSE 0 END) as resolved_closed,
                SUM(CASE WHEN sla_status = 'ESCALATED' THEN 1 ELSE 0 END) as escalated,
                ROUND(AVG(CASE WHEN sla_status IN ('RESOLVED','CLOSED') THEN processing_seconds END), 2) as avg_resolution_time
            FROM tickets
        `).get();
        const recentActivity = db.prepare(`
            SELECT tu.ticket_id, tu.status, tu.note, tu.updated_by, tu.updated_at,
                   t.citizen_name, t.department, t.severity
            FROM ticket_updates tu
            JOIN tickets t ON t.ticket_id = tu.ticket_id
            ORDER BY tu.updated_at DESC
            LIMIT 20
        `).all();
        res.json({
            dailyCounts,
            deptBreakdown,
            severityDist,
            langDist,
            stateDist,
            hourlyToday,
            resolutionMetrics,
            recentActivity,
            generatedAt: getIST(),
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.get("/admin/departments/:dept", (req, res) => {
    try {
        const dept = decodeURIComponent(req.params.dept);
        const tickets = db.prepare(`
            SELECT ticket_id, created_at_ist, citizen_name, citizen_phone,
                   city, state, detected_language, severity, sla_status,
                   sla_deadline, processing_seconds, nodal_officer, raw_text
            FROM tickets
            WHERE department = ?
            ORDER BY created_at DESC
        `).all(dept);
        const stats = db.prepare(`
            SELECT
                COUNT(*) as total,
                SUM(CASE WHEN sla_status = 'OPEN' THEN 1 ELSE 0 END) as open,
                SUM(CASE WHEN sla_status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN sla_status = 'RESOLVED' THEN 1 ELSE 0 END) as resolved,
                SUM(CASE WHEN sla_status = 'ESCALATED' THEN 1 ELSE 0 END) as escalated,
                SUM(CASE WHEN severity = 'CRITICAL' THEN 1 ELSE 0 END) as critical,
                ROUND(AVG(processing_seconds), 2) as avg_processing
            FROM tickets
            WHERE department = ?
        `).get(dept);
        const deptInfo = DEPARTMENT_REGISTRY[dept] || {};
        res.json({ department: dept, info: deptInfo, stats, tickets });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.patch("/admin/tickets/bulk-status", (req, res) => {
    const { ticket_ids, status, note, updated_by = "admin" } = req.body;
    const VALID_STATUSES = ["OPEN","IN_PROGRESS","RESOLVED","ESCALATED","CLOSED","ON_HOLD","REOPENED"];
    if (!Array.isArray(ticket_ids) || !ticket_ids.length) {
        return res.status(400).json({ error: "ticket_ids array is required." });
    }
    if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` });
    }
    try {
        const nowIST = getIST();
        const results = [];
        const bulkTransaction = db.transaction(() => {
            for (const tid of ticket_ids) {
                const ticket = db.prepare("SELECT ticket_id, sla_status FROM tickets WHERE ticket_id = ?").get(tid.toUpperCase());
                if (!ticket) { results.push({ ticket_id: tid, success: false, error: "Not found" }); continue; }
                db.prepare("UPDATE tickets SET sla_status = ?, last_updated_at = ?, last_updated_by = ? WHERE ticket_id = ?")
                  .run(status, nowIST, updated_by, tid.toUpperCase());
                insertUpdate.run({
                    ticket_id: tid.toUpperCase(),
                    status,
                    note: note || `Bulk status update to ${status}`,
                    updated_by,
                    is_public: 1,
                });
                results.push({ ticket_id: tid, success: true, prevStatus: ticket.sla_status, newStatus: status });
            }
        });
        bulkTransaction();
        res.json({ success: true, updated: results.filter(r => r.success).length, results });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
const PORT = process.env.PORT || 4000;
const fs = require("fs");
const FRONTEND_BUILD = path.join(__dirname, "..", "frontend", "build");
if (fs.existsSync(FRONTEND_BUILD)) {
    app.use(express.static(FRONTEND_BUILD));
}
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "janvaani_admin_dashboard.html"));
});
if (fs.existsSync(FRONTEND_BUILD)) {
    app.get("/{*splat}", (req, res) => {
        if (req.path.startsWith("/tickets") || req.path.startsWith("/stats") ||
            req.path.startsWith("/admin") || req.path.startsWith("/health") ||
            req.path.startsWith("/analyze") || req.path.startsWith("/detect") ||
            req.path.startsWith("/developer")) {
            return res.status(404).json({ error: "Not found" });
        }
        res.sendFile(path.join(FRONTEND_BUILD, "index.html"));
    });
}
app.listen(PORT, "0.0.0.0", () => {
    const count = db.prepare("SELECT COUNT(*) as c FROM tickets").get().c;
    const langCount = Object.keys(WORD_DICT).length;
    const scriptCount = UNICODE_RANGES.length;
    console.log(`
  JanVaani v14
  ─────────────────────────────────────────
  http://localhost:${PORT}  │  ${count} tickets  │  ${langCount} langs  │  ${scriptCount} scripts
  AI layers: Groq ${groq ? "ON" : "OFF (no key)"} │ HuggingFace ${hf ? "ON" : "OFF (no key)"}
  Heuristics           Unicode w:10 │ Words w:2-6 │ N-gram w:1 │ Franc w:1
  Synthesis            GPT-OSS 120B → Qwen 3.8 → GPT-OSS 20B → built-in rules
  Disambiguation       Devanagari(7) · Bengali(2) · Arabic(2)
  Code-mixing          enabled
  ─────────────────────────────────────────
    `);
});
