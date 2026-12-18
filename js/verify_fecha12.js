const https = require('https');
const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MAXIMA_ID = "Kjqtm2Ss23JKFicur3uw";
const MASTER_DOC_ID = "masterNuevaEra2026";
const CAMPEON_DOC_ID = "campeonCampeonesNuevaEra2026";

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
  console.log("=== VERIFICACIÓN COMPLETA DE LA 12VA FECHA EN FIRESTORE ===");
  const [docPri, docFem, docMax, docMas, docCamp] = await Promise.all([
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${PRIMERA_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${FEMENINO_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${MAXIMA_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${MASTER_DOC_ID}?key=${API_KEY}`),
    get(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${CAMPEON_DOC_ID}?key=${API_KEY}`)
  ]);

  const pri = docPri.fields.data.arrayValue.values;
  const fem = docFem.fields.data.arrayValue.values;
  const max = docMax.fields.data.arrayValue.values;
  const mas = docMas.fields.data.arrayValue.values;
  const camp = docCamp.fields.data.arrayValue.values;

  let allOk = true;

  const checkMatch = (label, item, exp) => {
    const f = item.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue);
    const day = f.fechaRealAsignadaText?.stringValue;
    const date = f.date?.stringValue;
    const time = f.horaRealAsignada?.stringValue;
    const loc = f.local?.stringValue?.trim();
    const vis = f.visitor?.stringValue?.trim();
    const camL = f.camerinoLocal?.stringValue;
    const camV = f.camerinoVisitor?.stringValue;
    const voc = (f.vocalAsignado?.stringValue || "").trim();
    const vee = (f.veedorAsignado?.stringValue || "").trim();
    const matchId = f.matchId?.stringValue || '';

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
      vee === exp.vee &&
      Boolean(matchId);

    if (!ok) allOk = false;
    console.log(`${ok ? '✅' : '❌'} [${label}] J${j} | ${day} (${date}) ${time} | ${loc} (C${camL}) vs ${vis} (C${camV}) | Voc:${voc || '-'} | Vee:${vee || '-'}`);
    if (!ok) {
      console.log(`   ESPERADO: J${exp.j} | ${exp.day} (${exp.date}) ${exp.time} | ${exp.loc} (C${exp.camL}) vs ${exp.vis} (C${exp.camV}) | Voc:${exp.voc} | Vee:${exp.vee} | matchId=${matchId}`);
    }
  };

  console.log("\n--- VIERNES 18-12-2026 (2 PARTIDOS) ---");
  checkMatch("F12-1", fem[30], { j: 12, day: "Viernes", date: "2026-12-18", time: "18:20", loc: "PALMEIRAS", camL: "3", vis: "CD SPENCER", camV: "1", voc: "MARSELLA FC", vee: "INTER" });
  checkMatch("F12-2", pri[83], { j: 12, day: "Viernes", date: "2026-12-18", time: "20:00", loc: "MARSELLA FC", camL: "2", vis: "INTER", camV: "4", voc: "CD SPENCER", vee: "PALMEIRAS" });

  console.log("\n--- SÁBADO 19-12-2026 (7 PARTIDOS) ---");
  checkMatch("F12-3", fem[34], { j: 12, day: "Sábado", date: "2026-12-19", time: "09:40", loc: "AC LATINOS", camL: "3", vis: "PORTOVIEJO FC", camV: "1", voc: "SD ARGENTINA", vee: "RIVER PLATE" });
  checkMatch("F12-4", pri[81], { j: 12, day: "Sábado", date: "2026-12-19", time: "11:20", loc: "SD ARGENTINA", camL: "4", vis: "RIVER PLATE", camV: "2", voc: "PORTOVIEJO FC", vee: "AC LATINOS" });
  checkMatch("F12-5", pri[78], { j: 12, day: "Sábado", date: "2026-12-19", time: "13:00", loc: "AMAZONAS FC", camL: "1", vis: "3 DE JULIO", camV: "3", voc: "SPENCER", vee: "FLUMINENSE" });
  checkMatch("F12-6", max[32], { j: 12, day: "Sábado", date: "2026-12-19", time: "14:40", loc: "SPENCER", camL: "2", vis: "FLUMINENSE", camV: "4", voc: "3 DE JULIO", vee: "AMAZONAS FC" });
  checkMatch("F12-7", pri[82], { j: 12, day: "Sábado", date: "2026-12-19", time: "16:20", loc: "PALMEIRAS", camL: "3", vis: "CHELSEA", camV: "1", voc: "MANCHESTER", vee: "ESTUDIANTES" });
  checkMatch("F12-8", max[34], { j: 12, day: "Sábado", date: "2026-12-19", time: "18:00", loc: "VENTANAS SC", camL: "2", vis: "PORTOVIEJO FC", camV: "4", voc: "CHELSEA", vee: "PALMEIRAS" });
  checkMatch("F12-9", max[31], { j: 12, day: "Sábado", date: "2026-12-19", time: "19:40", loc: "MANCHESTER", camL: "1", vis: "ESTUDIANTES", camV: "3", voc: "VENTANAS SC", vee: "PORTOVIEJO FC" });

  console.log("\n--- DOMINGO 20-12-2026 (7 PARTIDOS) ---");
  checkMatch("F12-10", fem[33], { j: 12, day: "Domingo", date: "2026-12-20", time: "08:00", loc: "DEP SPENCER", camL: "2", vis: "MANCHESTER", camV: "4", voc: "ALIANZA JUVENIL", vee: "CHELSEA" });
  checkMatch("F12-11", fem[31], { j: 12, day: "Domingo", date: "2026-12-20", time: "09:40", loc: "CHELSEA", camL: "3", vis: "ALIANZA JUVENIL", camV: "1", voc: "DEP SPENCER", vee: "MANCHESTER" });
  checkMatch("F12-12", camp[0], { j: 12, day: "Domingo", date: "2026-12-20", time: "12:00", loc: "SUB 50", camL: "2", vis: "SUB 50", camV: "4", voc: "FLUMINENSE", vee: "" });
  checkMatch("F12-13", pri[80], { j: 12, day: "Domingo", date: "2026-12-20", time: "13:40", loc: "LAKERS", camL: "3", vis: "ALMAGUER", camV: "1", voc: "LOS PRIMOS", vee: "DINAMO" });
  checkMatch("F12-14", pri[79], { j: 12, day: "Domingo", date: "2026-12-20", time: "15:20", loc: "DINAMO", camL: "4", vis: "LOS PRIMOS", camV: "2", voc: "ALMAGUER", vee: "LAKERS" });
  checkMatch("F12-15", max[30], { j: 12, day: "Domingo", date: "2026-12-20", time: "17:00", loc: "INDEPENDIENTE", camL: "3", vis: "SOLO PANAS", camV: "1", voc: "AC LATINOS", vee: "CD NAPOLES" });
  checkMatch("F12-16", pri[77], { j: 12, day: "Domingo", date: "2026-12-20", time: "18:40", loc: "AC LATINOS", camL: "4", vis: "CD NAPOLES", camV: "2", voc: "SOLO PANAS", vee: "INDEPENDIENTE" });

  // Verificar que MAX[33] no quedó programado
  const max33 = max[33].mapValue.fields;
  if ((max33.horaRealAsignada?.stringValue || "").trim() || (max33.fechaRealAsignadaText?.stringValue || "").trim()) {
    console.error("❌ MAX[33] (ALIANZA JUVENIL vs GALAXY) quedó con horario/día residual!");
    allOk = false;
  } else {
    console.log("✅ MAX[33] (ALIANZA JUVENIL vs GALAXY) sin horario residual.");
  }

  console.log("\n--- CONTEO DE PARTIDOS PROGRAMADOS POR JORNADA (1..12) ---");
  for (const [name, vals] of [["PRIMERA", pri], ["FEMENINO", fem], ["MÁXIMA", max], ["MASTER", mas], ["CAMPEON CAMPEONES", camp]]) {
    const counts = {};
    vals.forEach(v => {
      const f = v.mapValue.fields;
      const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
      const h = (f.horaRealAsignada?.stringValue || "").trim();
      const d = (f.fechaRealAsignadaText?.stringValue || "").trim();
      if (h && d && !f.isRest?.booleanValue && f.local?.stringValue !== "DESCANSA" && f.visitor?.stringValue !== "DESCANSA") {
        counts[j] = (counts[j] || 0) + 1;
        if (j > 12 || j < 1) allOk = false;
      }
    });
    console.log(`  ${name}: ${JSON.stringify(counts)}`);
  }

  if (!allOk) {
    console.error("\n❌ FALLÓ ALGUNA VALIDACIÓN.");
    process.exit(1);
  }
  console.log("\n🎉 ¡VERIFICACIÓN 100% EXITOSA! LOS 16 PARTIDOS DE LA 12VA FECHA COINCIDEN EXACTAMENTE CON LA IMAGEN. 🎉");
}

verify().catch(err => {
  console.error(err);
  process.exit(1);
});
