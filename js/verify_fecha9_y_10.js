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
  console.log("=== VERIFICACIÓN COMPLETA DE FECHAS 1 A 10 EN FIRESTORE ===");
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
    const f = item.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue);
    const day = f.fechaRealAsignadaText?.stringValue;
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
      time === exp.time &&
      loc === exp.loc &&
      vis === exp.vis &&
      (exp.skipMeta || (camL === exp.camL && camV === exp.camV && voc === exp.voc && vee === exp.vee));

    if (!ok) allOk = false;
    console.log(`${ok ? '✅' : '❌'} [${label}] J${j} | ${day} ${time} | ${loc} (C${camL}) vs ${vis} (C${camV}) | Voc:${voc} | Vee:${vee} | fin=${fin}`);
    if (!ok) {
      console.log(`   ESPERADO: J${exp.j} | ${exp.day} ${exp.time} | ${exp.loc} (C${exp.camL}) vs ${exp.vis} (C${exp.camV}) | Voc:${exp.voc} | Vee:${exp.vee}`);
    }
  };

  console.log("\n--- 9NA FECHA (11 PARTIDOS) ---");
  checkMatch("F9-1", fem[21], { j: 9, day: "Sábado", time: "09:40", loc: "MANCHESTER", camL: "3", vis: "CHELSEA", camV: "1", voc: "CD NAPOLES", vee: "MARSELLA FC" });
  checkMatch("F9-2", pri[59], { j: 9, day: "Sábado", time: "11:20", loc: "MARSELLA FC", camL: "2", vis: "CD NAPOLES", camV: "4", voc: "CHELSEA", vee: "MANCHESTER" });
  checkMatch("F9-3", fem[22], { j: 9, day: "Sábado", time: "13:00", loc: "AC LATINOS", camL: "3", vis: "CD SPENCER", camV: "1", voc: "DEP SPENCER", vee: "VENTANAS SC" });
  checkMatch("F9-4", fem[24], { j: 9, day: "Sábado", time: "14:40", loc: "DEP SPENCER", camL: "2", vis: "VENTANAS SC", camV: "4", voc: "CD SPENCER", vee: "AC LATINOS" });
  checkMatch("F9-5", pri[58], { j: 9, day: "Sábado", time: "16:20", loc: "PALMEIRAS", camL: "3", vis: "AMAZONAS FC", camV: "1", voc: "CHELSEA", vee: "DINAMO" });
  checkMatch("F9-6", pri[61], { j: 9, day: "Sábado", time: "18:00", loc: "CHELSEA", camL: "4", vis: "DINAMO", camV: "2", skipMeta: true });
  checkMatch("F9-7", pri[56], { j: 9, day: "Domingo", time: "09:40", loc: "AC LATINOS", camL: "1", vis: "LAKERS", camV: "3", voc: "INTER", vee: "3 DE JULIO" });
  checkMatch("F9-8", pri[60], { j: 9, day: "Domingo", time: "11:20", loc: "INTER", camL: "4", vis: "3 DE JULIO", camV: "2", voc: "LAKERS", vee: "AC LATINOS" });
  checkMatch("F9-9", fem[23], { j: 9, day: "Domingo", time: "13:00", loc: "PORTOVIEJO FC", camL: "1", vis: "ALIANZA JUVENIL", camV: "3", voc: "SD ARGENTINA", vee: "LOS PRIMOS" });
  checkMatch("F9-10", pri[57], { j: 9, day: "Domingo", time: "14:40", loc: "SD ARGENTINA", camL: "4", vis: "LOS PRIMOS", camV: "2", voc: "RIVER PLATE", vee: "ALMAGUER" });
  checkMatch("F9-11", pri[62], { j: 9, day: "Domingo", time: "16:20", loc: "RIVER PLATE", camL: "1", vis: "ALMAGUER", camV: "3", voc: "PORTOVIEJO FC", vee: "ALIANZA JUVENIL" });

  console.log("\n--- 10MA FECHA (15 PARTIDOS) ---");
  checkMatch("F10-1", pri[64], { j: 10, day: "Viernes", time: "18:20", loc: "LAKERS", camL: "3", vis: "AMAZONAS FC", camV: "1", voc: "FLUMINENSE", vee: "VENTANAS SC" });
  checkMatch("F10-2", max[28], { j: 10, day: "Viernes", time: "20:00", loc: "VENTANAS SC", camL: "2", vis: "FLUMINENSE", camV: "4", voc: "LAKERS", vee: "AMAZONAS FC" });
  checkMatch("F10-3", max[27], { j: 10, day: "Sábado", time: "09:40", loc: "ALIANZA JUVENIL", camL: "3", vis: "ESTUDIANTES", camV: "1", voc: "INDEPENDIENTE", vee: "MANCHESTER" });
  checkMatch("F10-4", max[25], { j: 10, day: "Sábado", time: "11:20", loc: "INDEPENDIENTE", camL: "4", vis: "MANCHESTER", camV: "2", voc: "ESTUDIANTES", vee: "ALIANZA JUVENIL" });
  checkMatch("F10-5", max[29], { j: 10, day: "Sábado", time: "13:00", loc: "PORTOVIEJO FC", camL: "1", vis: "GALAXY", camV: "3", voc: "CHELSEA", vee: "RIVER PLATE" });
  checkMatch("F10-6", pri[69], { j: 10, day: "Sábado", time: "14:40", loc: "CHELSEA", camL: "2", vis: "RIVER PLATE", camV: "4", voc: "GALAXY", vee: "PORTOVIEJO FC" });
  checkMatch("F10-7", pri[63], { j: 10, day: "Sábado", time: "16:20", loc: "AC LATINOS", camL: "3", vis: "LOS PRIMOS", camV: "1", voc: "MARSELLA FC", vee: "DINAMO" });
  checkMatch("F10-8", pri[67], { j: 10, day: "Sábado", time: "18:00", loc: "MARSELLA FC", camL: "2", vis: "DINAMO", camV: "4", voc: "3 DE JULIO", vee: "PALMEIRAS" });
  checkMatch("F10-9", pri[66], { j: 10, day: "Sábado", time: "19:40", loc: "PALMEIRAS", camL: "1", vis: "3 DE JULIO", camV: "3", voc: "AC LATINOS", vee: "LOS PRIMOS" });
  checkMatch("F10-10", max[26], { j: 10, day: "Domingo", time: "08:00", loc: "SOLO PANAS", camL: "2", vis: "SPENCER", camV: "4", voc: "ALMAGUER", vee: "INTER" });
  checkMatch("F10-11", pri[68], { j: 10, day: "Domingo", time: "09:40", loc: "INTER", camL: "3", vis: "ALMAGUER", camV: "1", voc: "SOLO PANAS", vee: "SPENCER" });
  checkMatch("F10-12", pri[65], { j: 10, day: "Domingo", time: "11:20", loc: "SD ARGENTINA", camL: "2", vis: "CD NAPOLES", camV: "4", voc: "ESTUDIANTES", vee: "VIEJA GUARDIA" });
  checkMatch("F10-13", mas[0], { j: 10, day: "Domingo", time: "13:00", loc: "VIEJA GUARDIA", camL: "3", vis: "ESTUDIANTES", camV: "1", voc: "SD ARGENTINA", vee: "CD NAPOLES" });
  checkMatch("F10-14", mas[1], { j: 10, day: "Domingo", time: "14:40", loc: "RENEGADOS", camL: "2", vis: "PALMEIRAS", camV: "4", voc: "THE BABYS", vee: "DNP F.C" });
  checkMatch("F10-15", mas[2], { j: 10, day: "Domingo", time: "16:20", loc: "THE BABYS", camL: "3", vis: "DNP F.C", camV: "1", voc: "PALMEIRAS", vee: "RENEGADOS" });

  console.log("\n--- CONTEO DE PARTIDOS PROGRAMADOS POR JORNADA (DEBE SER SOLO 1..10) ---");
  for (const [name, vals] of [["PRIMERA", pri], ["FEMENINO", fem], ["MÁXIMA", max], ["MASTER", mas]]) {
    const counts = {};
    vals.forEach(v => {
      const f = v.mapValue.fields;
      const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
      const h = (f.horaRealAsignada?.stringValue || "").trim();
      const d = (f.fechaRealAsignadaText?.stringValue || "").trim();
      if (h && d && !f.isRest?.booleanValue && f.local?.stringValue !== "DESCANSA" && f.visitor?.stringValue !== "DESCANSA") {
        counts[j] = (counts[j] || 0) + 1;
        if (j > 10 || j < 1) allOk = false;
      }
    });
    console.log(`  ${name}: ${JSON.stringify(counts)}`);
  }

  if (!allOk) {
    console.error("\n❌ FALLÓ ALGUNA VALIDACIÓN.");
    process.exit(1);
  }
  console.log("\n🎉 ¡VERIFICACIÓN 100% EXITOSA! SOLO JORNADAS 1..10 ACTIVAS Y TODOS LOS PARTIDOS COINCIDEN. 🎉");
}

verify().catch(err => {
  console.error(err);
  process.exit(1);
});
