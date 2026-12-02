-- folio. — permisos explícitos
-- Los proyectos nuevos de Supabase no conceden privilegios por defecto sobre
-- las tablas del esquema public. Solo los usuarios autenticados acceden, y
-- RLS limita cada fila a su propietario. El rol anónimo no tiene acceso.

grant usage on schema public to authenticated;
grant usage on type public.envelope_kind, public.transaction_type to authenticated;

grant select, insert, update, delete on public.envelopes to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;

grant select on public.envelope_balances to authenticated;
grant select on public.unassigned_balance to authenticated;

grant execute on function public.check_transaction_envelopes() to authenticated;
