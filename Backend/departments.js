// Departments, their officers and their deadlines.
function getIST() {
    return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}
function getSLADeadline(dept, severity) {
    const reg   = DEPARTMENT_REGISTRY[dept];
    const hours = reg?.slaHours?.[severity] || 72;
    const dead  = new Date(Date.now() + hours * 3600000);
    return `${dead.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} (within ${hours}h)`;
}
const DEPARTMENT_REGISTRY = {
    "Water Supply & Sanitation": { officialName: "Department of Water Supply & Sanitation", nodalOfficer: "Executive Engineer, Water Works Division", escalationChain: ["Junior Engineer","Assistant Engineer","Executive Engineer","Superintending Engineer","Chief Engineer"], slaHours: {CRITICAL: 4, HIGH: 12, MEDIUM: 48, LOW: 120}, portalRef: "Jal Shakti Abhiyan Portal", referenceAct: "Water (Prevention & Control of Pollution) Act, 1974" },
    "Electricity & Power": { officialName: "State Electricity Distribution Company (DISCOM)", nodalOfficer: "Assistant Divisional Engineer, DISCOM", escalationChain: ["Lineman","Junior Engineer","ADE","Divisional Engineer","Superintending Engineer"], slaHours: {CRITICAL: 2, HIGH: 6, MEDIUM: 24, LOW: 72}, portalRef: "Vidyut Sahayogi Portal", referenceAct: "Electricity Act, 2003" },
    "Roads & Infrastructure": { officialName: "Public Works Department / Municipal Corporation", nodalOfficer: "Junior Engineer, Roads Division", escalationChain: ["Ward Engineer","Junior Engineer","Assistant Engineer","Executive Engineer"], slaHours: {CRITICAL: 6, HIGH: 24, MEDIUM: 72, LOW: 240}, portalRef: "PMGSY Portal", referenceAct: "National Highways Act, 1956" },
    "Public Health & Hospitals": { officialName: "District Health & Family Welfare Department", nodalOfficer: "Chief Medical Officer / District Health Officer", escalationChain: ["ASHA/ANM","PHC Medical Officer","CHC In-charge","Civil Surgeon","CMO"], slaHours: {CRITICAL: 1, HIGH: 4, MEDIUM: 24, LOW: 72}, portalRef: "NHM Grievance Portal", referenceAct: "Clinical Establishments Act, 2010" },
    "Police & Law Enforcement": { officialName: "District Police / State Police Department", nodalOfficer: "Station House Officer (SHO)", escalationChain: ["Beat Officer","SHO","Circle Inspector","DSP","SP"], slaHours: {CRITICAL: 1, HIGH: 2, MEDIUM: 12, LOW: 48}, portalRef: "Citizen Cop Portal", referenceAct: "Code of Criminal Procedure, 1973" },
    "Municipal Solid Waste": { officialName: "Urban Local Body / Municipal Corporation", nodalOfficer: "Sanitary Inspector / Health Officer", escalationChain: ["Safai Karmachari Supervisor","Sanitary Inspector","Health Officer","Commissioner"], slaHours: {CRITICAL: 6, HIGH: 12, MEDIUM: 48, LOW: 96}, portalRef: "Swachh Bharat Mission Portal", referenceAct: "Solid Waste Management Rules, 2016" },
    "Education": { officialName: "Department of School Education", nodalOfficer: "Block Education Officer (BEO)", escalationChain: ["School HM","BEO","DIET Principal","DEO","Joint Director"], slaHours: {CRITICAL: 12, HIGH: 48, MEDIUM: 120, LOW: 240}, portalRef: "Shaala Darpan Portal", referenceAct: "Right to Education Act, 2009" },
    "Revenue & Land Records": { officialName: "District Collectorate / Revenue Department", nodalOfficer: "Tehsildar / Revenue Inspector", escalationChain: ["Patwari","Revenue Inspector","Tehsildar","SDM","District Collector"], slaHours: {CRITICAL: 24, HIGH: 72, MEDIUM: 168, LOW: 336}, portalRef: "Bhu-Naksha Portal", referenceAct: "Land Acquisition Act, 2013" },
    "Transport & Traffic": { officialName: "State Transport Department / Traffic Police", nodalOfficer: "Regional Transport Officer (RTO) / Traffic DSP", escalationChain: ["Traffic Constable","Traffic SI","Traffic Inspector","Traffic DSP","SP Traffic"], slaHours: {CRITICAL: 2, HIGH: 6, MEDIUM: 24, LOW: 72}, portalRef: "Parivahan Sewa Portal", referenceAct: "Motor Vehicles Act, 1988" },
    "General Administration": { officialName: "District Collectorate / General Administration", nodalOfficer: "Revenue Divisional Officer / Tehsildar", escalationChain: ["Front Desk Officer","Section Officer","Deputy Collector","Additional Collector","District Collector"], slaHours: {CRITICAL: 12, HIGH: 48, MEDIUM: 120, LOW: 240}, portalRef: "CPGRAMS Portal", referenceAct: "Administrative Tribunals Act, 1985" },
};

module.exports = { DEPARTMENT_REGISTRY, getIST, getSLADeadline };
