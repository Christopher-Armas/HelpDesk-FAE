\pset format unaligned
\pset tuples_only on
\o esquema.txt
SELECT 'C|'||c.table_name||'|'||c.column_name||'|'||c.data_type||'|'||CASE WHEN k.column_name IS NOT NULL THEN 'PK' ELSE '' END FROM information_schema.columns c LEFT JOIN (SELECT kcu.table_name,kcu.column_name FROM information_schema.table_constraints tc JOIN information_schema.key_column_usage kcu ON kcu.constraint_name=tc.constraint_name AND kcu.table_schema=tc.table_schema WHERE tc.constraint_type='PRIMARY KEY' AND tc.table_schema='public') k ON k.table_name=c.table_name AND k.column_name=c.column_name JOIN information_schema.tables t ON t.table_name=c.table_name AND t.table_schema='public' AND t.table_type='BASE TABLE' WHERE c.table_schema='public' ORDER BY c.table_name,c.ordinal_position;
SELECT 'F|'||cl.relname||'|'||a.attname||'|'||fcl.relname FROM pg_constraint co JOIN pg_class cl ON cl.oid=co.conrelid JOIN pg_class fcl ON fcl.oid=co.confrelid JOIN pg_namespace n ON n.oid=cl.relnamespace JOIN pg_attribute a ON a.attrelid=co.conrelid AND a.attnum=co.conkey[1] WHERE co.contype='f' AND n.nspname='public' ORDER BY 1;
\o
