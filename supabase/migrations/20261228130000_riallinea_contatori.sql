-- Riallinea i contatori degli id rimasti indietro rispetto agli id già presenti
-- (evento, squadra, taglia, tipo_consenso): i nuovi inserimenti fallivano con 23505
-- sulla chiave primaria. Come per google_sheet (20261228120000).
-- Si può rieseguire: i contatori non tornano mai indietro.
select m.seq, setval(m.seq::regclass, greatest(m.massimo, coalesce(s.last_value, 1)))
from (
  select pg_get_serial_sequence('public.evento', 'id_evento') as seq, max(id_evento)::bigint as massimo from public.evento
  union all
  select pg_get_serial_sequence('public.squadra', 'id_squadra'), max(id_squadra) from public.squadra
  union all
  select pg_get_serial_sequence('public.taglia', 'id_taglia'), max(id_taglia) from public.taglia
  union all
  select pg_get_serial_sequence('public.tipo_consenso', 'id_tipo_consenso'), max(id_tipo_consenso) from public.tipo_consenso
) m
join pg_sequences s on format('%I.%I', s.schemaname, s.sequencename) = m.seq
where m.massimo is not null;
