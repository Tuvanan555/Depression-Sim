-- ══════════════════════════════════════════════════════════════
--  PHASE 1 MIGRATION
--  Roles/Admin · Streak + Streak Freeze + Hope Coins · Glossary · AI usage
--
--  วิธีใช้: Supabase Dashboard → SQL Editor → วางทั้งไฟล์ → Run
--  รันซ้ำได้ปลอดภัย (idempotent)
--  ต้องรัน sql/migration_missing_columns.sql มาก่อน (ถ้ายังไม่เคยรัน)
--
--  ⚠️ หลังรันเสร็จ ให้ตั้งตัวเองเป็นแอดมินด้วยคำสั่งท้ายไฟล์ (หัวข้อ 9)
-- ══════════════════════════════════════════════════════════════


-- ══════════════════════════════════════════
--  1) users_profile: คอลัมน์ใหม่
-- ══════════════════════════════════════════
ALTER TABLE users_profile
  ADD COLUMN IF NOT EXISTS role               TEXT NOT NULL DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS is_banned          BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS display_name       TEXT,
  ADD COLUMN IF NOT EXISTS bio                TEXT,
  ADD COLUMN IF NOT EXISTS hope_coins         INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_count       INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak     INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_checkin       DATE,
  ADD COLUMN IF NOT EXISTS streak_freezes     INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS freeze_grant_month TEXT;

ALTER TABLE users_profile DROP CONSTRAINT IF EXISTS users_profile_role_check;
ALTER TABLE users_profile ADD CONSTRAINT users_profile_role_check CHECK (role IN ('user','admin'));


-- ══════════════════════════════════════════
--  2) ฟังก์ชันตรวจสิทธิ์แอดมิน
--     SECURITY DEFINER เพื่อไม่ให้เกิด RLS recursion บน users_profile
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT role = 'admin' FROM users_profile WHERE id = auth.uid()), FALSE);
$$;
REVOKE ALL ON FUNCTION is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;


-- ══════════════════════════════════════════
--  3) ป้องกันผู้ใช้แก้ role / coins / streak / is_banned ของตัวเอง
--     (RLS เดิมอนุญาต UPDATE ทั้งแถว → ต้องจำกัดระดับคอลัมน์)
--     ค่าเหล่านี้แก้ได้ผ่าน RPC (SECURITY DEFINER) ด้านล่างเท่านั้น
-- ══════════════════════════════════════════
REVOKE INSERT, UPDATE ON users_profile FROM authenticated, anon;

GRANT INSERT (id, username, email, avatar_url, provider, is_new_user,
              onboarding_done, pretest_done, created_at)
  ON users_profile TO authenticated;

GRANT UPDATE (username, email, avatar_url, display_name, bio, is_new_user,
              onboarding_done, pretest_done, play_session)
  ON users_profile TO authenticated;

DROP POLICY IF EXISTS "Admin read all profiles" ON users_profile;
CREATE POLICY "Admin read all profiles" ON users_profile
  FOR SELECT TO authenticated USING (is_admin());


-- ══════════════════════════════════════════
--  4) Daily Streak / Streak Freeze / Hope Coins
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS daily_checkins (
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  day     DATE NOT NULL,
  kind    TEXT NOT NULL DEFAULT 'checkin' CHECK (kind IN ('checkin','freeze')),
  PRIMARY KEY (user_id, day)
);
ALTER TABLE daily_checkins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own checkins" ON daily_checkins;
CREATE POLICY "Users read own checkins" ON daily_checkins
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- ไม่มี INSERT/UPDATE policy: เขียนได้ผ่าน daily_checkin() เท่านั้น

-- ค่าคงที่ของระบบ (ปรับได้ตรงนี้)
--   รางวัลเช็กอิน 10 coins · โบนัสครบ 7 วัน +50 · Streak Freeze ราคา 50 coins
--   โควตารายเดือน +2 freeze (สะสมได้ไม่เกิน 5)
CREATE OR REPLACE FUNCTION daily_checkin()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid     UUID := auth.uid();
  v_today   DATE := (NOW() AT TIME ZONE 'Asia/Bangkok')::DATE;
  v_month   TEXT := TO_CHAR(NOW() AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM');
  p         users_profile%ROWTYPE;
  v_gap     INT;
  v_missed  INT;
  v_used    INT := 0;
  v_streak  INT;
  v_coins   INT := 0;
  v_granted BOOLEAN := FALSE;
  v_broken  BOOLEAN := FALSE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_authenticated');
  END IF;

  SELECT * INTO p FROM users_profile WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'profile_not_found');
  END IF;

  -- โควตาพักผ่อนรายเดือน
  IF p.freeze_grant_month IS DISTINCT FROM v_month THEN
    p.streak_freezes := LEAST(5, p.streak_freezes + 2);
    p.freeze_grant_month := v_month;
    v_granted := TRUE;
  END IF;

  IF p.last_checkin = v_today THEN
    UPDATE users_profile
       SET streak_freezes = p.streak_freezes, freeze_grant_month = p.freeze_grant_month
     WHERE id = v_uid;
    RETURN jsonb_build_object(
      'success', true, 'already_checked_in', true,
      'streak', p.streak_count, 'longest', p.longest_streak,
      'freezes', p.streak_freezes, 'coins', p.hope_coins,
      'monthly_freeze_granted', v_granted);
  END IF;

  IF p.last_checkin IS NULL THEN
    v_streak := 1;
  ELSE
    v_gap := v_today - p.last_checkin;
    IF v_gap = 1 THEN
      v_streak := p.streak_count + 1;
    ELSE
      v_missed := v_gap - 1;  -- จำนวนวันที่ขาดไป
      IF v_missed <= p.streak_freezes THEN
        -- ใช้ Streak Freeze ครอบวันที่ขาด → สตรีคไม่ขาด ไม่ต้องโทษตัวเอง
        INSERT INTO daily_checkins (user_id, day, kind)
          SELECT v_uid, d::DATE, 'freeze'
            FROM generate_series(p.last_checkin + 1, v_today - 1, INTERVAL '1 day') AS d
          ON CONFLICT DO NOTHING;
        p.streak_freezes := p.streak_freezes - v_missed;
        v_used := v_missed;
        v_streak := p.streak_count + 1;
      ELSE
        v_streak := 1;
        v_broken := TRUE;
      END IF;
    END IF;
  END IF;

  v_coins := 10 + CASE WHEN v_streak % 7 = 0 THEN 50 ELSE 0 END;

  INSERT INTO daily_checkins (user_id, day, kind) VALUES (v_uid, v_today, 'checkin')
    ON CONFLICT DO NOTHING;

  UPDATE users_profile SET
    streak_count       = v_streak,
    longest_streak     = GREATEST(p.longest_streak, v_streak),
    last_checkin       = v_today,
    streak_freezes     = p.streak_freezes,
    freeze_grant_month = p.freeze_grant_month,
    hope_coins         = p.hope_coins + v_coins
  WHERE id = v_uid;

  RETURN jsonb_build_object(
    'success', true, 'already_checked_in', false,
    'streak', v_streak, 'longest', GREATEST(p.longest_streak, v_streak),
    'freezes', p.streak_freezes, 'freezes_used', v_used,
    'coins', p.hope_coins + v_coins, 'coins_earned', v_coins,
    'streak_broken', v_broken, 'monthly_freeze_granted', v_granted);
END;
$$;
REVOKE ALL ON FUNCTION daily_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION daily_checkin() TO authenticated;


CREATE OR REPLACE FUNCTION buy_streak_freeze()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid   UUID := auth.uid();
  v_cost  CONSTANT INT := 50;
  v_max   CONSTANT INT := 5;
  p       users_profile%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_authenticated');
  END IF;
  SELECT * INTO p FROM users_profile WHERE id = v_uid FOR UPDATE;
  IF p.streak_freezes >= v_max THEN
    RETURN jsonb_build_object('success', false, 'error', 'max_freezes');
  END IF;
  IF p.hope_coins < v_cost THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_enough_coins', 'need', v_cost);
  END IF;
  UPDATE users_profile
     SET hope_coins = hope_coins - v_cost, streak_freezes = streak_freezes + 1
   WHERE id = v_uid;
  RETURN jsonb_build_object('success', true,
    'coins', p.hope_coins - v_cost, 'freezes', p.streak_freezes + 1);
END;
$$;
REVOKE ALL ON FUNCTION buy_streak_freeze() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION buy_streak_freeze() TO authenticated;


-- ══════════════════════════════════════════
--  5) Glossary (สารานุกรมคำศัพท์สุขภาพจิต)
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS glossary (
  id         SERIAL PRIMARY KEY,
  term       TEXT NOT NULL UNIQUE,
  term_th    TEXT,
  definition TEXT NOT NULL,
  category   TEXT
);
ALTER TABLE glossary ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read glossary" ON glossary;
DROP POLICY IF EXISTS "Admin manage glossary" ON glossary;
CREATE POLICY "Public read glossary" ON glossary FOR SELECT USING (true);
CREATE POLICY "Admin manage glossary" ON glossary FOR ALL TO authenticated
  USING (is_admin()) WITH CHECK (is_admin());

INSERT INTO glossary (term, term_th, definition, category) VALUES
('CBT', 'จิตบำบัดแนวคิด-พฤติกรรม', 'Cognitive Behavioral Therapy — การบำบัดที่ช่วยให้ตระหนักและปรับความคิดบิดเบือน แล้วเปลี่ยนพฤติกรรมที่ทำให้อาการแย่ลง ได้ผลดีในการรักษาโรคซึมเศร้า', 'การรักษา'),
('Anhedonia', 'ภาวะสิ้นยินดี', 'การสูญเสียความสามารถในการรู้สึกสุขหรือเพลิดเพลินกับสิ่งที่เคยชอบ เป็นอาการแกนหลักข้อหนึ่งของโรคซึมเศร้า', 'อาการ'),
('SSRIs', 'ยากลุ่มยับยั้งการดูดซึมกลับเซโรโทนิน', 'ยาต้านซึมเศร้ากลุ่มที่นิยมใช้ ช่วยให้เซโรโทนินในสมองออกฤทธิ์ได้นานขึ้น ต้องกินต่อเนื่อง 2-4 สัปดาห์จึงเห็นผล และห้ามหยุดยาเองโดยไม่ปรึกษาแพทย์', 'การรักษา'),
('Panic Attack', 'อาการแพนิก', 'ภาวะที่ร่างกายตื่นตระหนกอย่างรุนแรงเฉียบพลัน เช่น ใจสั่น หายใจไม่ทัน เหงื่อแตก รู้สึกกลัวจะเสียการควบคุม มักหายเองภายในไม่กี่นาที แต่น่ากลัวมาก', 'อาการ'),
('Serotonin', 'เซโรโทนิน', 'สารสื่อประสาทที่เกี่ยวข้องกับอารมณ์ การนอน และความอยากอาหาร ระดับที่ลดลงสัมพันธ์กับโรคซึมเศร้า', 'ชีวภาพ'),
('Norepinephrine', 'นอร์เอพิเนฟริน', 'สารสื่อประสาทที่เกี่ยวข้องกับความตื่นตัว พลังงาน และสมาธิ ระดับที่ลดลงพบในผู้ป่วยโรคซึมเศร้า', 'ชีวภาพ'),
('HPA axis', 'แกนไฮโปทาลามัส-ต่อมใต้สมอง-ต่อมหมวกไต', 'ระบบตอบสนองต่อความเครียดของร่างกาย เมื่อทำงานมากเกินไปจากความเครียดเรื้อรังจะทำให้ cortisol สูงผิดปกติ', 'ชีวภาพ'),
('Cortisol', 'คอร์ติซอล', 'ฮอร์โมนความเครียดที่หลั่งจากต่อมหมวกไต หากสูงต่อเนื่องส่งผลต่ออารมณ์ การนอน และภูมิคุ้มกัน', 'ชีวภาพ'),
('Cognitive Triad', 'สามมุมมองเชิงลบของ Beck', 'การมองเชิงลบต่อ 3 เรื่อง ได้แก่ ตนเอง ประสบการณ์/โลก และอนาคต เป็นแกนความคิดของผู้ป่วยโรคซึมเศร้าตามทฤษฎีของ Aaron Beck', 'จิตวิทยา'),
('Learned Helplessness', 'ภาวะสิ้นหวังจากการเรียนรู้', 'ความเชื่อว่าไม่ว่าจะพยายามอย่างไรก็ไม่ได้ผล เกิดจากการเผชิญเหตุการณ์ที่ควบคุมไม่ได้ซ้ำๆ จนหยุดพยายามไปเอง', 'จิตวิทยา'),
('Rumination', 'การคิดวนเวียน', 'การคิดซ้ำๆ วนอยู่กับความเศร้า ความผิดพลาด หรือปัญหาเดิมๆ โดยไม่นำไปสู่ทางออก ทำให้อาการซึมเศร้ารุนแรงและยาวนานขึ้น', 'จิตวิทยา'),
('Cognitive Distortion', 'ความคิดบิดเบือน', 'รูปแบบการคิดที่ไม่ตรงกับความเป็นจริง เช่น สรุปเหมาเข่ง คิดแบบขาว-ดำ โทษตัวเองทุกเรื่อง เป็นเป้าหมายหลักของ CBT', 'จิตวิทยา'),
('Personalization', 'การโยงทุกอย่างเข้าตัวเอง', 'ความคิดบิดเบือนแบบหนึ่ง คือเชื่อว่าเหตุการณ์ภายนอกเกิดจากตนเองหรือเกี่ยวกับตนเอง ทั้งที่ไม่เกี่ยว', 'จิตวิทยา'),
('Psychomotor Retardation', 'การเคลื่อนไหวและความคิดช้าลง', 'อาการทางกายที่ทำให้พูดช้า เคลื่อนไหวช้า คิดช้า เกิดจากการทำงานของสมองและระบบประสาทที่ช้าลงในโรคซึมเศร้า', 'อาการ'),
('Insomnia', 'ภาวะนอนไม่หลับ', 'นอนหลับยาก หลับไม่สนิท หรือตื่นเร็วกว่าปกติ พบบ่อยในผู้ป่วยโรคซึมเศร้า (บางรายเป็นนอนมากเกินไป — Hypersomnia)', 'อาการ'),
('Psychotherapy', 'จิตบำบัด', 'การรักษาด้วยการพูดคุยกับผู้เชี่ยวชาญ เพื่อทำความเข้าใจและจัดการอารมณ์ ความคิด และพฤติกรรม', 'การรักษา'),
('IPT', 'จิตบำบัดสัมพันธภาพระหว่างบุคคล', 'Interpersonal Therapy — การบำบัดที่เน้นแก้ปัญหาความสัมพันธ์ การสูญเสีย และบทบาททางสังคม ซึ่งเชื่อมโยงกับอาการซึมเศร้า', 'การรักษา'),
('Mindfulness', 'การมีสติรู้ตัว', 'การฝึกใส่ใจกับปัจจุบันขณะโดยไม่ตัดสิน ช่วยลดการคิดวนเวียนและความเครียด', 'การดูแลตนเอง'),
('Rejection Sensitivity', 'ความไวต่อการถูกปฏิเสธ', 'แนวโน้มที่จะคาดการณ์ รับรู้ และตอบสนองรุนแรงต่อสัญญาณว่าถูกปฏิเสธ แม้สัญญาณนั้นจะคลุมเครือ', 'จิตวิทยา'),
('Support Network', 'เครือข่ายสนับสนุน', 'กลุ่มคนที่ช่วยเหลือทางใจและทางปฏิบัติ เช่น ครอบครัว เพื่อน ผู้เชี่ยวชาญ ช่วยลดความรู้สึกโดดเดี่ยวและเร่งการฟื้นตัว', 'การดูแลตนเอง'),
('Empathy', 'ความเห็นอกเห็นใจ', 'ความสามารถในการเข้าใจและรับรู้ความรู้สึกของผู้อื่นโดยไม่ตัดสิน เป็นหัวใจของการดูแลผู้ที่มีภาวะซึมเศร้า', 'การดูแลผู้อื่น'),
('Active Listening', 'การฟังอย่างตั้งใจ', 'การฟังโดยใส่ใจทั้งคำพูดและความรู้สึก สะท้อนกลับสิ่งที่ได้ยิน และไม่รีบให้คำแนะนำหรือตัดสิน', 'การดูแลผู้อื่น'),
('Major Depressive Disorder', 'โรคซึมเศร้า', 'ความผิดปกติทางอารมณ์ที่มีอาการต่อเนื่องอย่างน้อย 2 สัปดาห์ กระทบการใช้ชีวิตประจำวัน ต้องมีอย่างน้อย 1 ใน 2 อาการหลัก คืออารมณ์เศร้าหรือสิ้นยินดี', 'อาการ'),
('Relapse', 'การกลับเป็นซ้ำ', 'การที่อาการซึมเศร้ากลับมาอีกหลังดีขึ้นแล้ว การรักษาต่อเนื่องและสังเกตสัญญาณเตือนช่วยลดโอกาสเกิดซ้ำ', 'การรักษา')
ON CONFLICT (term) DO NOTHING;


-- ══════════════════════════════════════════
--  6) AI Chatbot usage (Token Monitor)
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS ai_usage (
  id                BIGSERIAL PRIMARY KEY,
  user_id           UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  prompt_tokens     INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens      INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage (user_id, created_at DESC);
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users log own ai usage" ON ai_usage;
DROP POLICY IF EXISTS "Users read own ai usage" ON ai_usage;
DROP POLICY IF EXISTS "Admin read ai usage" ON ai_usage;
CREATE POLICY "Users log own ai usage"  ON ai_usage FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own ai usage" ON ai_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin read ai usage"     ON ai_usage FOR SELECT TO authenticated USING (is_admin());


-- ══════════════════════════════════════════
--  7) Admin: จัดการข้อสอบ
--     (questions เดิมเปิดอ่านสาธารณะ — เพิ่มสิทธิ์เขียนเฉพาะแอดมิน)
-- ══════════════════════════════════════════
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin insert questions" ON questions;
DROP POLICY IF EXISTS "Admin update questions" ON questions;
DROP POLICY IF EXISTS "Admin delete questions" ON questions;
CREATE POLICY "Admin insert questions" ON questions FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "Admin update questions" ON questions FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin delete questions" ON questions FOR DELETE TO authenticated USING (is_admin());

-- ข้อสอบที่แอดมินเพิ่มอาจไม่ระบุ question_order → ปรับ UNIQUE ให้ไม่ชนกันเอง
-- (ใช้ MAX+1 ฝั่ง client อยู่แล้ว) และให้ sequence ของ id ไม่ซ้ำกับข้อมูล seed
SELECT setval(pg_get_serial_sequence('questions','id'), COALESCE((SELECT MAX(id) FROM questions), 1));


-- ══════════════════════════════════════════
--  8) Admin RPCs
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION admin_set_ban(p_user UUID, p_banned BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF p_user = auth.uid() THEN RAISE EXCEPTION 'cannot_ban_self'; END IF;
  UPDATE users_profile SET is_banned = p_banned WHERE id = p_user;
END;
$$;
REVOKE ALL ON FUNCTION admin_set_ban(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_set_ban(UUID, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION admin_ai_usage_summary()
RETURNS TABLE (
  user_id UUID, username TEXT, email TEXT,
  messages BIGINT, tokens BIGINT, last_used TIMESTAMPTZ
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
    SELECT u.user_id, p.username, p.email,
           COUNT(*)::BIGINT, COALESCE(SUM(u.total_tokens),0)::BIGINT, MAX(u.created_at)
      FROM ai_usage u
      LEFT JOIN users_profile p ON p.id = u.user_id
     GROUP BY u.user_id, p.username, p.email
     ORDER BY 5 DESC;
END;
$$;
REVOKE ALL ON FUNCTION admin_ai_usage_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION admin_ai_usage_summary() TO authenticated;


-- ══════════════════════════════════════════
--  9) ตั้งตัวเองเป็นแอดมิน  (รันแยกครั้งเดียว หลังสมัครบัญชีผ่านหน้าเว็บแล้ว)
--     แก้อีเมลให้เป็นของคุณ แล้วเอาเครื่องหมาย -- ออก
-- ══════════════════════════════════════════
-- UPDATE users_profile SET role = 'admin' WHERE email = 'your-admin@example.com';
