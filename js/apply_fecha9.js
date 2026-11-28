const https = require('https');
const fs = require('fs');
const path = require('path');

const API_KEY = "AIzaSyAzRTlx96sL8rxcgLauftrTWpr5VlwjV00";
const PRIMERA_ID = "jyic2A9h9G3v3iAwIYR8";
const FEMENINO_ID = "k5SOL1Q5cPuwHA6MMf22";
const MAXIMA_ID = "Kjqtm2Ss23JKFicur3uw";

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
  // Reset result fields if it's not finalized yet
  if (!f.isFinalized || f.isFinalized.booleanValue !== true) {
    f.isFinalized = { booleanValue: false };
    f.golesLocal = { nullValue: null };
    f.golesVisitor = { nullValue: null };
  }
}

async function execute() {
  console.log("=== INICIANDO PROGRAMACIÓN DE FECHA 9 ('NUEVA ERA') ===");
  const timestamp = Date.now();
  const jsonDir = path.join(__dirname, '../json');
  if (!fs.existsSync(jsonDir)) {
    fs.mkdirSync(jsonDir, { recursive: true });
  }

  // 1. Descarga y respaldo de los fixtures actuales
  console.log("\n1. Descargando fixtures actuales de Firestore...");
  const docPrimera = await getDoc(PRIMERA_ID);
  const docFemenino = await getDoc(FEMENINO_ID);
  const docMaxima = await getDoc(MAXIMA_ID);

  fs.writeFileSync(path.join(jsonDir, `backup_before_fecha9_${PRIMERA_ID}_${timestamp}.json`), JSON.stringify(docPrimera, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_fecha9_${FEMENINO_ID}_${timestamp}.json`), JSON.stringify(docFemenino, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_before_fecha9_${MAXIMA_ID}_${timestamp}.json`), JSON.stringify(docMaxima, null, 2));
  console.log("✅ Respaldos de seguridad guardados en la carpeta json/.");

  // =========================================================================
  // 2. APLICAR FECHA 9 EN FEMENINO
  // =========================================================================
  console.log("\n2. Configurando partidos de FEMENINO...");
  const femValues = docFemenino.fields.data.arrayValue.values;

  // Idx 20: PALMEIRAS vs DESCANSA
  const fem20 = femValues[20].mapValue.fields;
  fem20.local = { stringValue: "PALMEIRAS " };
  fem20.visitor = { stringValue: "DESCANSA" };
  fem20.jornada = { integerValue: "9" };
  fem20.isRest = { booleanValue: true };
  fem20.etiqueta = { stringValue: "DESCANSO" };
  fem20.fecha = { stringValue: "Etapa 9" };
  clearScheduleFields(fem20);
  console.log("  -> [FEM Idx 20] PALMEIRAS (DESCANSO)");

  // Idx 21: Sábado 09:40 | MANCHESTER (C3) vs CHELSEA (C1) | Vocal: CD NAPOLES | Veedor: MARSELLA FC
  configureMatch(femValues[21].mapValue.fields, {
    local: "MANCHESTER",
    visitor: "CHELSEA",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "CD NAPOLES",
    veedor: "MARSELLA FC",
    hora: "09:40",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_21_MANCHESTER_CHELSEA`
  });
  console.log("  -> [FEM Idx 21] Sábado 09:40 | MANCHESTER (C3) vs CHELSEA (C1) | Vocal: CD NAPOLES | Veedor: MARSELLA FC");

  // Idx 22: Sábado 13:00 | AC LATINOS (C3) vs CD SPENCER (C1) | Vocal: DEP SPENCER | Veedor: VENTANAS SC
  configureMatch(femValues[22].mapValue.fields, {
    local: "AC LATINOS",
    visitor: "CD SPENCER",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "DEP SPENCER",
    veedor: "VENTANAS SC",
    hora: "13:00",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_22_ACLATINOS_CDSPENCER`
  });
  console.log("  -> [FEM Idx 22] Sábado 13:00 | AC LATINOS (C3) vs CD SPENCER (C1) | Vocal: DEP SPENCER | Veedor: VENTANAS SC");

  // Idx 24: Sábado 14:40 | DEP SPENCER (C2) vs VENTANAS SC (C4) | Vocal: CD SPENCER | Veedor: AC LATINOS
  configureMatch(femValues[24].mapValue.fields, {
    local: "DEP SPENCER",
    visitor: "VENTANAS SC",
    camerinoLocal: "2",
    camerinoVisitor: "4",
    vocal: "CD SPENCER",
    veedor: "AC LATINOS",
    hora: "14:40",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_24_DEPSPENCER_VENTANASSC`
  });
  console.log("  -> [FEM Idx 24] Sábado 14:40 | DEP SPENCER (C2) vs VENTANAS SC (C4) | Vocal: CD SPENCER | Veedor: AC LATINOS");

  // Idx 23: Domingo 13:00 | PORTOVIEJO FC (C1) vs ALIANZA JUVENIL (C3) | Vocal: SD ARGENTINA | Veedor: LOS PRIMOS
  configureMatch(femValues[23].mapValue.fields, {
    local: "PORTOVIEJO FC",
    visitor: "ALIANZA JUVENIL",
    camerinoLocal: "1",
    camerinoVisitor: "3",
    vocal: "SD ARGENTINA",
    veedor: "LOS PRIMOS",
    hora: "13:00",
    dia: "Domingo",
    date: "2026-11-29",
    jornada: 9,
    category: "FEMENINO",
    fixId: FEMENINO_ID,
    matchId: `${FEMENINO_ID}_23_PORTOVIEJOFC_ALIANZAJUVENIL`
  });
  console.log("  -> [FEM Idx 23] Domingo 13:00 | PORTOVIEJO FC (C1) vs ALIANZA JUVENIL (C3) | Vocal: SD ARGENTINA | Veedor: LOS PRIMOS");

  // Guardar FEMENINO en Firestore
  await patchDoc(FEMENINO_ID, femValues);
  console.log("✅ FEMENINO actualizado y guardado correctamente en Firestore.");

  // =========================================================================
  // 3. APLICAR FECHA 9 EN PRIMERA
  // =========================================================================
  console.log("\n3. Configurando partidos de PRIMERA...");
  const priValues = docPrimera.fields.data.arrayValue.values;

  // Idx 59: Sábado 11:20 | MARSELLA FC (C2) vs CD NAPOLES (C4) | Vocal: CHELSEA | Veedor: MANCHESTER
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
  console.log("  -> [PRI Idx 59] Sábado 11:20 | MARSELLA FC (C2) vs CD NAPOLES (C4) | Vocal: CHELSEA | Veedor: MANCHESTER");

  // Idx 58: Sábado 16:20 | PALMEIRAS (C3) vs AMAZONAS FC (C1) | Vocal: CHELSEA | Veedor: DINAMO
  configureMatch(priValues[58].mapValue.fields, {
    local: "PALMEIRAS",
    visitor: "AMAZONAS FC",
    camerinoLocal: "3",
    camerinoVisitor: "1",
    vocal: "CHELSEA",
    veedor: "DINAMO",
    hora: "16:20",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_58_PALMEIRAS_AMAZONASFC`
  });
  console.log("  -> [PRI Idx 58] Sábado 16:20 | PALMEIRAS (C3) vs AMAZONAS FC (C1) | Vocal: CHELSEA | Veedor: DINAMO");

  // Idx 61: Sábado 18:00 | DINAMO (C4) vs CHELSEA (C2) | Vocal: AMAZONAS FC | Veedor: PALMEIRAS
  configureMatch(priValues[61].mapValue.fields, {
    local: "DINAMO",
    visitor: "CHELSEA",
    camerinoLocal: "4",
    camerinoVisitor: "2",
    vocal: "AMAZONAS FC",
    veedor: "PALMEIRAS",
    hora: "18:00",
    dia: "Sábado",
    date: "2026-11-28",
    jornada: 9,
    category: "PRIMERA",
    fixId: PRIMERA_ID,
    matchId: `${PRIMERA_ID}_61_DINAMO_CHELSEA`
  });
  console.log("  -> [PRI Idx 61] Sábado 18:00 | DINAMO (C4) vs CHELSEA (C2) | Vocal: AMAZONAS FC | Veedor: PALMEIRAS");

  // Idx 56: Domingo 09:40 | AC LATINOS (C1) vs LAKERS (C3) | Vocal: INTER | Veedor: 3 DE JULIO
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
  console.log("  -> [PRI Idx 56] Domingo 09:40 | AC LATINOS (C1) vs LAKERS (C3) | Vocal: INTER | Veedor: 3 DE JULIO");

  // Idx 60: Domingo 11:20 | INTER (C4) vs 3 DE JULIO (C2) | Vocal: LAKERS | Veedor: AC LATINOS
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
  console.log("  -> [PRI Idx 60] Domingo 11:20 | INTER (C4) vs 3 DE JULIO (C2) | Vocal: LAKERS | Veedor: AC LATINOS");

  // Idx 57: Domingo 14:40 | SD ARGENTINA (C4) vs LOS PRIMOS (C2) | Vocal: RIVER PLATE | Veedor: ALMAGUER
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
  console.log("  -> [PRI Idx 57] Domingo 14:40 | SD ARGENTINA (C4) vs LOS PRIMOS (C2) | Vocal: RIVER PLATE | Veedor: ALMAGUER");

  // Idx 62: Domingo 16:20 | RIVER PLATE (C1) vs ALMAGUER (C3) | Vocal: PORTOVIEJO FC | Veedor: ALIANZA JUVENIL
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
  console.log("  -> [PRI Idx 62] Domingo 16:20 | RIVER PLATE (C1) vs ALMAGUER (C3) | Vocal: PORTOVIEJO FC | Veedor: ALIANZA JUVENIL");

  // Guardar PRIMERA en Firestore
  await patchDoc(PRIMERA_ID, priValues);
  console.log("✅ PRIMERA actualizado y guardado correctamente en Firestore.");

  console.log("\n🎉 ¡FECHA 9 PROGRAMADA EXITOSAMENTE AL 100%! 🎉");
}

execute().catch(err => {
  console.error("❌ ERROR DURANTE LA APLICACIÓN DE FECHA 9:", err);
  process.exit(1);
});
