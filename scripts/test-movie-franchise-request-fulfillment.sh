#!/usr/bin/env bash
# Runs actual historical request migrations + new migrations in a fresh local database.
set -euo pipefail
cd "$(dirname "$0")/.."
container=top3-franchise-sql-test
db="top3_franchise_request_test_$$"
docker exec "$container" createdb -h /tmp -U postgres "$db"
trap 'docker exec "$container" dropdb -h /tmp -U postgres "$db"' EXIT
for file in \
  supabase/tests/movie_franchise_request_fixture.sql \
  supabase/migrations/20261102220000_add_top3_requests.sql \
  supabase/migrations/20261102230000_enable_podcast_top3_requests.sql \
  supabase/migrations/20261215230000_add_movie_franchise_foundation.sql \
  supabase/migrations/20261215232000_add_movie_franchise_request_fulfillment.sql \
  supabase/tests/movie_franchise_request_fulfillment.sql
do
  echo "Running: $file"
  docker exec -i "$container" psql -X -h /tmp -U postgres -d "$db" -v ON_ERROR_STOP=1 < "$file"
done
echo 'MOVIE FRANCHISE REQUEST FULFILLMENT TESTS PASSED'
