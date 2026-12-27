import { query } from "./db";

export type PublicBook = {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  genre: string;
  tags: string[];
  price_kobo: number;
  is_free: boolean;
  status: string;
  pages: number;
  language: string;
  cover_file_id: string | null;
  samples: { title: string; content: string }[];
  author_id: string;
  author_name: string;
  author_slug: string;
  published_at: string | null;
  created_at: string;
  rating: number;
  review_count: number;
  sales_count: number;
};

const BOOK_SELECT = `
  select b.id, b.title, b.slug, b.subtitle, b.description, b.genre, b.tags, b.price_kobo, b.is_free,
         b.status, b.pages, b.language, b.cover_file_id, b.samples, b.author_id, b.published_at, b.created_at,
         coalesce(u.pen_name, u.name) as author_name, u.slug as author_slug,
         coalesce((select avg(r.rating)::numeric(3,1) from reviews r where r.book_id = b.id), 0)::float as rating,
         coalesce((select count(*) from reviews r where r.book_id = b.id), 0)::int as review_count,
         coalesce((select count(*) from orders o where o.book_id = b.id and o.status = 'paid'), 0)::int as sales_count
  from books b join users u on u.id = b.author_id
`;

export async function listPublishedBooks(opts: {
  q?: string;
  genre?: string;
  sort?: string;
  page?: number;
  perPage?: number;
  authorId?: string;
  freeOnly?: boolean;
}): Promise<{ books: PublicBook[]; total: number; page: number; pages: number }> {
  const perPage = Math.min(24, Math.max(1, opts.perPage ?? 12));
  const page = Math.max(1, opts.page ?? 1);
  const where: string[] = ["b.status = 'published'"];
  const params: unknown[] = [];
  if (opts.q) {
    params.push(`%${opts.q}%`);
    where.push(`(b.title ilike $${params.length} or b.description ilike $${params.length} or u.name ilike $${params.length} or u.pen_name ilike $${params.length} or exists (select 1 from unnest(b.tags) t where t ilike $${params.length}))`);
  }
  if (opts.genre) {
    params.push(opts.genre);
    where.push(`b.genre = $${params.length}`);
  }
  if (opts.freeOnly) where.push("(b.is_free = true or b.price_kobo = 0)");
  if (opts.authorId) {
    params.push(opts.authorId);
    where.push(`b.author_id = $${params.length}`);
  }
  const order =
    opts.sort === "price-low"
      ? "b.is_free desc, b.price_kobo asc, b.published_at desc"
      : opts.sort === "price-high"
        ? "b.price_kobo desc, b.published_at desc"
        : opts.sort === "rating"
          ? "rating desc, b.published_at desc"
          : "b.published_at desc nulls last, b.created_at desc";
  const whereSql = where.join(" and ");
  const totalRows = await query<{ n: number }>(
    `select count(*)::int as n from books b join users u on u.id = b.author_id where ${whereSql}`,
    params,
  );
  const total = totalRows[0]?.n ?? 0;
  const rows = await query<PublicBook>(
    `${BOOK_SELECT} where ${whereSql} order by ${order} limit ${perPage} offset ${(page - 1) * perPage}`,
    params,
  );
  return { books: rows, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getBookBySlug(slug: string): Promise<PublicBook | null> {
  const rows = await query<PublicBook>(`${BOOK_SELECT} where b.slug = $1 limit 1`, [slug]);
  return rows[0] ?? null;
}

export async function getFeaturedBooks(limit = 6): Promise<PublicBook[]> {
  const { books } = await listPublishedBooks({ sort: "rating", perPage: limit });
  return books;
}

export async function getBookReviews(bookId: string, limit = 20) {
  return query<{
    id: string;
    rating: number;
    body: string;
    created_at: string;
    user_name: string;
    user_slug: string;
    avatar_file_id: string | null;
  }>(
    `select r.id, r.rating, r.body, r.created_at, coalesce(u.pen_name, u.name) as user_name, u.slug as user_slug, u.avatar_file_id
     from reviews r join users u on u.id = r.user_id
     where r.book_id = $1 order by r.created_at desc limit ${limit}`,
    [bookId],
  );
}

export async function listClubs() {
  return query<{
    id: string;
    name: string;
    slug: string;
    description: string;
    city: string;
    is_virtual: boolean;
    members: number;
    events: number;
  }>(
    `select c.*,
      (select count(*) from club_members m where m.club_id = c.id)::int as members,
      (select count(*) from club_events e where e.club_id = c.id)::int as events
     from clubs c order by members desc, c.created_at desc`,
  );
}

export async function listServices(opts: { q?: string; category?: string } = {}) {
  const where: string[] = ["l.status = 'active'"];
  const params: unknown[] = [];
  if (opts.category) {
    params.push(opts.category);
    where.push(`l.category = $${params.length}`);
  }
  if (opts.q) {
    params.push(`%${opts.q}%`);
    where.push(`(l.title ilike $${params.length} or l.description ilike $${params.length})`);
  }
  return query<{
    id: string;
    title: string;
    category: string;
    description: string;
    price_kobo: number;
    delivery_days: number;
    provider_id: string;
    provider_name: string;
    provider_slug: string;
    persona: string;
    avatar_file_id: string | null;
  }>(
    `select l.*, coalesce(u.pen_name, u.name) as provider_name, u.slug as provider_slug, u.primary_role as persona, u.avatar_file_id
     from service_listings l join users u on u.id = l.provider_id
     where ${where.join(" and ")} order by l.created_at desc limit 30`,
    params,
  );
}

export async function catalogStats() {
  const [books, authors, readers, sales] = await Promise.all([
    query<{ n: number }>("select count(*)::int as n from books where status = 'published'"),
    query<{ n: number }>("select count(distinct author_id)::int as n from books where status = 'published'"),
    query<{ n: number }>("select count(*)::int as n from users"),
    query<{ n: number }>("select count(*)::int as n from orders where status = 'paid'"),
  ]);
  return {
    books: books[0]?.n ?? 0,
    authors: authors[0]?.n ?? 0,
    readers: readers[0]?.n ?? 0,
    sales: sales[0]?.n ?? 0,
  };
}
