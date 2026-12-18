const https = require('https');
const fs = require('fs');
const path = require('path');

const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const CAMP_ID = "p7eMp1ciqd67iQCiA4JV";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MAXIMA_ID = "Kjqtm2Ss23JKFicur3uw";
const CAMPEON_DOC_ID = "campeonCampeonesNuevaEra2026";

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

async function getDocOptional(docId) {
  const res = await request(
    `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`,
    { method: 'GET' }
  );
  if (res.status === 404) return null;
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

async function upsertCategoryDoc(docId, categoryName, values) {
  const nowIso = new Date().toISOString();
  const patchUrl = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`;
  const res = await request(patchUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, {
    fields: {
      championshipId: { stringValue: CAMP_ID },
      category: { stringValue: categoryName },
      createdAt: { timestampValue: nowIso },
      updatedAt: { timestampValue: nowIso },
      data: { arrayValue: { values } }
    }
  });
  if (res.status !== 200) {
    throw new Error(`UPSERT ${docId} failed: ${res.status} ${JSON.stringify(res.body || res.raw)}`);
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
  local, visitor, camerinoLocal, camerinoVisitor, vocal, veedor,
  hora, dia, date, jornada, category, fixId, matchId
}) {
  f.local = { stringValue: local };
  f.visitor = { stringValue: visitor };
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

function assertPair(f, fixId, idx, a, b) {
  const curA = normName(f.local?.stringValue);
  const curB = normName(f.visitor?.stringValue);
  const expA = normName(a);
  const expB = normName(b);
  const sameOrder = curA === expA && curB === expB;
  const swappedOrder = curA === expB && curB === expA;
  if (!sameOrder && !swappedOrder) {
    throw new Error(`Unexpected pair in ${fixId}[${idx}]: found "${curA} vs ${curB}", expected "${expA} vs ${expB}"`);
  }
}

async function run() {
  console.log("=== PROGRAMACIÓN OFICIAL 12VA FECHA (VIERNES 18, SÁBADO 19 Y DOMINGO 20-12-2026) ===");
  const ts = Date.now();
  const jsonDir = path.join(__dirname, '../json');
  if (!fs.existsSync(jsonDir)) fs.mkdirSync(jsonDir, { recursive: true });

  const [docPri, docFem, docMax, docCampExisting] = await Promise.all([
    getDoc(PRIMERA_ID),
    getDoc(FEMENINO_ID),
    getDoc(MAXIMA_ID),
    getDocOptional(CAMPEON_DOC_ID)
  ]);

  fs.writeFileSync(path.join(jsonDir, `backup_before_f12_${PRIMERA_ID}_${ts}.json`), JSON.stringify(docPri, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f12_${FEMENINO_ID}_${ts}.json`), JSON.stringify(docFem, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f12_${MAXIMA_ID}_${ts}.json`), JSON.stringify(docMax, null, 2));
  if (docCampExisting) {
    fs.writeFileSync(path.join(jsonDir, `backup_before_f12_${CAMPEON_DOC_ID}_${ts}.json`), JSON.stringify(docCampExisting, null, 2));
  }
  console.log("✅ Respaldos de seguridad creados en json/.");

  // =========================================================================
  // 1. FEMENINO (4 partidos en Fecha 12 + 1 descanso VENTANAS SC)
  // =========================================================================
  const femVals = docFem.fields.data.arrayValue.values;

  assertPair(femVals[30].mapValue.fields, FEMENINO_ID, 30, "PALMEIRAS", "CD SPENCER");
  assertPair(femVals[31].mapValue.fields, FEMENINO_ID, 31, "CHELSEA", "ALIANZA JUVENIL");
  assertPair(femVals[32].mapValue.fields, FEMENINO_ID, 32, "DESCANSA", "VENTANAS SC");
  assertPair(femVals[33].mapValue.fields, FEMENINO_ID, 33, "MANCHESTER", "DEP SPENCER");
  assertPair(femVals[34].mapValue.fields, FEMENINO_ID, 34, "AC LATINOS", "PORTOVIEJO FC");

  // Viernes 18-12-2026 18:20 | PALMEIRAS (C3) vs SPENCER/CD SPENCER (C1) | Vocal: MARSELLA FC | Veedor: INTER -> Idx 30
  applyScheduleKeepState(femVals[30].mapValue.fields, {
    local: femVals[30].mapValue.fields.local?.stringValue || "PALMEIRAS ",
    visitor: femVals[30].mapValue.fields.visitor?.stringValue || "CD SPENCER",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "MARSELLA FC",
    veedor: "INTER",
    hora: "18:20",
    dia: "Viernes",
    date: "2026-12-18",
    jornada: 12,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_30_PALMEIRAS_CDSPENCER`
  });

  // Sábado 19-12-2026 09:40 | AC LATINOS (C3) vs PORTOVIEJO FC (C1) | Vocal: SD ARGENTINA | Veedor: RIVER PLATE -> Idx 34
  applyScheduleKeepState(femVals[34].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "PORTOVIEJO FC",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "SD ARGENTINA",
    veedor: "RIVER PLATE",
    hora: "09:40",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_34_ACLATINOS_PORTOVIEJOFC`
  });

  // Domingo 08:00 | DEP SPENCER (C2) vs MANCHESTER (C4) | Vocal: ALIANZA JUVENIL | Veedor: CHELSEA -> Idx 33
  applyScheduleKeepState(femVals[33].mapValue.fields, {
    local: "DEP SPENCER",
    visitor: "MANCHESTER",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "ALIANZA JUVENIL",
    veedor: "CHELSEA",
    hora: "08:00",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_33_DEPSPENCER_MANCHESTER`
  });

  // Domingo 09:40 | CHELSEA (C3) vs ALIANZA JUVENIL (C1) | Vocal: DEP SPENCER | Veedor: MANCHESTER -> Idx 31
  applyScheduleKeepState(femVals[31].mapValue.fields, {
    local: "CHELSEA",
    visitor: "ALIANZA JUVENIL",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "DEP SPENCER",
    veedor: "MANCHESTER",
    hora: "09:40",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_31_CHELSEA_ALIANZAJUVENIL`
  });

  // Idx 32: DESCANSA vs VENTANAS SC (J12 descanso)
  femVals[32].mapValue.fields.jornada = { integerValue: "12" };
  femVals[32].mapValue.fields.isRest = { booleanValue: true };
  clearScheduleFields(femVals[32].mapValue.fields);

  // Limpiar cualquier programación > J12 en FEMENINO
  femVals.forEach((v) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 12 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      clearScheduleFields(f);
    }
  });

  await patchDoc(FEMENINO_ID, femVals);
  console.log("✅ FEMENINO Fecha 12 guardado correctamente (4 partidos + 1 descanso).");

  // =========================================================================
  // 2. MÁXIMA (4 partidos oficiales en Fecha 12; MAX[33] ALIANZA vs GALAXY sin programar)
  // =========================================================================
  const maxVals = docMax.fields.data.arrayValue.values;

  assertPair(maxVals[30].mapValue.fields, MAXIMA_ID, 30, "INDEPENDIENTE", "SOLO PANAS");
  assertPair(maxVals[31].mapValue.fields, MAXIMA_ID, 31, "MANCHESTER", "ESTUDIANTES");
  assertPair(maxVals[34].mapValue.fields, MAXIMA_ID, 34, "VENTANAS SC", "PORTOVIEJO FC");

  // Sábado 19-12-2026 14:40 | SPENCER (C2) vs FLUMINENSE (C4) | Vocal: 3 DE JULIO | Veedor: AMAZONAS FC -> Idx 32 (era DESCANSA vs FLUMINENSE)
  applyScheduleKeepState(maxVals[32].mapValue.fields, {
    local: "SPENCER",
    visitor: "FLUMINENSE",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "3 DE JULIO",
    veedor: "AMAZONAS FC",
    hora: "14:40",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_32_SPENCER_FLUMINENSE`
  });

  // Sábado 19-12-2026 18:00 | VENTANAS SC (C2) vs PORTOVIEJO FC (C4) | Vocal: CHELSEA | Veedor: PALMEIRAS -> Idx 34
  applyScheduleKeepState(maxVals[34].mapValue.fields, {
    local: "VENTANAS SC",
    visitor: "PORTOVIEJO FC",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "CHELSEA",
    veedor: "PALMEIRAS",
    hora: "18:00",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_34_VENTANASSC_PORTOVIEJOFC`
  });

  // Sábado 19-12-2026 19:40 | MANCHESTER (C1) vs ESTUDIANTES (C3) | Vocal: VENTANAS SC | Veedor: PORTOVIEJO FC -> Idx 31
  applyScheduleKeepState(maxVals[31].mapValue.fields, {
    local: "MANCHESTER",
    visitor: "ESTUDIANTES",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "VENTANAS SC",
    veedor: "PORTOVIEJO FC",
    hora: "19:40",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_31_MANCHESTER_ESTUDIANTES`
  });

  // Domingo 17:00 | INDEPENDIENTE (C3) vs SOLO PANAS (C1) | Vocal: AC LATINOS | Veedor: CD NAPOLES -> Idx 30
  applyScheduleKeepState(maxVals[30].mapValue.fields, {
    local: "INDEPENDIENTE",
    visitor: "SOLO PANAS",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "AC LATINOS",
    veedor: "CD NAPOLES",
    hora: "17:00",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_30_INDEPENDIENTE_SOLOPANAS`
  });

  // Idx 33: ALIANZA JUVENIL vs GALAXY no está programado en la 12va Fecha
  if (maxVals[33].mapValue.fields.isFinalized?.booleanValue !== true) {
    clearScheduleFields(maxVals[33].mapValue.fields);
  }

  // Limpiar cualquier programación > J12 en MÁXIMA
  maxVals.forEach((v) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 12 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      clearScheduleFields(f);
    }
  });

  await patchDoc(MAXIMA_ID, maxVals);
  console.log("✅ MÁXIMA Fecha 12 guardado correctamente (4 partidos).");

  // =========================================================================
  // 3. PRIMERA (7 partidos en Fecha 12)
  // =========================================================================
  const priVals = docPri.fields.data.arrayValue.values;

  assertPair(priVals[77].mapValue.fields, PRIMERA_ID, 77, "AC LATINOS", "CD NAPOLES");
  assertPair(priVals[78].mapValue.fields, PRIMERA_ID, 78, "AMAZONAS FC", "3 DE JULIO");
  assertPair(priVals[79].mapValue.fields, PRIMERA_ID, 79, "DINAMO", "LOS PRIMOS");
  assertPair(priVals[80].mapValue.fields, PRIMERA_ID, 80, "LAKERS", "ALMAGUER");
  assertPair(priVals[81].mapValue.fields, PRIMERA_ID, 81, "SD ARGENTINA", "RIVER PLATE");
  assertPair(priVals[82].mapValue.fields, PRIMERA_ID, 82, "PALMEIRAS", "CHELSEA");
  assertPair(priVals[83].mapValue.fields, PRIMERA_ID, 83, "MARSELLA FC", "INTER");

  // Viernes 18-12-2026 20:00 | MARSELLA FC (C2) vs INTER (C4) | Vocal: CD SPENCER | Veedor: PALMEIRAS -> Idx 83
  applyScheduleKeepState(priVals[83].mapValue.fields, {
    local: "MARSELLA FC",
    visitor: priVals[83].mapValue.fields.visitor?.stringValue || "INTER ",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "CD SPENCER",
    veedor: "PALMEIRAS",
    hora: "20:00",
    dia: "Viernes",
    date: "2026-12-18",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_83_MARSELLAFC_INTER`
  });

  // Sábado 19-12-2026 11:20 | SD ARGENTINA (C4) vs RIVER PLATE (C2) | Vocal: PORTOVIEJO FC | Veedor: AC LATINOS -> Idx 81
  applyScheduleKeepState(priVals[81].mapValue.fields, {
    local: "SD ARGENTINA",
    visitor: "RIVER PLATE",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "PORTOVIEJO FC",
    veedor: "AC LATINOS",
    hora: "11:20",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_81_SDARGENTINA_RIVERPLATE`
  });

  // Sábado 19-12-2026 13:00 | AMAZONAS FC (C1) vs 3 DE JULIO (C3) | Vocal: SPENCER | Veedor: FLUMINENSE -> Idx 78
  applyScheduleKeepState(priVals[78].mapValue.fields, {
    local: "AMAZONAS FC",
    visitor: priVals[78].mapValue.fields.visitor?.stringValue || "3 DE JULIO ",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "SPENCER",
    veedor: "FLUMINENSE",
    hora: "13:00",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_78_AMAZONASFC_3DEJULIO`
  });

  // Sábado 19-12-2026 16:20 | PALMEIRAS (C3) vs CHELSEA (C1) | Vocal: MANCHESTER | Veedor: ESTUDIANTES -> Idx 82
  applyScheduleKeepState(priVals[82].mapValue.fields, {
    local: "PALMEIRAS",
    visitor: "CHELSEA",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "MANCHESTER",
    veedor: "ESTUDIANTES",
    hora: "16:20",
    dia: "Sábado",
    date: "2026-12-19",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_82_PALMEIRAS_CHELSEA`
  });

  // Domingo 13:40 | LAKERS (C3) vs ALMAGUER (C1) | Vocal: LOS PRIMOS | Veedor: DINAMO -> Idx 80
  applyScheduleKeepState(priVals[80].mapValue.fields, {
    local: "LAKERS",
    visitor: "ALMAGUER",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "LOS PRIMOS",
    veedor: "DINAMO",
    hora: "13:40",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_80_LAKERS_ALMAGUER`
  });

  // Domingo 15:20 | DINAMO (C4) vs LOS PRIMOS (C2) | Vocal: ALMAGUER | Veedor: LAKERS -> Idx 79
  applyScheduleKeepState(priVals[79].mapValue.fields, {
    local: "DINAMO",
    visitor: "LOS PRIMOS",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "ALMAGUER",
    veedor: "LAKERS",
    hora: "15:20",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_79_DINAMO_LOSPRIMOS`
  });

  // Domingo 18:40 | AC LATINOS (C4) vs CD NAPOLES (C2) | Vocal: SOLO PANAS | Veedor: INDEPENDIENTE -> Idx 77
  applyScheduleKeepState(priVals[77].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "CD NAPOLES",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "SOLO PANAS",
    veedor: "INDEPENDIENTE",
    hora: "18:40",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_77_ACLATINOS_CDNAPOLES`
  });

  // Limpiar cualquier programación > J12 en PRIMERA
  priVals.forEach((v) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 12 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      clearScheduleFields(f);
    }
  });

  await patchDoc(PRIMERA_ID, priVals);
  console.log("✅ PRIMERA Fecha 12 guardado correctamente (7 partidos).");

  // =========================================================================
  // 4. CAMPEON CAMPEONES (Domingo 12:00 | SUB 50 C2 vs SUB 50 C4 | Vocal: FLUMINENSE)
  // =========================================================================
  const existingCampVals = docCampExisting?.fields?.data?.arrayValue?.values || [];
  const campFields = existingCampVals[0]?.mapValue?.fields ? { ...existingCampExisting.fields.data.arrayValue.values[0].mapValue.fields } : {};
  applyScheduleKeepState(campFields, {
    local: "SUB 50",
    visitor: "SUB 50",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "FLUMINENSE",
    veedor: "",
    hora: "12:00",
    dia: "Domingo",
    date: "2026-12-20",
    jornada: 12,
    category: "CAMPEON CAMPEONES",
    fixId: CAMPEON_DOC_ID,
    matchId: `${CAMPEON_DOC_ID}_0_SUB50_SUB50`
  });

  await upsertCategoryDoc(CAMPEON_DOC_ID, "CAMPEON CAMPEONES", [{ mapValue: { fields: campFields } }]);
  console.log("✅ CAMPEON CAMPEONES Fecha 12 guardado correctamente (SUB 50 vs SUB 50, Domingo 12:00).");

  console.log("\n🎉 ¡12VA FECHA PROGRAMADA AL 100%! 🎉");
}

run().catch(err => {
  console.error("❌ ERROR:", err);
  process.exit(1);
});
