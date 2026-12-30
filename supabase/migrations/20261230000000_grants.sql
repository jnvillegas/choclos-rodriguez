-- Permisos de tablas para usuarios autenticados (las policies RLS no otorgan privilegios por sí solas).
-- Ejecutar en el SQL Editor de Supabase si la app devuelve "permission denied for table ...".

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Tablas y secuencias que se creen en el futuro con el rol actual del editor SQL.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
