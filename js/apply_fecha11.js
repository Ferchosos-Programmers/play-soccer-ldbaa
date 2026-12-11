const https = require('https');
const fs = require('fs');
const path = require('path');

const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const CAMP_ID = "p7eMp1ciqd67iQCiA4JV";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MAXIMA_ID = "Kjqtm2Ss23JKFicur3uw";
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
  const url = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`;
  const res = await request(url, { method: 'GET' });
  if (res.status !== 200) throw new Error(`Failed to get doc ${docId}, status: ${res.status}`);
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
    throw new Error(`Failed to patch doc ${docId}, status: ${res.status}, body: ${JSON.stringify(res.body || res.raw)}`);
  }
  return res.body;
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
  if (matchId) f.matchId = { stringValue: matchId };

  if (f.isFinalized?.booleanValue !== true) {
    f.isFinalized = { booleanValue: false };
    if (!f.golesLocal) f.golesLocal = { nullValue: null };
    if (!f.golesVisitor) f.golesVisitor = { nullValue: null };
  }
}

async function execute() {
  console.log("=== PROGRAMACIÓN OFICIAL 11VA FECHA (NUEVA ERA) ===");
  const timestamp = Date.now();
  const jsonDir = path.join(__dirname, '../json');
  if (!fs.existsSync(jsonDir)) fs.mkdirSync(jsonDir, { recursive: true });

  console.log("\n1. Descargando y respaldando fixtures actuales...");
  const [docPrimera, docFemenino, docMaxima, docMaster] = await Promise.all([
    getDoc(PRIMERA_ID),
    getDoc(FEMENINO_ID),
    getDoc(MAXIMA_ID),
    getDoc(MASTER_DOC_ID)
  ]);

  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${PRIMERA_ID}_${timestamp}.json`), JSON.stringify(docPrimera, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${FEMENINO_ID}_${timestamp}.json`), JSON.stringify(docFemenino, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${MAXIMA_ID}_${timestamp}.json`), JSON.stringify(docMaxima, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f11_${MASTER_DOC_ID}_${timestamp}.json`), JSON.stringify(docMaster, null, 2));
  console.log("✅ Respaldos creados en json/.");

  // =========================================================================
  // 2. FEMENINO: 4 partidos de Fecha 11 + 1 Descanso (idx 26)
  // =========================================================================
  console.log("\n2. Programando FEMENINO 11VA FECHA (4 partidos + 1 descanso)...");
  const femValues = docFemenino.fields.data.arrayValue.values;

  // Idx 27: Sábado 12-12-2026 09:40 | MANCHESTER (C3) vs ALIANZA JUVENIL (C1) | Vocal: PALMEIRAS | Veedor: ALMAGUER
  applyScheduleKeepState(femValues[27].mapValue.fields, {
    local: "MANCHESTER",
    visitor: "ALIANZA JUVENIL",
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
    matchId: femValues[27].mapValue.fields.matchId?.stringValue || `${FEMENINO_ID}_27`
  });

  // Idx 25: Sábado 12-12-2026 14:40 | PALMEIRAS (C2) vs CHELSEA (C4) | Vocal: RIVER PLATE | Veedor: MARSELLA FC
  applyScheduleKeepState(femValues[25].mapValue.fields, {
    local: "PALMEIRAS ",
    visitor: "CHELSEA",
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
    matchId: femValues[25].mapValue.fields.matchId?.stringValue || `${FEMENINO_ID}_25`
  });

  // Idx 28: Domingo 13-12-2026 09:40 | AC LATINOS (C2) vs VENTANAS SC (C4) | Vocal: LAKERS | Veedor: 3 DE JULIO
  applyScheduleKeepState(femValues[28].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "VENTANAS SC",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "LAKERS",
    veedor: "3 DE JULIO ",
    hora: "09:40",
    dia: "Domingo",
    date: "2026-12-13",
    jornada: 11,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: femValues[28].mapValue.fields.matchId?.stringValue || `${FEMENINO_ID}_28`
  });

  // Idx 29: Domingo 13-12-2026 13:00 | PORTOVIEJO FC (C2) vs DEP SPENCER (C4) | Vocal: DINAMO | Veedor: SD ARGENTINA
  applyScheduleKeepState(femValues[29].mapValue.fields, {
    local: "PORTOVIEJO FC",
    visitor: "DEP SPENCER",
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
    matchId: femValues[29].mapValue.fields.matchId?.stringValue || `${FEMENINO_ID}_29`
  });

  // Idx 26: DESCANSA vs CD SPENCER
  femValues[26].mapValue.fields.jornada = { integerValue: "11" };
  femValues[26].mapValue.fields.isRest = { booleanValue: true };
  clearScheduleFields(femValues[26].mapValue.fields);

  // Limpiar cualquier programación huérfana > J11 en FEMENINO
  femValues.forEach((v, idx) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 11 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      console.log(`  -> Limpiando programación > J11 en FEM ${idx}`);
      clearScheduleFields(f);
    }
  });

  await patchDoc(FEMENINO_ID, femValues);
  console.log("✅ FEMENINO Fecha 11 guardado correctamente.");

  // =========================================================================
  // 3. PRIMERA: 7 partidos de Fecha 11 (indices 70..76)
  // =========================================================================
  console.log("\n3. Programando PRIMERA 11VA FECHA (7 partidos)...");
  const priValues = docPrimera.fields.data.arrayValue.values;

  // Idx 71: Sábado 12-12-2026 11:20 | LOS PRIMOS (C4) vs CD NAPOLES (C2) | Vocal: MANCHESTER | Veedor: ALIANZA JUVENIL
  applyScheduleKeepState(priValues[71].mapValue.fields, {
    local: "LOS PRIMOS",
    visitor: "CD NAPOLES",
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

  // Idx 74: Sábado 12-12-2026 13:00 | PALMEIRAS (C3) vs ALMAGUER (C1) | Vocal: LOS PRIMOS | Veedor: CD NAPOLES
  applyScheduleKeepState(priValues[74].mapValue.fields, {
    local: "PALMEIRAS",
    visitor: "ALMAGUER",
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

  // Idx 75: Sábado 12-12-2026 16:20 | MARSELLA FC (C1) vs RIVER PLATE (C3) | Vocal: PALMEIRAS | Veedor: CHELSEA
  applyScheduleKeepState(priValues[75].mapValue.fields, {
    local: "MARSELLA FC",
    visitor: "RIVER PLATE",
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

  // Idx 76: Sábado 12-12-2026 19:40 | INTER (C1) vs CHELSEA (C3) | Vocal: VIEJA GUARDIA | Veedor: THE BABYS
  applyScheduleKeepState(priValues[76].mapValue.fields, {
    local: "INTER ",
    visitor: "CHELSEA",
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

  // Idx 72: Domingo 13-12-2026 08:00 | LAKERS (C1) vs 3 DE JULIO (C3) | Vocal: AC LATINOS | Veedor: VENTANAS SC
  applyScheduleKeepState(priValues[72].mapValue.fields, {
    local: "LAKERS",
    visitor: "3 DE JULIO ",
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

  // Idx 73: Domingo 13-12-2026 11:20 | SD ARGENTINA (C1) vs DINAMO (C3) | Vocal: DEP SPENCER | Veedor: PORTOVIEJO FC
  applyScheduleKeepState(priValues[73].mapValue.fields, {
    local: "SD ARGENTINA",
    visitor: "DINAMO",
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

  // Idx 70: Domingo 13-12-2026 16:20 | AC LATINOS (C2) vs AMAZONAS FC (C4) | Vocal: DNP FC | Veedor: PALMEIRAS
  applyScheduleKeepState(priValues[70].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "AMAZONAS FC",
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

  // Limpiar cualquier programación > J11 en PRIMERA
  priValues.forEach((v, idx) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 11 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      console.log(`  -> Limpiando programación > J11 en PRI ${idx}`);
      clearScheduleFields(f);
    }
  });

  await patchDoc(PRIMERA_ID, priValues);
  console.log("✅ PRIMERA Fecha 11 guardado correctamente.");

  // =========================================================================
  // 4. MASTER: Preservar J10 (indices 0..2) y agregar los 2 partidos de Fecha 11 (indices 3..4)
  // =========================================================================
  console.log("\n4. Programando MASTER 11VA FECHA (2 partidos, preservando J10)...");
  const masterValues = [...(docMaster.fields.data.arrayValue.values || [])];

  const masterF11Specs = [
    {
      idx: 3,
      local: "VIEJA GUARDIA",
      visitor: "THE BABYS",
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
    },
    {
      idx: 4,
      local: "PALMEIRAS",
      visitor: "DNP FC",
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
    }
  ];

  masterF11Specs.forEach(spec => {
    const existingFields = masterValues[spec.idx]?.mapValue?.fields
      ? { ...masterValues[spec.idx].mapValue.fields }
      : {};
    applyScheduleKeepState(existingFields, spec);
    masterValues[spec.idx] = { mapValue: { fields: existingFields } };
  });

  await patchDoc(MASTER_DOC_ID, masterValues);
  console.log("✅ MASTER Fecha 11 guardado correctamente.");

  console.log("\n🎉 ¡11VA FECHA PROGRAMADA AL 100% EN FIRESTORE! 🎉");
}

execute().catch(err => {
  console.error("❌ ERROR DURANTE LA EJECUCIÓN:", err);
  process.exit(1);
});
