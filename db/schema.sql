-- MA Sports Fans database (Neon Postgres). Safe to run more than once.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS fans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  email text,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  favourite_team text,
  city text,
  wallet_balance numeric(12,2) NOT NULL DEFAULT 0 CHECK (wallet_balance >= 0),
  loyalty_points integer NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS fans_username_lower ON fans (lower(username));

CREATE TABLE IF NOT EXISTS tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id uuid NOT NULL REFERENCES fans(id) ON DELETE CASCADE,
  event_ref text NOT NULL,
  event_title text NOT NULL,
  event_when text,
  venue text,
  zone text,
  qty integer NOT NULL CHECK (qty > 0),
  total numeric(12,2) NOT NULL,
  code text NOT NULL,
  status text NOT NULL DEFAULT 'valid',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tickets_fan ON tickets (fan_id, created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id uuid NOT NULL REFERENCES fans(id) ON DELETE CASCADE,
  items jsonb NOT NULL,
  total numeric(12,2) NOT NULL,
  points_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_fan ON orders (fan_id, created_at DESC);

CREATE TABLE IF NOT EXISTS activity (
  id bigserial PRIMARY KEY,
  fan_id uuid NOT NULL REFERENCES fans(id) ON DELETE CASCADE,
  kind text NOT NULL,
  text text NOT NULL,
  points integer NOT NULL DEFAULT 0,
  amount numeric(12,2),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS activity_fan ON activity (fan_id, created_at DESC);

CREATE TABLE IF NOT EXISTS articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id uuid REFERENCES fans(id) ON DELETE SET NULL,
  title text NOT NULL,
  summary text NOT NULL,
  body jsonb NOT NULL DEFAULT '[]',
  image text,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS articles_pub ON articles (published, created_at DESC);

CREATE TABLE IF NOT EXISTS fan_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id uuid NOT NULL REFERENCES fans(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 400),
  match_ref text,
  likes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS fan_posts_new ON fan_posts (created_at DESC);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id uuid NOT NULL REFERENCES fan_posts(id) ON DELETE CASCADE,
  fan_id uuid NOT NULL REFERENCES fans(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, fan_id)
);

-- Demo fan used by the "Fans / fans" login. It is not an admin.
-- To make someone an admin, run: UPDATE fans SET is_admin = true WHERE username = 'yourname';
