const test = require("node:test");
const assert = require("node:assert/strict");
const { synthesizeWithRules } = require("./rules");
const reg = { officialName: "Dept", nodalOfficer: "Officer", portalRef: "Portal", referenceAct: "Act" };
const names = ["Water Supply & Sanitation","Electricity & Power","Roads & Infrastructure","Public Health & Hospitals","Police & Law Enforcement","Municipal Solid Waste","Education","Revenue & Land Records","Transport & Traffic","General Administration"];
const departments = Object.fromEntries(names.map(n => [n, reg]));
const run = (text, preDept) => synthesizeWithRules({ text, langResult: { language: "English" }, preDept, departments });

test("sends complaints to the right department", () => {
    assert.equal(run("There is no water in our street").department, "Water Supply & Sanitation");
    assert.equal(run("మా గ్రామంలో కరెంటు లేదు").department, "Electricity & Power");
    assert.equal(run("हमारे मोहल्ले में पानी नहीं आ रहा है").department, "Water Supply & Sanitation");
});
test("respects the operator's department and falls back to General Administration", () => {
    assert.equal(run("no water", "Education").department, "Education");
    assert.equal(run("please help me").department, "General Administration");
});
test("matches whole English word starts only", () => {
    assert.equal(run("a robust plan").department, "General Administration");
});
test("sets severity", () => {
    assert.equal(run("live wire fell on the road").severity, "CRITICAL");
    assert.equal(run("no water").severity, "MEDIUM");
});
