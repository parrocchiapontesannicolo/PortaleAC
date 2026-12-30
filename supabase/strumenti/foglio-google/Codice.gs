const SUPABASE_URL = 'https://gazljtuofxyrrljwgixw.supabase.co';
const SUPABASE_KEY = 'INCOLLA_QUI_LA_STESSA_CHIAVE_DI_PRIMA';
const EVENTO_ID = 2;            // Grest 2027
const NOME_FOGLIO = 'Iscritti'; // la scheda che viene rigenerata

// La password sta in: Impostazioni progetto > Proprietà script > PASSWORD

// [intestazione, campo]
const COLONNE = [
  ["#", null], ["Nome", "nome"], ["Cognome", "cognome"], ["Genere", "genere"],
  ["Data nascita", "data_nascita"], ["Classe", "classe"], ["Luogo nascita", "luogo_nascita"],
  ["Indirizzo", "indirizzo_residenza"], ["Quota", "quota"], ["Sconto fratelli", "sconto_fratelli"],
  ["Da iscrivere al NOI", "da_iscrivere_al_noi"], ["Modalità pagamento", "modalita_pagamento"],
  ["Richiede ricevuta", "richiede_ricevuta"], ["Intestatario ricevuta", "intestatario"],
  ["Pre Grest", "pre_grest"],
  ["Prima settimana", "prima_settimana"], ["Seconda settimana", "seconda_settimana"],
  ["Pranzo prima settimana", "prima_settimana_pranzo"], ["Pranzo seconda settimana", "seconda_settimana_pranzo"],
  ["Uscita autonoma", "esce_solo"], ["Taglia maglietta", "descrizione"],
  ["Formato iscrizione", "formato_iscrizione"], ["Padre", "cognome_nome_padre"],
  ["Telefono padre", "telefono_padre"], ["Madre", "cognome_nome_madre"], ["Telefono madre", "telefono_madre"],
  ["Allergie / Intolleranze", "allergie_intolleranze"], ["Patologie / Terapie", "patologie_terapie"], ["Note", "note"]
];

const RIGA_TITOLI = 2; // la riga 1 è l'avviso
const PRIMA_RIGA = 3;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Portale AC')
    .addItem('Aggiorna iscritti', 'refreshData')
    .addToUi();
}

function refreshData() {
  // Prima i dati: se la richiesta fallisce, il foglio resta com'era
  const data = scaricaIscritti();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(NOME_FOGLIO) || ss.insertSheet(NOME_FOGLIO, 0);
  const nCol = COLONNE.length;
  const n = data.length;
  svuota(sheet);

  sheet.getRange(RIGA_TITOLI, 1, 1, nCol)
    .setValues([COLONNE.map(c => c[0])])
    .setBackground("yellow")
    .setFontWeight("bold");

  if (n > 0) {
    const rows = data.map((r, i) => COLONNE.map(c => c[1] === null ? i + 1 : (r[c[1]] ?? "")));
    const area = (col) => sheet.getRange(PRIMA_RIGA, col, n, 1);

    // Testo: conserva +39 e zeri iniziali dei telefoni
    sheet.getRange(PRIMA_RIGA, 1, n, nCol).setNumberFormat("@");
    area(1).setNumberFormat("0");
    area(5).setNumberFormat("dd/MM/yyyy");
    area(9).setNumberFormat("€ #,##0.00");
    sheet.getRange(PRIMA_RIGA, 1, n, nCol).setValues(rows);

    sheet.getRange(RIGA_TITOLI, 1, n + 1, nCol).createFilter();
    creaMenuATendina(ss, sheet, rows);
    coloraCelle(sheet, rows);
  }

  sheet.autoResizeColumns(2, nCol - 1);
  scriviAvviso(sheet, n);
  sheet.setFrozenRows(RIGA_TITOLI);
  sheet.setFrozenColumns(3);

  // Chi prova a modificare riceve un avviso da Google
  sheet.protect()
    .setDescription("Foglio generato automaticamente: non modificare")
    .setWarningOnly(true);
}

function scaricaIscritti() {
  const password = PropertiesService.getScriptProperties().getProperty('PASSWORD');
  if (!password) throw new Error('Manca PASSWORD nelle proprietà dello script');

  const response = UrlFetchApp.fetch(`${SUPABASE_URL}/rest/v1/rpc/get_grest_excel`, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${SUPABASE_KEY}` },
    payload: JSON.stringify({ p_event_id: EVENTO_ID, p_password: password })
  });
  return JSON.parse(response.getContentText()) || [];
}

function svuota(sheet) {
  const filtro = sheet.getFilter();
  if (filtro) filtro.remove();
  sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(p => p.remove());
  sheet.setFrozenRows(0);
  sheet.setFrozenColumns(0);
  sheet.clearConditionalFormatRules();
  const mancanti = COLONNE.length - sheet.getMaxColumns();
  if (mancanti > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), mancanti);
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).breakApart().clearDataValidations();
  sheet.clear();
}

function scriviAvviso(sheet, n) {
  const ora = Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy HH:mm');
  const stato = n > 0 ? `${n} iscritti` : 'Nessun iscritto trovato (se non è normale, controlla EVENTO_ID e PASSWORD)';

  // Due blocchi: Google non permette di unire celle a cavallo delle colonne bloccate
  sheet.getRange(1, 1, 1, 3).merge().setValue('⚠️ NON MODIFICARE: foglio generato automaticamente');
  sheet.getRange(1, 4, 1, COLONNE.length - 3).merge()
    .setValue(`Ogni modifica fatta qui viene cancellata al prossimo aggiornamento. Correggi i dati dal Portale AC.  •  ${stato}  •  Aggiornato il ${ora}`);
  sheet.getRange(1, 1, 1, COLONNE.length)
    .setBackground("#cc0000").setFontColor("white").setFontWeight("bold")
    .setVerticalAlignment("middle").setHorizontalAlignment("left").setWrap(true);
  sheet.setRowHeight(1, 60);
}

function creaMenuATendina(ss, sheet, rows) {
  const dict = getDictionarySheet(ss);
  [4, 6, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22].forEach((col, i) => {
    const values = distinct(rows.map(r => r[col - 1]));
    if (values.length === 0) return;
    dict.getRange(1, i + 1).setValue(COLONNE[col - 1][0]);
    const range = dict.getRange(2, i + 1, values.length, 1);
    range.setValues(values.map(v => [v]));
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInRange(range, true).setAllowInvalid(false).build();
    sheet.getRange(PRIMA_RIGA, col, rows.length, 1).setDataValidation(rule);
  });
}

function coloraCelle(sheet, rows) {
  const rules = [];
  const regola = (col, testo, colore) => rules.push(
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(testo).setBackground(colore)
      .setRanges([sheet.getRange(PRIMA_RIGA, col, rows.length, 1)]).build());

  [10, 11, 13, 15, 16, 17, 18, 19, 20].forEach(col => {
    regola(col, "SI", "#b6d7a8");
    regola(col, "NO", "#f4cccc");
  });
  regola(11, "ISCRITTO QUI", "#f4cccc");
  regola(11, "ISCRITTO ALTROVE", "#f4cccc");
  regola(4, "Maschio", "#bfe1f6");
  regola(4, "Femmina", "#ffcfc9");

  const arcobaleno = ["#FFB3B3", "#FFCC99", "#FFFFB3", "#B3FFB3", "#B3FFFF", "#D1B3FF", "#FFB3FF"];
  [6, 12, 21, 22].forEach(col =>
    distinct(rows.map(r => r[col - 1])).forEach((v, i) => regola(col, v, arcobaleno[i % arcobaleno.length])));

  sheet.setConditionalFormatRules(rules);
}

function distinct(values) { return [...new Set(values.filter(v => v !== "" && v != null))].sort(); }

function getDictionarySheet(spreadsheet) {
  const name = "_dictionaries";
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) { sheet = spreadsheet.insertSheet(name); sheet.hideSheet(); }
  else sheet.clear();
  return sheet;
}
