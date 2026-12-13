const https = require('https');
const fs = require('fs');
const path = require('path');

const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const CAMP_ID = "p7eMp1ciqd67iQCiA4JV";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MASTER_DOC_ID = "masterNuevaEra2026";

function request(url, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

async function getDoc(docId) {
  const res = await request(
    `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`,
    { method: 'GET' }
  );
  if (res.status !== 200) throw new Error(`GET ${docId} failed: ${res.status}`);
  return res.body;
}

async function patchDoc(docId, values) {
  const patchUrl = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&key=${API_KEY}`;
  const res = await request(patchUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, {
    fields: {
      data: { arrayValue: { values } },
      updatedAt: { timestampValue: new Date().toISOString() }
    }
  });
  if (res.status !== 200) {
    throw new Error(`PATCH ${docId} failed: ${res.status} ${JSON.stringify(res.body || res.raw)}`);
  }
  return res.body;
}

function normName(s) {
  return String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function clearScheduleFields(f) {
  f.horaRealAsignada = { stringValue: "" };
  f.hora = { stringValue: "" };
  f.time = { stringValue: "" };
  f.fechaRealAsignadaText = { stringValue: "" };
  f.dia = { stringValue: "" };
  f.date = { stringValue: "" };
  f.vocalAsignado = { stringValue: "" };
  f.vocal = { stringValue: "" };
  f.veedorAsignado = { stringValue: "" };
  f.veedor = { stringValue: "" };
  f.camerinoLocal = { stringValue: "" };
  f.camerinoVisitor = { stringValue: "" };
}

function applyScheduleKeepState(f, {
  expectedLocal, expectedVisitor, camerinoLocal, camerinoVisitor, vocal, veedor,
  hora, dia, date, jornada, category, fixId, matchId
}) {
  const curLocal = f.local?.stringValue || '';
  const curVisitor = f.visitor?.stringValue || '';

  if (curLocal && normName(curLocal) !== normName(expectedLocal)) {
    throw new Error(`Mismatch local in ${fixId}: expected "${expectedLocal}", found "${curLocal}"`);
  }
  if (curVisitor && normName(curVisitor) !== normName(expectedVisitor)) {
    throw new Error(`Mismatch visitor in ${fixId}: expected "${expectedVisitor}", found "${curVisitor}"`);
  }

  // Preservar espacios canonicos del fixture existente (ej. "INTER ", "3 DE JULIO ", "PALMEIRAS ")
  f.local = { stringValue: curLocal || expectedLocal };
  f.visitor = { stringValue: curVisitor || expectedVisitor };
  f.camerinoLocal = { stringValue: String(camerinoLocal) };
  f.camerinoVisitor = { stringValue: String(camerinoVisitor) };
  f.vocalAsignado = { stringValue: vocal };
  f.vocal = { stringValue: vocal };
  f.veedorAsignado = { stringValue: veedor };
  f.veedor = { stringValue: veedor };
  f.horaRealAsignada = { stringValue: hora };
  f.hora = { stringValue: hora };
  f.time = { stringValue: hora };
  f.fechaRealAsignadaText = { stringValue: dia };
  f.dia = { stringValue: dia };
  f.date = { stringValue: date };
  f.jornada = { integerValue: String(jornada) };
  f.fecha = { stringValue: `Etapa ${jornada}` };
  f.tag = { stringValue: `1ra Vuelta (Fecha ${jornada})` };
  f.etiqueta = { stringValue: `1ra Vuelta (Fecha ${jornada})` };
  f.cancha = { stringValue: "Liga Barrial Argelia Alta" };
  f.mesa = { stringValue: "Mesa 1" };
  f.isRest = { booleanValue: false };
  f._cat = { stringValue: category };
  f._fixId = { stringValue: fixId };

  const existingMatchId = f.matchId?.stringValue;
  if (!existingMatchId && matchId) {
    f.matchId = { stringValue: matchId };
  }

  if (f.isFinalized?.booleanValue !== true) {
    f.isFinalized = { booleanValue: false };
    if (!f.golesLocal) f.golesLocal = { nullValue: null };
    if (!f.golesVisitor) f.golesVisitor = { nullValue: null };
  }
}

async function run() {
  console.log("=== PROGRAMACIÓN OFICIAL 11VA FECHA (SÁBADO 12-12-2026 Y DOMINGO 13-12-2026) ===");
  const ts = Date.now();
  const jsonDir = path.join(__dirname, '../json');
  if (!fs.existsSync(jsonDir)) fs.mkdirSync(jsonDir, { recursive: true });

  const [docPri, docFem, docMas] = await Promise.all([
    getDoc(PRIMERA_ID),
    getDoc(FEMENINO_ID),
    getDoc(MASTER_DOC_ID)
  ]);

  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${PRIMERA_ID}_${ts}.json`), JSON.stringify(docPri, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${FEMENINO_ID}_${ts}.json`), JSON.stringify(docFem, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${MASTER_DOC_ID}_${ts}.json`), JSON.stringify(docMas, null, 2));
  console.log("✅ Respaldos de seguridad creados en json/.");

  // =========================================================================
  // 1. FEMENINO (4 partidos en Fecha 11 + 1 descanso CD SPENCER)
  // =========================================================================
  const femVals = docFem.fields.data.arrayValue.values;

  // Sábado 12-12-2026 09:40 | MANCHESTER (C3) vs ALIANZA JUVENIL (C1) | Vocal: PALMEIRAS | Veedor: ALMAGUER -> Idx 27
  applyScheduleKeepState(femVals[27].mapValue.fields, {
    expectedLocal: "MANCHESTER",
    expectedVisitor: "ALIANZA JUVENIL",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "PALMEIRAS",
    veedor: "ALMAGUER",
    hora: "09:40",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_27_MANCHESTER_ALIANZAJUVENIL`
  });

  // Sábado 12-12-2026 14:40 | PALMEIRAS (C2) vs CHELSEA (C4) | Vocal: RIVER PLATE | Veedor: MARSELLA FC -> Idx 25
  applyScheduleKeepState(femVals[25].mapValue.fields, {
    expectedLocal: "PALMEIRAS",
    expectedVisitor: "CHELSEA",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "RIVER PLATE",
    veedor: "MARSELLA FC",
    hora: "14:40",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_25_PALMEIRAS_CHELSEA`
  });

  // Domingo 13-12-2026 09:40 | AC LATINOS (C2) vs VENTANAS SC (C4) | Vocal: LAKERS | Veedor: 3 DE JULIO -> Idx 28
  applyScheduleKeepState(femVals[28].mapValue.fields, {
    expectedLocal: "AC LATINOS",
    expectedVisitor: "VENTANAS SC",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "LAKERS",
    veedor: "3 DE JULIO",
    hora: "09:40",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_28_ACLATINOS_VENTANASSC`
  });

  // Domingo 13-12-2026 13:00 | PORTOVIEJO FC (C2) vs DEP SPENCER (C4) | Vocal: DINAMO | Veedor: SD ARGENTINA -> Idx 29
  applyScheduleKeepState(femVals[29].mapValue.fields, {
    expectedLocal: "PORTOVIEJO FC",
    expectedVisitor: "DEP SPENCER",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "DINAMO",
    veedor: "SD ARGENTINA",
    hora: "13:00",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_29_PORTOVIEJOFC_DEPSPENCER`
  });

  // Idx 26: DESCANSA vs CD SPENCER (J11 descanso)
  femVals[26].mapValue.fields.jornada = { integerValue: "11" };
  femVals[26].mapValue.fields.isRest = { booleanValue: true };
  clearScheduleFields(femVals[26].mapValue.fields);

  await patchDoc(FEMENINO_ID, femVals);
  console.log("✅ FEMENINO Fecha 11 guardado correctamente (4 partidos + 1 descanso).");

  // =========================================================================
  // 2. PRIMERA (7 partidos en Fecha 11, preservando PRI[76] ya finalizado 16:0)
  // =========================================================================
  const priVals = docPri.fields.data.arrayValue.values;

  // Sábado 12-12-2026 11:20 | LOS PRIMOS (C4) vs CD NAPOLES (C2) | Vocal: MANCHESTER | Veedor: ALIANZA JUVENIL -> Idx 71
  applyScheduleKeepState(priVals[71].mapValue.fields, {
    expectedLocal: "LOS PRIMOS",
    expectedVisitor: "CD NAPOLES",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "MANCHESTER",
    veedor: "ALIANZA JUVENIL",
    hora: "11:20",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_71_LOSPRIMOS_CDNAPOLES`
  });

  // Sábado 12-12-2026 13:00 | PALMEIRAS (C3) vs ALMAGUER (C1) | Vocal: LOS PRIMOS | Veedor: CD NAPOLES -> Idx 74
  applyScheduleKeepState(priVals[74].mapValue.fields, {
    expectedLocal: "PALMEIRAS",
    expectedVisitor: "ALMAGUER",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "LOS PRIMOS",
    veedor: "CD NAPOLES",
    hora: "13:00",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_74_PALMEIRAS_ALMAGUER`
  });

  // Sábado 12-12-2026 16:20 | MARSELLA FC (C1) vs RIVER PLATE (C3) | Vocal: PALMEIRAS | Veedor: CHELSEA -> Idx 75
  applyScheduleKeepState(priVals[75].mapValue.fields, {
    expectedLocal: "MARSELLA FC",
    expectedVisitor: "RIVER PLATE",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "PALMEIRAS",
    veedor: "CHELSEA",
    hora: "16:20",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_75_MARSELLAFC_RIVERPLATE`
  });

  // Sábado 12-12-2026 19:40 | INTER (C1) vs CHELSEA (C3) | Vocal: VIEJA GUARDIA | Veedor: THE BABYS -> Idx 76 (FINALIZADO 16:0)
  applyScheduleKeepState(priVals[76].mapValue.fields, {
    expectedLocal: "INTER",
    expectedVisitor: "CHELSEA",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "VIEJA GUARDIA",
    veedor: "THE BABYS",
    hora: "19:40",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_76_INTER_CHELSEA`
  });

  // Domingo 13-12-2026 08:00 | LAKERS (C1) vs 3 DE JULIO (C3) | Vocal: AC LATINOS | Veedor: VENTANAS SC -> Idx 72
  applyScheduleKeepState(priVals[72].mapValue.fields, {
    expectedLocal: "LAKERS",
    expectedVisitor: "3 DE JULIO",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "AC LATINOS",
    veedor: "VENTANAS SC",
    hora: "08:00",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_72_LAKERS_3DEJULIO`
  });

  // Domingo 13-12-2026 11:20 | SD ARGENTINA (C1) vs DINAMO (C3) | Vocal: DEP SPENCER | Veedor: PORTOVIEJO FC -> Idx 73
  applyScheduleKeepState(priVals[73].mapValue.fields, {
    expectedLocal: "SD ARGENTINA",
    expectedVisitor: "DINAMO",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "DEP SPENCER",
    veedor: "PORTOVIEJO FC",
    hora: "11:20",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_73_SDARGENTINA_DINAMO`
  });

  // Domingo 13-12-2026 16:20 | AC LATINOS (C2) vs AMAZONAS FC (C4) | Vocal: DNP FC | Veedor: PALMEIRAS -> Idx 70
  applyScheduleKeepState(priVals[70].mapValue.fields, {
    expectedLocal: "AC LATINOS",
    expectedVisitor: "AMAZONAS FC",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "DNP FC",
    veedor: "PALMEIRAS",
    hora: "16:20",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_70_ACLATINOS_AMAZONASFC`
  });

  await patchDoc(PRIMERA_ID, priVals);
  console.log("✅ PRIMERA Fecha 11 guardado correctamente (7 partidos, preservando INTER vs CHELSEA 16:0).");

  // =========================================================================
  // 3. MASTER (2 partidos en Fecha 11, preservando MAS[3] 1:8 y facturación MAS[3]/[4])
  // =========================================================================
  const masVals = docMas.fields.data.arrayValue.values;

  // Sábado 12-12-2026 18:00 | VIEJA GUARDIA (C4) vs THE BABYS (C2) | Vocal: INTER | Veedor: CHELSEA -> Idx 3
  applyScheduleKeepState(masVals[3].mapValue.fields, {
    expectedLocal: "VIEJA GUARDIA",
    expectedVisitor: "THE BABYS",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "INTER",
    veedor: "CHELSEA",
    hora: "18:00",
    dia: "Sábado",
    date: "2026-12-12",
    jornada: 11,
    category: "MASTER",
    fixId: MASTER_DOC_ID,
    matchId: `${MASTER_DOC_ID}_3_VIEJAGUARDIA_THEBABYS`
  });

  // Domingo 13-12-2026 14:40 | PALMEIRAS (C1) vs DNP FC (C3) | Vocal: AMAZONAS FC | Veedor: AC LATINOS -> Idx 4
  applyScheduleKeepState(masVals[4].mapValue.fields, {
    expectedLocal: "PALMEIRAS",
    expectedVisitor: "DNP FC",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "AMAZONAS FC",
    veedor: "AC LATINOS",
    hora: "14:40",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "MASTER",
    fixId: MASTER_DOC_ID,
    matchId: `${MASTER_DOC_ID}_4_PALMEIRAS_DNPFC`
  });

  await patchDoc(MASTER_DOC_ID, masVals);
  console.log("✅ MASTER Fecha 11 guardado correctamente (2 partidos, preservando acta 1:8 y facturaciones).");

  console.log("\n🎉 ¡11VA FECHA PROGRAMADA AL 100%! 🎉");
}

run().catch(err => {
  console.error("❌ ERROR:", err);
  process.exit(1);
});
