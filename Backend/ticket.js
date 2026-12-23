// Builds the saved ticket row and the reply for the page from the detection and the department result.
const { DEPARTMENT_REGISTRY, getIST, getSLADeadline } = require("./departments");

function buildTicket({ ticketId, text, langResult, geoData, lat, lon, ai, citizenName, citizenPhone, elapsed }) {
    const deptReg         = DEPARTMENT_REGISTRY[ai.department] || {};
    const slaDeadline     = getSLADeadline(ai.department, ai.severity);
    const escalationChain = deptReg.escalationChain || [];
    const istTimestamp    = getIST();
    const row = {
        ticket_id           : ticketId,
        created_at_ist      : istTimestamp,
        citizen_name        : citizenName  || null,
        citizen_phone       : citizenPhone || null,
        raw_text            : text,
        token_count         : text.split(/\s+/).filter(Boolean).length,
        latitude            : lat,
        longitude           : lon,
        full_address        : geoData?.fullAddress || null,
        city                : geoData?.city     || null,
        district            : geoData?.district || null,
        state               : geoData?.state    || null,
        pincode             : geoData?.pincode  || null,
        detected_language   : langResult.language,
        language_confidence : langResult.confidence,
        detection_method    : langResult.method,
        active_layers       : langResult.activeCount,
        language_scores     : JSON.stringify(langResult.scoreMap || {}),
        word_analysis       : JSON.stringify({
            totalWords   : langResult.wordAnalysis?.totalWords || 0,
            coveredWords : langResult.wordAnalysis?.coveredWords || 0,
            topLang      : langResult.wordAnalysis?.language || null,
            topMatches   : (langResult.wordAnalysis?.wordMatches || []).slice(0, 20),
        }),
        department          : ai.department,
        official_dept_name  : deptReg.officialName || ai.department,
        severity            : ai.severity,
        severity_reason     : ai.severityReason    || null,
        nodal_officer       : ai.nodalOfficerToNotify || deptReg.nodalOfficer || null,
        portal_to_log       : ai.portalToLog       || deptReg.portalRef || null,
        reference_act       : ai.referenceAct      || deptReg.referenceAct || null,
        inter_dept          : ai.interDeptCoordination || null,
        formal_grievance    : ai.formalGrievanceText  || null,
        operator_script     : ai.operatorScript    || null,
        sla_deadline        : slaDeadline,
        processing_seconds  : parseFloat(elapsed),
        escalation_chain    : JSON.stringify(escalationChain),
    };
    const response = {
        ticketId,
        timestamp              : istTimestamp,
        processingTimeSeconds  : elapsed,
        citizenName            : citizenName  || null,
        citizenPhone           : citizenPhone || null,
        humanReadableAddress   : geoData?.fullAddress || "Not captured",
        city: geoData?.city || "", district: geoData?.district || "",
        state: geoData?.state || "", pincode: geoData?.pincode || "",
        detectedLanguage       : langResult.language,
        languageConfidence     : langResult.confidence,
        detectionMethod        : langResult.method,
        activeDetectionLayers  : langResult.activeCount,
        codeMixed              : langResult.codeMixed || false,
        mixedLanguages         : langResult.mixedLanguages || [],
        mixPattern             : langResult.mixPattern || null,
        languageScores         : langResult.scoreMap || {},
        voteCounts             : langResult.voteCounts || {},
        wordAnalysis           : {
            totalWords   : langResult.wordAnalysis?.totalWords || 0,
            coveredWords : langResult.wordAnalysis?.coveredWords || 0,
            topLanguage  : langResult.wordAnalysis?.language || null,
            coverage     : langResult.wordAnalysis?.totalWords
                ? Math.round((langResult.wordAnalysis.coveredWords / langResult.wordAnalysis.totalWords) * 100)
                : 0,
        },
        tokenCount             : text.split(/\s+/).filter(Boolean).length,
        department             : ai.department,
        officialDeptName       : deptReg.officialName || ai.department,
        nodalOfficerToNotify   : ai.nodalOfficerToNotify || deptReg.nodalOfficer,
        severity               : ai.severity,
        severityReason         : ai.severityReason,
        formalGrievanceText    : ai.formalGrievanceText,
        operatorScript         : ai.operatorScript,
        portalToLog            : ai.portalToLog || deptReg.portalRef,
        referenceAct           : ai.referenceAct || deptReg.referenceAct,
        interDeptCoordination  : ai.interDeptCoordination,
        logic                  : ai.logic,
        suggestedFollowUpDate  : ai.suggestedFollowUpDate,
        citizenActionNeeded    : ai.citizenActionNeeded,
        synthesisModel         : ai._synthesisModel,
        slaDeadline,
        escalationChain,
    };
    return { row, response };
}
module.exports = { buildTicket };
