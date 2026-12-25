import { supabase } from './supabase.js'

// ─── Progress ────────────────────────────────────────────────────

export async function getUserProgress(userId) {
  try {
    if (!userId) return [];
    const { data, error } = await supabase
      .from('user_progress')
      .select('chapter_id, stage_id, completed, completed_at')
      .eq('user_id', userId)
      .order('chapter_id').order('stage_id');
    if (error) {
      console.warn('[data.js] getUserProgress error:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.warn('[data.js] getUserProgress exception:', err);
    return [];
  }
}

export async function isStageCompleted(userId, chapterId, stageId) {
  try {
    if (!userId) return false;
    const { data, error } = await supabase
      .from('user_progress')
      .select('completed')
      .eq('user_id', userId)
      .eq('chapter_id', chapterId)
      .eq('stage_id', stageId)
      .single();
    if (error) return false;
    return data?.completed ?? false;
  } catch (err) {
    return false;
  }
}

if (typeof window !== 'undefined') {
  window.data = window.data || {};
  window.data.getUserProgress = getUserProgress;
  window.data.isStageCompleted = isStageCompleted;
}

// Master Stage Codes Map (26 stages across 4 chapters)
const ALL_STAGE_CODES = {
  '1-1': 'GEN001', '1-2': 'BRN002', '1-3': 'SER003', '1-4': 'HPA004', '1-5': 'SLP005',
  '1-6': 'PSY006', '1-7': 'COG007', '1-8': 'BHV008', '1-9': 'SOC009',
  '2-1': 'EXP101', '2-2': 'PER102', '2-3': 'CON103',
  '3-1': 'MOD201', '3-2': 'THK202', '3-3': 'MTR203', '3-4': 'SOM204', '3-5': 'REL205',
  '4-1': 'ANH301', '4-2': 'REJ302', '4-3': 'UNF303', '4-4': 'EMO304', '4-5': 'COP305',
  '4-6': 'EMP306', '4-7': 'SNS307', '4-8': 'NET308'
};

// validate รหัสผ่าน Postgres Function โดยยึด Supabase (ตาราง stage_codes) เป็นแหล่งข้อมูลจริงหลัก
// ALL_STAGE_CODES ในไฟล์นี้ใช้เป็นระบบสำรอง (offline fallback) เท่านั้น เผื่อกรณีเรียก RPC ไม่สำเร็จ (เช่น เครือข่ายขัดข้อง)
export async function validateStageCode(userId, chapterId, stageId, code) {
  try {
    // 1. ดึง userId อัตโนมัติหากไม่ได้ส่งมา
    if (!userId) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        userId = session?.user?.id;
      } catch (e) { /* ignore */ }
    }
    if (!userId) return { success: false, error: 'no_user' };

    // 2. จัดการ Format โค้ด (ตัดช่องว่าง + แปลงเป็นตัวพิมพ์ใหญ่)
    const cleanCode = (code || '').toString().trim().toUpperCase();
    if (!cleanCode) return { success: false, error: 'empty_code' };

    const ch = parseInt(chapterId, 10);
    const st = parseInt(stageId, 10);

    // 3. เรียก Postgres Function (validate_and_complete_stage) ก่อนเสมอ — Supabase คือแหล่งข้อมูลจริง (source of truth)
    let rpcReached = false;
    try {
      const { data, error } = await supabase.rpc('validate_and_complete_stage', {
        p_user_id: userId,
        p_chapter: ch,
        p_stage: st,
        p_code: cleanCode
      });
      if (!error && data) {
        rpcReached = true;
        if (data.success === true) {
          // ผ่านด่านครั้งแรก → แสดงการ์ดถอดรหัสความรู้ (โหลดแบบ lazy ไม่กระทบหน้าที่ไม่ใช้)
          if (!data.already_completed && typeof document !== 'undefined') {
            import('../components/debrief.js')
              .then(m => m.showDebrief({ chapter: ch, stage: st, coins: data.coins_earned || 0 }))
              .catch(e => console.warn('[data.js] debrief skipped:', e))
          }
          return data;
        }
        if (data.error === 'wrong_code') return data;
        // error === 'stage_not_found' → ตกไปใช้ระบบสำรองด้านล่าง
      }
    } catch (rpcErr) {
      console.warn('[data.js] RPC unreachable, using offline fallback:', rpcErr);
    }

    if (rpcReached) {
      return { success: false, error: 'wrong_code' };
    }

    // 4. ระบบสำรอง (offline fallback) — ใช้เฉพาะเมื่อเรียก Supabase ไม่สำเร็จจริงๆ (เช่น ออฟไลน์)
    const key = `${ch}-${st}`;
    let expectedCode = ALL_STAGE_CODES[key];
    if (!expectedCode && window.content?.getChapterById) {
      try {
        const chapter = window.content.getChapterById(ch);
        const stage = chapter?.stages?.find(s => s.id === st);
        if (stage?.code) expectedCode = stage.code;
      } catch (e) { /* ignore */ }
    }

    const isMatch = expectedCode && (cleanCode === expectedCode.toUpperCase());
    if (!isMatch) return { success: false, error: 'wrong_code' };

    try {
      await supabase.from('user_progress').upsert({
        user_id: userId,
        chapter_id: ch,
        stage_id: st,
        completed: true,
        code_used: cleanCode,
        completed_at: new Date().toISOString()
      }, { onConflict: 'user_id,chapter_id,stage_id' });
    } catch (upsertErr) {
      console.warn('[data.js] Offline-fallback upsert warn:', upsertErr);
    }

    return { success: true, verified: true, offline: true };
  } catch (err) {
    console.warn('[data.js] validateStageCode exception:', err);
    return { success: false, error: err.message };
  }
}

// Alias สำหรับ backward compat
export const completeStage = validateStageCode;

if (typeof window !== 'undefined') {
  window.data = window.data || {};
  window.data.validateStageCode = validateStageCode;
  window.data.completeStage = completeStage;
}

// ─── Test Questions ──────────────────────────────────────────────

// ─── Test Questions Translations ──────────────────────────────────

const QUESTIONS_EN = {
  // Pre-test
  'pre_null_1': {
    question: 'How does depression differ from normal sadness?',
    options: [
      'Sadness from a past loss',
      'An emotional disorder that affects daily life continuously for more than 2 weeks',
      'A temporary feeling of boredom',
      'Short-term mood swings'
    ],
    explanation: 'Depression is an emotional disorder with symptoms lasting at least 2 weeks, impacting daily functions.'
  },
  'pre_null_2': {
    question: 'Which neurotransmitters in the brain are most associated with depression?',
    options: [
      'Adrenaline and Insulin',
      'Serotonin and Norepinephrine',
      'Dopamine and Acetylcholine',
      'GABA and Glutamate'
    ],
    explanation: 'Serotonin and Norepinephrine are the main neurotransmitters that decrease in depressed patients.'
  },
  'pre_null_3': {
    question: 'Approximately how many people in Thailand suffer from depression?',
    options: [
      '500,000 people',
      '1.5 million people',
      '5 million people',
      '10,000 people'
    ],
    explanation: 'Thailand has about 1.5 million depressed patients, with a rising trend among teenagers.'
  },
  'pre_null_4': {
    question: 'Which of the following is a risk factor for depression?',
    options: [
      'Regular exercise',
      'Having good relationships with others',
      'Having a first-degree relative with depression',
      'Getting enough sleep'
    ],
    explanation: 'Genetic factors, such as having a first-degree relative with depression, increase the risk of developing the condition.'
  },
  'pre_null_5': {
    question: 'Which of the following is NOT a symptom of depression?',
    options: [
      'Depressed mood or sadness',
      'Loss of interest in previously enjoyed activities',
      'Abnormally high energy and enthusiasm',
      'Fatigue or lack of energy'
    ],
    explanation: 'Abnormally high energy and enthusiasm is a symptom of bipolar disorder (mania phase), not depression.'
  },
  'pre_null_6': {
    question: 'Which of the following is an effective treatment for depression?',
    options: [
      'Rest alone',
      'Medication combined with psychotherapy',
      'Complete social avoidance',
      'Positive thinking alone'
    ],
    explanation: 'The best treatment is a combination of antidepressants and psychotherapy.'
  },
  'pre_null_7': {
    question: 'Which social skill is important in preventing depression?',
    options: [
      'Avoiding conflict in all cases',
      'Communication, active listening, and appropriate self-expression',
      'Relying solely on oneself',
      'Suppressing all feelings'
    ],
    explanation: 'Social skills help build good relationships, reduce accumulated stress, and act as protective factors against depression.'
  },
  'pre_null_8': {
    question: 'When a friend tells you they feel depressed, what should you do?',
    options: [
      'Tell them to "fight on" and "think positive"',
      'Ignore it, as it will go away by itself',
      'Listen with empathy and suggest seeking professional help',
      'Tell them others have it harder'
    ],
    explanation: 'Listening with empathy and supporting them to seek professional help are the most important actions.'
  },
  'pre_null_9': {
    question: 'How does a dysfunctional HPA axis affect the body in depression?',
    options: [
      'Makes the immune system stronger',
      'Causes hormonal imbalance, such as abnormally high cortisol levels',
      'Improves sleep quality',
      'Has no effect on the body'
    ],
    explanation: 'An overactive HPA axis causes abnormally high cortisol, which affects mood and sleep.'
  },
  'pre_null_10': {
    question: 'What causes depression?',
    options: [
      'Mental weakness alone',
      'Genetic and biological factors combined with psychosocial factors',
      'Overthinking and laziness',
      'Contagious disease from others'
    ],
    explanation: 'Depression is caused by a combination of genetics, brain chemistry, and psychosocial environment.'
  },

  // Chapter 1 Post-test
  'post_1_1': {
    question: 'How do genetic factors increase the risk of depression?',
    options: [
      'The closer the relative who has it, the higher the risk',
      'Genetics has no effect on depression at all',
      'Depression is 100% inherited genetically',
      'Only the mother\'s genes affect it'
    ],
    explanation: 'Having direct family members with depression increases the risk, but it does not guarantee one will get it.'
  },
  'post_1_2': {
    question: 'What brain abnormalities are found in depressed patients via brain imaging?',
    options: [
      'Abnormally enlarged brain size',
      'Hyperintensities in subcortical regions and reduced blood flow',
      'Abnormally fast brain activity',
      'No physical abnormalities found'
    ],
    explanation: 'Structural brain imaging shows hyperintensities in subcortical regions and reduced blood flow to the prefrontal cortex.'
  },
  'post_1_3': {
    question: 'Which neurotransmitters in the brain are decreased in depressed patients?',
    options: [
      'Adrenaline',
      'Serotonin and Norepinephrine',
      'Insulin',
      'Melatonin'
    ],
    explanation: 'Imbalances of serotonin and norepinephrine affect physical, mental, and cognitive states.'
  },
  'post_1_4': {
    question: 'How does chronic stress affect the HPA axis?',
    options: [
      'Decreases HPA axis activity',
      'Increases HPA axis activity, causing hormonal imbalances',
      'Has no effect on the HPA axis',
      'Stops HPA axis function permanently'
    ],
    explanation: 'Under chronic stress, HPA axis activity increases, leading to abnormalities in adrenal axis, thyroid, and growth hormones.'
  },
  'post_1_5': {
    question: 'In which factor category do internal mental conflicts and loss of loved ones belong?',
    options: [
      'Genetic factors',
      'Biological factors',
      'Psychosocial factors',
      'Environmental factors'
    ],
    explanation: 'Psychodynamic factors, including past trauma, loss, and internal conflicts, are classified as psychosocial factors.'
  },

  // Chapter 2 Post-test
  'post_2_1': {
    question: 'What do social expressive skills consist of?',
    options: [
      'Avoiding conflict in all situations',
      'Starting conversations, listening, asking for help, and assertiveness',
      'Speaking a lot and listening very little',
      'Exerting power over others'
    ],
    explanation: 'Expressive skills include starting/ending conversations, listening, apologizing, praising, and asserting rights.'
  },
  'post_2_2': {
    question: 'What does social perceptive skill mean?',
    options: [
      'Remembering many names and faces',
      'Expressing feelings, empathizing with others, and responding constructively to failure',
      'Having a quick wit in arguments',
      'Avoiding all emotional expression'
    ],
    explanation: 'Perceptive skills include expressing emotions, empathy, preparing for stressful interactions, and managing feelings.'
  },
  'post_2_3': {
    question: 'In which category of skills does Problem Solving belong?',
    options: [
      'Expressive skills',
      'Perceptive skills',
      'Cognitive ability',
      'Physical skills'
    ],
    explanation: 'Cognitive skills cover prioritizing, decision-making, goal setting, and problem-solving.'
  },
  'post_2_4': {
    question: 'In which skill category does managing peer pressure belong?',
    options: [
      'Expressive skills',
      'Perceptive skills',
      'Cognitive ability',
      'Emotional skills'
    ],
    explanation: 'Managing peer pressure is classified as a cognitive ability.'
  },
  'post_2_5': {
    question: 'Why are social skills important for depressed patients?',
    options: [
      'Helps them avoid social situations better',
      'Helps build relationships, manage emotions, and cope with difficult situations',
      'Helps them stay quiet and not disturb others',
      'Social skills are not related to depression'
    ],
    explanation: 'Social skills reduce isolation, build support networks, and improve coping mechanisms.'
  },

  // Chapter 3 Post-test
  'post_3_1': {
    question: 'What is the main symptom in the emotional group of depression?',
    options: [
      'Abnormally good mood all the time',
      'Depressed mood and loss of interest in previously enjoyed activities',
      'Restlessness alone',
      'Intense anger'
    ],
    explanation: 'The primary mood symptoms are depressed mood and a markedly diminished interest or pleasure in activities.'
  },
  'post_3_2': {
    question: 'Which symptom belongs to the cognitive group of depression?',
    options: [
      'Fatigue and lack of energy',
      'Negative views of oneself, experiences, and the future',
      'Insomnia',
      'Loss of appetite'
    ],
    explanation: 'Cognitive symptoms include negative attitudes towards self, experiences, and future, and low self-esteem.'
  },
  'post_3_3': {
    question: 'What does the motivational symptom group of depression refer to?',
    options: [
      'Increased appetite',
      'Apathy, lack of motivation, and not wanting to do anything',
      'Excessive enthusiasm',
      'Sleeping too much'
    ],
    explanation: 'Motivational symptoms include loss of drive, apathy, and feeling unable to take action.'
  },
  'post_3_4': {
    question: 'What do physical (somatic) symptoms of depression include?',
    options: [
      'Increased creativity',
      'Insomnia/hypersomnia, appetite changes, and fatigue',
      'Abnormally good memory',
      'Abnormally high energy'
    ],
    explanation: 'Somatic symptoms include sleep issues, appetite or weight changes, fatigue, and physical aches.'
  },
  'post_3_5': {
    question: 'In which symptom group does isolating oneself from society belong?',
    options: [
      'Cognitive group',
      'Somatic group',
      'Relationship group',
      'Emotional group'
    ],
    explanation: 'Relationship symptoms include social withdrawal, avoiding people, and relationship difficulties.'
  },

  // Chapter 4 Post-test
  'post_4_1': {
    question: 'What is Anhedonia?',
    options: [
      'Chronic headache',
      'Loss of ability to experience pleasure in previously enjoyed activities',
      'Irrational fear',
      'Delusions or hallucinations'
    ],
    explanation: 'Anhedonia is the inability to feel pleasure in previously enjoyed activities, a key symptom of depression.'
  },
  'post_4_2': {
    question: 'What does an effective way of coping with depression consist of?',
    options: [
      'Keeping feelings to oneself',
      'A combination of medical treatment and support from people around you',
      'Avoiding all problems',
      'Stopping all activities and staying home'
    ],
    explanation: 'The best coping mechanism involves combining medication, psychotherapy, self-care, and support networks.'
  },
  'post_4_3': {
    question: 'What is the benefit of building a Support Network?',
    options: [
      'Makes you rely on others too much',
      'Helps you feel not alone and provides help during tough times',
      'Increases pressure on the patient',
      'Has no therapeutic benefit'
    ],
    explanation: 'A support network reduces isolation, boosts self-worth, and provides encouragement for recovery.'
  },
  'post_4_4': {
    question: 'How does Empathy help depressed patients?',
    options: [
      'Makes them feel weak and dependent',
      'Helps them feel accepted, understood, and not alone',
      'Makes the caregiver feel bad as well',
      'Has no effect on recovery'
    ],
    explanation: 'Empathy from others reduces isolation, builds trust, and encourages continued treatment.'
  },
  'post_4_5': {
    question: 'Why is Self-awareness important for depressed patients?',
    options: [
      'Makes them focus only on their negative sides',
      'Helps them understand symptoms, strengths, and boundaries to cope better',
      'Makes them feel worse when knowing themselves',
      'Has no importance in recovery process'
    ],
    explanation: 'Self-awareness helps patients recognize warning signs, understand triggers, and seek timely help.'
  }
};

// ─── Hardcoded Fallback Question Banks (from PDF) ────────────────────────────
// Used when Supabase returns empty/invalid data. options must have {correct: bool}.

const PRETEST_QUESTIONS_FALLBACK = [
  { id: 'pre_f1', question_order: 1, question_text: 'ตามเกณฑ์วินิจฉัยโรคซึมเศร้ามาตรฐาน ข้อใดจัดเป็นอาการแกนหลัก (Core symptom) ที่จำเป็นต้องมีในการวินิจฉัย', options: [{ id: 0, text: 'การนอนไม่หลับและการทำร้ายตัวเอง', correct: false }, { id: 1, text: 'อารมณ์เศร้า/หดหู่ หรือการสูญเสียความสนใจในกิจกรรมต่าง ๆ อย่างชัดเจน', correct: true }, { id: 2, text: 'อาการหลงผิดคิดว่าคนอื่นปองร้าย', correct: false }, { id: 3, text: 'อาการใจสั่นและเหงื่อออกง่ายเมื่อเข้าสังคม', correct: false }], explanation: 'ตามเกณฑ์ DSM-5 อาการแกนหลักของโรคซึมเศร้าคือ อารมณ์เศร้า (Depressed mood) หรือภาวะสิ้นยินดี (Anhedonia)' },
  { id: 'pre_f2', question_order: 2, question_text: 'เมื่อมนัสทำแก้วน้ำตกแตก เขาอุทานว่า ทำไมฉันถึงซุ่มซ่ามขนาดนี้ ฉันมันเป็นคนไร้ค่า ทำอะไรก็พังหมด ความคิดนี้สะท้อนอาการทางความคิดด้านใด', options: [{ id: 0, text: 'การเรียกร้องความสนใจจากคนรอบข้าง', correct: false }, { id: 1, text: 'ความคิดโทษตัวเองและประเมินค่าตนเองต่ำเกินจริง', correct: true }, { id: 2, text: 'ความบกพร่องด้านการรับรู้สิ่งเร้าทางกายภาพ', correct: false }, { id: 3, text: 'การพยายามควบคุมโครงสร้างอำนาจในบ้าน', correct: false }], explanation: 'คำพูดนี้สะท้อนถึงการคิดโทษตัวเอง (Self-blame) และการมองตนเองไร้ค่า (Worthlessness) ซึ่งเป็นกลุ่มอาการทางความคิด (Cognitive symptoms)' },
  { id: 'pre_f3', question_order: 3, question_text: 'ผู้ป่วยโรคซึมเศร้าบางรายมีอาการกระสับกระส่าย อยู่ไม่สุข เดินวนไปวนมาบ่อยครั้งเนื่องจากความอึดอัดภายในใจ อาการนี้เรียกว่าอะไร', options: [{ id: 0, text: 'Psychomotor retardation', correct: false }, { id: 1, text: 'Psychomotor agitation', correct: true }, { id: 2, text: 'Social withdrawal', correct: false }, { id: 3, text: 'Flat affect', correct: false }], explanation: 'อาการลุกลี้ลุกลน กระสับกระส่ายทางกายภาพจากความตึงเครียดภายใน เรียกว่า Psychomotor agitation' },
  { id: 'pre_f4', question_order: 4, question_text: 'ณิชาเริ่มขาดเรียนบ่อยครั้ง ไม่ยอมร่วมทำงานกลุ่มกับเพื่อน และตัดการติดต่อจากกลุ่มเพื่อนสนิท พฤติกรรมนี้สะท้อนถึงผลกระทบในด้านใด', options: [{ id: 0, text: 'การสูญเสียหน้าที่ด้านการเรียนและการปฏิสัมพันธ์ทางสังคม', correct: true }, { id: 1, text: 'ภาวะไวต่อสิ่งเร้าประเภทแสงสีฟ้าจากหน้าจอ', correct: false }, { id: 2, text: 'การทำงานที่เพิ่มขึ้นของฮอร์โมนการเจริญเติบโต', correct: false }, { id: 3, text: 'ความบกพร่องในการรับรู้สีหน้าอารมณ์แบบเป็นกลาง', correct: false }], explanation: 'การขาดเรียนและไม่ทำงานกลุ่มส่งผลกระทบต่อหน้าที่ด้านการศึกษา (Academic functioning) และการตัดช่องทางการติดต่อสะท้อนถึงปัญหาสัมพันธภาพทางสังคม' },
  { id: 'pre_f5', question_order: 5, question_text: 'การที่ผู้ป่วยปฏิเสธการไปทานอาหารเย็นกับกลุ่มเพื่อนสนิทที่เคยไปเป็นประจำ และเลือกที่จะนั่งเฉย ๆ ในห้องคนเดียว สะท้อนถึงภาวะใด', options: [{ id: 0, text: 'Rejection sensitivity', correct: false }, { id: 1, text: 'Social Anhedonia', correct: true }, { id: 2, text: 'Cognitive Distortion', correct: false }, { id: 3, text: 'Speech Latency', correct: false }], explanation: 'Social Anhedonia คือการสูญเสียความรู้สึกเพลิดเพลินในการมีปฏิสัมพันธ์ทางสังคม ทำให้ขาดแรงจูงใจที่จะเข้าร่วมกิจกรรมที่เคยชอบกับคนคุ้นเคย' },
  { id: 'pre_f6', question_order: 6, question_text: 'พฤติกรรม Excessive reassurance seeking เช่น การคอยถามเพื่อนสนิทว่าแกยังรักฉันไหม บ่อยครั้ง ส่งผลเสียอย่างไรในระยะยาว', options: [{ id: 0, text: 'ช่วยให้เครือข่ายสังคมของผู้ป่วยกว้างขวางขึ้น', correct: false }, { id: 1, text: 'ทำให้คู่สนทนารู้สึกอึดอัด เหนื่อยล้าทางอารมณ์ และเริ่มถอยห่าง', correct: true }, { id: 2, text: 'กระตุ้นให้สมองหลั่งสารเมลาโทนินเพิ่มขึ้น', correct: false }, { id: 3, text: 'เพิ่มพฤติกรรมความกล้าแสดงออกอย่างเหมาะสม', correct: false }], explanation: 'พฤติกรรมที่บ่อยเกินพอดีจะสร้างความเหนื่อยล้าทางอารมณ์ (Burnout) ให้กับคนรอบตัว จนทำให้คนเหล่านั้นถอยห่างในที่สุด' },
  { id: 'pre_f7', question_order: 7, question_text: 'เหตุใดผู้ป่วยโรคซึมเศร้ามักยอมรับการปฏิบัติที่ไม่เป็นธรรมจากผู้อื่นโดยไม่กล้าปฏิเสธหรือปกป้องสิทธิ์ของตนเอง', options: [{ id: 0, text: 'เพราะต้องการแสดงตัวเป็นผู้เสียสละของกลุ่ม', correct: false }, { id: 1, text: 'เพราะโรคซึมเศร้าทำให้ระดับสติปัญญาลดลง', correct: false }, { id: 2, text: 'สัมพันธ์กับความรู้สึกไร้ค่าและขาดความมั่นใจที่จะยืนยันสิทธิ์ของตนเอง (Lack of Assertiveness)', correct: true }, { id: 3, text: 'เป็นกฎเกณฑ์ทางสัมพันธภาพของผู้ป่วยที่มีระดับฮอร์โมนไทรอยด์ต่ำ', correct: false }], explanation: 'การประเมินตัวเองต่ำและความรู้สึกช่วยตัวเองไม่ได้ (Helplessness) ทำให้ผู้ป่วยขาดความกล้าแสดงออกอย่างเหมาะสม (Assertiveness)' },
  { id: 'pre_f8', question_order: 8, question_text: 'Perceived burdensomeness มักนำไปสู่พฤติกรรมใดในผู้ป่วยโรคซึมเศร้าต่อเครือข่ายสังคมที่ดีของพวกเขา', options: [{ id: 0, text: 'การพยายามสมัครเป็นหัวหน้ากลุ่มเพื่อชดเชยความบกพร่อง', correct: false }, { id: 1, text: 'การหลีกเลี่ยงและตัดขาดจากคนที่หวังดี เพราะคิดว่าตนเองกำลังสร้างความเดือดร้อนให้คนอื่น', correct: true }, { id: 2, text: 'การส่งของขวัญไปขอบคุณเพื่อน ๆ ตลอดเวลา', correct: false }, { id: 3, text: 'การพยายามพูดจาเสียงดังเพื่อแสดงอำนาจในกลุ่ม', correct: false }], explanation: 'ความรู้สึกเป็นภาระทำให้ผู้ป่วยคิดบิดเบือนว่าการไม่มีตนเองอยู่จะทำให้คนอื่นสบายขึ้น จึงเลือกที่จะตัดความสัมพันธ์' },
  { id: 'pre_f9', question_order: 9, question_text: 'บุคคลกลุ่มใดต่อไปนี้ที่หากป่วยเป็นโรคซึมเศร้า จะถือว่าเป็นปัจจัยบ่งชี้ความเสี่ยงทางพันธุกรรมที่สูงที่สุดต่อตัวบุคคลนั้น', options: [{ id: 0, text: 'เพื่อนสนิทที่อาศัยอยู่ในบ้านเดียวกัน', correct: false }, { id: 1, text: 'ญาติห่าง ๆ ฝ่ายมารดา', correct: false }, { id: 2, text: 'ญาติลำดับแรก (First-degree relatives) เช่น พ่อ แม่ หรือแฝดแท้', correct: true }, { id: 3, text: 'สมาชิกในครอบครัวบุญธรรมที่ไม่มีความเกี่ยวข้องทางสายเลือด', correct: false }], explanation: 'พันธุกรรมของโรคซึมเศร้าจะส่งผลชัดเจนที่สุดผ่านญาติลำดับแรก (First-degree relatives)' },
  { id: 'pre_f10', question_order: 10, question_text: 'งานวิจัยทางสมองพบว่าผู้ป่วยโรคซึมเศร้ามักมีพยาธิสภาพของการทำงานในสมองส่วนหน้าอย่างไร ซึ่งสัมพันธ์กับอาการคิดช้าและตัดสินใจบกพร่อง', options: [{ id: 0, text: 'มีการเพิ่มขึ้นอย่างรวดเร็วของเลือดที่ไปเลี้ยงสมองส่วนหลัง', correct: false }, { id: 1, text: 'มีการลดลงของการเผาผลาญกลูโคส (Glucose metabolism) ในเปลือกสมองด้านหน้า', correct: true }, { id: 2, text: 'มีการขยายตัวของพื้นที่บริเวณก้านสมองส่วนล่าง', correct: false }, { id: 3, text: 'มีการทำงานของกระแสประสาทส่วนรับรสชาติที่ไวเกินไป', correct: false }], explanation: 'การเผาผลาญกลูโคสและเลือดไปเลี้ยงลดลงในเปลือกสมองด้านหน้าสัมพันธ์โดยตรงกับอาการคิดช้าและบกพร่องในการตัดสินใจ' },
  { id: 'pre_f11', question_order: 11, question_text: 'แกนประสาทและต่อมไร้ท่อใดที่จะทำงานเพิ่มมากขึ้นอย่างผิดปกติในภาวะเครียดเรื้อรังและโรคซึมเศร้า', options: [{ id: 0, text: 'HPA axis (Hypothalamic-Pituitary-Adrenal axis)', correct: true }, { id: 1, text: 'Growth axis (แกนฮอร์โมนการเจริญเติบโต)', correct: false }, { id: 2, text: 'Pancreatic-insulin axis', correct: false }, { id: 3, text: 'Visual-auditory axis', correct: false }], explanation: 'HPA axis เป็นแกนตอบสนองต่อความเครียดหลักของร่างกาย ซึ่งจะทำงานไวและหลั่งสารเคมีออกมามากเกินไปในผู้ป่วยโรคซึมเศร้าและผู้ที่มีความเครียดเรื้อรัง' },
  { id: 'pre_f12', question_order: 12, question_text: 'การที่ผู้ป่วยซึมเศร้าบางรายแสดงอาการทางกาย เช่น อ่อนเพลีย ไม่มีแรง ผิวแห้ง และทนหนาวไม่ได้ สามารถอธิบายเชื่อมโยงทางชีววิทยาได้อย่างไร', options: [{ id: 0, text: 'เกิดจากการทำงานผิดปกติของต่อมน้ำลาย', correct: false }, { id: 1, text: 'เกิดจากผลกระทบต่อเนื่องที่ HPA axis ทำงานมากเกินไปจนรบกวนฮอร์โมนไทรอยด์ (Thyroid hormone)', correct: true }, { id: 2, text: 'เกิดจากการฝืนทำพฤติกรรมเพื่อเรียกร้องสิทธิในสังคม', correct: false }, { id: 3, text: 'เกิดจากการสูญเสียความทรงจำระยะยาวในสมองส่วนท้าย', correct: false }], explanation: 'HPA axis ที่ทำงานมากเกินไปจะส่งผลกระทบต่อเนื่องเชิงลบต่อระบบต่อมไร้ท่ออื่น ๆ รวมถึงแกนไทรอยด์' },
  { id: 'pre_f13', question_order: 13, question_text: 'ตามปัจจัยทางจิต (Psychodynamic factors) ความขัดแย้งที่เกิดขึ้นภายในจิตใจจนนำไปสู่โรคซึมเศร้ามักมีรากเหง้ามาจากสิ่งใด', options: [{ id: 0, text: 'ประสบการณ์ในวัยเด็กหรือความโหยหาที่จะกลับไปในวัยเด็ก', correct: true }, { id: 1, text: 'การมีพฤติกรรมหลีกเลี่ยงการใช้สื่อสังคมออนไลน์', correct: false }, { id: 2, text: 'ความเสียหายของโครงสร้างกระดูกสันหลังส่วนล่าง', correct: false }, { id: 3, text: 'ปัญหาระดับน้ำตาลในเลือดหลังรับประทานอาหาร', correct: false }], explanation: 'ทฤษฎีจิตวิเคราะห์ชี้ว่า ความขัดแย้งในใจของผู้ป่วยซึมเศร้ามักเชื่อมโยงกับประสบการณ์เจ็บปวดในวัยเด็ก' },
  { id: 'pre_f14', question_order: 14, question_text: 'ตามปัจจัยทางความคิด (Cognitive factors) ข้อใดอธิบาย Cognitive Triad หรือมุมมองทางลบ 3 ประการในผู้ป่วยซึมเศร้าได้ถูกต้อง', options: [{ id: 0, text: 'มองเพื่อนร่วมงานในแง่ร้าย, มองระบบการเงินในแง่ร้าย, มองอดีตในแง่ร้าย', correct: false }, { id: 1, text: 'มองตนเองในแง่ร้าย, มองประสบการณ์/สิ่งภายนอกในแง่ร้าย, มองอนาคตในแง่ร้าย', correct: true }, { id: 2, text: 'มองการรักษาพยาบาลในแง่ร้าย, มองพันธุกรรมในแง่ร้าย, มองสมองในแง่ร้าย', correct: false }, { id: 3, text: 'มองคู่สมรสในแง่ร้าย, มองทักษะตนเองในแง่ร้าย, มองการนอนหลับในแง่ร้าย', correct: false }], explanation: 'Cognitive Triad ของ Beck ระบุว่าผู้ป่วยจะมีมุมมองเชิงลบต่อ 3 มิติหลัก คือ ตนเอง โลก/ประสบการณ์รอบตัว และอนาคต' },
  { id: 'pre_f15', question_order: 15, question_text: 'ปรากฏการณ์ที่บุคคลเผชิญหน้ากับความล้มเหลวและความผิดหวังซ้ำ ๆ จนเกิดความรู้สึกท้อแท้ สิ้นหวัง และยอมจำนนไม่คิดต่อสู้ จัดเป็นปัจจัยด้านใดในทางจิตสังคม', options: [{ id: 0, text: 'ปัจจัยทางพันธุกรรม (Genetic factors)', correct: false }, { id: 1, text: 'ปัจจัยทางจิต (Psychodynamic factors)', correct: false }, { id: 2, text: 'ปัจจัยทางพฤติกรรม (Behavioral factors - Learned Helplessness)', correct: true }, { id: 3, text: 'ปัจจัยทางสัทศาสตร์และภาษาศาสตร์', correct: false }], explanation: 'การเรียนรู้ความท้อแท้สิ้นหวังจากประสบการณ์ล้มเหลวซ้ำ ๆ จนหยุดการตอบสนองเชิงรุก จัดเป็น Learned Helplessness' },
  { id: 'pre_f16', question_order: 16, question_text: 'จากปัจจัยทางสัมพันธภาพและสังคม (Interpersonal and social factors) ตัวอย่างเหตุการณ์ในข้อใดที่จัดเป็นตัวกระตุ้นความเครียดรุนแรงในชีวิต', options: [{ id: 0, text: 'การปรับเปลี่ยนเวลาตื่นนอนในวันหยุด', correct: false }, { id: 1, text: 'การสูญเสียบุคคลสำคัญ เช่น การเสียชีวิตของคู่สมรส', correct: true }, { id: 2, text: 'การเลือกรับประทานอาหารเมนูใหม่ที่ไม่คุ้นเคย', correct: false }, { id: 3, text: 'การมีความเห็นขัดแย้งเล็กน้อยกับพนักงานร้านค้า', correct: false }], explanation: 'การเสียชีวิตของคู่สมรสเป็นเหตุการณ์สูญเสียและเปลี่ยนแปลงชีวิตครั้งใหญ่ (Major life event) ที่มีน้ำหนักความเครียดสูงที่สุดในทางจิตวิทยา' },
  { id: 'pre_f17', question_order: 17, question_text: 'ในทางจิตวิทยาคลินิก ความลำเอียงในการจัดสรรความสนใจ (Attentional Bias) ของผู้ป่วยโรคซึมเศร้า มีความสำคัญอย่างไรในขั้นตอนการรับข้อมูลทางสังคม', options: [{ id: 0, text: 'ทำให้ผู้ป่วยจับจ้องไปที่สิ่งเร้าเชิงลบนานกว่าปกติ และถอนความสนใจออกมายาก', correct: true }, { id: 1, text: 'ช่วยให้ผู้ป่วยมองเห็นความจริงอย่างเป็นกลางโดยไม่ใช้อารมณ์', correct: false }, { id: 2, text: 'ทำให้ผู้ป่วยสูญเสียการได้ยินชั่วคราวขณะสนทนา', correct: false }, { id: 3, text: 'บังคับให้สมองรับรู้เฉพาะเรื่องที่น่ายินดีเท่านั้น', correct: false }], explanation: 'Attentional bias ในผู้ป่วยซึมเศร้าคือการเอียงเบนความสนใจไปที่สิ่งเร้าเชิงลบนานกว่าปกติ และไม่สามารถดึงสมาธิกลับมามองสิ่งเร้าบวกหรือเป็นกลางได้' },
  { id: 'pre_f18', question_order: 18, question_text: 'Theory of Mind (ToM) Deficits ซึ่งเป็นความบกพร่องทางความรู้ความเข้าใจ ส่งผลต่อการสื่อสารอย่างไร', options: [{ id: 0, text: 'ทำให้กล้ามเนื้อกล่องเสียงอักเสบส่งผลให้เสียงเบา', correct: false }, { id: 1, text: 'ทำให้ไม่สามารถเข้าใจความเจ็บปวดทางกายของตนเองได้', correct: false }, { id: 2, text: 'ทำให้ความสามารถในการประเมินความรู้สึก เจตนา หรือสภาวะจิตใจของผู้อื่นลดลง', correct: true }, { id: 3, text: 'ทำให้พูดจาผิดหลักไวยากรณ์ภาษาไทย', correct: false }], explanation: 'Theory of Mind (ToM) คือความสามารถในการเข้าใจมุมมอง ความคิด และอารมณ์ของคนอื่น เมื่อบกพร่องไปจะทำให้ผู้ป่วยตีความคำพูดของคู่สนทนาผิดพลาด' },
  { id: 'pre_f19', question_order: 19, question_text: 'จากงานวิจัยด้านพฤติกรรมศาสตร์ ข้อใดจัดเป็นอาการแสดงของพฤติกรรมอวัจนภาษาที่ลดลง (Diminished Non-verbal Behavior) ในผู้ป่วยซึมเศร้า', options: [{ id: 0, text: 'การพูดเสียงดังข่มขู่คู่สนทนาตลอดเวลา', correct: false }, { id: 1, text: 'การสบตาน้อยลง แสดงสีหน้าเฉยชาไร้อารมณ์ และขยับมือน้อยลงขณะพูด', correct: true }, { id: 2, text: 'การปฏิเสธไม่ยอมใช้คำศัพท์ภาษาต่างประเทศ', correct: false }, { id: 3, text: 'การพยายามเขียนจดหมายแทนการพูดคุย', correct: false }], explanation: 'การสบตาน้อย (Reduced eye contact) และหน้าเฉยชา (Flat affect) ถือเป็นพฤติกรรมอวัจนภาษาที่ลดลงอย่างมีนัยสำคัญ' },
  { id: 'pre_f20', question_order: 20, question_text: 'ตามทฤษฎีปฏิสัมพันธ์ระหว่างบุคคลของคอยน์ (Coyne Interpersonal Model) วงจรป้อนกลับเชิงลบ (Interpersonal Feedback Loop) เริ่มต้นและดำเนินไปอย่างไร', options: [{ id: 0, text: 'ผู้ป่วยพูดเสียงดังเกินไป -> คนรอบข้างกลัว -> คนรอบข้างเข้ามาช่วยเหลือ', correct: false }, { id: 1, text: 'ผู้ป่วยคิดบวก -> แสดงออกอย่างร่าเริง -> คนรอบข้างชื่นชม', correct: false }, { id: 2, text: 'ผู้ป่วยแสดงออกเฉยชาและดูไม่เป็นมิตร -> คู่สนทนารู้สึกอึดอัดและถอยห่าง -> ยืนยันความเชื่อเดิมของผู้ป่วยว่าไม่มีใครชอบตนเอง', correct: true }, { id: 3, text: 'ผู้ป่วยขอเงินช่วยเหลือ -> เพื่อนให้เงิน -> ผู้ป่วยหายเศร้าทันที', correct: false }], explanation: 'โมเดลของ Coyne อธิบายว่า อาการแสดงภายนอกที่ดูเฉยชาของผู้ป่วยจะทำให้คู่สนทนารู้สึกอึดอัดและถอยห่าง ซึ่งการถอยห่างนี้จะกลับไปยืนยัน (Reinforce) ความคิดลบของผู้ป่วย' }
];

const POSTTEST_QUESTIONS_FALLBACK = [
  { id: 'post_f1', question_order: 1, question_text: 'รัชนีกรสูญเสียความเพลิดเพลินในการวาดรูปและการทำสวน ซึ่งเป็นสิ่งที่เธอเคยรักและทำเป็นประจำทุกวัน อาการนี้จัดเป็นอาการแกนหลักในข้อใด', options: [{ id: 0, text: 'Cognitive Distortion (ความคิดบิดเบือน)', correct: false }, { id: 1, text: 'Anhedonia (ภาวะสิ้นยินดีหรือสูญเสียความสนใจ)', correct: true }, { id: 2, text: 'Psychomotor Agitation (จิตใจเคลื่อนไหวปั่นป่วน)', correct: false }, { id: 3, text: 'Executive Dysfunction (สมองส่วนหน้าบกพร่อง)', correct: false }], explanation: 'การสูญเสียความรู้สึกเพลิดเพลินใจในกิจกรรมที่เคยชอบ (Loss of pleasure) คือนิยามของ Anhedonia ซึ่งเป็นอาการแกนหลักทางอารมณ์ของโรคซึมเศร้า' },
  { id: 'post_f2', question_order: 2, question_text: 'หัวหน้างานตักเตือนวิชัยเรื่องการส่งงานล่าช้า แต่วิชัยกลับคิดวนเวียนว่า ฉันมันเป็นพนักงานที่ห่วยแตกที่สุด ฉันสมควรถูกไล่ออก ความคิดของวิชัยจัดอยู่ในกลุ่มอาการใด', options: [{ id: 0, text: 'กลุ่มอาการทางอารมณ์', correct: false }, { id: 1, text: 'กลุ่มอาการทางจิตใจการเคลื่อนไหว', correct: false }, { id: 2, text: 'กลุ่มอาการทางความคิด (Cognitive symptoms)', correct: true }, { id: 3, text: 'กลุ่มอาการทางชีวภาพร่างกาย', correct: false }], explanation: 'การด่วนสรุปโทษตัวเองอย่างรุนแรงและประเมินค่าตัวเองต่ำเมื่อเผชิญเหตุสะดุดเพียงเล็กน้อย จัดอยู่ในกลุ่มอาการทางความคิด (Cognitive symptoms)' },
  { id: 'post_f3', question_order: 3, question_text: 'ผู้ป่วยโรคซึมเศร้าบางรายเคลื่อนไหวร่างกายช้ามาก พูดช้า พูดเสียงเบาในระดับกระซิบ หรืออาจถึงขั้นนิ่งเฉยไม่พูดตอบโต้ อาการนี้จัดอยู่ในประเภทใด', options: [{ id: 0, text: 'Psychomotor agitation', correct: false }, { id: 1, text: 'Psychomotor retardation', correct: true }, { id: 2, text: 'Attentional bias', correct: false }, { id: 3, text: 'Theory of mind deficits', correct: false }], explanation: 'การเชื่องช้าลงทางกายภาพ การพูดคุย และการตอบสนองที่เกิดจากพยาธิสภาพของโรคซึมเศร้า เรียกว่า Psychomotor retardation' },
  { id: 'post_f4', question_order: 4, question_text: 'สมยศมีอาการซึมเศร้ารุนแรงจนทำงานผิดพลาดหลายครั้ง ไม่เข้าประชุมร่วมกับทีม และเก็บตัวเงียบจนส่งผลให้คะแนนประเมินงานตกต่ำ พฤติกรรมนี้สะท้อนปัญหาด้านใด', options: [{ id: 0, text: 'การสูญเสียหน้าที่ด้านอาชีพการงาน (Occupational functioning impairment)', correct: true }, { id: 1, text: 'ปัญหาพันธุกรรมร่วมระหว่างแฝดต่างไข่', correct: false }, { id: 2, text: 'การทำงานลดลงอย่างผิดปกติของระบบทางเดินอาหาร', correct: false }, { id: 3, text: 'ความล้มเหลวของการจัดระดับอำนาจในออฟฟิศ', correct: false }], explanation: 'การที่ตัวโรคเข้าไปรบกวนประสิทธิภาพการทำงานจนเสียการประเมินผลงาน ถือเป็นการสูญเสียหน้าที่ด้านอาชีพการงาน (Occupational functioning)' },
  { id: 'post_f5', question_order: 5, question_text: 'มาริสาสูญเสียความผูกพันทางสังคม (Social bonding) ทำให้เธอกลัวการเข้าหาผู้อื่น รู้สึกแปลกแยก และเริ่มหลีกเลี่ยงการประสานงานกลุ่ม พฤติกรรมนี้สะท้อนปัญหาในข้อใด', options: [{ id: 0, text: 'การทำงานของ HPA axis บกพร่อง', correct: false }, { id: 1, text: 'ภาวะเฉยชาทางอารมณ์ (Emotional numbness) ร่วมกับปัญหาด้านสัมพันธภาพ', correct: true }, { id: 2, text: 'พฤติกรรมอวัจนภาษาที่แปรปรวน', correct: false }, { id: 3, text: 'การทำงานที่มากเกินไปของฮอร์โมนไทรอยด์', correct: false }], explanation: 'การสูญเสียความรู้สึกผูกพันทางสังคมและความรู้สึกตื้อว่างเปล่า (Emotional numbness) ส่งผลโดยตรงให้ผู้ป่วยหลีกเลี่ยงสัมพันธภาพ' },
  { id: 'post_f6', question_order: 6, question_text: 'มธุรสกลัวการถูกปฏิเสธเป็นอย่างมาก (Rejection Sensitivity) เมื่อเพื่อนร่วมงานไม่ได้ตอบรับคำทักทายของเธอทันที เธอจึงคิดบิดเบือนว่าเขาเกลียดฉันแน่ การบำบัดทางจิตวิทยาข้อใดที่ตรงจุดที่สุด', options: [{ id: 0, text: 'การตรวจพันธุกรรมเพื่อค้นหายีนที่บกพร่อง', correct: false }, { id: 1, text: 'การทำจิตบำบัดปรับเปลี่ยนความคิดบิดเบือนร่วมกับการฝึกทักษะสังคมผ่านสถานการณ์จำลอง (Cognitive restructuring & Role-play)', correct: true }, { id: 2, text: 'การจัดอาหารทดแทนกลุ่มโปรตีนเข้มข้น', correct: false }, { id: 3, text: 'การบังคับให้เล่นโซเชียลมีเดียตอนกลางคืน', correct: false }], explanation: 'Rejection sensitivity สัมพันธ์กับความคิดบิดเบือน การแก้ปัญหาที่ตรงจุดคือการทำ Cognitive restructuring และฝึก Role-play' },
  { id: 'post_f7', question_order: 7, question_text: 'ผู้ป่วยโรคซึมเศร้าที่ประเมินตนเองต่ำ มักมีพฤติกรรมยอมจำนน (Submissive behavior) ซึ่งพฤติกรรมนี้ส่งผลให้พวกเขาเสี่ยงต่อสิ่งใดมากที่สุดในสังคม', options: [{ id: 0, text: 'ได้รับการแต่งตั้งให้เป็นประธานบริหารองค์กร', correct: false }, { id: 1, text: 'ตกเป็นเป้าหมายของการถูกเอาเปรียบหรือควบคุมจากคนชอบบงการ (Manipulative/Exploitative)', correct: true }, { id: 2, text: 'มีจำนวนเพื่อนสนิทบนโลกออนไลน์เพิ่มขึ้นอย่างรวดเร็ว', correct: false }, { id: 3, text: 'การเกิดพยาธิสภาพสมองส่วนท้ายทอยเสียหายเฉียบพลัน', correct: false }], explanation: 'พฤติกรรมยอมจำนนและไม่กล้าโต้แย้งปกป้องตนเอง มักทำให้ตกเป็นเป้าสายตาและถูกฉวยโอกาสได้ง่ายจากบุคคลที่ชอบเอาเปรียบ' },
  { id: 'post_f8', question_order: 8, question_text: 'การที่ผู้ป่วยคิดว่าถ้าไม่มีฉันสักคน ครอบครัวและเพื่อน ๆ คงมีความสุขและสบายใจขึ้นมากกว่านี้ สะท้อนโครงสร้างทางความคิดบิดเบือนรูปแบบใด', options: [{ id: 0, text: 'Social Anhedonia (สิ้นยินดีทางสังคม)', correct: false }, { id: 1, text: 'Perceived burdensomeness (ความรู้สึกเป็นภาระแก่ผู้อื่น)', correct: true }, { id: 2, text: 'Facial Affect Recognition Deficits', correct: false }, { id: 3, text: 'Psychomotor agitation', correct: false }], explanation: 'ความคิดว่าตนเองสร้างความเดือดร้อนให้คนอื่นและคนอื่นจะดีขึ้นถ้าไม่มีตนเอง คือสภาวะ Perceived burdensomeness' },
  { id: 'post_f9', question_order: 9, question_text: 'สมมติว่านายบีมีฝาแฝดแท้ที่ตรวจพบโรคซึมเศร้ารุนแรง ข้อมูลนี้สามารถอธิบายความเสี่ยงของนายบีตามหลักปัจจัยทางพันธุกรรมได้อย่างไร', options: [{ id: 0, text: 'นายบีจะปลอดภัย 100% เพราะสารพันธุกรรมจะไม่มีวันแสดงผลในฝาแฝดทั้งสองคนพร้อมกัน', correct: false }, { id: 1, text: 'นายบีมีความเสี่ยงสูงขึ้นในการเกิดโรคซึมเศร้าเนื่องจากแชร์สารพันธุกรรมร่วมกันสูงที่สุด', correct: true }, { id: 2, text: 'นายบีต้องได้รับยารักษาทันทีแม้จะยังไม่มีอาการของโรคเลยก็ตาม', correct: false }, { id: 3, text: 'นายบีจะมีการพัฒนาเปลือกสมองส่วนหน้าให้เผาผลาญกลูโคสเพิ่มขึ้นเพื่อป้องกันตัว', correct: false }], explanation: 'แฝดแท้ (Identical twins) มีรหัสพันธุกรรมเหมือนกันเกือบทั้งหมด หากแฝดคนหนึ่งป่วย อีกคนมีความเสี่ยงทางพันธุกรรมสูงขึ้นอย่างมีนัยสำคัญ' },
  { id: 'post_f10', question_order: 10, question_text: 'อาการเฉื่อยชา ไม่มีพลังงานในการตัดสินใจ และการคิดประมวลผลที่ล่าช้าของผู้ป่วย สัมพันธ์กับการไหลเวียนเลือดในสมองอย่างไร', options: [{ id: 0, text: 'มีปริมาณเลือดไปเลี้ยงสมองส่วนหลังเพิ่มขึ้นเพื่อชดเชย', correct: false }, { id: 1, text: 'มีการลดลงของเลือดที่ไปเลี้ยงสมอง และการเผาผลาญกลูโคสในเปลือกสมองด้านหน้าลดลง', correct: true }, { id: 2, text: 'มีการไหลเวียนเลือดช้าลงในก้านสมองและกระดูกสันหลัง', correct: false }, { id: 3, text: 'ไม่มีสัดส่วนการไหลเวียนเลือดใด ๆ ในสมองที่เปลี่ยนแปลงไปเลย', correct: false }], explanation: 'ผู้ป่วยซึมเศร้าจะพบการลดลงของเลือดที่ไปเลี้ยงสมอง (Reduced cerebral blood flow) ควบคู่กับเมตาบอลิซึมของกลูโคสที่ต่ำลงในเปลือกสมองด้านหน้า' },
  { id: 'post_f11', question_order: 11, question_text: 'ภาวะความเครียดสะสมเรื้อรัง (Chronic Stress) ส่งผลกระทบต่อระบบประสาทและต่อมไร้ท่อ (HPA axis) อย่างไร ซึ่งเป็นปัจจัยกระตุ้นโรคซึมเศร้า', options: [{ id: 0, text: 'ทำให้ HPA axis หยุดทำงานลงโดยสิ้นเชิง', correct: false }, { id: 1, text: 'กระตุ้นให้ HPA axis ทำงานเพิ่มมากขึ้นอย่างผิดปกติ (Hyperactive)', correct: true }, { id: 2, text: 'บังคับให้แกนประสาทเปลี่ยนไปควบคุมระบบกล้ามเนื้อตา', correct: false }, { id: 3, text: 'ลดการหลั่งฮอร์โมนจากต่อมหมวกไตทั้งหมดลงสู่ระดับศูนย์', correct: false }], explanation: 'ความเครียดเรื้อรังส่งสัญญาณกระตุ้นแกน HPA axis ให้ทำงานล้นเกิน (Hyperactive) ซึ่งรบกวนสมดุลของสารสื่อประสาทและระบบฮอร์โมนต่าง ๆ' },
  { id: 'post_f12', question_order: 12, question_text: 'ฮอร์โมนกลุ่มใดต่อไปนี้ที่จัดอยู่ในระบบแกนประสาทและต่อมไร้ท่อที่ได้รับผลกระทบทางอ้อมจากการทำงานล้นเกินของ HPA axis', options: [{ id: 0, text: 'Insulin และ Glucagon', correct: false }, { id: 1, text: 'Adrenal axis, Thyroid hormone, และ Growth hormones', correct: true }, { id: 2, text: 'Estrogen และ Progesterone เพียงอย่างเดียว', correct: false }, { id: 3, text: 'Melatonin และ Serotonin สังเคราะห์', correct: false }], explanation: 'HPA axis ที่ทำงานมากเกินไปจะส่งผลให้เกิดความผิดปกติใน Adrenal axis, Thyroid hormone และ Growth hormones' },
  { id: 'post_f13', question_order: 13, question_text: 'จากปัจจัยทางจิต (Psychodynamic factors) ข้อใดจัดเป็นตัวอย่างที่กระตุ้นความขัดแย้งในใจหรือทำให้เกิดการสั่นคลอนความภาคภูมิใจในตนเองของผู้ป่วย', options: [{ id: 0, text: 'การปรับเปลี่ยนเมนูอาหารประจำวัน', correct: false }, { id: 1, text: 'การสูญเสียบุคคลอันเป็นที่รัก หรือการสูญเสียความเป็นตัวตน (Loss of loved one / Loss of self)', correct: true }, { id: 2, text: 'การทำงานล้นเกินของแกนพาราไทรอยด์', correct: false }, { id: 3, text: 'การนอนหลับพักผ่อนลึกมากกว่า 8 ชั่วโมง', correct: false }], explanation: 'การสูญเสียบุคคลอันเป็นที่รัก (Loss of loved one) การสูญเสียตัวตน (Loss of self) และความภูมิใจในตนเองที่สั่นคลอน เป็นตัวกระตุ้นหลักของความขัดแย้งในจิตใจ' },
  { id: 'post_f14', question_order: 14, question_text: 'หากผู้ป่วยซึมเศร้าจ้องมองไปที่วันพรุ่งนี้และพูดว่า ไม่ว่าฉันจะทำอะไรต่อไป วันข้างหน้าก็มีแต่ความล้มเหลวและไม่มีทางมีความสุขได้ ความคิดนี้สะท้อนมุมมองเชิงลบในมิติใดของ Cognitive Triad', options: [{ id: 0, text: 'มุมมองเชิงลบต่ออดีตของตนเอง', correct: false }, { id: 1, text: 'มุมมองเชิงลบต่ออนาคต (Future)', correct: true }, { id: 2, text: 'มุมมองเชิงลบต่อสุขภาพร่างกาย', correct: false }, { id: 3, text: 'มุมมองเชิงลบต่อสัมพันธภาพคู่สมรส', correct: false }], explanation: 'คำว่าวันข้างหน้า หรือสิ่งที่จะเกิดขึ้นตามมาในภายหน้า เป็นมิติของอนาคต (Future) ซึ่งสะท้อนมุมมองเชิงลบต่ออนาคตโดยตรง' },
  { id: 'post_f15', question_order: 15, question_text: 'อาการของผู้ป่วยโรคซึมเศร้าจะมีอาการรุนแรงมากขึ้น (แย่ลง) ตามปัจจัยทางพฤติกรรม (Behavioral factors) ภายใต้เงื่อนไขใด', options: [{ id: 0, text: 'หากผู้ป่วยออกไปทำกิจกรรมกลางแจ้งบ่อยขึ้น', correct: false }, { id: 1, text: 'หากผู้ป่วยมีการยึดติดและคิดวนเวียนอยู่กับเรื่องเดิม ๆ (Rumination) เป็นเวลานาน', correct: true }, { id: 2, text: 'หากผู้ป่วยลดการแสวงหาความมั่นใจจากคู่สมรส', correct: false }, { id: 3, text: 'หากผู้ป่วยพยายามนอนหลับให้เป็นเวลามากขึ้น', correct: false }], explanation: 'อาการจะรุนแรงขึ้นอย่างมาก หากผู้ป่วยมีพฤติกรรมยึดติดอยู่กับเรื่องเดิม ๆ หรือการคิดวนเวียนซ้ำ ๆ อยู่กับความล้มเหลว (Rumination)' },
  { id: 'post_f16', question_order: 16, question_text: 'การหย่าร้างกับคู่สมรส หรือการต้องตกงานกะทันหัน ส่งผลต่อการกระตุ้นโรคซึมเศร้าในกลุ่มปัจจัยใดชัดเจนที่สุด', options: [{ id: 0, text: 'ปัจจัยทางพันธุกรรมและโครงสร้างสมองส่วนหลัง', correct: false }, { id: 1, text: 'ปัจจัยทางสัมพันธภาพและสังคม (Interpersonal and social factors)', correct: true }, { id: 2, text: 'ปัจจัยทางพฤติกรรมจากการสูญเสียเมตาบอลิซึมของกลูโคส', correct: false }, { id: 3, text: 'ปัจจัยทางจิตวิเคราะห์เชิงการเรียนรู้', correct: false }], explanation: 'การหย่าร้าง (ปัญหาสัมพันธภาพ) และการตกงาน (การเปลี่ยนแปลง/ปัญหาสังคม) จัดอยู่ในหมวดปัจจัยทางสัมพันธภาพและสังคม (Interpersonal and social factors)' },
  { id: 'post_f17', question_order: 17, question_text: 'ในการสนทนา ผู้ป่วยซึมเศร้ามักมองสีหน้าเรียบเฉย (Neutral Face) ของคู่สนทนาบิดเบือนไปว่าเป็นสีหน้าโกรธหรือไม่พอใจ ปรากฏการณ์นี้เรียกว่าอะไร', options: [{ id: 0, text: 'Attentional Bias', correct: false }, { id: 1, text: 'Facial Affect Recognition Deficits (ความบกพร่องในการแยกแยะสีหน้าอารมณ์)', correct: true }, { id: 2, text: 'Theory of Mind Deficits', correct: false }, { id: 3, text: 'Monotone Speech', correct: false }], explanation: 'Facial Affect Recognition Deficits คือความบกพร่องในการแยกแยะสีหน้าอารมณ์ โดยผู้ป่วยมักตีความใบหน้าปกติ (Neutral) ในเชิงลบ' },
  { id: 'post_f18', question_order: 18, question_text: 'เมื่อคู่สนทนาขอตัวไปเข้าห้องน้ำ ผู้ป่วยซึมเศร้ากลับคิดทันทีว่าเขากำลังรำคาญเราแน่ ๆ เลย ความคิดนี้จัดอยู่ในกลุ่มกระบวนการคิดบิดเบือน (Cognitive Distortion) รูปแบบใด', options: [{ id: 0, text: 'Overgeneralization (การสรุปเหมาเข่ง)', correct: false }, { id: 1, text: 'Personalization (การคิดเข้าข้างตัวเองในแง่ร้าย)', correct: true }, { id: 2, text: 'Theory of Mind Integration', correct: false }, { id: 3, text: 'Submissive hierarchy', correct: false }], explanation: 'Personalization คือการด่วนตีความเหตุการณ์ภายนอกที่เป็นเรื่องธรรมชาติ ว่าเกี่ยวข้องหรือมีสาเหตุมาจากความผิดพลาดของตนเอง' },
  { id: 'post_f19', question_order: 19, question_text: 'ผู้ป่วยโรคซึมเศร้ามักพูดจังหวะช้าลง (Speech Latency) น้ำเสียงเบาและราบเรียบไร้น้ำหนัก (Monotone) พยาธิสภาพทางร่างกายข้อใดที่เป็นตัวขับดันอาการแสดงนี้', options: [{ id: 0, text: 'ความบกพร่องในการจดจำคำศัพท์ที่ซับซ้อน', correct: false }, { id: 1, text: 'ภาวะกล้ามเนื้อและระบบประสาททำงานช้าลง (Psychomotor Retardation)', correct: true }, { id: 2, text: 'ระดับสารเมลาโทนินในสมองเพิ่มขึ้นชั่วคราว', correct: false }, { id: 3, text: 'การพยายามเก็บเสียงเพื่อรักษาความมั่นใจ', correct: false }], explanation: 'อาการ Monotone และ Speech Latency เกิดจากพยาธิสภาพทางชีววิทยาของโรคคือ Psychomotor Retardation' },
  { id: 'post_f20', question_order: 20, question_text: 'อาการเฉยชาและการปฏิสัมพันธ์ที่ดูไม่เป็นมิตรของผู้ป่วยซึมเศร้า มักส่งผลให้คนรอบตัวอึดอัดและค่อย ๆ ตีตัวออกห่าง การตีตัวออกห่างนี้ส่งผลเสียทางความรู้ความเข้าใจ (Cognitive) ย้อนกลับไปทำร้ายผู้ป่วยอย่างไร', options: [{ id: 0, text: 'ทำให้ผู้ป่วยเข้าใจสภาวะจิตใจของผู้อื่น (ToM) ได้ดีขึ้น', correct: false }, { id: 1, text: 'เป็นการยืนยันความเชื่อผิด ๆ ของผู้ป่วยซึมเศร้าว่าไม่มีใครชอบฉันจริง ๆ', correct: true }, { id: 2, text: 'ช่วยปลดล็อกความคิดเชิงลบของผู้ป่วยให้จางหายไป', correct: false }, { id: 3, text: 'บังคับให้แกน HPA axis หลั่งฮอร์โมนกลับสู่ภาวะสมดุล', correct: false }], explanation: 'เมื่อคนรอบข้างถอยห่าง พฤติกรรมถอยห่างนั้นจะเป็นหลักฐานยืนยันความเชื่อเดิมที่บิดเบือนของผู้ป่วยว่าไม่มีใครยอมรับตนเอง ทำให้ผู้ป่วยยิ่งจมดิ่งและแยกตัวมากขึ้น' }
];

// สุ่มข้อสอบจากคลัง (Fisher–Yates) แล้วตัดให้เหลือตามจำนวนที่ต้องการ — ผู้ใช้แต่ละรอบจะได้ชุดไม่ซ้ำกัน
// ตัวเลือกคำตอบถูกสลับด้วย การตรวจคำตอบอ้างอิงจากอ็อบเจ็กต์ตัวเลือก (.correct) ไม่ใช่ลำดับ จึงปลอดภัย
function shuffled(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function pickRandom(questions, limit) {
  return shuffled(questions).slice(0, limit).map((q, i) => {
    let opts = q.options
    if (typeof opts === 'string') { try { opts = JSON.parse(opts) } catch (e) { return { ...q, question_order: i + 1 } } }
    return { ...q, options: Array.isArray(opts) ? shuffled(opts) : opts, question_order: i + 1 }
  })
}

export async function getTestQuestions(testType, chapterId = null) {
  const limit = testType === 'pre' ? 20 : (chapterId !== null ? 5 : 20)
  return pickRandom(await loadTestQuestions(testType, chapterId), limit)
}

async function loadTestQuestions(testType, chapterId = null) {
  // Try Supabase first
  try {
    let query = supabase
      .from('questions')
      .select('id, question_order, question_text, options, explanation')
      .eq('test_type', testType)
      .order('question_order')

    if (chapterId !== null) {
      query = query.eq('chapter_id', chapterId)
    } else {
      query = query.is('chapter_id', null)
    }

    const { data, error } = await query
    if (!error && data && data.length > 0) {
      // Validate that options have the correct field (not just is_correct)
      const firstOpts = Array.isArray(data[0].options)
        ? data[0].options
        : JSON.parse(data[0].options || '[]');
      const hasCorrectField = firstOpts.some(o => 'correct' in o || 'is_correct' in o);
      if (hasCorrectField) {
        return data;
      }
    }
  } catch (err) {
    console.warn('[data.js] Supabase fetch failed, using fallback:', err);
  }

  // Fallback to hardcoded questions from PDF
  console.info('[data.js] Using fallback question bank for', testType, chapterId);
  if (testType === 'pre') {
    return PRETEST_QUESTIONS_FALLBACK;
  }
  // Post-test: slice by chapter or return all
  if (chapterId !== null && chapterId >= 1 && chapterId <= 4) {
    const start = (chapterId - 1) * 5;
    return POSTTEST_QUESTIONS_FALLBACK.slice(start, start + 5).map((q, i) => ({ ...q, question_order: i + 1 }));
  }
  return POSTTEST_QUESTIONS_FALLBACK;
}

// Aliasสำหรับ backward compat
export const getQuestions = getTestQuestions


// ─── Test Results ─────────────────────────────────────────────────

export async function saveTestResult(userId, chapterId, testType, score, total, answers = []) {
  try {
    if (!userId) return { score, total };
    // Get current play_session from profile
    let playSession = 1;
    try {
      const { data: prof } = await supabase
        .from('users_profile')
        .select('play_session')
        .eq('id', userId)
        .single();
      if (prof?.play_session) playSession = prof.play_session;
    } catch (e) { /* use default 1 */ }

    const { data, error } = await supabase
      .from('test_results')
      .insert({
        user_id: userId,
        chapter_id: chapterId,
        test_type: testType,
        score,
        total,
        answers,
        play_session: playSession
      })
      .select()
      .single();
    if (error) {
      console.warn('[data.js] saveTestResult error:', error);
      return { score, total };
    }
    return data;
  } catch (err) {
    console.warn('[data.js] saveTestResult exception:', err);
    return { score, total };
  }
}

// Alias สำหรับ backward compat
export const submitTestResult = saveTestResult;

export async function getTestResults(userId) {
  try {
    if (!userId) return [];
    const { data, error } = await supabase
      .from('test_results')
      .select('chapter_id, test_type, score, total, percentage, taken_at, play_session')
      .eq('user_id', userId)
      .order('taken_at', { ascending: true });
    if (error) return [];
    return data || [];
  } catch (err) {
    return [];
  }
}

// ─── คะแนนรายบท: Pre-test (รวม) + Post-test (แต่ละบท) ──────────────
// Returns: { pre: { score, total, pct, session, taken_at }, post: { 1: {...}, 2: {...}, 3: {...}, 4: {...} } }
export async function getChapterTestResults(userId) {
  try {
    if (!userId) return { pre: null, post: {}, final: null };
    const allResults = await getTestResults(userId);

    // จำกัดเฉพาะรอบปัจจุบัน (play_session) — ไม่งั้นคะแนนรอบเก่าจะค้างแสดงเป็น "คะแนนล่าสุด"
    // แม้ผู้ใช้จะกดเริ่มรอบใหม่ไปแล้ว (ดูสถิติย้อนหลังได้จาก getTestResultsBySession แทน)
    let currentSession = 1;
    try {
      const { data: prof } = await supabase.from('users_profile').select('play_session').eq('id', userId).single();
      if (prof?.play_session) currentSession = prof.play_session;
    } catch (e) { /* default 1 */ }
    const results = allResults.filter(r => (r.play_session || 1) === currentSession);

    // Pre-test: latest ของรอบปัจจุบัน
    const preResults = results
      .filter(r => r.test_type === 'pre')
      .sort((a, b) => new Date(b.taken_at) - new Date(a.taken_at));
    const pre = preResults.length > 0 ? preResults[0] : null;

    // Post-test: latest ต่อบทของรอบปัจจุบัน
    const post = {};
    [1, 2, 3, 4].forEach(ch => {
      const chResults = results
        .filter(r => r.test_type === 'post' && r.chapter_id === ch)
        .sort((a, b) => new Date(b.taken_at) - new Date(a.taken_at));
      if (chResults.length > 0) {
        const r = chResults[0];
        post[ch] = {
          score: r.score,
          total: r.total,
          pct: r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
          session: r.play_session || 1,
          taken_at: r.taken_at
        };
      }
    });

    // แบบทดสอบสรุปรวมท้ายหลักสูตร: test_type='post', chapter_id=null (เฉพาะรอบปัจจุบัน)
    const finalResults = results
      .filter(r => r.test_type === 'post' && r.chapter_id === null)
      .sort((a, b) => new Date(b.taken_at) - new Date(a.taken_at));
    const finalRow = finalResults.length > 0 ? finalResults[0] : null;

    return {
      pre: pre ? {
        score: pre.score,
        total: pre.total,
        pct: pre.total > 0 ? Math.round((pre.score / pre.total) * 100) : 0,
        session: pre.play_session || 1,
        taken_at: pre.taken_at
      } : null,
      post,
      final: finalRow ? {
        score: finalRow.score,
        total: finalRow.total,
        pct: finalRow.total > 0 ? Math.round((finalRow.score / finalRow.total) * 100) : 0,
        session: finalRow.play_session || 1,
        taken_at: finalRow.taken_at
      } : null
    };
  } catch (err) {
    return { pre: null, post: {}, final: null };
  }
}

// ─── คะแนนแบ่งตาม Play Session (เพื่อเปรียบเทียบระหว่างรอบ) ─────────
// Returns: { 1: { pre: {...}, post: { 1: {...}, ... } }, 2: {...}, ... }
export async function getTestResultsBySession(userId) {
  try {
    if (!userId) return {};
    const results = await getTestResults(userId);
    const sessions = {};

    results.forEach(r => {
      const s = r.play_session || 1;
      if (!sessions[s]) sessions[s] = { pre: null, post: {}, final: null };

      if (r.test_type === 'pre') {
        // Keep latest per session
        if (!sessions[s].pre || new Date(r.taken_at) > new Date(sessions[s].pre.taken_at)) {
          sessions[s].pre = {
            score: r.score, total: r.total,
            pct: r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
            taken_at: r.taken_at
          };
        }
      } else if (r.test_type === 'post' && r.chapter_id) {
        const ch = r.chapter_id;
        if (!sessions[s].post[ch] || new Date(r.taken_at) > new Date(sessions[s].post[ch].taken_at)) {
          sessions[s].post[ch] = {
            score: r.score, total: r.total,
            pct: r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
            taken_at: r.taken_at
          };
        }
      } else if (r.test_type === 'post' && r.chapter_id === null) {
        // แบบทดสอบสรุปรวมท้ายหลักสูตร
        if (!sessions[s].final || new Date(r.taken_at) > new Date(sessions[s].final.taken_at)) {
          sessions[s].final = {
            score: r.score, total: r.total,
            pct: r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
            taken_at: r.taken_at
          };
        }
      }
    });
    return sessions;
  } catch (err) {
    return {};
  }
}

// ─── รีเซตความคืบหน้า (เพิ่ม play_session, ลบ user_progress) ────────
export async function resetProgress(userId) {
  try {
    if (!userId) return { success: false };

    // 1) เพิ่ม play_session ใน users_profile
    const { data: prof, error: profErr } = await supabase
      .from('users_profile')
      .select('play_session')
      .eq('id', userId)
      .single();
    if (profErr) return { success: false, error: profErr.message };
    const newSession = (prof?.play_session || 1) + 1;

    const { error: updateErr } = await supabase
      .from('users_profile')
      .update({ play_session: newSession, pretest_done: false })
      .eq('id', userId);
    if (updateErr) return { success: false, error: updateErr.message };

    // 2) ลบ user_progress ทั้งหมด (ไม่ใช่ test_results)
    const { error: deleteErr } = await supabase
      .from('user_progress')
      .delete()
      .eq('user_id', userId);
    if (deleteErr) return { success: false, error: deleteErr.message };

    return { success: true, newSession };
  } catch (err) {
    console.warn('[data.js] resetProgress exception:', err);
    return { success: false, error: err.message };
  }
}

export async function getProgressChartData(userId) {
  const results = await getTestResults(userId);
  const byChapter = {};
  results.forEach(row => {
    const key = row.chapter_id ?? 0;
    if (!byChapter[key]) byChapter[key] = {};
    byChapter[key][row.test_type] = row.percentage;
  });
  return byChapter;
}

// ─── Self Assessment ──────────────────────────────────────────────

export async function saveSelfAssessment(userId, testType, score, resultLevel, answers) {
  try {
    if (!userId) return null;
    const { data, error } = await supabase
      .from('self_assessment')
      .insert({ user_id: userId, test_type: String(testType).toUpperCase(), score, result_level: resultLevel, answers })
      .select().single();
    if (error) console.warn('[data.js] saveSelfAssessment error:', error);
    return data || { score, result_level: resultLevel };
  } catch (err) {
    return null;
  }
}

export async function getAssessmentHistory(userId, testType = null) {
  try {
    if (!userId) return [];
    let query = supabase
      .from('self_assessment')
      .select('test_type, score, result_level, taken_at')
      .eq('user_id', userId)
      .order('taken_at', { ascending: false })
      .limit(20);
    if (testType) query = query.eq('test_type', String(testType).toUpperCase());
    const { data, error } = await query;
    if (error) return [];
    return data || [];
  } catch (err) {
    return [];
  }
}

// ─── Chapter Access Gate ──────────────────────────────────────────
// กติกา: 1) ต้องทำ pre-test ของรอบปัจจุบันก่อนเข้าเรียนบทใดๆ
//        2) จะเข้าบทที่ N ได้ ต้องผ่านทุกด่านของบทที่ N-1 "และ" ทำ post-test ของบทที่ N-1 ในรอบปัจจุบันแล้ว
// ใช้ตรวจสอบทั้งใน map.html และหน้าด่านแต่ละหน้า เพื่อกันการข้ามขั้นตอนด้วยการเข้า URL ตรงๆ
const STAGE_COUNTS = { 1: 9, 2: 3, 3: 5, 4: 8 };

export async function checkChapterAccess(userId, chapterId) {
  try {
    if (!userId) return { allowed: false, reason: 'no_user' };
    const ch = parseInt(chapterId, 10);

    // แยก query pretest_done ออกจาก play_session โดยตั้งใจ — ถ้าคอลัมน์ใดคอลัมน์หนึ่งมีปัญหา
    // (เช่น ยังไม่ได้ migrate) จะได้ไม่ทำให้การเช็ค pretest_done ที่ใช้งานได้ปกติพังไปด้วย
    const { data: profile, error: profileErr } = await supabase
      .from('users_profile')
      .select('pretest_done')
      .eq('id', userId)
      .single();

    if (profileErr) {
      console.warn('[data.js] checkChapterAccess: cannot read pretest_done, failing open:', profileErr);
      return { allowed: true };
    }

    if (!profile?.pretest_done) {
      return { allowed: false, reason: 'pretest_required' };
    }

    if (ch <= 1) return { allowed: true };

    let currentSession = 1;
    try {
      const { data: sessionRow, error: sessionErr } = await supabase
        .from('users_profile')
        .select('play_session')
        .eq('id', userId)
        .single();
      if (!sessionErr && sessionRow?.play_session) currentSession = sessionRow.play_session;
    } catch (e) { /* keep default session 1 */ }

    const [progress, results] = await Promise.all([
      getUserProgress(userId),
      getTestResults(userId)
    ]);

    for (let prev = 1; prev < ch; prev++) {
      const doneStages = progress.filter(p => p.chapter_id === prev && p.completed).length;
      const totalStages = STAGE_COUNTS[prev] || 0;
      const hasPosttest = results.some(r =>
        r.test_type === 'post' && r.chapter_id === prev && (r.play_session || 1) === currentSession
      );
      if (doneStages < totalStages || !hasPosttest) {
        return { allowed: false, reason: 'chapter_locked', lockedAt: prev };
      }
    }

    return { allowed: true };
  } catch (err) {
    console.warn('[data.js] checkChapterAccess exception:', err);
    // Fail-open: หากตรวจสอบไม่สำเร็จ (เช่น เครือข่ายมีปัญหา) ไม่ควรบล็อกผู้ใช้ไปเลย
    return { allowed: true };
  }
}

// ─── ปลดล็อกแบบทดสอบสรุปรวมท้ายหลักสูตร: ต้องผ่านทุกด่าน + post-test ครบทั้ง 4 บทก่อน ───
// ใช้ตรรกะเดียวกับ checkChapterAccess โดยส่ง chapterId=5 (บทถัดจากบทสุดท้าย)
// เพื่อให้ลูปตรวจสอบ prev=1..4 ครบทุกบทจริง
export async function checkFinalExamAccess(userId) {
  return checkChapterAccess(userId, 5);
}

// ─── Expose to window ─────────────────────────────────────────────
const _dataObj = {
  getUserProgress,
  isStageCompleted,
  validateStageCode,
  completeStage,
  getTestQuestions,
  getQuestions,
  saveTestResult,
  submitTestResult,
  getTestResults,
  getChapterTestResults,
  getTestResultsBySession,
  resetProgress,
  getProgressChartData,
  saveSelfAssessment,
  getAssessmentHistory,
  checkChapterAccess,
  checkFinalExamAccess
};

if (typeof window !== 'undefined') {
  window.data = Object.assign(window.data || {}, _dataObj);
  // Fire ready event so pages using plain <script> can await it
  window.dispatchEvent(new CustomEvent('ds:data:ready'));
  window._dataReady = true;
}

/**
 * รอให้ window.data พร้อมใช้งาน (ใช้ใน plain script ที่ไม่ใช่ module)
 * @param {number} timeout - ms สูงสุดที่จะรอ (default 5000)
 * @returns {Promise<object>} window.data
 */
window.waitForData = function(timeout) {
  timeout = timeout || 5000;
  return new Promise(function(resolve, reject) {
    if (window._dataReady && window.data && window.data.getTestQuestions) {
      return resolve(window.data);
    }
    var done = false;
    var timer = setTimeout(function() {
      if (!done) { done = true; reject(new Error('window.data ไม่พร้อม (timeout)')); }
    }, timeout);
    window.addEventListener('ds:data:ready', function() {
      if (!done) { done = true; clearTimeout(timer); resolve(window.data); }
    }, { once: true });
  });
};

