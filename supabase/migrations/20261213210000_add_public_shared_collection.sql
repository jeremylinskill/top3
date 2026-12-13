BEGIN;

CREATE OR REPLACE FUNCTION public.get_public_shared_collection(
    p_collection_id uuid
)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'category', c.category,
        'publishedAt', c.published_at,
        'author', jsonb_build_object(
            'displayName', p.display_name,
            'username', p.username,
            'avatarUrl', p.avatar_url
        ),
        'items', (
            SELECT jsonb_agg(
                CASE
                    WHEN jsonb_typeof(i.item) = 'object'
                    THEN jsonb_build_object(
                        'rank', i.position,
                        'title', i.item ->> 'title',
                        'subtitle', i.item ->> 'subtitle',
                        'imageUrl', i.item ->> 'imageUrl',
                        'releaseYear', i.item ->> 'releaseYear',
                        'bylineOverride', i.item ->> 'bylineOverride',
                        'isPeopleItem', COALESCE(
                            (i.item ->> 'id') LIKE 'person-%',
                            false
                        ),
                        'genres', COALESCE(
                            (
                                SELECT jsonb_agg(
                                    g.genre ORDER BY g.position
                                )
                                FROM jsonb_array_elements(
                                    CASE
                                        WHEN jsonb_typeof(
                                            i.item -> 'genres'
                                        ) = 'array'
                                        THEN i.item -> 'genres'
                                        ELSE '[]'::jsonb
                                    END
                                ) WITH ORDINALITY AS g(genre, position)
                                WHERE jsonb_typeof(g.genre) = 'string'
                            ),
                            '[]'::jsonb
                        ),
                        'rating', CASE
                            WHEN jsonb_typeof(
                                i.item -> 'rating'
                            ) = 'number'
                            THEN i.item -> 'rating'
                            ELSE NULL
                        END
                    )
                    ELSE NULL
                END
                ORDER BY i.position
            )
            FROM jsonb_array_elements(
                CASE
                    WHEN jsonb_typeof(c.items) = 'array'
                    THEN c.items
                    ELSE '[]'::jsonb
                END
            ) WITH ORDINALITY AS i(item, position)
            WHERE i.position <= 3
        )
    )
    FROM public.collections c
    JOIN public.profiles p ON p.id = c.user_id
    WHERE c.id = p_collection_id
      AND c.status = 'published'
      AND c.category IN (
          'albums',
          'artists',
          'books',
          'games',
          'movies',
          'podcasts',
          'songs',
          'tv'
      )
      AND c.published_at IS NOT NULL
      AND c.removed_at IS NULL
      AND p.is_public IS TRUE
      AND EXISTS (
          SELECT 1
          FROM auth.users u
          WHERE u.id = c.user_id
            AND u.deleted_at IS NULL
            AND (
                u.banned_until IS NULL
                OR u.banned_until <= now()
            )
      )
      AND public.can_view_published_collection(c.user_id);
$function$;

REVOKE ALL ON FUNCTION
    public.get_public_shared_collection(uuid)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_public_shared_collection(uuid)
    TO anon;

COMMIT;
