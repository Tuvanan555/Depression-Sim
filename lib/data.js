import { supabase } from './supabase.js'

// ─── Progress ────────────────────────────────────────────────────

export async function getUserProgress(userId) {
  const { data, error } = await supabase
    .from('user_progress')
    .select('chapter_id, stage_id, completed, completed_at')
    .eq('user_id', userId)
    .order('chapter_id').order('stage_id')
  if (error) throw error
  return data || []
}

export async function isStageCompleted(userId, chapterId, stageId) {
  const { data } = await supabase
    .from('user_progress')
    .select('completed')
    .eq('user_id', userId)
    .eq('chapter_id', chapterId)
    .eq('stage_id', stageId)
    .single()
  return data?.completed ?? false
}

// validate รหัสและบันทึกผ่าน Postgres Function
export async function validateStageCode(userId, chapterId, stageId, code) {
  const { data, error } = await supabase.rpc('validate_and_complete_stage', {
    p_user_id: userId,
    p_chapter: chapterId,
    p_stage: stageId,
    p_code: code
  })
  if (error) throw error
  return data  // { success: bool, error?: string, already_completed?: bool }
}

// Alias สำหรับ backward compat
export const completeStage = validateStageCode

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

export async function getTestQuestions(testType, chapterId = null) {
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
  if (error) throw error

  // Check language setting
  const lang = 'th';

  if (lang === 'en' && data) {
    return data.map(q => {
      const key = `${testType}_${chapterId}_${q.question_order}`;
      const translation = QUESTIONS_EN[key];
      if (translation) {
        // Options in DB are stored as JSONB array of objects
        let origOptions = [];
        try {
          origOptions = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
        } catch (e) {
          origOptions = q.options || [];
        }

        const translatedOptions = origOptions.map((opt, idx) => {
          const translatedText = translation.options[idx] || (opt.text || opt.option_text);
          if (typeof opt === 'object') {
            return {
              ...opt,
              text: translatedText,
              option_text: translatedText
            };
          }
          return translatedText;
        });

        return {
          ...q,
          question_text: translation.question,
          options: translatedOptions,
          explanation: translation.explanation
        };
      }
      return q;
    });
  }

  return data || []
}

// Aliasสำหรับ backward compat
export const getQuestions = getTestQuestions


// ─── Test Results ─────────────────────────────────────────────────

export async function saveTestResult(userId, chapterId, testType, score, total, answers = []) {
  const { data, error } = await supabase
    .from('test_results')
    .insert({
      user_id: userId,
      chapter_id: chapterId,
      test_type: testType,
      score,
      total,
      answers: answers
    })
    .select()
    .single()
  if (error) throw error
  return data
}

// Alias สำหรับ backward compat
export const submitTestResult = saveTestResult

export async function getTestResults(userId) {
  const { data, error } = await supabase
    .from('test_results')
    .select('chapter_id, test_type, score, total, percentage, taken_at')
    .eq('user_id', userId)
    .order('taken_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function getProgressChartData(userId) {
  const results = await getTestResults(userId)
  const byChapter = {}
  results.forEach(row => {
    const key = row.chapter_id ?? 0
    if (!byChapter[key]) byChapter[key] = {}
    byChapter[key][row.test_type] = row.percentage
  })
  return byChapter
}

// ─── Self Assessment ──────────────────────────────────────────────

export async function saveSelfAssessment(userId, testType, score, resultLevel, answers) {
  const { data, error } = await supabase
    .from('self_assessment')
    .insert({ user_id: userId, test_type: String(testType).toUpperCase(), score, result_level: resultLevel, answers })
    .select().single()
  if (error) throw error
  return data
}

export async function getAssessmentHistory(userId, testType = null) {
  let query = supabase
    .from('self_assessment')
    .select('test_type, score, result_level, taken_at')
    .eq('user_id', userId)
    .order('taken_at', { ascending: false })
    .limit(20)

  if (testType) query = query.eq('test_type', String(testType).toUpperCase())
  const { data, error } = await query
  if (error) throw error
  return data || []
}

// ─── Expose to window ─────────────────────────────────────────────
window.data = {
  getUserProgress,
  isStageCompleted,
  validateStageCode,
  completeStage,        // alias
  getTestQuestions,
  getQuestions,         // alias
  saveTestResult,
  submitTestResult,     // alias
  getTestResults,
  getProgressChartData,
  saveSelfAssessment,
  getAssessmentHistory
}
