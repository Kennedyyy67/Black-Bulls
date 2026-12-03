-- Export every Overture Maps place in the Iloilo City area to backend/data/overture-iloilo.csv,
-- the input that `npm run pin-crosscheck` reads. Needs the DuckDB command line (https://duckdb.org/install),
-- run from the repo root; it reads about 100 MB from a public S3 bucket and needs no account.
--
--   duckdb -f backend/scripts/pin-overture.sql
--
-- Releases are listed at https://docs.overturemaps.org/release-calendar/ (older ones are removed after a
-- while). Change the release below if the query says the path does not exist. The 2026-11-18.0 schema keeps
-- the category in taxonomy.primary; releases before 2026 used categories.primary.
INSTALL httpfs;
LOAD httpfs;
SET s3_region = 'us-west-2';

COPY (
  SELECT
    id,
    names.primary AS name,
    taxonomy."primary" AS category,
    confidence,
    addresses[1].freeform AS address,
    addresses[1].locality AS locality,
    bbox.xmin AS lng,
    bbox.ymin AS lat,
    list_transform(sources, s -> s.dataset)[1] AS source
  FROM read_parquet('s3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/*', hive_partitioning = 1)
  WHERE bbox.xmin BETWEEN 122.40 AND 122.70 AND bbox.ymin BETWEEN 10.60 AND 10.85
) TO 'backend/data/overture-iloilo.csv' (HEADER, DELIMITER ',');
