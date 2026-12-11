const https = require('https');
const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MAXIMA_ID = "Kjqtm2Ss23JKFicur3uw";
const MASTER_DOC_ID = "masterNuevaEra2026";

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function verify() {
  console.log("=== VERIFICACIÓN COMPLETA DE 11VA FECHA EN FIRESTORE ===");
  const [docPri, docFem, docMax, docMas] = await Promise.all([
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${PRIMERA_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${FEMENINO_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${MAXIMA_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${MASTER_DOC_ID}?key=${API_KEY}`)
  ]);

  const pri = docPri.fields.data.arrayValue.values;
  const fem = docFem.fields.data.arrayValue.values;
  const max = docMax.fields.data.arrayValue.values;
  const mas = docMas.fields.data.arrayValue.values;

  let allOk = true;

  const checkMatch = (label, item, exp) => {
    const f = item?.mapValue?.fields || {};
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue);
    const day = f.fechaRealAsignadaText?.stringValue;
    const date = f.date?.stringValue;
    const time = f.horaRealAsignada?.stringValue;
    const loc = f.local?.stringValue?.trim();
    const vis = f.visitor?.stringValue?.trim();
    const camL = f.camerinoLocal?.stringValue;
    const camV = f.camerinoVisitor?.stringValue;
    const voc = f.vocalAsignado?.stringValue?.trim();
    const vee = f.veedorAsignado?.stringValue?.trim();
    const fin = f.isFinalized?.booleanValue === true;

    const ok =
      j === exp.j &&
      day === exp.day &&
      date === exp.date &&
      time === exp.time &&
      loc === exp.loc &&
      vis === exp.vis &&
      camL === exp.camL &&
      camV === exp.camV &&
      voc === exp.voc &&
      vee === exp.vee;

    if (!ok) allOk = false;
    console.log(`${ok ? '✅' : '❌'} [${label}] J${j} | ${day} ${date} ${time} | ${loc} (C${camL}) vs ${vis} (C${camV}) | Voc:${voc} | Vee:${vee} | fin=${fin}`);
    if (!ok) {
      console.log(`   ESPERADO: J${exp.j} | ${exp.day} ${exp.date} ${exp.time} | ${exp.loc} (C${exp.camL}) vs ${exp.vis} (C${exp.camV}) | Voc:${exp.voc} | Vee:${exp.vee}`);
    }
  };

  console.log("\n--- 11VA FECHA: SÁBADO 12-12-2026 (7 PARTIDOS) ---");
  checkMatch("F11-SAB-1", fem[27], { j: 11, day: "Sábado", date: "2026-12-12", time: "09:40", loc: "MANCHESTER", camL: "3", vis: "ALIANZA JUVENIL", camV: "1", voc: "PALMEIRAS", vee: "ALMAGUER" });
  checkMatch("F11-SAB-2", pri[71], { j: 11, day: "Sábado", date: "2026-12-12", time: "11:20", loc: "LOS PRIMOS", camL: "4", vis: "CD NAPOLES", camV: "2", voc: "MANCHESTER", vee: "ALIANZA JUVENIL" });
  checkMatch("F11-SAB-3", pri[74], { j: 11, day: "Sábado", date: "2026-12-12", time: "13:00", loc: "PALMEIRAS", camL: "3", vis: "ALMAGUER", camV: "1", voc: "LOS PRIMOS", vee: "CD NAPOLES" });
  checkMatch("F11-SAB-4", fem[25], { j: 11, day: "Sábado", date: "2026-12-12", time: "14:40", loc: "PALMEIRAS", camL: "2", vis: "CHELSEA", camV: "4", voc: "RIVER PLATE", vee: "MARSELLA FC" });
  checkMatch("F11-SAB-5", pri[75], { j: 11, day: "Sábado", date: "2026-12-12", time: "16:20", loc: "MARSELLA FC", camL: "1", vis: "RIVER PLATE", camV: "3", voc: "PALMEIRAS", vee: "CHELSEA" });
  checkMatch("F11-SAB-6", mas[3],  { j: 11, day: "Sábado", date: "2026-12-12", time: "18:00", loc: "VIEJA GUARDIA", camL: "4", vis: "THE BABYS", camV: "2", voc: "INTER", vee: "CHELSEA" });
  checkMatch("F11-SAB-7", pri[76], { j: 11, day: "Sábado", date: "2026-12-12", time: "19:40", loc: "INTER", camL: "1", vis: "CHELSEA", camV: "3", voc: "VIEJA GUARDIA", vee: "THE BABYS" });

  console.log("\n--- 11VA FECHA: DOMINGO 13-12-2026 (6 PARTIDOS) ---");
  checkMatch("F11-DOM-1", pri[72], { j: 11, day: "Domingo", date: "2026-12-13", time: "08:00", loc: "LAKERS", camL: "1", vis: "3 DE JULIO", camV: "3", voc: "AC LATINOS", vee: "VENTANAS SC" });
  checkMatch("F11-DOM-2", fem[28], { j: 11, day: "Domingo", date: "2026-12-13", time: "09:40", loc: "AC LATINOS", camL: "2", vis: "VENTANAS SC", camV: "4", voc: "LAKERS", vee: "3 DE JULIO" });
  checkMatch("F11-DOM-3", pri[73], { j: 11, day: "Domingo", date: "2026-12-13", time: "11:20", loc: "SD ARGENTINA", camL: "1", vis: "DINAMO", camV: "3", voc: "DEP SPENCER", vee: "PORTOVIEJO FC" });
  checkMatch("F11-DOM-4", fem[29], { j: 11, day: "Domingo", date: "2026-12-13", time: "13:00", loc: "PORTOVIEJO FC", camL: "2", vis: "DEP SPENCER", camV: "4", voc: "DINAMO", vee: "SD ARGENTINA" });
  checkMatch("F11-DOM-5", mas[4],  { j: 11, day: "Domingo", date: "2026-12-13", time: "14:40", loc: "PALMEIRAS", camL: "1", vis: "DNP FC", camV: "3", voc: "AMAZONAS FC", vee: "AC LATINOS" });
  checkMatch("F11-DOM-6", pri[70], { j: 11, day: "Domingo", date: "2026-12-13", time: "16:20", loc: "AC LATINOS", camL: "2", vis: "AMAZONAS FC", camV: "4", voc: "DNP FC", vee: "PALMEIRAS" });

  // Verificar que MASTER J10 (0..2) sigue intacto
  console.log("\n--- MASTER J10 PRESERVADA ---");
  for (let i = 0; i <= 2; i++) {
    const f = mas[i].mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue);
    if (j !== 10) allOk = false;
    console.log(`${j === 10 ? '✅' : '❌'} [MAS-${i}] J${j} | ${f.local?.stringValue} vs ${f.visitor?.stringValue} | fin=${f.isFinalized?.booleanValue === true}`);
  }

  console.log("\n--- CONTEO DE PARTIDOS PROGRAMADOS POR JORNADA (1..11) ---");
  for (const [name, vals] of [["PRIMERA", pri], ["FEMENINO", fem], ["MÁXIMA", max], ["MASTER", mas]]) {
    const counts = {};
    vals.forEach(v => {
      const f = v.mapValue.fields;
      const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
      const h = (f.horaRealAsignada?.stringValue || "").trim();
      const d = (f.fechaRealAsignadaText?.stringValue || "").trim();
      if (h && d && !f.isRest?.booleanValue && f.local?.stringValue !== "DESCANSA" && f.visitor?.stringValue !== "DESCANSA") {
        counts[j] = (counts[j] || 0) + 1;
        if (j > 11 || j < 1) allOk = false;
      }
    });
    console.log(`  ${name}: ${JSON.stringify(counts)}`);
  }

  if (!allOk) {
    console.error("\n❌ FALLÓ ALGUNA VALIDACIÓN.");
    process.exit(1);
  }
  console.log("\n🎉 ¡VERIFICACIÓN 100% EXITOSA! 11VA FECHA LISTA Y COMPLETA (13 PARTIDOS). 🎉");
}

verify().catch(err => {
  console.error(err);
  process.exit(1);
});
