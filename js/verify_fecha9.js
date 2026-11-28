const https = require('https');
const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";

function request(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function verify() {
  console.log("=== VERIFICANDO FECHA 9 DIRECTAMENTE EN FIRESTORE ===");
  const [docPri, docFem] = await Promise.all([
    request(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${PRIMERA_ID}?key=${API_KEY}`),
    request(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${FEMENINO_ID}?key=${API_KEY}`)
  ]);

  const pri = docPri.fields.data.arrayValue.values;
  const fem = docFem.fields.data.arrayValue.values;

  const expectedMatches = [
    // SÁBADO 28-11-2026
    { day: "Sábado", time: "09:40", cat: "FEMENINO", loc: "MANCHESTER", camL: "3", vis: "CHELSEA", camV: "1", voc: "CD NAPOLES", vee: "MARSELLA FC", item: fem[21] },
    { day: "Sábado", time: "11:20", cat: "PRIMERA", loc: "MARSELLA FC", camL: "2", vis: "CD NAPOLES", camV: "4", voc: "CHELSEA", vee: "MANCHESTER", item: pri[59] },
    { day: "Sábado", time: "13:00", cat: "FEMENINO", loc: "AC LATINOS", camL: "3", vis: "CD SPENCER", camV: "1", voc: "DEP SPENCER", vee: "VENTANAS SC", item: fem[22] },
    { day: "Sábado", time: "14:40", cat: "FEMENINO", loc: "DEP SPENCER", camL: "2", vis: "VENTANAS SC", camV: "4", voc: "CD SPENCER", vee: "AC LATINOS", item: fem[24] },
    { day: "Sábado", time: "16:20", cat: "PRIMERA", loc: "PALMEIRAS", camL: "3", vis: "AMAZONAS FC", camV: "1", voc: "CHELSEA", vee: "DINAMO", item: pri[58] },
    { day: "Sábado", time: "18:00", cat: "PRIMERA", loc: "DINAMO", camL: "4", vis: "CHELSEA", camV: "2", voc: "AMAZONAS FC", vee: "PALMEIRAS", item: pri[61] },

    // DOMINGO 29-11-2026
    { day: "Domingo", time: "09:40", cat: "PRIMERA", loc: "AC LATINOS", camL: "1", vis: "LAKERS", camV: "3", voc: "INTER", vee: "3 DE JULIO", item: pri[56] },
    { day: "Domingo", time: "11:20", cat: "PRIMERA", loc: "INTER", camL: "4", vis: "3 DE JULIO", camV: "2", voc: "LAKERS", vee: "AC LATINOS", item: pri[60] },
    { day: "Domingo", time: "13:00", cat: "FEMENINO", loc: "PORTOVIEJO FC", camL: "1", vis: "ALIANZA JUVENIL", camV: "3", voc: "SD ARGENTINA", vee: "LOS PRIMOS", item: fem[23] },
    { day: "Domingo", time: "14:40", cat: "PRIMERA", loc: "SD ARGENTINA", camL: "4", vis: "LOS PRIMOS", camV: "2", voc: "RIVER PLATE", vee: "ALMAGUER", item: pri[57] },
    { day: "Domingo", time: "16:20", cat: "PRIMERA", loc: "RIVER PLATE", camL: "1", vis: "ALMAGUER", camV: "3", voc: "PORTOVIEJO FC", vee: "ALIANZA JUVENIL", item: pri[62] }
  ];

  let allOk = true;
  console.log("\nComparando cada uno de los 11 partidos contra la hoja oficial:");
  expectedMatches.forEach((exp, idx) => {
    const f = exp.item.mapValue.fields;
    const actualDay = f.fechaRealAsignadaText?.stringValue;
    const actualTime = f.horaRealAsignada?.stringValue;
    const actualLoc = f.local?.stringValue?.trim();
    const actualVis = f.visitor?.stringValue?.trim();
    const actualCamL = f.camerinoLocal?.stringValue;
    const actualCamV = f.camerinoVisitor?.stringValue;
    const actualVoc = f.vocalAsignado?.stringValue?.trim();
    const actualVee = f.veedorAsignado?.stringValue?.trim();

    const okDay = actualDay === exp.day;
    const okTime = actualTime === exp.time;
    const okLoc = actualLoc === exp.loc;
    const okVis = actualVis === exp.vis;
    const okCamL = actualCamL === exp.camL;
    const okCamV = actualCamV === exp.camV;
    const okVoc = actualVoc === exp.voc;
    const okVee = actualVee === exp.vee;

    const matchOk = okDay && okTime && okLoc && okVis && okCamL && okCamV && okVoc && okVee;
    if (!matchOk) allOk = false;

    console.log(`[#${idx + 1}] ${matchOk ? '✅' : '❌'} ${exp.day} ${exp.time} | ${exp.cat} | ${actualLoc} (C${actualCamL}) vs ${actualVis} (C${actualCamV}) | Vocal: ${actualVoc} | Veedor: ${actualVee}`);
    if (!matchOk) {
      console.log(`    Esperado: ${exp.day} ${exp.time} | ${exp.loc} (C${exp.camL}) vs ${exp.vis} (C${exp.camV}) | Vocal: ${exp.voc} | Veedor: ${exp.vee}`);
    }
  });

  if (allOk) {
    console.log("\n🎉 ¡TODOS LOS 11 PARTIDOS COINCIDEN AL 100% CON LA HOJA OFICIAL! 🎉");
  } else {
    console.error("\n❌ ALGUNOS PARTIDOS NO COINCIDEN.");
    process.exit(1);
  }
}

verify().catch(console.error);
