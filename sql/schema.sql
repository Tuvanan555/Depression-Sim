-- ══════════════════════════════════════════════════════════════
--  DEPRESSION SIMULATION — Full Database Schema
--  Run this in Supabase SQL Editor (Dashboard → SQL Editor)
-- ══════════════════════════════════════════════════════════════

-- ══════════════════════════════════════════
--  TABLE: users_profile
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS users_profile (
  id              UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username        TEXT NOT NULL,
  email           TEXT,
  avatar_url      TEXT,
  provider        TEXT DEFAULT 'email'
                  CHECK (provider IN ('email', 'google')),
  is_new_user     BOOLEAN DEFAULT TRUE,
  onboarding_done BOOLEAN DEFAULT FALSE,
  pretest_done    BOOLEAN DEFAULT FALSE,
  play_session    SMALLINT DEFAULT 1,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_profile_updated_at ON users_profile;
CREATE TRIGGER trg_users_profile_updated_at
  BEFORE UPDATE ON users_profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE users_profile ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own profile" ON users_profile;
DROP POLICY IF EXISTS "Users update own profile" ON users_profile;
DROP POLICY IF EXISTS "Users insert own profile" ON users_profile;
CREATE POLICY "Users read own profile"   ON users_profile FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON users_profile FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON users_profile FOR INSERT WITH CHECK (auth.uid() = id);


-- ══════════════════════════════════════════
--  TABLE: user_progress
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS user_progress (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  chapter_id   SMALLINT NOT NULL,
  stage_id     SMALLINT NOT NULL,
  completed    BOOLEAN DEFAULT FALSE,
  code_used    TEXT,
  play_session SMALLINT DEFAULT 1,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, chapter_id, stage_id)
);

ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own progress" ON user_progress;
CREATE POLICY "Users manage own progress" ON user_progress FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_progress_user    ON user_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_progress_chapter ON user_progress (user_id, chapter_id);


-- ══════════════════════════════════════════
--  TABLE: test_results
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS test_results (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  chapter_id   SMALLINT,
  test_type    TEXT NOT NULL CHECK (test_type IN ('pre', 'post')),
  score        SMALLINT NOT NULL,
  total        SMALLINT NOT NULL,
  play_session SMALLINT DEFAULT 1,
  percentage  NUMERIC GENERATED ALWAYS AS
              (ROUND(score::NUMERIC / NULLIF(total,0) * 100, 1)) STORED,
  answers     JSONB,
  taken_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own test results" ON test_results;
CREATE POLICY "Users manage own test results" ON test_results FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_test_user ON test_results (user_id, chapter_id, test_type);


-- ══════════════════════════════════════════
--  TABLE: self_assessment
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS self_assessment (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  test_type    TEXT NOT NULL CHECK (test_type IN ('2Q','9Q','8Q')),
  score        SMALLINT NOT NULL,
  result_level TEXT,
  answers      JSONB,
  taken_at     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE self_assessment ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own assessments" ON self_assessment;
CREATE POLICY "Users manage own assessments" ON self_assessment FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_assessment_user ON self_assessment (user_id, test_type, taken_at DESC);


-- ══════════════════════════════════════════
--  TABLE: stage_codes
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS stage_codes (
  chapter_id  SMALLINT NOT NULL,
  stage_id    SMALLINT NOT NULL,
  code        TEXT NOT NULL,
  PRIMARY KEY (chapter_id, stage_id)
);

ALTER TABLE stage_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can read codes" ON stage_codes;
CREATE POLICY "Authenticated users can read codes"
  ON stage_codes FOR SELECT TO authenticated USING (true);

INSERT INTO stage_codes (chapter_id, stage_id, code) VALUES
  (1, 1, 'GEN001'), (1, 2, 'BRN002'), (1, 3, 'SER003'), (1, 4, 'HPA004'), (1, 5, 'SLP005'),
  (1, 6, 'PSY006'), (1, 7, 'COG007'), (1, 8, 'BHV008'), (1, 9, 'SOC009'),
  (2, 1, 'EXP101'), (2, 2, 'PER102'), (2, 3, 'CON103'),
  (3, 1, 'MOD201'), (3, 2, 'THK202'), (3, 3, 'MTR203'), (3, 4, 'SOM204'), (3, 5, 'REL205'),
  (4, 1, 'ANH301'), (4, 2, 'REJ302'), (4, 3, 'UNF303'), (4, 4, 'EMO304'),
  (4, 5, 'COP305'), (4, 6, 'EMP306'), (4, 7, 'SNS307'), (4, 8, 'NET308')
ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  TABLE: questions (pre/post test)
-- ══════════════════════════════════════════
CREATE TABLE IF NOT EXISTS questions (
  id             SERIAL PRIMARY KEY,
  test_type      TEXT NOT NULL CHECK (test_type IN ('pre','post')),
  chapter_id     SMALLINT,
  question_order SMALLINT NOT NULL,
  question_text  TEXT NOT NULL,
  options        JSONB NOT NULL,
  explanation    TEXT,
  UNIQUE (test_type, chapter_id, question_order)
);

DROP POLICY IF EXISTS "Public read questions" ON questions;
DROP POLICY IF EXISTS "Auth users read questions" ON questions;
CREATE POLICY "Public read questions" ON questions FOR SELECT USING (true);


-- ══════════════════════════════════════════
--  SEED: Pre-test Questions (10 questions)
-- ══════════════════════════════════════════
INSERT INTO questions (test_type, chapter_id, question_order, question_text, options, explanation) VALUES
('pre', NULL, 1,
 'โรคซึมเศร้าแตกต่างจากความเศร้าทั่วไปอย่างไร?',
 '[{"text":"ความเศร้าจากการสูญเสียที่ผ่านมา","correct":false},{"text":"ความผิดปกติทางอารมณ์ที่ส่งผลต่อชีวิตประจำวันอย่างต่อเนื่องนานกว่า 2 สัปดาห์","correct":true},{"text":"ความรู้สึกเบื่อหน่ายชั่วคราว","correct":false},{"text":"อารมณ์แปรปรวนในระยะสั้น","correct":false}]',
 'โรคซึมเศร้าเป็นความผิดปกติทางอารมณ์ที่มีอาการต่อเนื่องอย่างน้อย 2 สัปดาห์ และกระทบต่อการทำงานในชีวิตประจำวัน'),

('pre', NULL, 2,
 'สารสื่อประสาทในสมองใดที่เกี่ยวข้องกับโรคซึมเศร้ามากที่สุด?',
 '[{"text":"อะดรีนาลีนและอินซูลิน","correct":false},{"text":"เซโรโทนินและนอร์เอพิเนฟริน","correct":true},{"text":"โดพามีนและอะเซทิลโคลีน","correct":false},{"text":"GABA และกลูตาเมต","correct":false}]',
 'เซโรโทนิน (Serotonin) และนอร์เอพิเนฟริน (Norepinephrine) เป็นสารสื่อประสาทหลักที่ลดลงในผู้ป่วยโรคซึมเศร้า'),

('pre', NULL, 3,
 'ผู้ป่วยโรคซึมเศร้าในประเทศไทยมีประมาณเท่าไร?',
 '[{"text":"5 แสนคน","correct":false},{"text":"1.5 ล้านคน","correct":true},{"text":"5 ล้านคน","correct":false},{"text":"1 หมื่นคน","correct":false}]',
 'ประเทศไทยมีผู้ป่วยโรคซึมเศร้าประมาณ 1.5 ล้านคน และมีแนวโน้มเพิ่มขึ้นในกลุ่มวัยรุ่น'),

('pre', NULL, 4,
 'ข้อใดต่อไปนี้เป็นปัจจัยเสี่ยงของโรคซึมเศร้า?',
 '[{"text":"การออกกำลังกายสม่ำเสมอ","correct":false},{"text":"การมีสัมพันธภาพที่ดีกับผู้อื่น","correct":false},{"text":"การมีญาติสายตรงเป็นโรคซึมเศร้า","correct":true},{"text":"การนอนหลับเพียงพอ","correct":false}]',
 'ปัจจัยทางพันธุกรรม เช่น การมีญาติสายตรงป่วยด้วยโรคซึมเศร้า เพิ่มความเสี่ยงในการเกิดโรคได้มากขึ้น'),

('pre', NULL, 5,
 'อาการใดต่อไปนี้ ไม่ใช่อาการของโรคซึมเศร้า?',
 '[{"text":"อารมณ์หดหู่เศร้า","correct":false},{"text":"หมดความสนใจในสิ่งที่เคยชอบ","correct":false},{"text":"มีพลังงานและความกระตือรือร้นสูงผิดปกติ","correct":true},{"text":"เหนื่อยล้าไม่มีแรง","correct":false}]',
 'ความกระตือรือร้นสูงผิดปกติเป็นอาการของโรคไบโพลาร์ในระยะ Mania ไม่ใช่อาการซึมเศร้า'),

('pre', NULL, 6,
 'วิธีใดต่อไปนี้เป็นการรักษาโรคซึมเศร้าที่ได้ผล?',
 '[{"text":"การพักผ่อนเพียงอย่างเดียว","correct":false},{"text":"การรับประทานยาร่วมกับการทำจิตบำบัด","correct":true},{"text":"การหลีกเลี่ยงสังคมทั้งหมด","correct":false},{"text":"การคิดบวกเพียงอย่างเดียว","correct":false}]',
 'การรักษาที่ดีที่สุดคือการผสมผสานระหว่างยาต้านซึมเศร้าและจิตบำบัด (Psychotherapy)'),

('pre', NULL, 7,
 'ทักษะทางสังคมใดมีความสำคัญในการป้องกันโรคซึมเศร้า?',
 '[{"text":"การหลีกเลี่ยงความขัดแย้งทุกกรณี","correct":false},{"text":"การสื่อสาร การฟัง และการแสดงออกอย่างเหมาะสม","correct":true},{"text":"การพึ่งพาตนเองแต่เพียงผู้เดียว","correct":false},{"text":"การไม่แสดงความรู้สึกใดๆ","correct":false}]',
 'ทักษะทางสังคมช่วยสร้างความสัมพันธ์ที่ดี ลดความเครียดสะสม และเป็นปัจจัยป้องกันโรคซึมเศร้า'),

('pre', NULL, 8,
 'เมื่อเพื่อนบอกว่าตนเองรู้สึกซึมเศร้า ควรทำอย่างไร?',
 '[{"text":"บอกให้สู้ๆ และคิดบวกขึ้น","correct":false},{"text":"เพิกเฉย เพราะเดี๋ยวก็หายเอง","correct":false},{"text":"รับฟังด้วยความเข้าใจและแนะนำให้ขอความช่วยเหลือจากผู้เชี่ยวชาญ","correct":true},{"text":"บอกว่าคนอื่นก็ลำบากกว่า","correct":false}]',
 'การรับฟังด้วยความเข้าใจ (Empathy) และการสนับสนุนให้ขอความช่วยเหลือจากผู้เชี่ยวชาญเป็นสิ่งสำคัญที่สุด'),

('pre', NULL, 9,
 'HPA axis ที่ทำงานผิดปกติในภาวะซึมเศร้าส่งผลอย่างไร?',
 '[{"text":"ทำให้ภูมิคุ้มกันแข็งแรงขึ้น","correct":false},{"text":"ทำให้ฮอร์โมนในร่างกายเสียสมดุล เช่น cortisol สูงผิดปกติ","correct":true},{"text":"ทำให้นอนหลับได้ดีขึ้น","correct":false},{"text":"ไม่มีผลต่อร่างกาย","correct":false}]',
 'HPA axis (Hypothalamic-Pituitary-Adrenal) ที่ทำงานมากเกินไปทำให้ cortisol สูงผิดปกติ ส่งผลต่ออารมณ์และการนอนหลับ'),

('pre', NULL, 10,
 'โรคซึมเศร้าเกิดจากอะไร?',
 '[{"text":"ความอ่อนแอของจิตใจเพียงอย่างเดียว","correct":false},{"text":"ปัจจัยทางพันธุกรรมและชีวภาพ ร่วมกับปัจจัยทางจิตสังคม","correct":true},{"text":"การคิดมากและขี้เกียจ","correct":false},{"text":"โรคติดต่อจากผู้อื่น","correct":false}]',
 'โรคซึมเศร้าเกิดจากปัจจัยหลายด้านร่วมกัน ทั้งพันธุกรรม สารเคมีในสมอง และสภาพแวดล้อมทางจิตสังคม')

ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  SEED: Chapter 1 Post-test (5 questions)
-- ══════════════════════════════════════════
INSERT INTO questions (test_type, chapter_id, question_order, question_text, options, explanation) VALUES
('post', 1, 1,
 'ปัจจัยทางพันธุกรรมเพิ่มความเสี่ยงโรคซึมเศร้าอย่างไร?',
 '[{"text":"ยิ่งมีญาติใกล้ชิดป่วย ยิ่งเพิ่มความเสี่ยงมากขึ้น","correct":true},{"text":"พันธุกรรมไม่มีผลต่อโรคซึมเศร้าเลย","correct":false},{"text":"โรคซึมเศร้าถ่ายทอดทางพันธุกรรม 100%","correct":false},{"text":"เฉพาะยีนของแม่เท่านั้นที่ส่งผล","correct":false}]',
 'ยิ่งมีสมาชิกครอบครัวสายตรงป่วยมากเท่าไร โอกาสป่วยยิ่งสูงขึ้น แต่ไม่ได้หมายความว่าต้องป่วยแน่ๆ'),

('post', 1, 2,
 'ความผิดปกติของสมองที่พบในผู้ป่วยซึมเศร้าจากภาพถ่ายสมองคือ?',
 '[{"text":"สมองมีขนาดใหญ่ขึ้นผิดปกติ","correct":false},{"text":"มี hyper intensities ใน subcortical regions และเลือดไหลเวียนลดลง","correct":true},{"text":"สมองทำงานเร็วกว่าปกติมาก","correct":false},{"text":"ไม่พบความผิดปกติทางกายภาพ","correct":false}]',
 'จากภาพถ่าย structural brain imaging พบ hyper intensities ในบริเวณ subcortical regions และมีการลดลงของเลือดที่ไปเลี้ยงสมอง'),

('post', 1, 3,
 'สารสื่อประสาทใดในสมองที่ลดลงในผู้ป่วยโรคซึมเศร้า?',
 '[{"text":"อะดรีนาลีน","correct":false},{"text":"เซโรโทนินและนอร์เอพิเนฟริน","correct":true},{"text":"อินซูลิน","correct":false},{"text":"เมลาโทนิน","correct":false}]',
 'ความผิดปกติของเซโรโทนิน (serotonin) และนอร์เอพิเนฟริน (norepinephrine) ทำให้เกิดอาการป่วยทั้งทางร่างกาย จิตใจ และความคิด'),

('post', 1, 4,
 'ความเครียดเรื้อรังส่งผลต่อ HPA axis อย่างไร?',
 '[{"text":"ทำให้ HPA axis ทำงานน้อยลง","correct":false},{"text":"ทำให้ HPA axis ทำงานเพิ่มขึ้น ส่งผลให้ฮอร์โมนผิดปกติ","correct":true},{"text":"ไม่มีผลต่อ HPA axis","correct":false},{"text":"ทำให้ HPA axis หยุดทำงานถาวร","correct":false}]',
 'ในภาวะซึมเศร้าและความเครียดเรื้อรัง HPA axis จะทำงานมากขึ้น ส่งผลให้เกิดความผิดปกติของ adrenal axis, thyroid hormone และ growth hormones'),

('post', 1, 5,
 'ความขัดแย้งภายในจิตใจ การสูญเสียบุคคลอันเป็นที่รัก จัดอยู่ในปัจจัยใดของโรคซึมเศร้า?',
 '[{"text":"ปัจจัยทางพันธุกรรม","correct":false},{"text":"ปัจจัยทางชีวภาพ","correct":false},{"text":"ปัจจัยทางจิตสังคม","correct":true},{"text":"ปัจจัยทางสิ่งแวดล้อม","correct":false}]',
 'ปัจจัยพลวัตทางจิต (Psychodynamic factors) ซึ่งรวมถึงประสบการณ์ในอดีต การสูญเสีย และความขัดแย้งภายในใจ จัดเป็นปัจจัยทางจิตสังคม')

ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  SEED: Chapter 2 Post-test (5 questions)
-- ══════════════════════════════════════════
INSERT INTO questions (test_type, chapter_id, question_order, question_text, options, explanation) VALUES
('post', 2, 1,
 'ทักษะการแสดงออกทางสังคมประกอบด้วยอะไรบ้าง?',
 '[{"text":"การหลีกเลี่ยงความขัดแย้งทุกกรณี","correct":false},{"text":"การเริ่มสนทนา การฟัง การขอความช่วยเหลือ และทักษะการกล้าแสดงออก","correct":true},{"text":"การพูดมากและฟังน้อย","correct":false},{"text":"การแสดงอำนาจเหนือผู้อื่น","correct":false}]',
 'ทักษะการแสดงออก ได้แก่ การเริ่มสนทนา การฟัง การจบการสนทนา การขอโทษ การชมเชย และทักษะการยืนหยัดในสิทธิของตน'),

('post', 2, 2,
 'ทักษะด้านการรับรู้ทางสังคมหมายถึงอะไร?',
 '[{"text":"การจำชื่อและหน้าคนได้มาก","correct":false},{"text":"การแสดงความรู้สึก เข้าใจความรู้สึกผู้อื่น และตอบสนองต่อความล้มเหลวอย่างเหมาะสม","correct":true},{"text":"การมีไหวพริบในการโต้เถียง","correct":false},{"text":"การหลีกเลี่ยงการแสดงอารมณ์ทั้งหมด","correct":false}]',
 'ทักษะด้านการรับรู้รวมถึงการแสดงความรู้สึก การเข้าใจผู้อื่น การเตรียมพร้อมรับมือกับสถานการณ์ตึงเครียด และทักษะการจัดการกับความรู้สึก'),

('post', 2, 3,
 'ทักษะการแก้ปัญหา (Problem Solving Skills) จัดอยู่ในทักษะประเภทใด?',
 '[{"text":"ทักษะการแสดงออก","correct":false},{"text":"ทักษะด้านการรับรู้","correct":false},{"text":"ความสามารถทางความรู้ความเข้าใจ","correct":true},{"text":"ทักษะทางร่างกาย","correct":false}]',
 'ความสามารถทางความรู้ความเข้าใจ (Cognitive) รวมถึงการลำดับความสำคัญ การตัดสินใจ การกำหนดเป้าหมาย และการแก้ปัญหา'),

('post', 2, 4,
 'การจัดการกับความกดดันภายในกลุ่มสังคมจัดอยู่ในทักษะใด?',
 '[{"text":"ทักษะการแสดงออก","correct":false},{"text":"ทักษะด้านการรับรู้","correct":false},{"text":"ความสามารถทางความรู้ความเข้าใจ","correct":true},{"text":"ทักษะทางอารมณ์","correct":false}]',
 'การจัดการกับความกดดันภายในกลุ่มจัดเป็นความสามารถทางความรู้ความเข้าใจ (Cognitive ability)'),

('post', 2, 5,
 'เหตุใดทักษะทางสังคมจึงสำคัญต่อผู้ป่วยโรคซึมเศร้า?',
 '[{"text":"ช่วยให้ผู้ป่วยหลีกเลี่ยงสังคมได้ดีขึ้น","correct":false},{"text":"ช่วยในการสร้างสัมพันธ์ จัดการอารมณ์ และรับมือกับสถานการณ์ยากลำบาก","correct":true},{"text":"ช่วยให้ผู้ป่วยเงียบและไม่รบกวนผู้อื่น","correct":false},{"text":"ทักษะทางสังคมไม่เกี่ยวกับโรคซึมเศร้า","correct":false}]',
 'ทักษะทางสังคมช่วยลดความโดดเดี่ยว สร้างระบบสนับสนุน และพัฒนาความสามารถในการรับมือกับปัญหา')

ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  SEED: Chapter 3 Post-test (5 questions)
-- ══════════════════════════════════════════
INSERT INTO questions (test_type, chapter_id, question_order, question_text, options, explanation) VALUES
('post', 3, 1,
 'อาการหลักในกลุ่มอาการทางอารมณ์ของโรคซึมเศร้าคืออะไร?',
 '[{"text":"อารมณ์ดีเกินปกติตลอดเวลา","correct":false},{"text":"อารมณ์หดหู่และหมดความสนใจในกิจกรรมที่เคยชอบ","correct":true},{"text":"ความกระวนกระวายใจเพียงอย่างเดียว","correct":false},{"text":"ความโกรธที่รุนแรง","correct":false}]',
 'Mood symptoms หลักของซึมเศร้า คือ อารมณ์หดหู่เศร้า และ markedly diminished interest or pleasure ในกิจกรรมต่างๆ'),

('post', 3, 2,
 'อาการใดจัดอยู่ในกลุ่มอาการทางความคิดของโรคซึมเศร้า?',
 '[{"text":"อ่อนเพลียและเหนื่อยล้า","correct":false},{"text":"มีมุมมองทางลบต่อตนเอง ประสบการณ์ และอนาคต","correct":true},{"text":"นอนไม่หลับ","correct":false},{"text":"เบื่ออาหาร","correct":false}]',
 'Cognitive symptoms ของซึมเศร้า ได้แก่ การมีทัศนคติเชิงลบต่อตนเอง ประสบการณ์ และอนาคต และการประเมินตนเองต่ำ'),

('post', 3, 3,
 'กลุ่มอาการทางแรงจูงใจ (Motivational symptoms) ของโรคซึมเศร้าหมายถึงอะไร?',
 '[{"text":"ความอยากอาหารเพิ่มขึ้น","correct":false},{"text":"ความเฉื่อยชา ไม่มีแรงจูงใจ ไม่อยากทำสิ่งใด","correct":true},{"text":"ความกระตือรือร้นมากเกินไป","correct":false},{"text":"การนอนหลับมากผิดปกติ","correct":false}]',
 'Motivational symptoms คือ การสูญเสียแรงจูงใจในการทำกิจกรรมต่างๆ ความเฉื่อยชา และรู้สึกทำอะไรไม่ได้'),

('post', 3, 4,
 'อาการทางร่างกายในโรคซึมเศร้ารวมถึงอะไรบ้าง?',
 '[{"text":"ความคิดสร้างสรรค์เพิ่มขึ้น","correct":false},{"text":"นอนไม่หลับหรือนอนมากเกินไป เบื่ออาหาร และอ่อนเพลีย","correct":true},{"text":"ความจำดีขึ้นผิดปกติ","correct":false},{"text":"พลังงานสูงผิดปกติ","correct":false}]',
 'Somatic symptoms ได้แก่ ความผิดปกติของการนอนหลับ การเบื่ออาหาร หรืออาจกินมากขึ้น อ่อนเพลีย และอาการปวดต่างๆ'),

('post', 3, 5,
 'การแยกตัวออกจากสังคมในผู้ป่วยซึมเศร้าจัดอยู่ในกลุ่มอาการใด?',
 '[{"text":"กลุ่มอาการทางความคิด","correct":false},{"text":"กลุ่มอาการทางร่างกาย","correct":false},{"text":"กลุ่มอาการทางสัมพันธภาพ","correct":true},{"text":"กลุ่มอาการทางอารมณ์","correct":false}]',
 'Relationship symptoms หรืออาการทางสัมพันธภาพ รวมถึงการถอนตัวจากสังคม ไม่อยากพบปะผู้คน และปัญหาในความสัมพันธ์')

ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  SEED: Chapter 4 Post-test (5 questions)
-- ══════════════════════════════════════════
INSERT INTO questions (test_type, chapter_id, question_order, question_text, options, explanation) VALUES
('post', 4, 1,
 'ภาวะ Anhedonia คืออะไร?',
 '[{"text":"อาการปวดหัวเรื้อรัง","correct":false},{"text":"การสูญเสียความสามารถในการรู้สึกมีความสุขหรือเพลิดเพลินในสิ่งต่างๆ","correct":true},{"text":"ความกลัวที่ไม่มีเหตุผล","correct":false},{"text":"อาการหลงผิดหรือประสาทหลอน","correct":false}]',
 'Anhedonia คือ การไม่สามารถรู้สึกสุข หรือเพลิดเพลินในสิ่งที่เคยชอบ เป็นอาการสำคัญของโรคซึมเศร้า'),

('post', 4, 2,
 'วิธีรับมือกับโรคซึมเศร้าที่ได้ผลดีประกอบด้วยอะไร?',
 '[{"text":"การเก็บความรู้สึกไว้คนเดียว","correct":false},{"text":"การผสมผสานระหว่างการรักษาทางการแพทย์และการสนับสนุนจากคนรอบข้าง","correct":true},{"text":"การหลีกเลี่ยงทุกปัญหา","correct":false},{"text":"การหยุดกิจกรรมทั้งหมดและพักอยู่บ้าน","correct":false}]',
 'การรักษาที่ดีที่สุดคือการผสมผสานยา จิตบำบัด การดูแลตนเอง และการมีระบบสนับสนุนที่ดี'),

('post', 4, 3,
 'การสร้างเครือข่ายสนับสนุน (Support Network) มีประโยชน์อย่างไร?',
 '[{"text":"ทำให้พึ่งพาคนอื่นมากเกินไป","correct":false},{"text":"ช่วยให้ผู้ป่วยรู้สึกไม่โดดเดี่ยวและมีคนคอยช่วยเหลือในยามยาก","correct":true},{"text":"เพิ่มความกดดันให้ผู้ป่วย","correct":false},{"text":"ไม่มีประโยชน์ต่อการรักษา","correct":false}]',
 'Support Network ช่วยลดความรู้สึกโดดเดี่ยว เพิ่มการรับรู้ว่าตนเองมีคุณค่า และเป็นแหล่งกำลังใจในการฟื้นฟู'),

('post', 4, 4,
 'ความเห็นอกเห็นใจ (Empathy) ช่วยผู้ป่วยซึมเศร้าได้อย่างไร?',
 '[{"text":"ทำให้ผู้ป่วยรู้สึกอ่อนแอและพึ่งพาผู้อื่น","correct":false},{"text":"ช่วยให้ผู้ป่วยรู้สึกว่าตนเองได้รับการยอมรับ เข้าใจ และไม่โดดเดี่ยว","correct":true},{"text":"ทำให้ผู้ดูแลรู้สึกแย่ด้วย","correct":false},{"text":"ไม่มีผลต่อการรักษา","correct":false}]',
 'การได้รับความเห็นอกเห็นใจจากคนรอบข้างช่วยลดความรู้สึกโดดเดี่ยว สร้างความไว้วางใจ และกระตุ้นให้รักษาต่อเนื่อง'),

('post', 4, 5,
 'การรับรู้ตนเอง (Self-awareness) มีความสำคัญต่อผู้ป่วยซึมเศร้าอย่างไร?',
 '[{"text":"ทำให้ผู้ป่วยมุ่งเน้นแต่ด้านลบของตนเอง","correct":false},{"text":"ช่วยให้เข้าใจอาการ จุดแข็ง และขอบเขตของตนเอง เพื่อรับมือได้ดีขึ้น","correct":true},{"text":"ทำให้ผู้ป่วยรู้สึกแย่ลงเมื่อรู้จักตนเอง","correct":false},{"text":"ไม่มีความสำคัญในกระบวนการรักษา","correct":false}]',
 'Self-awareness ช่วยให้ผู้ป่วยรู้จักสัญญาณเตือนของตนเอง เข้าใจปัจจัยกระตุ้น และสามารถขอความช่วยเหลือได้ทันเวลา')

ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════
--  FUNCTION: validate_and_complete_stage
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION validate_and_complete_stage(
  p_user_id   UUID,
  p_chapter   SMALLINT,
  p_stage     SMALLINT,
  p_code      TEXT
) RETURNS JSONB AS $$
DECLARE
  v_correct_code TEXT;
  v_already_done BOOLEAN;
BEGIN
  SELECT code INTO v_correct_code
  FROM stage_codes WHERE chapter_id = p_chapter AND stage_id = p_stage;

  IF v_correct_code IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'stage_not_found');
  END IF;

  IF UPPER(p_code) != UPPER(v_correct_code) THEN
    RETURN jsonb_build_object('success', false, 'error', 'wrong_code');
  END IF;

  SELECT completed INTO v_already_done FROM user_progress
  WHERE user_id = p_user_id AND chapter_id = p_chapter AND stage_id = p_stage;

  INSERT INTO user_progress (user_id, chapter_id, stage_id, completed, code_used, completed_at)
  VALUES (p_user_id, p_chapter, p_stage, true, UPPER(p_code), NOW())
  ON CONFLICT (user_id, chapter_id, stage_id)
  DO UPDATE SET completed = true, code_used = UPPER(p_code), completed_at = NOW();

  RETURN jsonb_build_object(
    'success', true,
    'already_completed', COALESCE(v_already_done, false)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
