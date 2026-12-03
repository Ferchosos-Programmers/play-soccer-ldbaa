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
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function getDoc(docId) {
  const url = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`;
  const res = await request(url, { method: 'GET' });
  if (res.status !== 200) {
    throw new Error(`Failed to get doc ${docId}, status: ${res.status}`);
  }
  return res.body;
}

async function getDocOptional(docId) {
  const url = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`;
  const res = await request(url, { method: 'GET' });
  if (res.status === 404) return null;
  if (res.status !== 200) {
    throw new Error(`Failed to get doc ${docId}, status: ${res.status}`);
  }
  return res.body;
}

async function patchDoc(docId, values) {
  const patchUrl = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&key=${API_KEY}`;
  const patchBody = {
    fields: {
      data: {
        arrayValue: {
          values: values
        }
      },
      updatedAt: {
        timestampValue: new Date().toISOString()
      }
    }
  };

  const res = await request(patchUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, patchBody);

  if (res.status !== 200) {
    throw new Error(`Failed to patch doc ${docId}, status: ${res.status}, body: ${JSON.stringify(res.body || res.raw)}`);
  }
  return res.body;
}

async function upsertMasterDoc(docId, values) {
  const nowIso = new Date().toISOString();
  const patchUrl = `https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`;
  const body = {
    fields: {
      championshipId: { stringValue: CAMP_ID },
      category: { stringValue: "MASTER" },
      createdAt: { timestampValue: nowIso },
      updatedAt: { timestampValue: nowIso },
      data: {
        arrayValue: {
          values: values
        }
      }
    }
  };
  const res = await request(patchUrl, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  }, body);
  if (res.status !== 200) {
    throw new Error(`Failed to upsert MASTER doc ${docId}, status: ${res.status}, body: ${JSON.stringify(res.body || res.raw)}`);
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

function configureMatch(f, {
  local,
  visitor,
  camerinoLocal,
  camerinoVisitor,
  vocal,
  veedor,
  hora,
  dia,
  date,
  jornada,
  category,
  fixId,
  matchId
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
  if (matchId) {
    f.matchId = { stringValue: matchId };
  }
  if (!f.isFinalized || f.isFinalized.booleanValue !== true) {
    f.isFinalized = { booleanValue: false };
    f.golesLocal = { nullValue: null };
    f.golesVisitor = { nullValue: null };
  }
}

async function execute() {
  console.log("=== INICIANDO REPARACIÓN DE JORNADAS + PROGRAMACIÓN FECHA 9 Y FECHA 10 ===");
  const timestamp = Date.now();
  const jsonDir = path.join(__dirname, '../json');
  if (!fs.existsSync(jsonDir)) fs.mkdirSync(jsonDir, { recursive: true });

  // 1. Descargar y respaldar fixtures actuales
  console.log("\n1. Descargando y respaldando fixtures actuales...");
  const [docPrimera, docFemenino, docMaxima, docMasterExisting] = await Promise.all([
    getDoc(PRIMERA_ID),
    getDoc(FEMENINO_ID),
    getDoc(MAXIMA_ID),
    getDocOptional(MASTER_DOC_ID)
  ]);

  fs.writeFileSync(path.join(jsonDir, `backup_before_f9_f10_${PRIMERA_ID}_${timestamp}.json`), JSON.stringify(docPrimera, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f9_f10_${FEMENINO_ID}_${timestamp}.json`), JSON.stringify(docFemenino, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_f9_f10_${MAXIMA_ID}_${timestamp}.json`), JSON.stringify(docMaxima, null, 2));
  if (docMasterExisting) {
    fs.writeFileSync(path.join(jsonDir, `backup_before_f9_f10_${MASTER_DOC_ID}_${timestamp}.json`), JSON.stringify(docMasterExisting, null, 2));
  }
  console.log("✅ Respaldos de seguridad creados en json/.");

  // =========================================================================
  // 2. FEMENINO: Restaurar Fecha 9 a J9 preservando las 4 actas finalizadas
  // =========================================================================
  console.log("\n2. Restaurando FEMENINO Fecha 9 a Jornada 9 (preservando actas y goles)...");
  const femValues = docFemenino.fields.data.arrayValue.values;

  // Idx 20: Descanso
  femValues[20].mapValue.fields.jornada = { integerValue: "9" };
  femValues[20].mapValue.fields.isRest = { booleanValue: true };
  clearScheduleFields(femValues[20].mapValue.fields);

  // Idx 21..24: Restaurar jornada = 9 manteniendo intactos sus resultados, jugadores y reportes
  [21, 22, 23, 24].forEach(idx => {
    const f = femValues[idx].mapValue.fields;
    f.jornada = { integerValue: "9" };
    console.log(`  -> [FEM ${idx}] Restaurado a J9: ${f.local?.stringValue} vs ${f.visitor?.stringValue} (fin=${f.isFinalized?.booleanValue}, ${f.golesLocal?.integerValue ?? '-'}:${f.golesVisitor?.integerValue ?? '-'})`);
  });

  // Limpiar cualquier programación huérfana > J10 en FEMENINO
  femValues.forEach((v, idx) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 10 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      console.log(`  -> Limpiando programación > J10 en FEM ${idx}`);
      clearScheduleFields(f);
    }
  });

  await patchDoc(FEMENINO_ID, femValues);
  console.log("✅ FEMENINO guardado correctamente.");

  // =========================================================================
  // 3. MÁXIMA: Restaurar J5/J7/J8 perdidas + Programar Fecha 10 (5 partidos)
  // =========================================================================
  console.log("\n3. Reparando MÁXIMA (J5, J7, J8) y programando 10MA FECHA...");
  const maxValues = docMaxima.fields.data.arrayValue.values;

  // Restaurar partidos desplazados por gestion-fixture.html
  maxValues[4].mapValue.fields.jornada = { integerValue: "5" };
  console.log(`  -> [MAX 4] Restaurado a J5: ${maxValues[4].mapValue.fields.local?.stringValue} vs ${maxValues[4].mapValue.fields.visitor?.stringValue}`);

  maxValues[8].mapValue.fields.jornada = { integerValue: "7" };
  console.log(`  -> [MAX 8] Restaurado a J7: ${maxValues[8].mapValue.fields.local?.stringValue} vs ${maxValues[8].mapValue.fields.visitor?.stringValue}`);

  [20, 21, 22, 23, 24].forEach(idx => {
    const f = maxValues[idx].mapValue.fields;
    f.jornada = { integerValue: "8" };
    console.log(`  -> [MAX ${idx}] Restaurado a J8: ${f.local?.stringValue} vs ${f.visitor?.stringValue} (fin=${f.isFinalized?.booleanValue}, ${f.golesLocal?.integerValue ?? '-'}:${f.golesVisitor?.integerValue ?? '-'})`);
  });

  // Programar los 5 partidos oficiales de MÁXIMA en FECHA 10:
  // Viernes 04-12-2026 20:00 | VENTANAS SC (C2) vs FLUMINENSE (C4) | Vocal: LAKERS | Veedor: AMAZONAS FC -> Idx 28
  configureMatch(maxValues[28].mapValue.fields, {
    local: "VENTANAS SC",
    visitor: "FLUMINENSE",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "LAKERS",
    veedor: "AMAZONAS FC",
    hora: "20:00",
    dia: "Viernes",
    date: "2026-12-04",
    jornada: 10,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_28_VENTANASSC_FLUMINENSE`
  });

  // Sábado 05-12-2026 09:40 | ALIANZA JUVENIL (C3) vs ESTUDIANTES (C1) | Vocal: INDEPENDIENTE | Veedor: MANCHESTER -> Idx 27
  configureMatch(maxValues[27].mapValue.fields, {
    local: "ALIANZA JUVENIL",
    visitor: "ESTUDIANTES",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "INDEPENDIENTE",
    veedor: "MANCHESTER",
    hora: "09:40",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_27_ALIANZAJUVENIL_ESTUDIANTES`
  });

  // Sábado 05-12-2026 11:20 | INDEPENDIENTE (C4) vs MANCHESTER (C2) | Vocal: ESTUDIANTES | Veedor: ALIANZA JUVENIL -> Idx 25
  configureMatch(maxValues[25].mapValue.fields, {
    local: "INDEPENDIENTE",
    visitor: "MANCHESTER",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "ESTUDIANTES",
    veedor: "ALIANZA JUVENIL",
    hora: "11:20",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_25_INDEPENDIENTE_MANCHESTER`
  });

  // Sábado 05-12-2026 13:00 | PORTOVIEJO FC (C1) vs GALAXY (C3) | Vocal: CHELSEA | Veedor: RIVER PLATE -> Idx 29
  configureMatch(maxValues[29].mapValue.fields, {
    local: "PORTOVIEJO FC",
    visitor: "GALAXY",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "CHELSEA",
    veedor: "RIVER PLATE",
    hora: "13:00",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_29_PORTOVIEJOFC_GALAXY`
  });

  // Domingo 06-12-2026 08:00 | SOLO PANAS (C2) vs SPENCER (C4) | Vocal: ALMAGUER | Veedor: INTER -> Idx 26
  configureMatch(maxValues[26].mapValue.fields, {
    local: "SOLO PANAS",
    visitor: "SPENCER",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "ALMAGUER",
    veedor: "INTER ",
    hora: "08:00",
    dia: "Domingo",
    date: "2026-12-06",
    jornada: 10,
    category: "MÁXIMA",
    fixId: MAXIMA_ID,
    matchId: `${MAXIMA_ID}_26_SOLOPANAS_SPENCER`
  });

  // Limpiar cualquier programación > J10 en MÁXIMA
  maxValues.forEach((v, idx) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 10 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      console.log(`  -> Limpiando programación > J10 en MAX ${idx}`);
      clearScheduleFields(f);
    }
  });

  await patchDoc(MAXIMA_ID, maxValues);
  console.log("✅ MÁXIMA guardado correctamente.");

  // =========================================================================
  // 4. PRIMERA: Completar Fecha 9 (no finalizados) + Programar Fecha 10 (7 partidos)
  // =========================================================================
  console.log("\n4. Programando PRIMERA Fecha 9 (sin tocar actas finalizadas) y Fecha 10...");
  const priValues = docPrimera.fields.data.arrayValue.values;

  // --- FECHA 9 PRIMERA ---
  // Idx 58: PALMEIRAS vs AMAZONAS FC (ya finalizada 4-1 -> NO tocar datos de vocalía, solo asegurar J9)
  priValues[58].mapValue.fields.jornada = { integerValue: "9" };
  console.log(`  -> [PRI 58] Preservado (finalizado ${priValues[58].mapValue.fields.golesLocal?.integerValue}:${priValues[58].mapValue.fields.golesVisitor?.integerValue}): PALMEIRAS vs AMAZONAS FC`);

  // Idx 61: CHELSEA vs DINAMO (ya finalizada 1-4 -> mantener tal como se registró en acta)
  priValues[61].mapValue.fields.jornada = { integerValue: "9" };
  console.log(`  -> [PRI 61] Preservado (finalizado ${priValues[61].mapValue.fields.golesLocal?.integerValue}:${priValues[61].mapValue.fields.golesVisitor?.integerValue}): CHELSEA vs DINAMO`);

  // Los 5 encuentros pendientes de Fecha 9:
  configureMatch(priValues[59].mapValue.fields, {
    local: "MARSELLA FC",
    visitor: "CD NAPOLES",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "CHELSEA",
    veedor: "MANCHESTER",
    hora: "11:20",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_59_MARSELLAFC_CDNAPOLES`
  });

  configureMatch(priValues[56].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "LAKERS",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "INTER ",
    veedor: "3 DE JULIO ",
    hora: "09:40",
    dia: "Domingo",
    date: "2026-11-29",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_56_ACLATINOS_LAKERS`
  });

  configureMatch(priValues[60].mapValue.fields, {
    local: "INTER ",
    visitor: "3 DE JULIO ",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "LAKERS",
    veedor: "AC LATINOS",
    hora: "11:20",
    dia: "Domingo",
    date: "2026-11-29",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_60_INTER_3DEJULIO`
  });

  configureMatch(priValues[57].mapValue.fields, {
    local: "SD ARGENTINA",
    visitor: "LOS PRIMOS",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "RIVER PLATE",
    veedor: "ALMAGUER",
    hora: "14:40",
    dia: "Domingo",
    date: "2026-11-29",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_57_SDARGENTINA_LOSPRIMOS`
  });

  configureMatch(priValues[62].mapValue.fields, {
    local: "RIVER PLATE",
    visitor: "ALMAGUER",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "PORTOVIEJO FC",
    veedor: "ALIANZA JUVENIL",
    hora: "16:20",
    dia: "Domingo",
    date: "2026-11-29",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_62_RIVERPLATE_ALMAGUER`
  });

  // --- FECHA 10 PRIMERA ---
  // Viernes 04-12-2026 18:20 | LAKERS (C3) vs AMAZONAS FC (C1) | Vocal: FLUMINENSE | Veedor: VENTANAS SC -> Idx 64
  configureMatch(priValues[64].mapValue.fields, {
    local: "LAKERS",
    visitor: "AMAZONAS FC",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "FLUMINENSE",
    veedor: "VENTANAS SC",
    hora: "18:20",
    dia: "Viernes",
    date: "2026-12-04",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_64_LAKERS_AMAZONASFC`
  });

  // Sábado 05-12-2026 14:40 | CHELSEA (C2) vs RIVER PLATE (C4) | Vocal: GALAXY | Veedor: PORTOVIEJO FC -> Idx 69
  configureMatch(priValues[69].mapValue.fields, {
    local: "CHELSEA",
    visitor: "RIVER PLATE",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "GALAXY",
    veedor: "PORTOVIEJO FC",
    hora: "14:40",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_69_CHELSEA_RIVERPLATE`
  });

  // Sábado 05-12-2026 16:20 | AC LATINOS (C3) vs LOS PRIMOS (C1) | Vocal: MARSELLA FC | Veedor: DINAMO -> Idx 63
  configureMatch(priValues[63].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "LOS PRIMOS",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "MARSELLA FC",
    veedor: "DINAMO",
    hora: "16:20",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_63_ACLATINOS_LOSPRIMOS`
  });

  // Sábado 05-12-2026 18:00 | MARSELLA FC (C2) vs DINAMO (C4) | Vocal: 3 DE JULIO | Veedor: PALMEIRAS -> Idx 67
  configureMatch(priValues[67].mapValue.fields, {
    local: "MARSELLA FC",
    visitor: "DINAMO",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "3 DE JULIO ",
    veedor: "PALMEIRAS",
    hora: "18:00",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_67_MARSELLAFC_DINAMO`
  });

  // Sábado 05-12-2026 19:40 | PALMEIRAS (C1) vs 3 DE JULIO (C3) | Vocal: AC LATINOS | Veedor: LOS PRIMOS -> Idx 66
  configureMatch(priValues[66].mapValue.fields, {
    local: "PALMEIRAS",
    visitor: "3 DE JULIO ",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "AC LATINOS",
    veedor: "LOS PRIMOS",
    hora: "19:40",
    dia: "Sábado",
    date: "2026-12-05",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_66_PALMEIRAS_3DEJULIO`
  });

  // Domingo 06-12-2026 09:40 | INTER (C3) vs ALMAGUER (C1) | Vocal: SOLO PANAS | Veedor: SPENCER -> Idx 68
  configureMatch(priValues[68].mapValue.fields, {
    local: "INTER ",
    visitor: "ALMAGUER",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "SOLO PANAS",
    veedor: "SPENCER",
    hora: "09:40",
    dia: "Domingo",
    date: "2026-12-06",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_68_INTER_ALMAGUER`
  });

  // Domingo 06-12-2026 11:20 | SD ARGENTINA (C2) vs CD NAPOLES (C4) | Vocal: ESTUDIANTES | Veedor: VIEJA GUARDIA -> Idx 65
  configureMatch(priValues[65].mapValue.fields, {
    local: "SD ARGENTINA",
    visitor: "CD NAPOLES",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "ESTUDIANTES",
    veedor: "VIEJA GUARDIA",
    hora: "11:20",
    dia: "Domingo",
    date: "2026-12-06",
    jornada: 10,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_65_SDARGENTINA_CDNAPOLES`
  });

  // Limpiar cualquier programación > J10 en PRIMERA
  priValues.forEach((v, idx) => {
    const f = v.mapValue.fields;
    const j = parseInt(f.jornada?.integerValue || f.jornada?.stringValue) || 0;
    if (j > 10 && f.isFinalized?.booleanValue !== true && (f.horaRealAsignada?.stringValue || f.fechaRealAsignadaText?.stringValue)) {
      console.log(`  -> Limpiando programación > J10 en PRI ${idx}`);
      clearScheduleFields(f);
    }
  });

  await patchDoc(PRIMERA_ID, priValues);
  console.log("✅ PRIMERA guardado correctamente.");

  // =========================================================================
  // 5. MASTER: Crear/actualizar fixture MASTER con los 3 partidos de Fecha 10
  // =========================================================================
  console.log("\n5. Configurando categoría MASTER para 10MA FECHA (Domingo 06-12-2026)...");
  const masterMatchesSpec = [
    {
      local: "VIEJA GUARDIA",
      visitor: "ESTUDIANTES",
      camerinoLocal: "3",
      camerinoVisitor: "1",
      vocal: "SD ARGENTINA",
      veedor: "CD NAPOLES",
      hora: "13:00",
      dia: "Domingo",
      date: "2026-12-06",
      jornada: 10,
      category: "MASTER",
      fixId: MASTER_DOC_ID,
      matchId: `${MASTER_DOC_ID}_0_VIEJAGUARDIA_ESTUDIANTES`
    },
    {
      local: "RENEGADOS",
      visitor: "PALMEIRAS",
      camerinoLocal: "2",
      camerinoVisitor: "4",
      vocal: "THE BABYS",
      veedor: "DNP F.C",
      hora: "14:40",
      dia: "Domingo",
      date: "2026-12-06",
      jornada: 10,
      category: "MASTER",
      fixId: MASTER_DOC_ID,
      matchId: `${MASTER_DOC_ID}_1_RENEGADOS_PALMEIRAS`
    },
    {
      local: "THE BABYS",
      visitor: "DNP F.C",
      camerinoLocal: "3",
      camerinoVisitor: "1",
      vocal: "PALMEIRAS",
      veedor: "RENEGADOS",
      hora: "16:20",
      dia: "Domingo",
      date: "2026-12-06",
      jornada: 10,
      category: "MASTER",
      fixId: MASTER_DOC_ID,
      matchId: `${MASTER_DOC_ID}_2_THEBABYS_DNPFC`
    }
  ];

  const existingMasterVals = docMasterExisting?.fields?.data?.arrayValue?.values || [];
  const masterValues = masterMatchesSpec.map((spec, idx) => {
    const existingFields = existingMasterVals[idx]?.mapValue?.fields ? { ...existingMasterVals[idx].mapValue.fields } : {};
    configureMatch(existingFields, spec);
    return { mapValue: { fields: existingFields } };
  });

  await upsertMasterDoc(MASTER_DOC_ID, masterValues);
  console.log("✅ MASTER guardado correctamente en Firestore (docId: masterNuevaEra2026).");

  console.log("\n🎉 ¡FECHAS 9 Y 10 PROGRAMADAS Y BLINDADAS AL 100%! 🎉");
}

execute().catch(err => {
  console.error("❌ ERROR DURANTE LA EJECUCIÓN:", err);
  process.exit(1);
});
