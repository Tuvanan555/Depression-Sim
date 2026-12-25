-- ══════════════════════════════════════════════════════════════
--  PHASE 2 MIGRATION
--  Community feed · Anonymous posts · Reactions · Friends + 1-on-1 chat
--  Safety (risk keyword filter, reports, admin realtime alerts) · Avatars
--
--  ต้องรัน migration_phase1.sql มาก่อน (ใช้ is_admin())
--  รันซ้ำได้ปลอดภัย (idempotent)
-- ══════════════════════════════════════════════════════════════

-- ══════════════════════════════════════════
--  0) ตัวตรวจข้อความเสี่ยงสูง (ฝั่งเซิร์ฟเวอร์ — ข้ามไม่ได้)
--     เพิ่ม/ลดคำได้ที่ regex นี้
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION risk_match(t TEXT) RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(t ~* '(ฆ่าตัวตาย|อยากตาย|ไม่อยากมีชีวิต|ไม่อยากอยู่ต่อ|ทำร้ายตัวเอง|จบชีวิต|ปลิดชีวิต|suicide|kill myself|end my life|self[- ]?harm|want to die)', FALSE);
$$;

-- ══════════════════════════════════════════
--  1) แจ้งเตือนสำหรับแอดมิน (รายงานจากผู้ใช้ + ข้อความเสี่ยงสูง)
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS alerts (
  id          BIGSERIAL PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('report','risk')),
  ref_type    TEXT NOT NULL CHECK (ref_type IN ('post','message')),
  ref_id      BIGINT NOT NULL,
  user_id     UUID REFERENCES auth.users ON DELETE SET NULL,   -- เจ้าของเนื้อหา
  reporter_id UUID REFERENCES auth.users ON DELETE SET NULL,
  reason      TEXT,
  excerpt     TEXT,                                            -- สำเนาข้อความ ≤ 300 ตัวอักษร
  handled     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_alert_report_once
  ON alerts (reporter_id, ref_type, ref_id) WHERE kind = 'report';
CREATE INDEX IF NOT EXISTS idx_alerts_open ON alerts (handled, created_at DESC);
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin read alerts" ON alerts;
CREATE POLICY "Admin read alerts" ON alerts FOR SELECT TO authenticated USING (is_admin());

-- ══════════════════════════════════════════
--  2) โพสต์ชุมชน
--     posts       = สาธารณะ (ไม่มี user_id → โพสต์นิรนามไม่รั่วตัวตน)
--     post_owner  = ความลับ เข้าถึงผ่าน SECURITY DEFINER เท่านั้น
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS posts (
  id            BIGSERIAL PRIMARY KEY,
  content       TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
  is_anonymous  BOOLEAN NOT NULL DEFAULT FALSE,
  author_name   TEXT,
  author_avatar TEXT,
  is_hidden     BOOLEAN NOT NULL DEFAULT FALSE,   -- ถูกกักไว้รอแอดมินตรวจ
  heart_count   INTEGER NOT NULL DEFAULT 0,
  flower_count  INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_posts_feed ON posts (created_at DESC) WHERE NOT is_hidden;

CREATE TABLE IF NOT EXISTS post_owner (
  post_id BIGINT PRIMARY KEY REFERENCES posts ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_post_owner_user ON post_owner (user_id);

CREATE TABLE IF NOT EXISTS post_reactions (
  post_id BIGINT NOT NULL REFERENCES posts ON DELETE CASCADE,
  user_id UUID   NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  kind    TEXT   NOT NULL CHECK (kind IN ('heart','flower')),
  PRIMARY KEY (post_id, user_id, kind)
);

ALTER TABLE posts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_owner     ENABLE ROW LEVEL SECURITY;   -- ไม่มี policy = ปิดสนิท
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read visible posts" ON posts;
DROP POLICY IF EXISTS "Admin delete posts" ON posts;
CREATE POLICY "Read visible posts" ON posts FOR SELECT TO authenticated USING (NOT is_hidden OR is_admin());
CREATE POLICY "Admin delete posts" ON posts FOR DELETE TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "Read own reactions" ON post_reactions;
CREATE POLICY "Read own reactions" ON post_reactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- โพสต์: กรองคำเสี่ยง + จำกัดความถี่ + เก็บชื่อผู้เขียนเฉพาะเมื่อไม่นิรนาม
CREATE OR REPLACE FUNCTION create_post(p_content TEXT, p_anon BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_txt TEXT := btrim(COALESCE(p_content, ''));
  v_risky BOOLEAN;
  prof users_profile%ROWTYPE;
  v_id BIGINT;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'not_authenticated'); END IF;
  SELECT * INTO prof FROM users_profile WHERE id = v_uid;
  IF NOT FOUND OR COALESCE(prof.is_banned, FALSE) THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;
  IF char_length(v_txt) NOT BETWEEN 1 AND 1000 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_length');
  END IF;
  IF (SELECT COUNT(*) FROM post_owner o JOIN posts p ON p.id = o.post_id
       WHERE o.user_id = v_uid AND p.created_at > NOW() - INTERVAL '10 minutes') >= 5 THEN
    RETURN jsonb_build_object('success', false, 'error', 'rate_limited');
  END IF;

  v_risky := risk_match(v_txt);
  INSERT INTO posts (content, is_anonymous, author_name, author_avatar, is_hidden)
  VALUES (v_txt, p_anon,
          CASE WHEN p_anon THEN NULL ELSE COALESCE(prof.display_name, prof.username) END,
          CASE WHEN p_anon THEN NULL ELSE prof.avatar_url END,
          v_risky)
  RETURNING id INTO v_id;
  INSERT INTO post_owner (post_id, user_id) VALUES (v_id, v_uid);

  IF v_risky THEN
    INSERT INTO alerts (kind, ref_type, ref_id, user_id, reason, excerpt)
    VALUES ('risk', 'post', v_id, v_uid, 'พบคำเสี่ยงสูง — โพสต์ถูกกักรอตรวจ', LEFT(v_txt, 300));
  END IF;
  RETURN jsonb_build_object('success', true, 'id', v_id, 'status', CASE WHEN v_risky THEN 'held' ELSE 'published' END);
END $$;

CREATE OR REPLACE FUNCTION toggle_reaction(p_post BIGINT, p_kind TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid UUID := auth.uid(); v_on BOOLEAN; v_col TEXT;
BEGIN
  IF v_uid IS NULL OR p_kind NOT IN ('heart','flower') THEN RETURN jsonb_build_object('success', false); END IF;
  IF NOT EXISTS (SELECT 1 FROM posts WHERE id = p_post AND NOT is_hidden) THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_found');
  END IF;
  IF EXISTS (SELECT 1 FROM post_reactions WHERE post_id = p_post AND user_id = v_uid AND kind = p_kind) THEN
    DELETE FROM post_reactions WHERE post_id = p_post AND user_id = v_uid AND kind = p_kind;
    v_on := FALSE;
  ELSE
    INSERT INTO post_reactions (post_id, user_id, kind) VALUES (p_post, v_uid, p_kind);
    v_on := TRUE;
  END IF;
  IF p_kind = 'heart' THEN
    UPDATE posts SET heart_count = GREATEST(0, heart_count + CASE WHEN v_on THEN 1 ELSE -1 END) WHERE id = p_post;
  ELSE
    UPDATE posts SET flower_count = GREATEST(0, flower_count + CASE WHEN v_on THEN 1 ELSE -1 END) WHERE id = p_post;
  END IF;
  RETURN jsonb_build_object('success', true, 'active', v_on);
END $$;

CREATE OR REPLACE FUNCTION my_post_ids() RETURNS SETOF BIGINT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT post_id FROM post_owner WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION delete_my_post(p_id BIGINT) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM post_owner WHERE post_id = p_id AND user_id = auth.uid()) THEN RETURN FALSE; END IF;
  DELETE FROM posts WHERE id = p_id;
  RETURN TRUE;
END $$;

-- ══════════════════════════════════════════
--  3) เพื่อน + แชทส่วนตัว 1-on-1
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS friendships (
  id         BIGSERIAL PRIMARY KEY,
  requester  UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  addressee  UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (requester <> addressee)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_friend_pair
  ON friendships (LEAST(requester, addressee), GREATEST(requester, addressee));
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "See own friendships"   ON friendships;
DROP POLICY IF EXISTS "Send friend request"   ON friendships;
DROP POLICY IF EXISTS "Accept friend request" ON friendships;
DROP POLICY IF EXISTS "Remove friendship"     ON friendships;
CREATE POLICY "See own friendships"   ON friendships FOR SELECT TO authenticated USING (auth.uid() IN (requester, addressee));
CREATE POLICY "Send friend request"   ON friendships FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester AND status = 'pending');
CREATE POLICY "Accept friend request" ON friendships FOR UPDATE TO authenticated USING (auth.uid() = addressee) WITH CHECK (auth.uid() = addressee);
CREATE POLICY "Remove friendship"     ON friendships FOR DELETE TO authenticated USING (auth.uid() IN (requester, addressee));
REVOKE UPDATE ON friendships FROM authenticated, anon;
GRANT UPDATE (status) ON friendships TO authenticated;

CREATE OR REPLACE FUNCTION are_friends(a UUID, b UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM friendships WHERE status = 'accepted'
                 AND ((requester = a AND addressee = b) OR (requester = b AND addressee = a)));
$$;

CREATE TABLE IF NOT EXISTS messages (
  id          BIGSERIAL PRIMARY KEY,
  sender_id   UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  content     TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  flagged     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages (sender_id, receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_rcv  ON messages (receiver_id, created_at DESC);
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read own messages" ON messages;
DROP POLICY IF EXISTS "Send to friends"   ON messages;
CREATE POLICY "Read own messages" ON messages FOR SELECT TO authenticated USING (auth.uid() IN (sender_id, receiver_id));
CREATE POLICY "Send to friends"   ON messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND are_friends(sender_id, receiver_id));

-- ติดธง + แจ้งเตือนแอดมินเมื่อข้อความมีคำเสี่ยง (ข้อความยังส่งถึงเพื่อนตามปกติ)
CREATE OR REPLACE FUNCTION messages_before_insert() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN NEW.flagged := risk_match(NEW.content); RETURN NEW; END $$;
DROP TRIGGER IF EXISTS trg_messages_before ON messages;
CREATE TRIGGER trg_messages_before BEFORE INSERT ON messages FOR EACH ROW EXECUTE FUNCTION messages_before_insert();

CREATE OR REPLACE FUNCTION messages_after_insert() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.flagged THEN
    INSERT INTO alerts (kind, ref_type, ref_id, user_id, reason, excerpt)
    VALUES ('risk', 'message', NEW.id, NEW.sender_id, 'พบคำเสี่ยงสูงในแชทส่วนตัว', LEFT(NEW.content, 300));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_messages_after ON messages;
CREATE TRIGGER trg_messages_after AFTER INSERT ON messages FOR EACH ROW EXECUTE FUNCTION messages_after_insert();

-- ค้นหาผู้ใช้เพื่อแอดเพื่อน (คืนเฉพาะข้อมูลสาธารณะ)
CREATE OR REPLACE FUNCTION find_users(p_query TEXT)
RETURNS TABLE (id UUID, name TEXT, avatar_url TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, COALESCE(p.display_name, p.username), p.avatar_url
    FROM users_profile p
   WHERE auth.uid() IS NOT NULL AND p.id <> auth.uid() AND NOT COALESCE(p.is_banned, FALSE)
     AND char_length(btrim(p_query)) >= 2
     AND (p.username ILIKE '%' || btrim(p_query) || '%' OR p.display_name ILIKE '%' || btrim(p_query) || '%')
   LIMIT 10;
$$;

CREATE OR REPLACE FUNCTION my_friends()
RETURNS TABLE (friendship_id BIGINT, friend_id UUID, name TEXT, avatar_url TEXT, status TEXT, incoming BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id,
         CASE WHEN f.requester = auth.uid() THEN f.addressee ELSE f.requester END,
         COALESCE(p.display_name, p.username), p.avatar_url, f.status,
         f.addressee = auth.uid()
    FROM friendships f
    JOIN users_profile p ON p.id = CASE WHEN f.requester = auth.uid() THEN f.addressee ELSE f.requester END
   WHERE auth.uid() IN (f.requester, f.addressee)
   ORDER BY f.created_at DESC;
$$;

-- ══════════════════════════════════════════
--  4) รายงานโพสต์/ข้อความ → แจ้งเตือนแอดมิน
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION report_content(p_type TEXT, p_id BIGINT, p_reason TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid UUID := auth.uid(); v_owner UUID; v_text TEXT;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('success', false); END IF;
  IF p_type = 'post' THEN
    SELECT p.content, o.user_id INTO v_text, v_owner
      FROM posts p JOIN post_owner o ON o.post_id = p.id WHERE p.id = p_id AND NOT p.is_hidden;
  ELSIF p_type = 'message' THEN
    SELECT content, sender_id INTO v_text, v_owner FROM messages
     WHERE id = p_id AND v_uid IN (sender_id, receiver_id);
  ELSE
    RETURN jsonb_build_object('success', false);
  END IF;
  IF v_text IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'not_found'); END IF;
  INSERT INTO alerts (kind, ref_type, ref_id, user_id, reporter_id, reason, excerpt)
  VALUES ('report', p_type, p_id, v_owner, v_uid, LEFT(COALESCE(NULLIF(btrim(p_reason), ''), 'ไม่ระบุเหตุผล'), 200), LEFT(v_text, 300))
  ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('success', true);
END $$;

-- ══════════════════════════════════════════
--  5) แอดมิน: จัดการแจ้งเตือน
--     delete  = ลบโพสต์  |  approve = ปล่อยโพสต์ที่ถูกกัก  |  dismiss = ปิดเรื่อง
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION admin_moderate(p_alert BIGINT, p_action TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a alerts%ROWTYPE;
BEGIN
  IF NOT is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  SELECT * INTO a FROM alerts WHERE id = p_alert;
  IF NOT FOUND THEN RETURN; END IF;
  IF a.ref_type = 'post' THEN
    IF p_action = 'delete' THEN DELETE FROM posts WHERE id = a.ref_id;
    ELSIF p_action = 'approve' THEN UPDATE posts SET is_hidden = FALSE WHERE id = a.ref_id;
    END IF;
  END IF;
  UPDATE alerts SET handled = TRUE WHERE ref_type = a.ref_type AND ref_id = a.ref_id;
END $$;

-- ══════════════════════════════════════════
--  6) รูปโปรไฟล์ (Storage bucket "avatars")
-- ══════════════════════════════════════════
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "Avatars public read"   ON storage.objects;
DROP POLICY IF EXISTS "Avatars own upload"    ON storage.objects;
DROP POLICY IF EXISTS "Avatars own update"    ON storage.objects;
DROP POLICY IF EXISTS "Avatars own delete"    ON storage.objects;
CREATE POLICY "Avatars public read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Avatars own upload"  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Avatars own update"  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Avatars own delete"  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ══════════════════════════════════════════
--  7) สิทธิ์เรียกฟังก์ชัน + Realtime
-- ══════════════════════════════════════════
DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'create_post(text,boolean)', 'toggle_reaction(bigint,text)', 'my_post_ids()', 'delete_my_post(bigint)',
    'find_users(text)', 'my_friends()', 'report_content(text,bigint,text)', 'admin_moderate(bigint,text)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION are_friends(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION are_friends(UUID, UUID) TO authenticated;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['posts', 'messages', 'alerts', 'friendships'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE %I', t);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;
