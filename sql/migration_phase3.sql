-- ══════════════════════════════════════════════════════════════
--  PHASE 3 MIGRATION
--  Hope Coins จากการผ่านด่าน · Zen Garden (สวนพักผ่อน)
--
--  ต้องรัน migration_phase1.sql มาก่อน (ใช้คอลัมน์ hope_coins)
--  รันซ้ำได้ปลอดภัย (idempotent)
-- ══════════════════════════════════════════════════════════════

-- ══════════════════════════════════════════
--  1) validate_and_complete_stage (เวอร์ชันปรับปรุง)
--     • ผู้ใช้ตรวจ/บันทึกได้เฉพาะ user_id ของตัวเอง (เดิมรับ user_id จาก client โดยไม่ตรวจ)
--     • ผ่านด่านครั้งแรก ได้ +20 Hope Coins (ผ่านซ้ำไม่ได้เหรียญ)
--     signature เดิมทุกอย่าง — โค้ดฝั่ง client ไม่ต้องแก้
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION validate_and_complete_stage(
  p_user_id UUID, p_chapter SMALLINT, p_stage SMALLINT, p_code TEXT
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_correct_code TEXT;
  v_already_done BOOLEAN;
  v_coins CONSTANT INT := 20;
BEGIN
  IF auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;

  SELECT code INTO v_correct_code FROM stage_codes WHERE chapter_id = p_chapter AND stage_id = p_stage;
  IF v_correct_code IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'stage_not_found');
  END IF;
  IF UPPER(btrim(p_code)) != UPPER(v_correct_code) THEN
    RETURN jsonb_build_object('success', false, 'error', 'wrong_code');
  END IF;

  SELECT completed INTO v_already_done FROM user_progress
   WHERE user_id = p_user_id AND chapter_id = p_chapter AND stage_id = p_stage;

  INSERT INTO user_progress (user_id, chapter_id, stage_id, completed, code_used, completed_at)
  VALUES (p_user_id, p_chapter, p_stage, true, UPPER(btrim(p_code)), NOW())
  ON CONFLICT (user_id, chapter_id, stage_id)
  DO UPDATE SET completed = true, code_used = UPPER(btrim(p_code)), completed_at = NOW();

  IF NOT COALESCE(v_already_done, FALSE) THEN
    UPDATE users_profile SET hope_coins = hope_coins + v_coins WHERE id = p_user_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'already_completed', COALESCE(v_already_done, false),
    'coins_earned', CASE WHEN COALESCE(v_already_done, FALSE) THEN 0 ELSE v_coins END);
END $$;
REVOKE ALL ON FUNCTION validate_and_complete_stage(UUID, SMALLINT, SMALLINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION validate_and_complete_stage(UUID, SMALLINT, SMALLINT, TEXT) TO authenticated;

-- ══════════════════════════════════════════
--  2) Zen Garden — สวน 6×6 ช่อง ซื้อ/วาง/เก็บของแต่งสวนด้วย Hope Coins
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS garden_items (
  user_id   UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  x         SMALLINT NOT NULL CHECK (x BETWEEN 0 AND 5),
  y         SMALLINT NOT NULL CHECK (y BETWEEN 0 AND 5),
  item_key  TEXT NOT NULL,
  placed_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, x, y)
);
ALTER TABLE garden_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read own garden" ON garden_items;
CREATE POLICY "Read own garden" ON garden_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- เขียนผ่าน RPC เท่านั้น (ต้องหักเหรียญควบคู่กัน)

-- ราคาของแต่งสวน (ต้องตรงกับ lib/garden.js)
CREATE OR REPLACE FUNCTION garden_price(k TEXT) RETURNS INT
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE k WHEN 'flower' THEN 20 WHEN 'tree' THEN 30 WHEN 'bamboo' THEN 35
                WHEN 'stone' THEN 40 WHEN 'lantern' THEN 50 WHEN 'pond' THEN 60 END;
$$;

CREATE OR REPLACE FUNCTION place_garden_item(p_item TEXT, p_x INT, p_y INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid UUID := auth.uid(); v_price INT := garden_price(p_item); v_coins INT;
BEGIN
  IF v_uid IS NULL OR v_price IS NULL OR p_x NOT BETWEEN 0 AND 5 OR p_y NOT BETWEEN 0 AND 5 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid');
  END IF;
  IF EXISTS (SELECT 1 FROM garden_items WHERE user_id = v_uid AND x = p_x AND y = p_y) THEN
    RETURN jsonb_build_object('success', false, 'error', 'occupied');
  END IF;
  SELECT hope_coins INTO v_coins FROM users_profile WHERE id = v_uid FOR UPDATE;
  IF v_coins IS NULL OR v_coins < v_price THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_enough_coins', 'need', v_price);
  END IF;
  UPDATE users_profile SET hope_coins = hope_coins - v_price WHERE id = v_uid;
  INSERT INTO garden_items (user_id, x, y, item_key) VALUES (v_uid, p_x, p_y, p_item);
  RETURN jsonb_build_object('success', true, 'coins', v_coins - v_price);
END $$;

-- เก็บของกลับคืนครึ่งราคา
CREATE OR REPLACE FUNCTION remove_garden_item(p_x INT, p_y INT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid UUID := auth.uid(); v_key TEXT; v_refund INT; v_coins INT;
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('success', false); END IF;
  DELETE FROM garden_items WHERE user_id = v_uid AND x = p_x AND y = p_y RETURNING item_key INTO v_key;
  IF v_key IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'empty'); END IF;
  v_refund := COALESCE(garden_price(v_key), 0) / 2;
  UPDATE users_profile SET hope_coins = hope_coins + v_refund WHERE id = v_uid RETURNING hope_coins INTO v_coins;
  RETURN jsonb_build_object('success', true, 'coins', v_coins, 'refund', v_refund);
END $$;

REVOKE ALL ON FUNCTION place_garden_item(TEXT, INT, INT), remove_garden_item(INT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION place_garden_item(TEXT, INT, INT), remove_garden_item(INT, INT) TO authenticated;
