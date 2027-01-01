create extension if not exists pg_cron;
select cron.schedule('ponto-apagar-coordenadas','17 3 * * *','select private.ponto_purge_coordinates()');
