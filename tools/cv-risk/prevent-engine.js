/*
 * PREVENT 10-year base equations (total CVD, ASCVD, heart failure).
 * Coefficients are the base-model values published in the AHA PREVENT supplement (January 2024).
 * Written for gennadygelman.com; not an AHA-distributed file.
 * Add-on models (UACR, HbA1c, SDI) and 30-year equations are not implemented here.
 * Not for diagnostic use. Updates from AHA may change these results.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.PREVENT = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const mmolConversion = (mgdl) => 0.02586 * mgdl;
  const logistic = (x) => (100 * Math.exp(x)) / (1 + Math.exp(x));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const round6 = (v) => (isNum(v) ? Number(v.toFixed(6)) : null);

  // Sex code used by the calculator: 1 = female, 0 = male.
  const EQUATIONS = {
  0: {
    cvd10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -3.031168 + 0.7688528*(age - 55)/10 + 0.0736174*(mmolConversion(tc - hdl) - 3.5) - 0.0954431*(mmolConversion(hdl) - 1.3)/(0.3) - 0.4347345*(Math.min(sbp, 110) - 110)/20 + 0.3362658*(Math.max(sbp, 110) - 130)/20 + 0.7692857*(dm) + 0.4386871*(smoking) + 0.5378979*(Math.min(egfr, 60) - 60)/(-15) + 0.0164827*(Math.max(egfr, 60) - 90)/(-15) + 0.288879*(bptreat) - 0.1337349*(statin) - 0.0475924*(bptreat)*(Math.max(sbp, 110) - 130)/20 + 0.150273*(statin)*(mmolConversion(tc - hdl) - 3.5) - 0.0517874*(age - 55)/10*(mmolConversion(tc - hdl) - 3.5) + 0.0191169*(age - 55)/10*(mmolConversion(hdl) - 1.3)/(0.3) - 0.1049477*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.2251948*(age - 55)/10*(dm) - 0.0895067*(age - 55)/10*(smoking) - 0.1543702*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
    ascvd10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -3.500655 + 0.7099847*(age - 55)/10 + 0.1658663*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) - 0.1144285*(mmolConversion(hdl) - 1.3)/0.3 - 0.2837212*(Math.min(sbp, 110) - 110)/20 + 0.3239977*(Math.max(sbp, 110) - 130)/20 + 0.7189597*(dm) + 0.3956973*(smoking) + 0.3690075*(Math.min(egfr, 60) - 60)/(-15) + 0.0203619*(Math.max(egfr, 60) - 90)/(-15) + 0.2036522*(bptreat) - 0.0865581*(statin) - 0.0322916*(bptreat)*(Math.max(sbp, 110) - 130)/20 + 0.114563*(statin)*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) - 0.0300005*(age - 55)/10*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) + 0.0232747*(age - 55)/10*(mmolConversion(hdl) - 1.3)/0.3 - 0.0927024*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.2018525*(age - 55)/10*(dm) - 0.0970527*(age - 55)/10*(smoking) - 0.1217081*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
    hf10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -3.946391 + 0.8972642*(age - 55)/10 - 0.6811466*(Math.min(sbp, 110) - 110)/20 + 0.3634461*(Math.max(sbp, 110) - 130)/20 + 0.923776*(dm) + 0.5023736*(smoking) - 0.0485841*(Math.min(bmi, 30) - 25)/5 + 0.3726929*(Math.max(bmi, 30) - 30)/5 + 0.6926917*(Math.min(egfr, 60) - 60)/(-15) + 0.0251827*(Math.max(egfr, 60) - 90)/(-15) + 0.2980922*(bptreat) - 0.0497731*(bptreat)*(Math.max(sbp, 110) - 130)/20 - 0.1289201*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.3040924*(age - 55)/10*(dm) - 0.1401688*(age - 55)/10*(smoking) + 0.0068126*(age - 55)/10*(Math.max(bmi, 30) - 30)/5 - 0.1797778*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
  },
  1: {
    cvd10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -3.307728 + 0.7939329*(age - 55)/10 + 0.0305239*(mmolConversion(tc - hdl) - 3.5) - 0.1606857*(mmolConversion(hdl) - 1.3)/(0.3) - 0.2394003*(Math.min(sbp, 110) - 110)/20 + 0.360078*(Math.max(sbp, 110) - 130)/20 + 0.8667604*(dm) + 0.5360739*(smoking) + 0.6045917*(Math.min(egfr, 60) - 60)/(-15) + 0.0433769*(Math.max(egfr, 60) - 90)/(-15) + 0.3151672*(bptreat) - 0.1477655*(statin) - 0.0663612*(bptreat)*(Math.max(sbp, 110) - 130)/20 + 0.1197879*(statin)*(mmolConversion(tc - hdl) - 3.5) - 0.0819715*(age - 55)/10*(mmolConversion(tc - hdl) - 3.5) + 0.0306769*(age - 55)/10*(mmolConversion(hdl) - 1.3)/(0.3) - 0.0946348*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.27057*(age - 55)/10*(dm) - 0.078715*(age - 55)/10*(smoking) - 0.1637806*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
    ascvd10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -3.819975 + 0.719883*(age - 55)/10 + 0.1176967*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) - 0.151185*(mmolConversion(hdl) - 1.3)/0.3 - 0.0835358*(Math.min(sbp, 110) - 110)/20 + 0.3592852*(Math.max(sbp, 110) - 130)/20 + 0.8348585*(dm) + 0.4831078*(smoking) + 0.4864619*(Math.min(egfr, 60) - 60)/(-15) + 0.0397779*(Math.max(egfr, 60) - 90)/(-15) + 0.2265309*(bptreat) - 0.0592374*(statin) - 0.0395762*(bptreat)*(Math.max(sbp, 110) - 130)/20 + 0.0844423*(statin)*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) - 0.0567839*(age - 55)/10*((mmolConversion(tc) - mmolConversion(hdl)) - 3.5) + 0.0325692*(age - 55)/10*(mmolConversion(hdl) - 1.3)/0.3 - 0.1035985*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.2417542*(age - 55)/10*(dm) - 0.0791142*(age - 55)/10*(smoking) - 0.1671492*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
    hf10: (p) => { const { age, tc, hdl, sbp, dm, smoking, bmi, egfr, bptreat, statin } = p; return -4.310409 + 0.8998235*(age - 55)/10 - 0.4559771*(Math.min(sbp, 110) - 110)/20 + 0.3576505*(Math.max(sbp, 110) - 130)/20 + 1.038346*(dm) + 0.583916*(smoking) - 0.0072294*(Math.min(bmi, 30) - 25)/5 + 0.2997706*(Math.max(bmi, 30) - 30)/5 + 0.7451638*(Math.min(egfr, 60) - 60)/(-15) + 0.0557087*(Math.max(egfr, 60) - 90)/(-15) + 0.3534442*(bptreat) - 0.0981511*(bptreat)*(Math.max(sbp, 110) - 130)/20 - 0.0946663*(age - 55)/10*(Math.max(sbp, 110) - 130)/20 - 0.3581041*(age - 55)/10*(dm) - 0.1159453*(age - 55)/10*(smoking) - 0.003878*(age - 55)/10*(Math.max(bmi, 30) - 30)/5 - 0.1884289*(age - 55)/10*(Math.min(egfr, 60) - 60)/(-15); },
  },
  };

  function baseRisk(p) {
    const eq = EQUATIONS[p.sex === 1 ? 1 : 0];
    const ok = isNum(p.age) && isNum(p.tc) && isNum(p.hdl) && isNum(p.sbp) && isNum(p.bmi) && isNum(p.egfr) &&
      [p.dm, p.smoking, p.bptreat, p.statin].every((v) => v === 0 || v === 1);
    if (!ok) return { cvd10: null, ascvd10: null, hf10: null };
    const vals = {
      age: p.age, tc: p.tc, hdl: p.hdl, sbp: p.sbp, dm: p.dm, smoking: p.smoking,
      bmi: p.bmi, egfr: p.egfr, bptreat: p.bptreat, statin: p.statin,
    };
    return {
      cvd10: round6(logistic(eq.cvd10(vals))),
      ascvd10: round6(logistic(eq.ascvd10(vals))),
      hf10: round6(logistic(eq.hf10(vals))),
      cvd30: null,
      ascvd30: null,
      hf30: null,
    };
  }

  const calcEgfr = (creatinine, age, sex) => {
    const scr = Number(creatinine);
    const years = Number(age);
    if (!(scr > 0) || !(years > 0) || (sex !== 0 && sex !== 1)) return null;
    const kappa = sex === 1 ? 0.7 : 0.9;
    const alpha = sex === 1 ? -0.241 : -0.302;
    const femaleFactor = sex === 1 ? 1.012 : 1;
    const ratio = scr / kappa;
    return Number((142 * Math.min(ratio, 1) ** alpha * Math.max(ratio, 1) ** -1.2 * 0.9938 ** years * femaleFactor).toFixed(2));
  };

  // The calculator's entry point. Optional add-on inputs are ignored; only the base model is computed.
  const calculate = (params = {}) => ({ model: 'base', ...baseRisk(params) });

  return {
    calculate,
    preventBase: calculate,
    calcEgfr,
    mmolConversion,
    logistic,
  };
});
