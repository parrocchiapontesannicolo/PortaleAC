-- Riallinea il contatore degli id di google_sheet.
-- Era rimasto indietro rispetto all'id più alto presente in tabella: il salvataggio
-- di un nuovo link falliva con 23505 su google_sheet_pkey.
-- Si può rieseguire: il contatore non torna mai indietro.
select setval(
  'public.google_sheet_id_seq',
  greatest(
    (select coalesce(max(id), 1) from public.google_sheet),
    (select last_value from public.google_sheet_id_seq)
  )
);
