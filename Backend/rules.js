// Fills in a ticket with keyword rules when no AI model is available.
// It cannot translate, so the formal text quotes the citizen's own words.
const DEPARTMENT_WORDS = {
    "Water Supply & Sanitation": ["water","drain","drainage","sewage","sewer","tap","pipeline","paani","neeru","neellu","thanni","vellam","पानी","पाण्या","जल","नाली","నీరు","నీళ్ల","నీటి","మురుగు","தண்ணீர்","குடிநீர்","ನೀರು","ನೀರಿ","വെള്ളം","জল","পানি","પાણી","ਪਾਣੀ","پانی","نالی","ପାଣି"],
    "Electricity & Power": ["electricity","power cut","current","transformer","streetlight","voltage","bijli","karantu","minsaram","बिजली","वीज","కరెంటు","విద్యుత్","மின்சார","மின்","ட்ரான்ஸ்பார்மர்","ವಿದ್ಯುತ್","ಕರೆಂಟ್","വൈദ്യുതി","বিদ্যুৎ","વીજળી","ਬਿਜਲੀ","بجلی","ବିଦ୍ୟୁତ୍"],
    "Roads & Infrastructure": ["pothole","road","bridge","footpath","sadak","सड़क","गड्ढ","रस्ता","రోడ్డు","గుంత","சாலை","பள்ளம்","ರಸ್ತೆ","റോഡ്","রাস্তা","রাস্তায়","રસ્તો","ਸੜਕ","سڑک","ରାସ୍ତା"],
    "Public Health & Hospitals": ["hospital","doctor","medicine","dengue","clinic","ambulance","aspatal","अस्पताल","डॉक्टर","दवा","ఆసుపత్రి","డాక్టర్","மருத்துவ","ಆಸ್ಪತ್ರೆ","ആശുപത്രി","হাসপাতাল","ডাক্তার","હોસ્પિટલ","ਹਸਪਤਾਲ","ہسپتال","ଡାକ୍ତର"],
    "Police & Law Enforcement": ["police","theft","robbery","stolen","harassment","assault","chori","पुलिस","चोरी","పోలీసు","దొంగ","போலீஸ்","திருட்டு","ಪೊಲೀಸ್","ಕಳ್ಳತನ","പോലീസ്","পুলিশ","চুরি","પોલીસ","ਪੁਲਿਸ","ਚੋਰੀ","پولیس","ପୋଲିସ"],
    "Municipal Solid Waste": ["garbage","waste","trash","kachra","कचरा","కచరా","చెత్త","குப்பை","ಕಸ","മാലിന്യ","আবর্জনা","કચરો","ਕੂੜਾ","کچرا","ଅଳିଆ"],
    "Education": ["school","teacher","college","स्कूल","शिक्षक","शाळा","పాఠశాల","టీచర్","பள்ளி","ஆசிரியர்","ಶಾಲೆ","സ്കൂൾ","স্কুল","શાળા","ਸਕੂਲ","اسکول","ବିଦ୍ୟାଳୟ"],
    "Revenue & Land Records": ["land record","patta","mutation","revenue","certificate","ration card","ज़मीन","जमीन","భూమి","పట్టా","நிலம்","ಜಮೀನು","ഭൂമി","জমি","જમીન","ਜ਼ਮੀਨ","زمین","ଜମି"],
    "Transport & Traffic": ["bus","traffic","signal","auto fare","बस सेवा","ट्रैफिक","బస్సు","ట్రాఫిక్","பேருந்து","ಬಸ್","ബസ്","বাস সার্ভিস","બસ","ਬੱਸ","ٹریفک","ବସ୍"],
};
const SEVERITY_WORDS = [
    ["CRITICAL", ["died","death","dead","electrocut","fire","collapse","live wire","मौत","आग","చనిపో","మంటలు","இறந்த","ಸಾವು","മരണ","মৃত্যু","মারা","મોત","ਮੌਤ","موت"]],
    ["HIGH",     ["accident","injur","hospital","theft","contaminat","overflow","days","week","दुर्घटना","दिनों","हफ्त","ప్రమాద","రోజులు","விபத்து","நாட்கள்","ಅಪಘಾತ","ವಾರ","অপঘাত","দুর্ঘটনা","দিন"]],
];
const SCRIPTS = {
    Hindi:  "आपकी शिकायत दर्ज हो गई है। आपका टिकट नंबर [TICKET_ID] है। संबंधित विभाग इस पर कार्रवाई करेगा।",
    Telugu: "మీ ఫిర్యాదు నమోదు చేయబడింది. మీ టికెట్ నంబర్ [TICKET_ID]. సంబంధిత శాఖ దీనిపై చర్య తీసుకుంటుంది.",
};
const DEFAULT_SCRIPT = "Your complaint has been registered. Your ticket number is [TICKET_ID]. The department will act on it.";

const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// English words must start at a word boundary ("bus" is not in "robust"); Indian scripts use plain matching.
function findWords(text, words) {
    const lower = text.toLowerCase();
    return words.filter(w => /^[a-z ]+$/.test(w) ? new RegExp(`\\b${escapeRe(w)}`).test(lower) : lower.includes(w));
}

function synthesizeWithRules({ text, langResult, locStr, preDept, departments }) {
    let department = "General Administration";
    let matched = [];
    if (preDept && departments[preDept]) {
        department = preDept;
    } else {
        for (const [name, words] of Object.entries(DEPARTMENT_WORDS)) {
            const hits = findWords(text, words);
            if (hits.length > matched.length) { department = name; matched = hits; }
        }
    }
    let severity = "MEDIUM";
    let severityHits = [];
    for (const [level, words] of SEVERITY_WORDS) {
        severityHits = findWords(text, words);
        if (severityHits.length) { severity = level; break; }
    }
    const reg = departments[department];
    return {
        department,
        nodalOfficerToNotify : reg.nodalOfficer,
        severity,
        severityReason       : severityHits.length ? `The text contains: ${severityHits.join(", ")}.` : "No urgent words were found, so the default level is used.",
        formalGrievanceText  : `A citizen has reported a matter for the ${reg.officialName}${locStr ? `, at ${locStr}` : ""}. The complaint, in the citizen's own words (${langResult.language}): "${text.trim()}"`,
        operatorScript       : SCRIPTS[langResult.language] || DEFAULT_SCRIPT,
        portalToLog          : reg.portalRef,
        referenceAct         : reg.referenceAct,
        interDeptCoordination: "None",
        logic                : preDept && departments[preDept]
            ? "The operator chose the department."
            : matched.length ? `Matched by keyword rules on: ${matched.join(", ")}.` : "No department keyword was found, so it goes to General Administration.",
        suggestedFollowUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        citizenActionNeeded  : "None",
        _synthesisModel      : "built-in rules",
    };
}
module.exports = { synthesizeWithRules };
