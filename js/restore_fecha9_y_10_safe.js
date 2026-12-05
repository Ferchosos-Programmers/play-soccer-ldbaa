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
  const res = await request(`https://firestore.googleapis.com/v1/projects/ldbaa-calificaciones/databases/(default)/documents/fixtures/${docId}?key=${API_KEY}`, { method: 'GET' });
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
  if (res.status !== 200) throw new Error(`PATCH ${docId} failed: ${res.status} ${JSON.stringify(res.body || res.raw)}`);
  return res.body;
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

async function run() {
  console.log("=== RESCATE Y REPROGRAMACIÓN SEGURA DE FECHA 9 Y FECHA 10 ===");
  const ts = Date.now();
  const jsonDir = path.join(__dirname, '../json');

  const [docPri, docFem, docMax, docMas] = await Promise.all([
    getDoc(PRIMERA_ID),
    getDoc(FEMENINO_ID),
    getDoc(MAXIMA_ID),
    getDoc(MASTER_DOC_ID)
  ]);

  fs.writeFileSync(path.join(jsonDir, `backup_rescue_${PRIMERA_ID}_${ts}.json`), JSON.stringify(docPri, null, 2));
  fs.writeFileSync(path.join(jsonDir, `backup_rescue_${MAXIMA_ID}_${ts}.json`), JSON.stringify(docMax, null, 2));

  // Cargar backup previo de PRIMERA para recuperar J8 (49..55) y J9 (56..62) perdidos
  const bPriDoc = JSON.parse(fs.readFileSync(path.join(jsonDir, 'backup_before_f9_f10_jyic2A9h9G3v3iAwIYR8_1796268767212.json'), 'utf8'));
  const bPriVals = bPriDoc.fields.data.arrayValue.values;

  // -------------------------------------------------------------------------
  // 1. PRIMERA: Recuperar J8 y J9 + Reprogramar J10 preservando facturación
  // -------------------------------------------------------------------------
  const priVals = docPri.fields.data.arrayValue.values;

  for (let i = 49; i <= 62; i++) {
    // Si live no está finalizado ni facturado, restaurar desde backup_before_f9_f10
    if (priVals[i].mapValue.fields.isFinalized?.booleanValue !== true) {
      const liveBillL = priVals[i].mapValue.fields.billingLocal;
      const liveBillV = priVals[i].mapValue.fields.billingVisitor;
      const liveStatus = priVals[i].mapValue.fields.status;
      priVals[i] = JSON.parse(JSON.stringify(bPriVals[i]));
      if (liveBillL) priVals[i].mapValue.fields.billingLocal = liveBillL;
      if (liveBillV) priVals[i].mapValue.fields.billingVisitor = liveBillV;
      if (liveStatus) priVals[i].mapValue.fields.status = liveStatus;
    }
  }

  // Asegurar Fecha 9 pendientes (sin tocar 58 y 61 finalizados)
  priVals[58].mapValue.fields.jornada = { integerValue: "9" };
  priVals[61].mapValue.fields.jornada = { integerValue: "9" };

  applyScheduleKeepState(priVals[59].mapValue.fields, {
    local: "MARSELLA FC", visitor: "CD NAPOLES", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "CHELSEA", veedor: "MANCHESTER", hora: "11:20", dia: "Sábado", date: "2026-11-28",
    jornada: 9, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_59_MARSELLAFC_CDNAPOLES`
  });
  applyScheduleKeepState(priVals[56].mapValue.fields, {
    local: "AC LATINOS", visitor: "LAKERS", camerinoLocal: "1", camerinoVisitor: "3",
    vocal: "INTER ", veedor: "3 DE JULIO ", hora: "09:40", dia: "Domingo", date: "2026-11-29",
    jornada: 9, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_56_ACLATINOS_LAKERS`
  });
  applyScheduleKeepState(priVals[60].mapValue.fields, {
    local: "INTER ", visitor: "3 DE JULIO ", camerinoLocal: "4", camerinoVisitor: "2",
    vocal: "LAKERS", veedor: "AC LATINOS", hora: "11:20", dia: "Domingo", date: "2026-11-29",
    jornada: 9, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_60_INTER_3DEJULIO`
  });
  applyScheduleKeepState(priVals[57].mapValue.fields, {
    local: "SD ARGENTINA", visitor: "LOS PRIMOS", camerinoLocal: "4", camerinoVisitor: "2",
    vocal: "RIVER PLATE", veedor: "ALMAGUER", hora: "14:40", dia: "Domingo", date: "2026-11-29",
    jornada: 9, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_57_SDARGENTINA_LOSPRIMOS`
  });
  applyScheduleKeepState(priVals[62].mapValue.fields, {
    local: "RIVER PLATE", visitor: "ALMAGUER", camerinoLocal: "1", camerinoVisitor: "3",
    vocal: "PORTOVIEJO FC", veedor: "ALIANZA JUVENIL", hora: "16:20", dia: "Domingo", date: "2026-11-29",
    jornada: 9, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_62_RIVERPLATE_ALMAGUER`
  });

  // Reaplicar FECHA 10 PRIMERA preservando billingLocal / billingVisitor / status / vocalía
  applyScheduleKeepState(priVals[64].mapValue.fields, {
    local: "LAKERS", visitor: "AMAZONAS FC", camerinoLocal: "3", camerinoVisitor: "1",
    vocal: "FLUMINENSE", veedor: "VENTANAS SC", hora: "18:20", dia: "Viernes", date: "2026-12-04",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_64_LAKERS_AMAZONASFC`
  });
  applyScheduleKeepState(priVals[69].mapValue.fields, {
    local: "CHELSEA", visitor: "RIVER PLATE", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "GALAXY", veedor: "PORTOVIEJO FC", hora: "14:40", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_69_CHELSEA_RIVERPLATE`
  });
  applyScheduleKeepState(priVals[63].mapValue.fields, {
    local: "AC LATINOS", visitor: "LOS PRIMOS", camerinoLocal: "3", camerinoVisitor: "1",
    vocal: "MARSELLA FC", veedor: "DINAMO", hora: "16:20", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_63_ACLATINOS_LOSPRIMOS`
  });
  applyScheduleKeepState(priVals[67].mapValue.fields, {
    local: "MARSELLA FC", visitor: "DINAMO", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "3 DE JULIO ", veedor: "PALMEIRAS", hora: "18:00", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_67_MARSELLAFC_DINAMO`
  });
  applyScheduleKeepState(priVals[66].mapValue.fields, {
    local: "PALMEIRAS", visitor: "3 DE JULIO ", camerinoLocal: "1", camerinoVisitor: "3",
    vocal: "AC LATINOS", veedor: "LOS PRIMOS", hora: "19:40", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_66_PALMEIRAS_3DEJULIO`
  });
  applyScheduleKeepState(priVals[68].mapValue.fields, {
    local: "INTER ", visitor: "ALMAGUER", camerinoLocal: "3", camerinoVisitor: "1",
    vocal: "SOLO PANAS", veedor: "SPENCER", hora: "09:40", dia: "Domingo", date: "2026-12-06",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_68_INTER_ALMAGUER`
  });
  applyScheduleKeepState(priVals[65].mapValue.fields, {
    local: "SD ARGENTINA", visitor: "CD NAPOLES", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "ESTUDIANTES", veedor: "VIEJA GUARDIA", hora: "11:20", dia: "Domingo", date: "2026-12-06",
    jornada: 10, category: "PRIMERA", fixId: PRIMERA_ID, matchId: `${PRIMERA_ID}_65_SDARGENTINA_CDNAPOLES`
  });

  await patchDoc(PRIMERA_ID, priVals);
  console.log("✅ PRIMERA restaurado y Fecha 10 reprogramada (preservando facturaciones y actas).");

  // -------------------------------------------------------------------------
  // 2. MÁXIMA: Restaurar J5/J7/J8 + Reaplicar Fecha 10 preservando MAX[28] 13:5!
  // -------------------------------------------------------------------------
  const maxVals = docMax.fields.data.arrayValue.values;
  maxVals[4].mapValue.fields.jornada = { integerValue: "5" };
  maxVals[8].mapValue.fields.jornada = { integerValue: "7" };
  [20, 21, 22, 23, 24].forEach(idx => {
    maxVals[idx].mapValue.fields.jornada = { integerValue: "8" };
  });

  // MAX[28] ya fue jugado y finalizado el viernes (13:5)! Preservamos toda su acta/goles/facturación
  applyScheduleKeepState(maxVals[28].mapValue.fields, {
    local: "VENTANAS SC", visitor: "FLUMINENSE", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "LAKERS", veedor: "AMAZONAS FC", hora: "20:00", dia: "Viernes", date: "2026-12-04",
    jornada: 10, category: "MÁXIMA", fixId: MAXIMA_ID, matchId: `${MAXIMA_ID}_28_VENTANASSC_FLUMINENSE`
  });
  console.log(`  -> [MAX 28] Preservado finalizado (${maxVals[28].mapValue.fields.golesLocal?.integerValue}:${maxVals[28].mapValue.fields.golesVisitor?.integerValue})`);

  applyScheduleKeepState(maxVals[27].mapValue.fields, {
    local: "ALIANZA JUVENIL", visitor: "ESTUDIANTES", camerinoLocal: "3", camerinoVisitor: "1",
    vocal: "INDEPENDIENTE", veedor: "MANCHESTER", hora: "09:40", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "MÁXIMA", fixId: MAXIMA_ID, matchId: `${MAXIMA_ID}_27_ALIANZAJUVENIL_ESTUDIANTES`
  });
  applyScheduleKeepState(maxVals[25].mapValue.fields, {
    local: "INDEPENDIENTE", visitor: "MANCHESTER", camerinoLocal: "4", camerinoVisitor: "2",
    vocal: "ESTUDIANTES", veedor: "ALIANZA JUVENIL", hora: "11:20", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "MÁXIMA", fixId: MAXIMA_ID, matchId: `${MAXIMA_ID}_25_INDEPENDIENTE_MANCHESTER`
  });
  applyScheduleKeepState(maxVals[29].mapValue.fields, {
    local: "PORTOVIEJO FC", visitor: "GALAXY", camerinoLocal: "1", camerinoVisitor: "3",
    vocal: "CHELSEA", veedor: "RIVER PLATE", hora: "13:00", dia: "Sábado", date: "2026-12-05",
    jornada: 10, category: "MÁXIMA", fixId: MAXIMA_ID, matchId: `${MAXIMA_ID}_29_PORTOVIEJOFC_GALAXY`
  });
  applyScheduleKeepState(maxVals[26].mapValue.fields, {
    local: "SOLO PANAS", visitor: "SPENCER", camerinoLocal: "2", camerinoVisitor: "4",
    vocal: "ALMAGUER", veedor: "INTER ", hora: "08:00", dia: "Domingo", date: "2026-12-06",
    jornada: 10, category: "MÁXIMA", fixId: MAXIMA_ID, matchId: `${MAXIMA_ID}_26_SOLOPANAS_SPENCER`
  });

  await patchDoc(MAXIMA_ID, maxVals);
  console.log("✅ MÁXIMA restaurado y Fecha 10 reprogramada (preservando acta 13:5 y facturaciones).");

  console.log("\n🎉 ¡RESCATE COMPLETADO AL 100%! 🎉");
}

run().catch(err => {
  console.error("❌ ERROR:", err);
  process.exit(1);
});
