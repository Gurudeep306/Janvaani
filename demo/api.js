// The browser demo. GitHub Pages cannot run a server, so this answers the page's API calls
// in the browser, with the same language, department and ticket code as Backend/server.js.
// The AI models are not used here, and tickets are kept only in this browser.
const { detectLanguage } = require("../Backend/language");
const { synthesizeWithRules } = require("../Backend/rules");
const { DEPARTMENT_REGISTRY, getIST } = require("../Backend/departments");
const { buildTicket } = require("../Backend/ticket");
const seed = require("./seed.json");

const API = "/Janvaani/api";
const KEY = "janvaani-demo-tickets";
const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "ESCALATED", "CLOSED", "ON_HOLD", "REOPENED"];
const realFetch = window.fetch.bind(window);

function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || seed; } catch { return seed; }
}
function save(tickets) {
    try { localStorage.setItem(KEY, JSON.stringify(tickets)); } catch { /* storage is full or blocked */ }
}
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");

async function findPlace(lat, lon) {
    try {
        const res = await realFetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`, { signal: AbortSignal.timeout(6000) });
        const d = await res.json();
        const a = d.address || {};
        return { fullAddress: d.display_name || "Unknown", city: a.city || a.town || a.village || "", district: a.county || a.state_district || "", state: a.state || "", pincode: a.postcode || "" };
    } catch {
        return { fullAddress: `${lat}, ${lon}`, city: "", district: "", state: "", pincode: "" };
    }
}

async function analyze({ text, location, citizenName, citizenPhone, department }) {
    if (!text?.trim()) return reply({ error: "No grievance text provided." }, 400);
    const start = performance.now();
    const ticketId = "JV-" + [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const langResult = await detectLanguage(text);
    const [lat, lon] = typeof location === "string" ? location.split(",").map(Number) : [];
    const hasPlace = Number.isFinite(lat) && Number.isFinite(lon);
    const geoData = hasPlace ? await findPlace(lat, lon) : null;
    const locStr = geoData ? [geoData.city, geoData.district, geoData.state].filter(Boolean).join(", ") : null;
    const ai = synthesizeWithRules({ text, langResult, locStr, preDept: department, departments: DEPARTMENT_REGISTRY });
    ai.operatorScript = ai.operatorScript.replace("[TICKET_ID]", ticketId);
    const { row, response } = buildTicket({
        ticketId, text, langResult, geoData, ai, citizenName, citizenPhone,
        lat: hasPlace ? lat : null, lon: hasPlace ? lon : null,
        elapsed: ((performance.now() - start) / 1000).toFixed(2),
    });
    for (const k of ["language_scores", "escalation_chain", "word_analysis"]) row[k] = JSON.parse(row[k]);
    save([...load(), {
        ...row,
        created_at: now(),
        sla_status: "OPEN",
        statusHistory: [{ status: "OPEN", note: `Ticket filed via operator portal. Dept: ${ai.department}. Severity: ${ai.severity}.`, updated_by: "system", updated_at: now(), is_public: 1 }],
        languageVotes: langResult.allVotes.map(v => ({ layer: v.method, voted_lang: v.language, confidence: v.confidence, weight: v.weight })),
        wordDetections: [],
    }]);
    return reply(response);
}

function stats(tickets) {
    const open = tickets.filter(t => !["RESOLVED", "CLOSED"].includes(t.sla_status));
    const count = (field) => Object.entries(tickets.reduce((n, t) => ({ ...n, [t[field]]: (n[t[field]] || 0) + 1 }), {}))
        .map(([value, n]) => ({ [field]: value, count: n })).sort((a, b) => b.count - a.count);
    const mean = (field) => tickets.reduce((n, t) => n + (t[field] || 0), 0) / (tickets.length || 1);
    return {
        summary: {
            total: tickets.length,
            today: tickets.filter(t => t.created_at.slice(0, 10) === now().slice(0, 10)).length,
            criticalOpen: open.filter(t => t.severity === "CRITICAL").length,
            overdueCount: open.length,
            avgProcessingSeconds: Math.round(mean("processing_seconds") * 100) / 100,
            avgLanguageConfidence: Math.round(mean("language_confidence")),
        },
        bySeverity: count("severity"), byDepartment: count("department"), byLanguage: count("detected_language"), byStatus: count("sla_status"),
    };
}

async function answer(path, options) {
    const body = options.body ? JSON.parse(options.body) : {};
    const tickets = load();
    if (path === "/analyze") return analyze(body);
    if (path === "/health") return reply({ status: "ok", service: "JanVaani browser demo" });
    if (path === "/stats") return reply(stats(tickets));
    if (path === "/tickets") {
        const rows = [...tickets].sort((a, b) => b.created_at.localeCompare(a.created_at));
        return reply({ total: rows.length, limit: rows.length, offset: 0, pages: 1, tickets: rows });
    }
    const match = path.match(/^\/tickets\/([^/]+)(\/status)?$/);
    const ticket = match && tickets.find(t => t.ticket_id === decodeURIComponent(match[1]).toUpperCase());
    if (!ticket) return reply({ error: "Ticket not found" }, 404);
    if (!match[2]) return reply(ticket);
    if (!STATUSES.includes(body.status)) return reply({ error: "Invalid status" }, 400);
    const prevStatus = ticket.sla_status;
    Object.assign(ticket, { sla_status: body.status, last_updated_at: getIST(), last_updated_by: body.updated_by || "developer" });
    ticket.statusHistory = [{ status: body.status, note: body.note || `Status changed from ${prevStatus} to ${body.status}`, updated_by: ticket.last_updated_by, updated_at: now(), is_public: 1 }, ...ticket.statusHistory];
    save(tickets);
    return reply({ success: true, ticketId: ticket.ticket_id, prevStatus, newStatus: body.status, updatedAt: ticket.last_updated_at, updatedBy: ticket.last_updated_by });
}

window.fetch = (resource, options = {}) => {
    const url = new URL(typeof resource === "string" ? resource : resource.url, window.location.href);
    if (url.origin === window.location.origin && url.pathname.startsWith(API + "/")) return answer(url.pathname.slice(API.length), options);
    return realFetch(resource, options);
};

document.addEventListener("DOMContentLoaded", () => {
    const note = document.createElement("div");
    note.textContent = "Browser demo: built-in rules only, the AI models are off. New tickets stay in this browser.";
    note.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:8px 14px;text-align:center;font:600 13px system-ui,sans-serif;color:#e2e8f0;background:#0f172a;border-top:1px solid #334155";
    document.body.append(note);
    document.body.style.paddingBottom = "40px";
});
