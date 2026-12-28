# Foglio Google degli iscritti

Il foglio si riempie da solo con i dati del portale: `Codice.gs` (Apps Script legato al foglio)
chiama la funzione del database `get_grest_excel(p_event_id, p_password)` e rigenera la scheda
`Iscritti`. Il portale salva solo il link al foglio.

> ⚠️ Questo repository è pubblico: la password dell'export non va mai scritta qui, e nemmeno nel
> codice del foglio (chi può copiare il foglio copia anche il codice). Sta solo nel database e nelle
> *Proprietà script*. Il foglio contiene dati personali e sanitari di minori: condividerlo solo con
> chi serve, meglio in sola lettura.

## Ogni anno, per un nuovo evento

1. **Portale**: creare l'evento (se si parte da uno esistente si copiano modulo, taglie, consensi e
   sconto fratelli), poi inserire le settimane e controllare lo sconto nella scheda *Settimane*.
2. **Numero delle settimane**: il portale non lo gestisce, va messo nel *SQL Editor* di Supabase.
   Senza, il foglio mostra "NO" per tutti. Le settimane gratuite (Pre Grest) restano senza numero.
   ```sql
   -- trovare gli id
   select id_settimana, numero_settimana, data_inizio, "desc" from settimana
    where event_id = <EVENTO> order by data_inizio;

   update settimana set numero_settimana = 1 where id_settimana = <PRIMA>   and event_id = <EVENTO>;
   update settimana set numero_settimana = 2 where id_settimana = <SECONDA> and event_id = <EVENTO>;
   ```
   Una settimana eliminata e ricreata perde il numero: meglio modificarla.
3. **Foglio**: aprire quello dell'anno prima, *File → Crea una copia*. La scheda dei dati deve
   chiamarsi `Iscritti`.
4. **Script** (nella copia, *Estensioni → Apps Script*): cambiare `EVENTO_ID`. Se si parte da un
   foglio vuoto, incollare `Codice.gs` e mettere in `SUPABASE_KEY` la `AnonKey` di `SupabaseConfig.cs`
   (mai la chiave `service_role`).
5. **Password**: *Impostazioni progetto → Proprietà script → `PASSWORD`*. Non viene copiata con il foglio.
6. Ricaricare il foglio, *Portale AC → Aggiorna iscritti*, autorizzare.
7. Facoltativo: *Apps Script → Attivatori*, `refreshData` a tempo. Gli attivatori non vengono copiati.
8. Incollare il link del foglio nel portale: evento → *Link Google*.

Per provare senza iscritti: mettere per un momento l'`EVENTO_ID` di un evento passato, poi rimettere
quello giusto e aggiornare di nuovo (la scheda viene svuotata).

## Cambiare la password dell'export

Solo lettere, numeri e trattini. Dopo, aggiornare `PASSWORD` in tutti i fogli in uso.

```sql
do $do$ begin
  execute regexp_replace(
    pg_get_functiondef('public.get_grest_excel(integer,text)'::regprocedure),
    'p_password = ''[^'']*''', 'p_password = ''NUOVA_PASSWORD''');
end $do$;
```

## Come viene calcolata la quota

Somma delle settimane scelte (costo intero o base), meno lo sconto fratelli per ogni settimana
**numerata**, più 5 € se è inclusa l'iscrizione al NOI (importo fisso dentro la funzione).
La funzione gestisce al massimo due settimane numerate.

`get_grest_excel` non è versionata perché contiene la password. Modifica del 2026-12-28 (Pre Grest
escluso dallo sconto), da eseguire una volta sola:

```sql
do $do$
declare
  prima text := pg_get_functiondef('public.get_grest_excel(integer,text)'::regprocedure);
  dopo  text := replace(prima,
    'Count(iss.id_iscrizione) AS NumeroSettimane',
    'Count(iss.id_iscrizione) FILTER (WHERE s.numero_settimana IS NOT NULL) AS NumeroSettimane');
begin
  if dopo = prima then raise exception 'Testo non trovato: funzione non modificata'; end if;
  execute dopo;
end $do$;
```
