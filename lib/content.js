import { STAGE_STORIES, getStageStory } from './stage-stories.js';
export { STAGE_STORIES, getStageStory };

export const CHAPTERS = [
  {
    id: 1,
    title: 'สาเหตุของโรคซึมเศร้า',
    description: 'เรียนรู้ปัจจัยทางชีวภาพและจิตสังคมที่ก่อให้เกิดโรคซึมเศร้า',
    icon: 'dna',
    color: '#4A7BA6',
    colorLight: '#EBF5FF',
    totalStages: 9,
    subchapters: [
      {
        id: '1.1',
        title: 'ปัจจัยทางชีวภาพ',
        stages: [
          {
            id: 1,
            title: 'ปัจจัยทางพันธุกรรม',
            code: 'GEN001',
            emoji: 'dna',
            content: `ปัจจัยทางพันธุกรรม (Genetic Factors)\n\nพบว่ายิ่งมีสมาชิกในครอบครัวที่มีความใกล้ชิดทางสายเลือด (โดยเฉพาะญาติลำดับแรก เช่น พ่อ แม่ พี่ น้อง) ป่วยด้วยโรคซึมเศร้ามากเท่าใด ก็ยิ่งเพิ่มโอกาสที่บุคคลนั้นจะป่วยด้วยโรคซึมเศร้ามากขึ้นเท่านั้น \n\nอย่างไรก็ตาม พันธุกรรมไม่ใช่ตัวกำหนดเดียว สิ่งแวดล้อมและประสบการณ์ชีวิตก็มีบทบาทสำคัญเช่นกันในการกระตุ้นหรือป้องกันการเกิดโรค`,
            knowledgeSummary: {
              title: 'สรุป: ปัจจัยทางพันธุกรรม (Genetic Factors)',
              points: [
                'ยิ่งญาติใกล้ชิดลำดับแรกป่วยด้วยโรคซึมเศร้ามาก ยิ่งเพิ่มโอกาสเสี่ยงมากขึ้น',
                'หากพ่อหรือแม่ป่วย ความเสี่ยงของลูกเพิ่มขึ้น 2-3 เท่าเมื่อเทียบกับคนทั่วไป',
                'หากแฝดเหมือนคนหนึ่งป่วย อีกคนมีโอกาส 40-70%',
                'พันธุกรรมเป็นเพียงปัจจัยเสี่ยง (Risk Factor) ไม่ใช่ตัวกำหนด 100%'
              ],
              advice: 'วิธีรับมือ: หากครอบครัวมีประวัติโรคนี้ ควรสังเกตอาการตนเองตั้งแต่เนิ่น ๆ ดูแลสุขภาพจิตอย่างสม่ำเสมอ และปรึกษาแพทย์เพื่อประเมินความเสี่ยงทางพันธุกรรมและขอคำแนะนำในการดูแลตนเองอย่างถูกวิธี'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 2,
            title: 'โครงสร้างและการทำงานของสมอง',
            code: 'BRN002',
            emoji: 'brain',
            content: `ผู้ป่วยโรคซึมเศร้าจะมี hyper intensities ในบริเวณ subcortical regions จากภาพถ่ายแสดงการทำงานของสมอง (structural brain imaging) พบว่ามีการลดลงของเลือดที่ไปเลี้ยงสมอง และมีการลดลงของกลูโคสเมทาโบลิซึมในบริเวณเปลือกสมองด้านหน้า (prefrontal cortex) ซึ่งเกี่ยวข้องกับการควบคุมอารมณ์และการตัดสินใจ`,
            knowledgeSummary: {
              title: 'สมองกับโรคซึมเศร้า',
              points: [
                'Prefrontal cortex ทำงานลดลงในผู้ป่วยซึมเศร้า',
                'Amygdala (ส่วนควบคุมอารมณ์กลัว) ทำงานมากเกินไป',
                'เลือดและออกซิเจนไปเลี้ยงสมองส่วนต่างๆ ลดลง',
                'โรคซึมเศร้าเป็นโรคทางการแพทย์ ไม่ใช่ความอ่อนแอ'
              ],
              advice: 'ความเปลี่ยนแปลงในสมองสามารถฟื้นฟูได้ด้วยการรักษาที่เหมาะสม ทั้งยาและจิตบำบัด'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 3,
            title: 'ระบบสารสื่อประสาทในสมอง',
            code: 'SER003',
            emoji: 'zap',
            content: `เกิดจากความผิดปกติของสารเคมีในสมอง ได้แก่ เซโรโทนิน (Serotonin) และนอร์เอพิเนฟริน (Norepinephrine) เมื่อสารเคมีดังกล่าวมีปริมาณน้อยลงจากเดิม ทำให้ผู้ป่วยมีอาการป่วยทั้งทางด้านร่างกาย จิตใจ และทางความคิด ยาต้านซึมเศร้า (Antidepressants) ทำงานโดยปรับสมดุลของสารสื่อประสาทเหล่านี้`,
            knowledgeSummary: {
              title: 'สารสื่อประสาทกับอารมณ์',
              points: [
                'Serotonin ควบคุมอารมณ์ การนอน และความอยากอาหาร',
                'Norepinephrine เกี่ยวกับพลังงานและสมาธิ',
                'Dopamine เชื่อมโยงกับแรงจูงใจและความสุข',
                'ยา SSRI ช่วยเพิ่มระดับ Serotonin ในสมอง'
              ],
              advice: 'ออกกำลังกายสม่ำเสมอช่วยเพิ่ม Serotonin และ Endorphin ตามธรรมชาติ'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 4,
            title: 'ความผิดปกติของระบบประสาทฮอร์โมน',
            code: 'HPA004',
            emoji: 'microscope',
            content: `HPA axis (Hypothalamic-Pituitary-Adrenal axis) จะทำงานเพิ่มมากขึ้นในภาวะที่มีความเครียดเรื้อรัง และในภาวะซึมเศร้า ส่งผลให้เกิดความผิดปกติของฮอร์โมนต่างๆ ได้แก่ adrenal axis, thyroid hormone และ growth hormones ระดับ cortisol ที่สูงเกินไปส่งผลเสียต่อสุขภาพและอารมณ์`,
            knowledgeSummary: {
              title: 'HPA Axis และความเครียด',
              points: [
                'HPA axis เป็นระบบตอบสนองต่อความเครียดของร่างกาย',
                'Cortisol สูงเรื้อรังทำลายเซลล์สมองในส่วน Hippocampus',
                'ฮอร์โมนไทรอยด์ผิดปกติส่งผลต่ออารมณ์โดยตรง',
                'การผ่อนคลายและการนอนหลับช่วยลด cortisol'
              ],
              advice: 'ฝึกเทคนิคการผ่อนคลาย เช่น การหายใจลึก การทำสมาธิ เพื่อลดการทำงานของ HPA axis'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 5,
            title: 'ความผิดปกติทางชีวภาพอื่น ๆ',
            code: 'SLP005',
            emoji: 'moon',
            content: `ความผิดปกติของประสาทสรีรวิทยาของการนอน (abnormalities in sleep neurophysiology) คือเกิดความผิดปกติของวงจรการนอนและการตื่น (abnormal regulation of sleep-wake cycle) ผู้ป่วยซึมเศร้ามักมีปัญหานอนไม่หลับ ตื่นกลางดึก หรือนอนมากเกินไป ซึ่งยิ่งทำให้อาการแย่ลง`,
            knowledgeSummary: {
              title: 'การนอนหลับและโรคซึมเศร้า',
              points: [
                'ผู้ป่วย 90% มีปัญหาการนอน ทั้งนอนไม่หลับหรือนอนมากเกิน',
                'REM sleep ผิดปกติในผู้ป่วยซึมเศร้า',
                'การนอนหลับไม่เพียงพอทำให้อาการซึมเศร้าแย่ลง',
                'การรักษาการนอนช่วยบรรเทาอาการซึมเศร้าได้'
              ],
              advice: 'จัดตารางนอน-ตื่นให้สม่ำเสมอ หลีกเลี่ยงหน้าจอก่อนนอน และสร้างสภาพแวดล้อมที่เหมาะสมสำหรับการนอน'
            },
            gameUrl: 'about:blank'
          }
        ]
      },
      {
        id: '1.2',
        title: 'ปัจจัยทางจิตสังคม',
        stages: [
          {
            id: 6,
            title: 'ปัจจัยพลวัตทางจิต',
            code: 'PSY006',
            emoji: 'message-square',
            content: `ความขัดแย้งที่เกิดขึ้นภายในจิตใจ ที่เกิดจากประสบการณ์ในอดีตหรือความยากลำบากในวัยเด็ก การสูญเสียบุคคลอันเป็นที่รัก ไม่สามารถบรรลุความคาดหวังที่มีต่อตนเอง สูญเสียความเป็นตัวตน ความเชื่อมั่นหรือความภาคภูมิใจในตนเอง ล้วนเป็นปัจจัยที่นำไปสู่โรคซึมเศร้า`,
            knowledgeSummary: {
              title: 'บาดแผลทางใจและโรคซึมเศร้า',
              points: [
                'ประสบการณ์เลวร้ายในวัยเด็กเพิ่มความเสี่ยงโรคซึมเศร้า',
                'การสูญเสียที่ไม่ได้รับการจัดการอาจนำสู่ภาวะซึมเศร้า',
                'ความภูมิใจในตนเองต่ำเป็นทั้งสาเหตุและผลของซึมเศร้า',
                'การทำจิตบำบัดช่วยจัดการกับบาดแผลทางใจได้'
              ],
              advice: 'การพูดคุยกับนักจิตวิทยาหรือนักบำบัดช่วยให้เข้าใจและจัดการกับประสบการณ์เลวร้ายในอดีตได้'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 7,
            title: 'ปัจจัยทางความคิด',
            code: 'COG007',
            emoji: 'refresh-cw',
            content: `บุคคลที่เป็นโรคซึมเศร้าจะมีมุมมองทางลบต่อตนเอง ประสบการณ์ และสิ่งภายนอก รวมถึงอนาคต (Cognitive Triad) ความคิดเชิงลบเหล่านี้มักเป็นแบบ Automatic Negative Thoughts — ความคิดที่เกิดขึ้นเองโดยอัตโนมัติ ผิดเพี้ยนจากความเป็นจริง และยากต่อการควบคุม`,
            knowledgeSummary: {
              title: 'Cognitive Distortions',
              points: [
                'Cognitive Triad: มองตัวเอง โลก และอนาคตในแง่ลบ',
                'All-or-nothing thinking: มองสิ่งต่างๆ เป็นขาวหรือดำ',
                'Catastrophizing: คาดการณ์สถานการณ์เลวร้ายที่สุดเสมอ',
                'CBT ช่วยเปลี่ยนรูปแบบความคิดเชิงลบได้ผลดี'
              ],
              advice: 'ลองตั้งคำถามกับความคิดเชิงลบ: "มีหลักฐานอะไรที่สนับสนุนความคิดนี้?" การตั้งคำถามช่วยลดอำนาจของความคิดลบ'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 8,
            title: 'ปัจจัยทางพฤติกรรม',
            code: 'BHV008',
            emoji: 'repeat',
            content: `ผู้ที่ประสบกับความล้มเหลวและความผิดหวังซ้ำๆ จะก่อให้เกิดความรู้สึกท้อแท้ สิ้นหวัง และหมดอาลัยตายอยาก จนนำไปสู่อาการของโรคซึมเศร้า อาการจะเป็นมากขึ้นถ้าผู้ป่วยมีการย้ำคิดถึงเรื่องเดิมๆ (rumination) เป็นเวลานาน และหลีกเลี่ยงกิจกรรมที่เคยให้ความสุข`,
            knowledgeSummary: {
              title: 'วงจรพฤติกรรมและซึมเศร้า',
              points: [
                'Learned helplessness: ความเชื่อว่าไม่มีอะไรเปลี่ยนได้',
                'Rumination (การย้ำคิด) ทำให้อาการรุนแรงขึ้น',
                'Behavioral activation: การกลับมาทำกิจกรรมที่ชอบช่วยได้',
                'การตั้งเป้าหมายเล็กๆ ช่วยสร้างความสำเร็จและความมั่นใจ'
              ],
              advice: 'พยายามทำกิจกรรมที่เคยชอบแม้จะยังไม่รู้สึกอยากทำ — การกระทำนำหน้าความรู้สึก (Action before motivation)'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 9,
            title: 'ปัจจัยทางสัมพันธภาพและสังคม',
            code: 'SOC009',
            emoji: 'users',
            content: `เกิดเหตุการณ์ความเครียดต่างๆ ในชีวิต เช่น การเสียชีวิตของคู่สมรส การเปลี่ยนแปลงต่างๆ ที่เกิดขึ้นในชีวิต รวมถึงปัญหาสัมพันธภาพและปัญหาสังคม ความโดดเดี่ยว การขาดระบบสนับสนุน และปัญหาเศรษฐกิจ ล้วนเป็นปัจจัยกระตุ้นที่สำคัญ`,
            knowledgeSummary: {
              title: 'สังคมและสุขภาพจิต',
              points: [
                'เหตุการณ์ชีวิตที่เครียดกระตุ้นให้เกิดโรคซึมเศร้า',
                'ความโดดเดี่ยวเป็นปัจจัยเสี่ยงสำคัญ',
                'ระบบสนับสนุนที่ดีช่วยป้องกันและฟื้นฟูได้',
                'Interpersonal Therapy (IPT) มุ่งแก้ปัญหาสัมพันธภาพ'
              ],
              advice: 'สร้างและรักษาสัมพันธภาพที่ดีกับคนรอบข้าง พูดคุยระบาย และขอความช่วยเหลือเมื่อต้องการ'
            },
            gameUrl: 'about:blank'
          }
        ]
      }
    ]
  },
  {
    id: 2,
    title: 'ทักษะทางสังคม',
    description: 'พัฒนาทักษะสังคมเพื่อป้องกันและรับมือกับโรคซึมเศร้า',
    icon: 'handshake',
    color: '#5B9BB5',
    colorLight: '#E8FBF5',
    totalStages: 3,
    subchapters: [
      {
        id: '2.1',
        title: 'องค์ประกอบของทักษะสังคม',
        stages: [
          {
            id: 1,
            title: 'ความสามารถทางการแสดงออก',
            code: 'EXP101',
            emoji: 'message-circle',
            content: `การเริ่มต้นสนทนา การฟัง การจบการสนทนา การขอความช่วยเหลือ การปฏิบัติตามคำสั่ง การชมเชย การขอบคุณ การขอโทษ ทักษะในการกล้าแสดงออก การยืนหยัดในสิทธิของตน การแสดงความไม่พอใจอย่างเหมาะสม การเจรจา และการควบคุมตนเอง ล้วนเป็นทักษะที่สามารถเรียนรู้และพัฒนาได้`,
            knowledgeSummary: {
              title: 'ทักษะการแสดงออก',
              points: [
                'การสื่อสารที่ชัดเจนลดความเข้าใจผิดและความขัดแย้ง',
                'การกล้าแสดงออก (Assertiveness) ไม่ใช่การก้าวร้าว',
                'การฟังอย่างตั้งใจช่วยสร้างความสัมพันธ์ที่แน่นแฟ้น',
                'ฝึกได้ทุกวันในการพูดคุยกับคนรอบข้าง'
              ],
              advice: 'ฝึกพูดในสิ่งที่รู้สึก เช่น "ฉันรู้สึก...เมื่อ..." แทนการตำหนิผู้อื่น เพื่อสื่อสารได้อย่างมีประสิทธิภาพ'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 2,
            title: 'ทักษะด้านการรับรู้',
            code: 'PER102',
            emoji: 'lightbulb',
            content: `การแสดงความรู้สึก การเข้าใจความรู้สึกผู้อื่น (Empathy) การเตรียมพร้อมที่จะเผชิญกับการสนทนาที่เคร่งเครียด การตอบสนองต่อความล้มเหลวอย่างสร้างสรรค์ ทักษะเพื่อการจัดการกับความรู้สึก (Feelings Managing Skills) เหล่านี้ช่วยให้รับมือกับสถานการณ์ยากลำบากได้ดีขึ้น`,
            knowledgeSummary: {
              title: 'การรับรู้อารมณ์และความรู้สึก',
              points: [
                'การรู้จักอารมณ์ตนเองช่วยจัดการได้ดีขึ้น',
                'Empathy คือการเข้าใจ ไม่ใช่การเห็นด้วยเสมอไป',
                'ความล้มเหลวเป็นโอกาสเรียนรู้ ไม่ใช่ความพ่ายแพ้',
                'เทคนิค STOP: Stop, Take a breath, Observe, Proceed'
              ],
              advice: 'บันทึกอารมณ์ประจำวันเพื่อสังเกตรูปแบบความรู้สึก และเรียนรู้ว่าสิ่งใดกระตุ้นอารมณ์ของเรา'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 3,
            title: 'ความสามารถทางความรู้ความเข้าใจ',
            code: 'CON103',
            emoji: 'puzzle',
            content: `การลำดับความสำคัญก่อนหลัง การตัดสินใจ การกำหนดเป้าหมาย การมีสมาธิในการทำงาน ทักษะการแก้ปัญหา (Problem Solving Skills) การจัดการกับความกดดันภายในกลุ่ม ทักษะเหล่านี้ช่วยให้รับมือกับความท้าทายในชีวิตได้อย่างมีประสิทธิภาพ`,
            knowledgeSummary: {
              title: 'ทักษะการคิดและการตัดสินใจ',
              points: [
                'แบ่งปัญหาใหญ่เป็นขั้นตอนย่อยๆ ที่จัดการได้',
                'เทคนิค SMART Goals: Specific, Measurable, Achievable, Relevant, Time-bound',
                'การมีสมาธิช่วยลดความวิตกกังวลและความเครียด',
                'ฝึก Mindfulness เพื่อพัฒนาสมาธิและการตัดสินใจ'
              ],
              advice: 'เมื่อเผชิญปัญหา ให้เขียนออกมา วิเคราะห์ทางเลือก และเลือกทางที่ดีที่สุด — อย่าตัดสินใจเมื่ออารมณ์ขึ้นสูง'
            },
            gameUrl: 'about:blank'
          }
        ]
      }
    ]
  },
  {
    id: 3,
    title: 'การแสดงอาการ',
    description: 'ทำความรู้จักกับอาการต่างๆ ของโรคซึมเศร้าในทุกมิติ',
    icon: 'stethoscope',
    color: '#335A7E',
    colorLight: '#F0EEFF',
    totalStages: 5,
    subchapters: [
      {
        id: '3.1',
        title: 'กลุ่มอาการของโรคซึมเศร้า',
        stages: [
          {
            id: 1,
            title: 'กลุ่มอาการทางอารมณ์',
            code: 'MOD201',
            emoji: 'frown',
            content: `Mood symptoms — อารมณ์หดหู่ ผิดหวัง เศร้า มีความสนใจหรือความเพลิดเพลินในกิจกรรมต่างๆ ลดลงอย่างชัดเจน (markedly diminished interest or pleasure) และยังพบว่ามีอารมณ์อื่นๆ เกิดขึ้นร่วมด้วย เช่น ความรู้สึกกังวล อารมณ์หงุดหงิด อารมณ์โกรธ และความรู้สึกสิ้นหวัง`,
            knowledgeSummary: {
              title: 'อาการทางอารมณ์',
              points: [
                'อารมณ์หดหู่ต้องเกิดต่อเนื่องนานกว่า 2 สัปดาห์',
                'การสูญเสียความสนใจเรียกว่า Anhedonia',
                'อาจมีความโกรธและหงุดหงิดร่วมกับความเศร้า',
                'อาการในเด็กและวัยรุ่นอาจแสดงออกเป็นความหงุดหงิดมากกว่าความเศร้า'
              ],
              advice: 'หากรู้สึกหดหู่ต่อเนื่องนาน ลองพูดคุยกับคนที่ไว้วางใจ หรือปรึกษาผู้เชี่ยวชาญด้านสุขภาพจิต'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 2,
            title: 'กลุ่มอาการทางความคิด',
            code: 'THK202',
            emoji: 'wind',
            content: `Cognitive symptoms — มีการแสดงออกทางทัศนคติที่มักจะบิดเบือนต่อตนเอง ต่อประสบการณ์ของตนเอง และต่ออนาคต ประเมินตนเองต่ำ ไม่มีสมาธิ ไม่สามารถคิดตัดสินใจได้ มีความคิดเรื่องความตายหรือทำร้ายตนเอง ความจำเสื่อมลง และคิดช้าลง`,
            knowledgeSummary: {
              title: 'อาการทางความคิด',
              points: [
                'ความคิดลบเป็นอัตโนมัติ ไม่ใช่ความจริงเสมอไป',
                'การตัดสินใจยากขึ้นในภาวะซึมเศร้า',
                'ความจำและสมาธิลดลงเป็นอาการทั่วไป',
                'ความคิดทำร้ายตนเองต้องรับการดูแลทันที'
              ],
              advice: 'เมื่อมีความคิดทำร้ายตนเอง โทรสายด่วนสุขภาพจิต 1323 หรือไปพบแพทย์ทันที'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 3,
            title: 'กลุ่มอาการทางแรงจูงใจ',
            code: 'MTR203',
            emoji: 'battery-low',
            content: `Motivational symptoms — ความเฉื่อยชาและการสูญเสียแรงจูงใจ ไม่อยากทำสิ่งใดแม้กระทั่งกิจกรรมที่เคยชอบ ความรู้สึกอยากอยู่เฉยๆ ไม่มีพลังงาน รู้สึกว่าทุกอย่างต้องใช้ความพยายามมากผิดปกติ ภาวะนี้เรียกว่า Avolition`,
            knowledgeSummary: {
              title: 'แรงจูงใจและโรคซึมเศร้า',
              points: [
                'Avolition คือการสูญเสียแรงจูงใจในทุกด้านของชีวิต',
                'ไม่ใช่ความขี้เกียจ แต่เป็นอาการของโรค',
                'Behavioral Activation ช่วยกระตุ้นแรงจูงใจกลับมา',
                'เริ่มจากกิจกรรมเล็กน้อยก่อน แม้จะไม่อยากทำ'
              ],
              advice: 'ตั้ง "เป้าหมาย 5 นาที" เช่น ลุกขึ้นเดิน 5 นาที การกระทำเล็กๆ ช่วยกระตุ้นแรงจูงใจได้'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 4,
            title: 'กลุ่มอาการทางร่างกาย',
            code: 'SOM204',
            emoji: 'bandage',
            content: `Somatic symptoms — นอนไม่หลับหรือนอนมากเกินไป เบื่ออาหารหรือกินมากขึ้น น้ำหนักลดหรือเพิ่มผิดปกติ อ่อนเพลียเหนื่อยล้าตลอดเวลา ปวดศีรษะ ปวดตามร่างกาย ปัญหาระบบย่อยอาหาร เคลื่อนไหวช้าลง (Psychomotor retardation) หรือกระสับกระส่าย`,
            knowledgeSummary: {
              title: 'อาการทางร่างกาย',
              points: [
                'โรคซึมเศร้ามีอาการทางร่างกายที่ชัดเจน ไม่ใช่แค่ "เรื่องของใจ"',
                'ความเจ็บปวดทางร่างกายอาจเป็นสัญญาณซึมเศร้า',
                'การออกกำลังกายช่วยบรรเทาอาการทางร่างกายได้',
                'การรับประทานอาหารที่ดีมีส่วนช่วยในการฟื้นฟู'
              ],
              advice: 'ดูแลร่างกายควบคู่กับจิตใจ: นอนหลับให้เพียงพอ ออกกำลังกาย และรับประทานอาหารที่มีประโยชน์'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 5,
            title: 'กลุ่มอาการทางสัมพันธภาพ',
            code: 'REL205',
            emoji: 'wall',
            content: `Relationship symptoms — การถอนตัวออกจากสังคม ไม่อยากพบปะผู้คน แม้กระทั่งคนที่รัก ความสัมพันธ์กับคนรอบข้างเสื่อมลง ความสนใจทางเพศลดลง รู้สึกว่าตนเองเป็นภาระ และหลีกเลี่ยงการมีส่วนร่วมในกิจกรรมทางสังคม`,
            knowledgeSummary: {
              title: 'สัมพันธภาพในภาวะซึมเศร้า',
              points: [
                'การถอนตัวจากสังคมเป็นอาการ ไม่ใช่ทางแก้ปัญหา',
                'ยิ่งโดดเดี่ยว ยิ่งทำให้อาการแย่ลง',
                'การสื่อสารกับคนที่รักมีส่วนสำคัญในการฟื้นฟู',
                'Interpersonal Therapy ช่วยฟื้นฟูความสัมพันธ์ได้'
              ],
              advice: 'แม้จะไม่อยากพบใคร ลองส่งข้อความสั้นๆ หรือโทรหาคนที่ไว้ใจ — การเชื่อมต่อกับผู้อื่นช่วยฟื้นฟูได้'
            },
            gameUrl: 'about:blank'
          }
        ]
      }
    ]
  },
  {
    id: 4,
    title: 'การรับมือและการรักษา',
    description: 'เรียนรู้วิธีดูแล รับมือ และสนับสนุนผู้ป่วยโรคซึมเศร้า',
    icon: 'heart',
    color: '#E8A838',
    colorLight: '#FFFBF0',
    totalStages: 8,
    subchapters: [
      {
        id: '4.1',
        title: 'การเข้าใจและรับมือ',
        stages: [
          {
            id: 1,
            title: 'ภาวะ Anhedonia',
            code: 'ANH301',
            emoji: 'drama',
            content: `Anhedonia คือการสูญเสียความสามารถในการรู้สึกมีความสุขหรือเพลิดเพลินในสิ่งที่เคยชอบ เป็นอาการสำคัญที่สุดอย่างหนึ่งของโรคซึมเศร้า ผู้ป่วยมักรู้สึกว่าทุกอย่างจืดชืด ไม่มีความหมาย แม้ในโอกาสที่ควรจะมีความสุข เช่น วันเกิด หรือการพบปะเพื่อนฝูง`,
            knowledgeSummary: {
              title: 'ทำความเข้าใจ Anhedonia',
              points: [
                'Anhedonia ไม่ใช่ความเย็นชา แต่เป็นอาการของโรค',
                'ผู้ป่วยไม่ได้เลือกที่จะรู้สึกแบบนี้',
                'Behavioral Activation ช่วยฟื้นฟูความสุขได้ทีละน้อย',
                'ความอดทนจากคนรอบข้างมีความสำคัญมาก'
              ],
              advice: 'หากเพื่อนมีอาการ Anhedonia อย่าบังคับให้รู้สึกสนุก แต่เชิญชวนทำกิจกรรมเบาๆ ด้วยความเข้าใจ'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 2,
            title: 'ความรู้สึกถูกปฏิเสธ',
            code: 'REJ302',
            emoji: 'heart-crack',
            content: `ผู้ป่วยโรคซึมเศร้ามักมีความไวต่อการถูกปฏิเสธ (Rejection Sensitivity) สูงผิดปกติ แม้เพียงคำพูดหรือการกระทำเล็กน้อยก็อาจทำให้รู้สึกถูกปฏิเสธอย่างรุนแรง ความรู้สึกนี้ทำให้หลีกเลี่ยงการสร้างความสัมพันธ์และยิ่งโดดเดี่ยวมากขึ้น`,
            knowledgeSummary: {
              title: 'Rejection Sensitivity',
              points: [
                'ความไวต่อการถูกปฏิเสธเป็นอาการที่พบบ่อยในซึมเศร้า',
                'การตีความสถานการณ์อย่างเป็นกลางช่วยได้',
                'การสื่อสารที่ชัดเจนลดความเข้าใจผิดได้',
                'CBT ช่วยปรับการตีความสัญญาณทางสังคมได้'
              ],
              advice: 'เมื่อรู้สึกถูกปฏิเสธ หยุดก่อนแล้วถามตัวเองว่า "มีการตีความอื่นที่เป็นไปได้ไหม?" เพื่อลดการตอบสนองที่รุนแรง'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 3,
            title: 'ความรู้สึกไม่คู่ควร',
            code: 'UNF303',
            emoji: 'frown',
            content: `ความรู้สึกไม่มีคุณค่า (Worthlessness) และความรู้สึกผิดที่มากเกินจริงเป็นอาการสำคัญของโรคซึมเศร้า ผู้ป่วยมักตำหนิตนเองในทุกสิ่ง รู้สึกว่าตนเองเป็นภาระ และไม่สมควรได้รับความรัก การดูแล หรือความช่วยเหลือจากผู้อื่น`,
            knowledgeSummary: {
              title: 'ความรู้สึกไม่มีคุณค่า',
              points: [
                'ความรู้สึกไม่คู่ควรเป็นอาการ ไม่ใช่ความจริง',
                'Self-compassion ช่วยลดการตำหนิตนเองได้',
                'ทุกคนมีคุณค่า แม้ในขณะที่กำลังป่วย',
                'การยืนยันคุณค่าจากคนรอบข้างมีผลมาก'
              ],
              advice: 'ฝึก Self-compassion: ปฏิบัติต่อตนเองเหมือนที่จะปฏิบัติต่อเพื่อนที่กำลังเจ็บปวด ด้วยความเมตตาและความเข้าใจ'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 4,
            title: 'การจัดการอารมณ์',
            code: 'EMO304',
            emoji: 'waves',
            content: `การจัดการอารมณ์ (Emotion Regulation) เป็นทักษะสำคัญสำหรับผู้ป่วยซึมเศร้า รวมถึงการระบุอารมณ์ การยอมรับอารมณ์โดยไม่ตัดสิน การหาวิธีแสดงออกที่เหมาะสม และการลดความรุนแรงของอารมณ์ที่ท่วมท้น เทคนิคต่างๆ เช่น Mindfulness, การหายใจ และ Grounding ช่วยได้`,
            knowledgeSummary: {
              title: 'ทักษะการจัดการอารมณ์',
              points: [
                '4-7-8 Breathing: หายใจเข้า 4 จังหวะ กลั้น 7 หายใจออก 8',
                'Grounding 5-4-3-2-1: หา 5 สิ่งที่เห็น, 4 ที่สัมผัส, 3 ที่ได้ยิน ฯลฯ',
                'การเขียนบันทึกช่วยระบายและทำความเข้าใจอารมณ์',
                'Mindfulness คือการอยู่กับปัจจุบันโดยไม่ตัดสิน'
              ],
              advice: 'เมื่ออารมณ์ท่วมท้น ลองหายใจลึกๆ 3 ครั้ง แล้วระบุว่ารู้สึกอะไร — การตั้งชื่ออารมณ์ช่วยลดความรุนแรงได้'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 5,
            title: 'วิธีรับมือกับโรคซึมเศร้า',
            code: 'COP305',
            emoji: 'shield',
            content: `Coping strategies ที่มีประสิทธิภาพสำหรับโรคซึมเศร้า ได้แก่ การขอความช่วยเหลือจากผู้เชี่ยวชาญ การรับประทานยาตามแพทย์สั่งอย่างสม่ำเสมอ การทำจิตบำบัด การออกกำลังกาย การดูแลการนอน การฝึก Mindfulness และการสร้างระบบสนับสนุนจากคนรอบข้าง`,
            knowledgeSummary: {
              title: 'Coping Strategies',
              points: [
                'ขอความช่วยเหลือจากจิตแพทย์หรือนักจิตวิทยา',
                'ออกกำลังกาย 30 นาที 3-5 ครั้งต่อสัปดาห์',
                'ฝึก Mindfulness Meditation วันละ 10 นาที',
                'สร้างกิจวัตรประจำวันที่สม่ำเสมอ'
              ],
              advice: 'โทร 1323 สายด่วนสุขภาพจิต 24 ชั่วโมง หากต้องการคำปรึกษาหรืออยู่ในภาวะวิกฤต'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 6,
            title: 'ความเห็นอกเห็นใจ',
            code: 'EMP306',
            emoji: 'heart',
            content: `Empathy คือความสามารถในการเข้าใจและร่วมรู้สึกกับผู้อื่น เป็นทักษะสำคัญสำหรับทั้งผู้ป่วยและผู้ดูแล การแสดงความเห็นอกเห็นใจที่แท้จริงไม่ใช่การพยายามแก้ปัญหาทันที แต่คือการรับฟัง การยืนยันความรู้สึก และการอยู่เคียงข้างในยามยาก`,
            knowledgeSummary: {
              title: 'การแสดงความเห็นอกเห็นใจ',
              points: [
                'รับฟังอย่างตั้งใจโดยไม่ขัดจังหวะหรือตัดสิน',
                'ยืนยันความรู้สึก: "ฉันเข้าใจที่เธอรู้สึกแบบนี้"',
                'ไม่บอกให้ "สู้ๆ" หรือ "คิดบวก" โดยไม่เข้าใจ',
                'ถามว่า "ต้องการอะไรตอนนี้?" แทนที่จะสั่งหรือบอก'
              ],
              advice: 'การอยู่เคียงข้างในความเงียบก็มีคุณค่า บางครั้งการมีคนนั่งด้วยโดยไม่ต้องพูดอะไรก็เพียงพอแล้ว'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 7,
            title: 'การรับรู้ตนเอง',
            code: 'SNS307',
            emoji: 'search',
            content: `Self-awareness คือการรู้จักตนเองในทุกมิติ ทั้งอารมณ์ ความคิด พฤติกรรม จุดแข็ง จุดอ่อน และสิ่งที่กระตุ้นอาการ การมีความรู้จักตนเองที่ดีช่วยให้ผู้ป่วยรับรู้สัญญาณเตือน จัดการกับ trigger และขอความช่วยเหลือได้ทันเวลาก่อนที่อาการจะรุนแรง`,
            knowledgeSummary: {
              title: 'Self-awareness และการฟื้นฟู',
              points: [
                'รู้จัก trigger ของตนเอง สิ่งใดทำให้อาการแย่ลง',
                'บันทึก Mood Tracker เพื่อสังเกตรูปแบบอารมณ์',
                'รู้จักสัญญาณเตือนล่วงหน้าก่อนอาการรุนแรง',
                'การรู้จักตนเองช่วยในการสื่อสารกับแพทย์ได้ดีขึ้น'
              ],
              advice: 'ลอง Mood Journal: บันทึกอารมณ์ระดับ 1-10 ทุกวัน พร้อมสิ่งที่เกิดขึ้น เพื่อค้นหารูปแบบและ trigger ของตนเอง'
            },
            gameUrl: 'about:blank'
          },
          {
            id: 8,
            title: 'การสร้างเครือข่ายสนับสนุน',
            code: 'NET308',
            emoji: 'network',
            content: `Support Network คือกลุ่มคนที่คอยให้การสนับสนุนทางอารมณ์ ข้อมูล และการดูแลในยามที่ต้องการ ประกอบด้วย ครอบครัว เพื่อน ผู้เชี่ยวชาญด้านสุขภาพจิต กลุ่มสนับสนุน และชุมชน เครือข่ายที่แข็งแกร่งเป็นปัจจัยสำคัญในการฟื้นฟูและป้องกันการกลับเป็นซ้ำ`,
            knowledgeSummary: {
              title: 'การสร้าง Support Network',
              points: [
                'ระบุคนในชีวิตที่ไว้วางใจและสามารถพึ่งพาได้',
                'กลุ่ม Support Group ช่วยให้รู้ว่าไม่ได้อยู่คนเดียว',
                'ผู้เชี่ยวชาญ (จิตแพทย์ นักจิตวิทยา) เป็นส่วนสำคัญ',
                'ชุมชนออนไลน์ที่ปลอดภัยเป็นแหล่งสนับสนุนเพิ่มเติม'
              ],
              advice: 'ทำ "แผนที่การสนับสนุน" ระบุชื่อคนที่จะโทรหาในสถานการณ์ต่างๆ เพื่อให้พร้อมในยามวิกฤต'
            },
            gameUrl: 'about:blank'
          }
        ]
      }
    ]
  }
]



// ─── 2Q Assessment ────────────────────────────────────────────────

export const QUESTIONS_2Q = [
  {
    id: 1,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณรู้สึกหดหู่ เศร้า หรือสิ้นหวัง บ่อยแค่ไหน?',
    options: ['ไม่เลย', 'บางวัน (1-6 วัน)', 'มากกว่าครึ่งของเวลา (7-11 วัน)', 'เกือบทุกวัน (12-14 วัน)'],
    scores: [0, 1, 2, 3]
  },
  {
    id: 2,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณรู้สึกหมดความสนใจหรือความเพลิดเพลินในสิ่งที่เคยชอบทำ บ่อยแค่ไหน?',
    options: ['ไม่เลย', 'บางวัน (1-6 วัน)', 'มากกว่าครึ่งของเวลา (7-11 วัน)', 'เกือบทุกวัน (12-14 วัน)'],
    scores: [0, 1, 2, 3]
  }
]

export function interpret2Q(score) {
  if (score <= 1) return {
    level: 'normal',
    label: 'ปกติ',
    color: '#00B894',
    description: 'ผลการประเมินไม่พบสัญญาณของโรคซึมเศร้า แต่ยังควรดูแลสุขภาพจิตอย่างต่อเนื่อง',
    recommend: 'ดูแลสุขภาพจิตเชิงป้องกัน'
  }
  return {
    level: 'positive',
    label: 'ควรทำแบบทดสอบเพิ่มเติม',
    color: '#FDCB6E',
    description: 'พบสัญญาณที่ควรประเมินเพิ่มเติม แนะนำให้ทำแบบทดสอบ 9Q เพื่อประเมินความรุนแรง',
    recommend: 'ทำแบบทดสอบ 9Q'
  }
}

// ─── 9Q Assessment (PHQ-9 adapted) ──────────────────────────────

export const QUESTIONS_9Q = [
  { id: 1, text: 'รู้สึกหดหู่ใจ เศร้า หรือสิ้นหวัง' },
  { id: 2, text: 'ไม่มีความสนใจหรือความเพลิดเพลินในการทำสิ่งต่างๆ' },
  { id: 3, text: 'นอนไม่หลับ หลับๆ ตื่นๆ หรือนอนมากเกินไป' },
  { id: 4, text: 'รู้สึกเหนื่อย หรือไม่มีแรง' },
  { id: 5, text: 'เบื่ออาหารหรือกินมากเกินไป' },
  { id: 6, text: 'รู้สึกว่าตนเองไม่ดี เป็นคนล้มเหลว หรือทำให้ตนเองหรือครอบครัวผิดหวัง' },
  { id: 7, text: 'มีปัญหาในการจดจ่อกับสิ่งต่างๆ เช่น การอ่านหนังสือ หรือดูโทรทัศน์' },
  { id: 8, text: 'เคลื่อนไหวหรือพูดช้าจนคนอื่นสังเกตเห็นได้ หรือกระสับกระส่าย ไม่อยู่นิ่ง มากกว่าปกติ' },
  { id: 9, text: 'คิดว่าตนเองน่าจะตายไปเสีย หรือทำร้ายตนเองไม่ว่าด้วยวิธีใดก็ตาม' }
]

export const OPTIONS_9Q = [
  { label: 'ไม่เลย', score: 0 },
  { label: 'บางวัน', score: 1 },
  { label: 'มากกว่าครึ่งของวัน', score: 2 },
  { label: 'เกือบทุกวัน', score: 3 }
]

export function interpret9Q(score) {
  if (score <= 6) return {
    level: 'normal', label: 'ไม่มีอาการซึมเศร้า', color: '#00B894',
    description: 'ผลการประเมินไม่พบอาการซึมเศร้า ควรดูแลสุขภาพจิตต่อเนื่อง',
    recommend: 'ดูแลสุขภาพจิตเชิงป้องกัน'
  }
  if (score <= 12) return {
    level: 'mild', label: 'มีอาการซึมเศร้าเล็กน้อย', color: '#FDCB6E',
    description: 'พบอาการซึมเศร้าในระดับเล็กน้อย แนะนำให้ปรึกษาผู้เชี่ยวชาญ',
    recommend: 'ปรึกษานักจิตวิทยาหรือนักสังคมสงเคราะห์'
  }
  if (score <= 18) return {
    level: 'moderate', label: 'มีอาการซึมเศร้าปานกลาง', color: '#F39C12',
    description: 'พบอาการซึมเศร้าในระดับปานกลาง ควรพบแพทย์หรือจิตแพทย์',
    recommend: 'พบแพทย์หรือจิตแพทย์โดยเร็ว'
  }
  return {
    level: 'severe', label: 'มีอาการซึมเศร้ารุนแรง', color: '#D63031',
    description: 'พบอาการซึมเศร้าในระดับรุนแรง ควรพบจิตแพทย์ทันที',
    recommend: 'พบจิตแพทย์ทันที หรือโทร 1323'
  }
}

// ─── 8Q Assessment (Suicidal Risk) ──────────────────────────────

export const QUESTIONS_8Q = [
  { id: 1, text: 'ท่านรู้สึกไม่อยากมีชีวิตอยู่ หรือรู้สึกว่าถ้าตายไปจะดีกว่า' },
  { id: 2, text: 'ท่านคิดอยากทำร้ายตัวเอง' },
  { id: 3, text: 'ท่านคิดอยากฆ่าตัวตาย' },
  { id: 4, text: 'ท่านมีแผนที่จะฆ่าตัวตาย' },
  { id: 5, text: 'ท่านเคยพยายามฆ่าตัวตายมาก่อน' },
  { id: 6, text: 'ท่านรู้สึกสิ้นหวัง ไม่มีอะไรดีขึ้นในชีวิต' },
  { id: 7, text: 'ท่านรู้สึกว่าตนเองเป็นภาระของผู้อื่น' },
  { id: 8, text: 'ท่านรู้สึกโดดเดี่ยว ไม่มีใครเข้าใจ' }
]

export const OPTIONS_8Q = [
  { label: 'ไม่เลย', score: 0 },
  { label: 'บางครั้ง', score: 1 },
  { label: 'บ่อยครั้ง', score: 2 },
  { label: 'บ่อยมาก', score: 3 }
]

export function interpret8Q(score, answers) {
  // Q3 หรือ Q4 คำตอบ >= 1 = ความเสี่ยงทันที
  const immediateRisk = (answers[2] >= 1 || answers[3] >= 1)
  if (immediateRisk || score >= 16) return {
    level: 'at_risk', label: 'มีความเสี่ยงสูง', color: '#D63031',
    description: 'พบความเสี่ยงในการทำร้ายตนเอง กรุณาขอความช่วยเหลือทันที',
    recommend: 'โทร 1323 ทันที หรือไปห้องฉุกเฉินโรงพยาบาลใกล้บ้าน',
    emergency: true
  }
  if (score >= 8) return {
    level: 'moderate', label: 'มีความเสี่ยงปานกลาง', color: '#FDCB6E',
    description: 'พบสัญญาณที่น่ากังวล ควรพบจิตแพทย์โดยเร็ว',
    recommend: 'พบจิตแพทย์ในเร็ววัน',
    emergency: false
  }
  return {
    level: 'low', label: 'ความเสี่ยงต่ำ', color: '#00B894',
    description: 'ไม่พบสัญญาณเสี่ยงรุนแรง แต่ควรดูแลสุขภาพจิตต่อเนื่อง',
    recommend: 'ดูแลสุขภาพจิตและพูดคุยกับคนที่ไว้ใจ',
    emergency: false
  }
}

// ══════════════════════════════════════════════════════════════
//  English Content Dictionary and Dynamic i18n Wrappers
// ══════════════════════════════════════════════════════════════

const CONTENT_EN = {
  chapters: {
    1: {
      title: 'Causes of Depression',
      description: 'Learn about biological and psychosocial factors that cause depression.',
      subchapters: {
        '1.1': 'Biological Factors',
        '1.2': 'Psychosocial Factors'
      },
      stages: {
        1: {
          title: 'Genetic Factors',
          content: 'The more close biological family members, especially first-degree relatives (parents, siblings), suffer from depression, the higher the risk. However, genetics is not the sole determinant — environment and life experiences also play crucial roles.',
          summary: {
            title: 'Genetics & Depression',
            points: [
              'If a parent is affected, the child\'s risk increases 2-3 times',
              'If one identical twin is affected, the other has a 40-70% chance',
              'Genetics is a risk factor, not an absolute determinant',
              'Preventative mental health care helps reduce risks'
            ],
            advice: 'If you have a family history, take extra care of your mental health, get enough rest, and speak with a specialist if you feel abnormal.'
          }
        },
        2: {
          title: 'Brain Structure and Function',
          content: 'Patients with depression often have hyperintensities in subcortical brain regions. Structural brain imaging shows reduced blood flow and glucose metabolism in the prefrontal cortex, which is involved in emotional regulation and decision-making.',
          summary: {
            title: 'The Brain & Depression',
            points: [
              'Prefrontal cortex activity is reduced in depressed patients',
              'Amygdala (emotional control center) is overactive',
              'Blood flow and oxygen to various brain parts are reduced',
              'Depression is a medical condition, not a weakness'
            ],
            advice: 'Changes in the brain can be restored with proper treatment, including medication and psychotherapy.'
          }
        },
        3: {
          title: 'Neurotransmitter Systems in the Brain',
          content: 'It is caused by chemical imbalances in the brain, including Serotonin and Norepinephrine. When these chemicals decrease, patients experience symptoms affecting body, mind, and thoughts. Antidepressants work by balancing these neurotransmitters.',
          summary: {
            title: 'Neurotransmitters & Mood',
            points: [
              'Serotonin regulates mood, sleep, and appetite',
              'Norepinephrine affects energy and concentration',
              'Dopamine is linked to motivation and pleasure',
              'SSRI medications help increase Serotonin levels in the brain'
            ],
            advice: 'Regular exercise naturally boosts Serotonin and Endorphin levels.'
          }
        },
        4: {
          title: 'Neuroendocrine Abnormalities',
          content: 'The HPA axis (Hypothalamic-Pituitary-Adrenal axis) becomes hyperactive under chronic stress and in depressive states. This leads to abnormalities in hormones including the adrenal axis, thyroid hormone, and growth hormones. Excessive cortisol negatively affects health and mood.',
          summary: {
            title: 'HPA Axis & Stress',
            points: [
              'HPA axis is the body\'s stress response system',
              'Chronic high Cortisol damages brain cells in the Hippocampus',
              'Abnormal thyroid hormones directly impact mood',
              'Relaxation and sleep help reduce cortisol levels'
            ],
            advice: 'Practice relaxation techniques such as deep breathing and meditation to reduce HPA axis activity.'
          }
        },
        5: {
          title: 'Other Biological Abnormalities',
          content: 'Abnormalities in sleep neurophysiology involve abnormal regulation of the sleep-wake cycle. Depressed patients often face insomnia, waking up during the night, or oversleeping, which can worsen symptoms.',
          summary: {
            title: 'Sleep & Depression',
            points: [
              '90% of patients experience sleep issues, either insomnia or oversleeping',
              'REM sleep is abnormal in depressed patients',
              'Insufficient sleep makes depression symptoms worse',
              'Treating sleep issues helps relieve depressive symptoms'
            ],
            advice: 'Maintain a consistent sleep-wake schedule, avoid screens before bed, and create a suitable sleeping environment.'
          }
        },
        6: {
          title: 'Psychodynamic Factors',
          content: 'Internal psychological conflicts arising from past experiences or childhood difficulties, loss of loved ones, failure to meet self-expectations, loss of identity, self-belief, or self-esteem are all factors leading to depression.',
          summary: {
            title: 'Trauma & Depression',
            points: [
              'Adverse childhood experiences increase the risk of depression',
              'Unresolved grief or loss can lead to depression',
              'Low self-esteem is both a cause and effect of depression',
              'Psychotherapy helps resolve mental trauma'
            ],
            advice: 'Speaking with a psychologist or therapist helps you understand and manage negative past experiences.'
          }
        },
        7: {
          title: 'Cognitive Factors',
          content: 'Depressed individuals have negative views of themselves, their experiences, the world, and the future (Cognitive Triad). These negative thoughts are often Automatic Negative Thoughts — spontaneous, distorted, and difficult to control.',
          summary: {
            title: 'Cognitive Distortions',
            points: [
              'Cognitive Triad: Viewing self, world, and future negatively',
              'All-or-nothing thinking: Viewing things in black-or-white',
              'Catastrophizing: Always predicting the worst outcomes',
              'CBT is highly effective in changing negative thought patterns'
            ],
            advice: 'Try questioning negative thoughts: \'What is the evidence supporting this?\' Questioning helps weaken negative thoughts.'
          }
        },
        8: {
          title: 'Behavioral Factors',
          content: 'Experiencing repeated failures and disappointments leads to feelings of discouragement, hopelessness, and apathy, leading to depressive symptoms. Symptoms worsen if patients ruminate on past events and avoid previously enjoyable activities.',
          summary: {
            title: 'Behavioral Cycles & Depression',
            points: [
              'Learned helplessness: The belief that nothing can be changed',
              'Rumination (overthinking) worsens symptoms',
              'Behavioral activation: Engaging in pleasant activities helps',
              'Setting small goals builds success and confidence'
            ],
            advice: 'Try to engage in activities you used to enjoy even if you do not feel like it — Action before motivation.'
          }
        },
        9: {
          title: 'Interpersonal and Social Factors',
          content: 'Stressful life events, such as the death of a spouse, life changes, relationship issues, social problems, isolation, lack of support systems, and economic struggles, are key triggers.',
          summary: {
            title: 'Society & Mental Health',
            points: [
              'Stressful life events trigger depression',
              'Isolation is a major risk factor',
              'A strong support system helps prevent and restore',
              'Interpersonal Therapy (IPT) focuses on resolving relationship problems'
            ],
            advice: 'Build and maintain good relationships. Express your feelings and ask for help when needed.'
          }
        }
      }
    },
    2: {
      title: 'Social Skills',
      description: 'Develop social skills to prevent and cope with depression.',
      subchapters: {
        '2.1': 'Components of Social Skills'
      },
      stages: {
        1: {
          title: 'Expressive Ability',
          content: 'Expressive skills include starting conversations, active listening, ending conversations, asking for help, following instructions, expressing praise, thanking, apologizing, asserting rights, expressing dissatisfaction appropriately, negotiating, and self-control.',
          summary: {
            title: 'Expressive Skills',
            points: [
              'Clear communication reduces misunderstandings and conflicts',
              'Assertiveness is not aggressiveness',
              'Active listening builds stronger connections',
              'Can be practiced daily in normal conversations'
            ],
            advice: 'Practice expressing feelings, e.g., \'I feel... when...\' instead of blaming others to communicate effectively.'
          }
        },
        2: {
          title: 'Perceptive Skills',
          content: 'Perceptive skills involve expressing feelings, understanding others\' feelings (Empathy), preparing for stressful conversations, and responding constructively to failure. These emotional management skills help cope with difficult situations.',
          summary: {
            title: 'Emotional Perception',
            points: [
              'Knowing your own emotions helps in managing them',
              'Empathy is about understanding, not necessarily agreeing',
              'Failure is an opportunity to learn, not a defeat',
              'STOP technique: Stop, Take a breath, Observe, Proceed'
            ],
            advice: 'Keep a daily mood log to notice emotional patterns and learn what triggers your feelings.'
          }
        },
        3: {
          title: 'Cognitive Ability',
          content: 'Cognitive skills include prioritizing, decision-making, goal setting, maintaining focus, problem-solving, and managing peer pressure. These skills help handle life\'s challenges effectively.',
          summary: {
            title: 'Thinking & Decision Skills',
            points: [
              'Break large problems down into manageable, smaller steps',
              'SMART Goals: Specific, Measurable, Achievable, Relevant, Time-bound',
              'Focusing helps reduce anxiety and stress',
              'Practice mindfulness to improve focus and decision-making'
            ],
            advice: 'When facing a problem, write it down, analyze options, and choose the best path — avoid deciding when emotions are high.'
          }
        }
      }
    },
    3: {
      title: 'Symptoms and Signs',
      description: 'Get to know the various dimensions of depressive symptoms.',
      subchapters: {
        '3.1': 'Depression Symptom Groups'
      },
      stages: {
        1: {
          title: 'Emotional Symptoms',
          content: 'Mood symptoms include feeling depressed, disappointed, or hopeless, and a markedly diminished interest or pleasure in activities. Other emotions may co-occur, such as anxiety, irritability, anger, and despair.',
          summary: {
            title: 'Emotional Symptoms',
            points: [
              'Depressed mood must persist continuously for over 2 weeks',
              'Loss of interest is known as Anhedonia',
              'Anger and irritability can co-occur with sadness',
              'Symptoms in children/teens may show as irritability rather than sadness'
            ],
            advice: 'If you feel depressed for a long time, talk to someone you trust or consult a mental health professional.'
          }
        },
        2: {
          title: 'Cognitive Symptoms',
          content: 'Cognitive symptoms include distorted attitudes towards oneself, experiences, and the future. Symptoms manifest as low self-esteem, difficulty concentrating, inability to make decisions, thoughts of death or self-harm, memory impairment, and slowed thinking.',
          summary: {
            title: 'Cognitive Symptoms',
            points: [
              'Negative thoughts are automatic, not necessarily true',
              'Decision-making becomes harder in depression',
              'Memory and focus decline are common symptoms',
              'Self-harm thoughts require immediate care'
            ],
            advice: 'If you have thoughts of self-harm, call the mental health hotline at 1323 or see a doctor immediately.'
          }
        },
        3: {
          title: 'Motivational Symptoms',
          content: 'Motivational symptoms involve apathy and loss of motivation. Patients experience a lack of energy, a desire to do nothing, and feel that everything requires excessive effort. This condition is called Avolition.',
          summary: {
            title: 'Motivation & Depression',
            points: [
              'Avolition is the loss of motivation in all life aspects',
              'It is not laziness; it is a symptom of the disease',
              'Behavioral Activation helps restore motivation gradually',
              'Start with very small activities, even if you don\'t want to'
            ],
            advice: 'Set a \'5-minute goal\', like walking for 5 minutes. Small actions help trigger motivation.'
          }
        },
        4: {
          title: 'Somatic Symptoms',
          content: 'Somatic symptoms include insomnia or hypersomnia, decreased or increased appetite, significant weight loss or gain, constant fatigue, headaches, body pain, digestive issues, and psychomotor retardation or agitation.',
          summary: {
            title: 'Somatic Symptoms',
            points: [
              'Depression has clear physical symptoms, not just "in the mind"',
              'Physical pain can be a sign of depression',
              'Exercise helps relieve physical symptoms',
              'A good diet supports recovery'
            ],
            advice: 'Take care of both body and mind: get enough sleep, exercise, and eat nutritious food.'
          }
        },
        5: {
          title: 'Relationship Symptoms',
          content: 'Relationship symptoms involve social withdrawal, avoiding meeting people (even loved ones), deteriorating relationships, decreased libido, feeling like a burden, and avoiding social participation.',
          summary: {
            title: 'Relationships in Depression',
            points: [
              'Social withdrawal is a symptom, not a solution',
              'Isolation makes symptoms worse',
              'Communicating with loved ones is vital for recovery',
              'Interpersonal Therapy helps restore relationships'
            ],
            advice: 'Even if you don\'t want to see anyone, try sending a short message or calling a trusted friend — connection helps healing.'
          }
        }
      }
    },
    4: {
      title: 'Coping and Treatment',
      description: 'Learn how to take care, cope, and support patients with depression.',
      subchapters: {
        '4.1': 'Understanding and Coping'
      },
      stages: {
        1: {
          title: 'Anhedonia',
          content: 'Anhedonia is the loss of ability to experience pleasure in previously enjoyable activities. It is a key symptom of depression where everything feels dull and meaningless, even during happy occasions.',
          summary: {
            title: 'Understanding Anhedonia',
            points: [
              'Anhedonia is a symptom of the disease, not coldness',
              'Patients do not choose to feel this way',
              'Behavioral Activation helps restore joy step by step',
              'Patience from loved ones is extremely important'
            ],
            advice: 'If a friend has Anhedonia, do not force them to have fun; invite them to gentle activities with understanding.'
          }
        },
        2: {
          title: 'Rejection Sensitivity',
          content: 'Depressed patients often have high Rejection Sensitivity. Even small words or actions can make them feel severely rejected, causing them to avoid relationships and isolate themselves.',
          summary: {
            title: 'Rejection Sensitivity',
            points: [
              'High sensitivity to rejection is common in depression',
              'Interpreting situations objectively helps',
              'Clear communication reduces misunderstandings',
              'CBT helps adjust interpretation of social signals'
            ],
            advice: 'When feeling rejected, pause and ask yourself: \'Are there other possible interpretations?\' to reduce strong reactions.'
          }
        },
        3: {
          title: 'Worthlessness',
          content: 'Feelings of worthlessness and excessive guilt are key symptoms. Patients often blame themselves, feel like a burden, and believe they do not deserve love, care, or help from others.',
          summary: {
            title: 'Feelings of Worthlessness',
            points: [
              'Worthlessness is a symptom, not a reality',
              'Self-compassion helps reduce self-blame',
              'Everyone has value, even when ill',
              'Validation from loved ones is highly influential'
            ],
            advice: 'Practice Self-compassion: treat yourself with the same kindness and understanding you would offer to a hurting friend.'
          }
        },
        4: {
          title: 'Emotion Regulation',
          content: 'Emotion regulation is a crucial skill for depressed patients. It includes identifying and accepting emotions without judgment, expressing them appropriately, and reducing overwhelming intensity using techniques like mindfulness, breathing, and grounding.',
          summary: {
            title: 'Emotion Regulation Skills',
            points: [
              '4-7-8 Breathing: Inhale for 4s, hold for 7s, exhale for 8s',
              '5-4-3-2-1 Grounding: Identify 5 sights, 4 touches, 3 sounds, etc.',
              'Journaling helps express and understand emotions',
              'Mindfulness is being present without judgment'
            ],
            advice: 'When overwhelmed, take 3 deep breaths and name what you feel — naming emotions helps reduce their intensity.'
          }
        },
        5: {
          title: 'Coping Strategies',
          content: 'Effective coping strategies for depression include seeking professional help, taking prescribed medication consistently, undergoing psychotherapy, exercising, managing sleep, practicing mindfulness, and building a support network.',
          summary: {
            title: 'Coping Strategies',
            points: [
              'Seek help from a psychiatrist or psychologist',
              'Exercise for 30 minutes, 3-5 times a week',
              'Practice mindfulness meditation for 10 minutes a day',
              'Establish a consistent daily routine'
            ],
            advice: 'Call the 1323 mental health hotline (24 hours) if you need advice or are in a crisis.'
          }
        },
        6: {
          title: 'Empathy',
          content: 'Empathy is the ability to understand and share the feelings of others. True empathy is not about solving problems immediately, but listening, validating feelings, and being present during tough times.',
          summary: {
            title: 'Showing Empathy',
            points: [
              'Listen actively without interrupting or judging',
              'Validate feelings: "I understand why you feel this way"',
              'Avoid telling them to just "fight" or "think positive"',
              'Ask "What do you need right now?" instead of giving orders'
            ],
            advice: 'Being present in silence is valuable. Sometimes just sitting with someone without saying anything is enough.'
          }
        },
        7: {
          title: 'Self-awareness',
          content: 'Self-awareness is knowing yourself in all aspects — emotions, thoughts, behaviors, strengths, weaknesses, and triggers. Good self-awareness helps patients recognize warning signs, manage triggers, and seek help early.',
          summary: {
            title: 'Self-awareness & Recovery',
            points: [
              'Identify your triggers — what makes your symptoms worse',
              'Keep a Mood Tracker to notice emotional patterns',
              'Recognize early warning signs before symptoms escalate',
              'Knowing yourself helps you communicate better with doctors'
            ],
            advice: 'Try a Mood Journal: Rate your mood from 1-10 daily and note events to discover your patterns and triggers.'
          }
        },
        8: {
          title: 'Support Network',
          content: 'A Support Network is a group of people who provide emotional support, information, and care. It consists of family, friends, mental health professionals, support groups, and communities. A strong network is key to recovery and preventing relapse.',
          summary: {
            title: 'Building a Support Network',
            points: [
              'Identify people in your life you trust and can rely on',
              'Support groups help you realize you are not alone',
              'Professionals (psychiatrists, psychologists) are core parts',
              'Safe online communities provide additional support'
            ],
            advice: 'Make a \'Support Map\': list names of people to call in various situations so you are prepared in a crisis.'
          }
        }
      }
    }
  }
};

const QUESTIONS_2Q_EN = [
  {
    id: 1,
    text: 'During the past 2 weeks, how often have you been bothered by feeling down, depressed, or hopeless?',
    options: ['Not at all', 'Several days (1-6 days)', 'More than half the days (7-11 days)', 'Nearly every day (12-14 days)'],
    scores: [0, 1, 2, 3]
  },
  {
    id: 2,
    text: 'During the past 2 weeks, how often have you been bothered by little interest or pleasure in doing things?',
    options: ['Not at all', 'Several days (1-6 days)', 'More than half the days (7-11 days)', 'Nearly every day (12-14 days)'],
    scores: [0, 1, 2, 3]
  }
];

function interpret2Q_EN(score) {
  if (score <= 1) return {
    level: 'normal',
    label: 'Normal',
    color: '#00B894',
    description: 'The assessment did not detect signs of depression. Keep up your mental well-being!',
    recommend: 'Preventative mental health care'
  }
  return {
    level: 'positive',
    label: 'Further testing recommended',
    color: '#FDCB6E',
    description: 'Detected signs that warrant further assessment. We suggest taking the 9Q test.',
    recommend: 'Take the 9Q Assessment'
  }
}

const QUESTIONS_9Q_EN = [
  { id: 1, text: 'Little interest or pleasure in doing things' },
  { id: 2, text: 'Feeling down, depressed, or hopeless' },
  { id: 3, text: 'Trouble falling or staying asleep, or sleeping too much' },
  { id: 4, text: 'Feeling tired or having little energy' },
  { id: 5, text: 'Poor appetite or overeating' },
  { id: 6, text: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down' },
  { id: 7, text: 'Trouble concentrating on things, such as reading the newspaper or watching television' },
  { id: 8, text: 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual' },
  { id: 9, text: 'Thoughts that you would be better off dead or of hurting yourself in some way' }
];

const OPTIONS_9Q_EN = [
  { label: 'Not at all', score: 0 },
  { label: 'Several days', score: 1 },
  { label: 'More than half of the days', score: 2 },
  { label: 'Nearly every day', score: 3 }
];

function interpret9Q_EN(score) {
  if (score <= 6) return {
    level: 'normal', label: 'No depression', color: '#00B894',
    description: 'No symptoms of depression detected. Continue to look after your health.',
    recommend: 'Maintain proactive mental health care'
  }
  if (score <= 12) return {
    level: 'mild', label: 'Mild depression', color: '#FDCB6E',
    description: 'Mild symptoms of depression detected. We recommend speaking with a counselor.',
    recommend: 'Consult a counselor or social worker'
  }
  if (score <= 18) return {
    level: 'moderate', label: 'Moderate depression', color: '#F39C12',
    description: 'Moderate symptoms of depression detected. We suggest seeing a doctor or psychiatrist.',
    recommend: 'See a doctor or psychiatrist soon'
  }
  return {
    level: 'severe', label: 'Severe depression', color: '#D63031',
    description: 'Severe symptoms of depression detected. Please consult a psychiatrist immediately.',
    recommend: 'See a psychiatrist immediately or call 1323'
  }
}

const QUESTIONS_8Q_EN = [
  { id: 1, text: 'Felt like you did not want to live, or that dying would be better' },
  { id: 2, text: 'Thought about hurting yourself' },
  { id: 3, text: 'Thought about committing suicide' },
  { id: 4, text: 'Had a plan to commit suicide' },
  { id: 5, text: 'Have attempted suicide before' },
  { id: 6, text: 'Felt hopeless, like nothing in life will get better' },
  { id: 7, text: 'Felt like you are a burden to others' },
  { id: 8, text: 'Felt lonely, like no one understands you' }
];

const OPTIONS_8Q_EN = [
  { label: 'Not at all', score: 0 },
  { label: 'Sometimes', score: 1 },
  { label: 'Often', score: 2 },
  { label: 'Very often', score: 3 }
];

function interpret8Q_EN(score, answers) {
  const immediateRisk = (answers[2] >= 1 || answers[3] >= 1);
  if (immediateRisk || score >= 16) return {
    level: 'at_risk', label: 'High Risk', color: '#D63031',
    description: 'High risk of self-harm detected. Please seek help immediately.',
    recommend: 'Call 1323 immediately or go to the nearest emergency room',
    emergency: true
  }
  if (score >= 8) return {
    level: 'moderate', label: 'Moderate Risk', color: '#FDCB6E',
    description: 'Concerning signs detected. We suggest seeing a psychiatrist soon.',
    recommend: 'Consult a psychiatrist in the near future',
    emergency: false
  }
  return {
    level: 'low', label: 'Low Risk', color: '#00B894',
    description: 'No severe risk signs detected, but maintain mental health care.',
    recommend: 'Maintain mental health and talk to trusted people',
    emergency: false
  }
}

// ─── Translation helper functions ─────────────────────────────

function translateChapter(ch) {
  const chTranslation = CONTENT_EN.chapters[ch.id];
  if (!chTranslation) return ch;

  const translatedSubchapters = (ch.subchapters || []).map(sub => {
    const subTitle = chTranslation.subchapters?.[sub.id] || sub.title;
    const translatedStages = (sub.stages || []).map(st => {
      const stTranslation = chTranslation.stages?.[st.id];
      if (!stTranslation) return st;
      return {
        ...st,
        title: stTranslation.title || st.title,
        content: stTranslation.content || st.content,
        knowledgeSummary: st.knowledgeSummary ? {
          ...st.knowledgeSummary,
          title: stTranslation.summary?.title || st.knowledgeSummary.title,
          points: stTranslation.summary?.points || st.knowledgeSummary.points,
          advice: stTranslation.summary?.advice || st.knowledgeSummary.advice
        } : undefined
      };
    });
    return {
      ...sub,
      title: subTitle,
      stages: translatedStages
    };
  });

  return {
    ...ch,
    title: chTranslation.title || ch.title,
    description: chTranslation.description || ch.description,
    subchapters: translatedSubchapters,
    stages: translatedSubchapters.flatMap(sub => sub.stages || [])
  };
}

export function getAllChapters() {
  const chapters = CHAPTERS.map(ch => ({
    ...ch,
    stages: (ch.subchapters || []).flatMap(sub => sub.stages || [])
  }));
  const lang = window.i18n ? window.i18n.getLang() : 'th';
  if (lang === 'en') {
    return chapters.map(ch => translateChapter(ch));
  }
  return chapters;
}

// ══════════════════════════════════════════════════════════════
//  SCENARIO DATA — เนื้อเรื่อง + ตัวเลือก + ผลลัพธ์ สำหรับแต่ละด่าน
//  map key = `{chapterId}-{stageId}` (ตรงกับ CHAPTERS data)
// ══════════════════════════════════════════════════════════════

const SCENARIOS = {
  // ── บทที่ 1: สาเหตุของโรคซึมเศร้า ──────────────────────────────

  // 1.1 ปัจจัยทางชีวภาพ
  '1-1': {
    story: `กลางโต๊ะอาหารค่ำ บรรยากาศอบอุ่นพลันเย็นลง\nแม่วางตะเกียบลง แล้วพูดด้วยเสียงสั่นเครือว่า...\n[[quote]]"น้าของลูกเคยเป็นโรคซึมเศร้า และหมอบอกว่าลูกก็มีความเสี่ยง เพราะมันถ่ายทอดทางพันธุกรรม"[[/quote]]\nคำพูดนั้นดังก้องในหัวคุณ คุณรู้สึกวิตกกังวลขึ้นมาทันที`,
    mission: 'คุณจะรับมือกับข้อมูลนี้อย่างไร?',
    options: [
      {
        text: 'ไปพบแพทย์เพื่อประเมินความเสี่ยงและสอบถามข้อมูล',
        outcome: 'คุณนัดพบแพทย์และได้เรียนรู้ว่าพันธุกรรมเป็นแค่ปัจจัยเสี่ยง ไม่ใช่ตัวกำหนด การรู้และเตรียมพร้อมล่วงหน้าช่วยให้คุณดูแลสุขภาพจิตได้ดีขึ้น'
      },
      {
        text: 'เพิกเฉยและไม่สนใจ เพราะยังไม่มีอาการ',
        outcome: 'การเพิกเฉยต่อข้อมูลสำคัญอาจทำให้พลาดโอกาสดูแลสุขภาพเชิงป้องกัน ความรู้เกี่ยวกับความเสี่ยงช่วยให้เราเตรียมพร้อมได้ดีกว่า'
      }
    ],
    correctOption: 0
  },
  '1-2': {
    story: `โรงเรียนจัดทัศนศึกษาไปยังศูนย์วิจัยสมอง\nคุณหยุดอยู่หน้าภาพ MRI ที่แสดงสมองของผู้ป่วยซึมเศร้าเปรียบกับสมองปกติ\nความแตกต่างชัดเจนน่าตกใจ — บริเวณ Prefrontal Cortex สีจางกว่ามาก`,
    mission: 'คุณสังเกตความผิดปกติของสมองผู้ป่วย คุณจะทำอะไรกับความรู้นี้?',
    options: [
      {
        text: 'อ่านทำความเข้าใจอย่างจริงจัง และแชร์ให้เพื่อนรู้ว่าโรคซึมเศร้าเป็นโรคทางการแพทย์',
        outcome: 'การเผยแพร่ความเข้าใจที่ถูกต้องว่าโรคซึมเศร้ามีพื้นฐานทางชีววิทยาช่วยลดการตีตรา (Stigma) ในสังคม'
      },
      {
        text: 'ผ่านไปโดยไม่สนใจ มันไม่เกี่ยวกับชีวิตประจำวัน',
        outcome: 'ความรู้เรื่องสมองและโรคซึมเศร้าช่วยให้เข้าใจผู้ป่วยมากขึ้น การมองข้ามข้อมูลนี้อาจทำให้เราเข้าใจผู้อื่นได้น้อยลง'
      }
    ],
    correctOption: 0
  },
  '1-3': {
    story: `ระหว่างเล่นโทรศัพท์ คุณเจอบทความวิจัยเกี่ยวกับ Serotonin\n[[quote]]"เมื่อสารเซโรโทนินในสมองลดลง อารมณ์ ความคิด และพฤติกรรมจะเปลี่ยนแปลงไปอย่างมีนัยสำคัญ"[[/quote]]\nคุณนึกถึงช่วงที่รู้สึกหดหู่แบบไม่มีเหตุผล และสงสัยว่าตัวเองมีสารเหล่านี้ผิดปกติไหม`,
    mission: 'คุณรู้สึกสงสัยและอาจกังวลเล็กน้อย จะทำอย่างไรต่อ?',
    options: [
      {
        text: 'ออกไปเดินเล่นกลางแสงแดดและออกกำลังกายเบาๆ เพราะรู้ว่าช่วยเพิ่ม Serotonin',
        outcome: 'การออกกำลังกายและรับแสงแดดกระตุ้นการผลิต Serotonin และ Endorphin ตามธรรมชาติ — เป็นทางเลือกที่ดีมาก!'
      },
      {
        text: 'ปล่อยทิ้งไว้ ไม่ต้องทำอะไรพิเศษ',
        outcome: 'แม้จะยังไม่มีอาการ แต่การดูแลสุขภาพเชิงป้องกันช่วยให้ระดับสารสื่อประสาทสมดุลอยู่เสมอ'
      }
    ],
    correctOption: 0
  },
  '1-4': {
    story: `หลังเรียนเรื่อง HPA Axis และคอร์ติซอลมาทั้งวัน\nเพื่อนสนิทส่งข้อความชวนให้เล่นเกมออนไลน์จนดึก\n[[quote]]"มาเลยๆ เราจะเล่นกันทั้งคืน! ใครไม่มา เชยมาก"[[/quote]]\nนาฬิกาชี้ 22:30 น. พรุ่งนี้มีสอบ คุณรู้สึกเหนื่อยอยู่แล้ว`,
    mission: 'เพื่อนกดดันให้เล่นเกมดึก ทั้งที่ร่างกายต้องการพักผ่อน คุณจะทำอย่างไร?',
    options: [
      {
        text: 'ปฏิเสธอย่างสุภาพแล้วไปนอน บอกเพื่อนว่าขอพักผ่อน',
        outcome: 'การนอนหลับพักผ่อนเพียงพอช่วยลด Cortisol และให้ HPA Axis ทำงานในระดับปกติ นับเป็นการดูแลสุขภาพจิตที่ดีเยี่ยม'
      },
      {
        text: 'ยอมเล่นเกมดึกเพราะไม่อยากให้เพื่อนน้อยใจ',
        outcome: 'การอดนอนเพิ่มระดับ Cortisol และกระตุ้น HPA Axis ทำให้ความเครียดสะสม ซึ่งเป็นปัจจัยเสี่ยงต่อโรคซึมเศร้า'
      }
    ],
    correctOption: 0
  },
  '1-5': {
    story: `ตี 3 ของคืนวันอาทิตย์ คุณตื่นกลางดึกโดยไม่มีเหตุผล\nนอนพลิกไปพลิกมาแต่หลับต่อไม่ได้ ทั้งที่รู้สึกเหนื่อยมาก\nความคิดต่างๆ วนเวียนอยู่ในหัว คุณรู้สึกตื่นตัวอย่างแปลกประหลาด`,
    mission: 'ตื่นกลางดึกนอนไม่หลับ ร่างกายและจิตใจขัดแย้งกัน คุณจะทำอย่างไร?',
    options: [
      {
        text: 'หลับตาและพยายามนอนต่อ ใช้การหายใจลึกๆ และผ่อนคลายกล้ามเนื้อทีละส่วน',
        outcome: 'การฝึกผ่อนคลายร่างกายช่วยให้ระบบประสาทสงบลง ลดการกระตุ้นที่ทำให้นอนไม่หลับ เป็นวิธีที่แนะนำสำหรับ Sleep Hygiene ที่ดี'
      },
      {
        text: 'ลุกขึ้นมาดูโทรศัพท์ เล่นโซเชียลมีเดียไปก่อน',
        outcome: 'แสงสีฟ้าจากหน้าจอกดการผลิต Melatonin ทำให้วงจรการนอนผิดเพี้ยนมากขึ้น ซึ่งเป็นปัจจัยเสี่ยงต่อปัญหาการนอนเรื้อรัง'
      }
    ],
    correctOption: 0
  },

  // 1.2 ปัจจัยทางจิตสังคม
  '1-6': {
    story: `ตั้งแต่เด็ก ครอบครัวคาดหวังให้คุณเป็นตำรวจเหมือนพ่อ\nคุณก็ฝันถึงเป้าหมายนั้นตลอดมา\nแต่วันนี้ใกล้วันสอบคัดเลือก คุณพบว่าน้ำหนักเกินเกณฑ์ที่กำหนด\nความฝันที่วาดไว้พังทลายในชั่วพริบตา คุณนั่งปวดหัวอยู่คนเดียว`,
    mission: 'ความฝันที่วางแผนมาทั้งชีวิตพังทลาย คุณจะเลือกทำอย่างไร?',
    options: [
      {
        text: 'เริ่มโปรแกรมลดน้ำหนักอย่างจริงจัง และมองหาเส้นทางอาชีพใหม่ที่ยังทำให้ครอบครัวภูมิใจได้',
        outcome: 'การปรับตัวและยืดหยุ่นต่อสถานการณ์คือทักษะสำคัญ คุณสามารถสร้างเส้นทางใหม่ที่เหมาะกับตัวเองได้เสมอ'
      },
      {
        text: 'ยอมแพ้และปล่อยตัวให้จมอยู่กับความผิดหวัง',
        outcome: 'การยอมแพ้และอยู่กับความผิดหวังเป็นเวลานานเพิ่มความเสี่ยงต่อโรคซึมเศร้า การขอความช่วยเหลือจากคนรอบข้างจะดีกว่า'
      }
    ],
    correctOption: 0
  },
  '1-7': {
    story: `คืนหนึ่งคุณนั่งคิดย้อนอดีต\nนึกได้ว่าครั้งหนึ่งคุณทำให้พ่อแม่เสียใจอย่างมาก\nความคิดนั้นวนซ้ำๆ ในหัว ความรู้สึกผิดรุมเร้า\n[[quote]]"ฉันเป็นลูกที่ไม่ดี... ฉันทำให้พวกเขาเสียใจ"[[/quote]]`,
    mission: 'ความคิดเชิงลบเกี่ยวกับตัวเองรุมเร้า คุณจะจัดการอย่างไร?',
    options: [
      {
        text: 'ไปขอโทษพ่อแม่ด้วยใจจริง และตั้งใจว่าจะปรับตัวให้ดีขึ้นในอนาคต',
        outcome: 'การรับผิดชอบและก้าวไปข้างหน้าดีกว่าการจมอยู่กับความรู้สึกผิด การขอโทษและการปรับปรุงตัวแสดงให้เห็นถึงความเติบโตทางจิตใจ'
      },
      {
        text: 'โทษตัวเองซ้ำๆ และจมอยู่กับความรู้สึกผิด',
        outcome: 'การโทษตัวเองซ้ำๆ โดยไม่แก้ไขอะไรทำให้เกิด Cognitive Distortion และเป็นปัจจัยเสี่ยงต่อโรคซึมเศร้า'
      }
    ],
    correctOption: 0
  },
  '1-8': {
    story: `คุณเป็นนักกีฬาที่ตั้งใจฝึกซ้อมทุกวัน\nแต่ปีนี้เหมือนทุกปี คุณแพ้การแข่งขันอีกครั้ง\nเพื่อนร่วมทีมปลอบใจ แต่คุณรู้สึกว่าไม่มีประโยชน์\n[[quote]]"ฉันซ้อมมาขนาดนี้แล้วยังแพ้... คงสู้ไม่ได้จริงๆ"[[/quote]]`,
    mission: 'เผชิญความล้มเหลวซ้ำๆ ความรู้สึกท้อแท้เริ่มสะสม คุณจะเลือกทำอย่างไร?',
    options: [
      {
        text: 'วิเคราะห์จุดอ่อน ตั้งเป้าหมายใหม่ และฝึกซ้อมด้วยวิธีที่ต่างออกไป',
        outcome: 'การเปลี่ยนแนวทางและเรียนรู้จากความล้มเหลวคือหัวใจของ Growth Mindset ความพยายามที่แน่วแน่สร้างความสำเร็จในระยะยาว'
      },
      {
        text: 'จมปักอยู่กับความเศร้าและเลิกฝึกซ้อม',
        outcome: 'การยึดติดกับความล้มเหลวและหยุดพยายามทำให้เกิด Learned Helplessness ซึ่งเป็นปัจจัยสำคัญที่นำไปสู่โรคซึมเศร้า'
      }
    ],
    correctOption: 0
  },
  '1-9': {
    story: `ครอบครัวของคุณประสบวิกฤตทางการเงินกะทันหัน\nพ่อแม่ต้องทำงานหนักขึ้น คุณต้องออกจากโรงเรียนที่ฝันไว้\nน้องๆ ยังเล็ก ความรับผิดชอบตกบนบ่าคุณ\nคุณรู้สึกโดดเดี่ยวและหมดหวัง`,
    mission: 'ชีวิตเปลี่ยนแปลงอย่างรวดเร็วจากปัจจัยที่ควบคุมไม่ได้ คุณจะเลือกทำอย่างไร?',
    options: [
      {
        text: 'ช่วยพ่อแม่ทำงานพร้อมกับเรียนหนังสือต่อไป ทีละก้าว',
        outcome: 'การรับมือกับความเครียดทางสัมพันธภาพและสังคมด้วยการลงมือทำอย่างค่อยเป็นค่อยไป และรักษาความสัมพันธ์ในครอบครัวให้แน่นแฟ้น เป็นปัจจัยป้องกันโรคซึมเศร้า'
      },
      {
        text: 'ล้มเลิกความตั้งใจทั้งหมดและนั่งเศร้าคนเดียว',
        outcome: 'การสูญเสียเป้าหมายและการแยกตัวจากสังคมในช่วงวิกฤตเป็นปัจจัยเสี่ยงสำคัญต่อโรคซึมเศร้า การขอความช่วยเหลือจากครอบครัวจะดีกว่า'
      }
    ],
    correctOption: 0
  },

  // ── บทที่ 2: ทักษะทางสังคม ──────────────────────────────────────
  '2-1': {
    story: `ในชั้นเรียน อาจารย์ขอให้นักศึกษาจับกลุ่มทำโปรเจกต์\nทุกคนหันหาเพื่อนที่รู้จักกันดี แต่คุณนั่งอยู่คนเดียว\nโอกาสในการฝึกทักษะการสื่อสารอยู่ตรงหน้า`,
    mission: 'คุณอยู่คนเดียวในชั้นเรียน มีโอกาสพัฒนาทักษะสังคม คุณจะทำอย่างไร?',
    options: [
      {
        text: 'เดินไปแนะนำตัวกับกลุ่มที่ใกล้ที่สุดและขอร่วมทำงานด้วย',
        outcome: 'การกล้าเริ่มต้นสนทนาและแนะนำตัวเป็นทักษะการแสดงออก (Expressive Skill) ที่สำคัญมาก แม้จะรู้สึกตื่นเต้น แต่การฝึกบ่อยๆ จะช่วยให้ทำได้ง่ายขึ้น'
      },
      {
        text: 'รอให้คนอื่นมาชวนก่อน เพราะกลัวถูกปฏิเสธ',
        outcome: 'การรอให้คนมาหาตลอดทำให้พลาดโอกาสสร้างสัมพันธภาพ ความกลัวการถูกปฏิเสธเป็นอุปสรรคสำคัญในการพัฒนาทักษะสังคม'
      }
    ],
    correctOption: 0
  },
  '2-2': {
    story: `เพื่อนสนิทมาบอกคุณว่ากำลังเครียดมากเรื่องงาน\nคุณสังเกตว่าน้ำตาเขาเกือบจะไหล\nคุณไม่รู้จะพูดอะไร แต่รู้ว่าเพื่อนต้องการความเข้าใจ`,
    mission: 'เพื่อนกำลังเจ็บปวดอยู่ตรงหน้า คุณจะแสดงความเห็นอกเห็นใจอย่างไร?',
    options: [
      {
        text: 'รับฟังอย่างตั้งใจโดยไม่ขัดจังหวะ แล้วพูดว่า "ฉันเข้าใจที่เธอรู้สึกแบบนี้ ขอบคุณที่เล่าให้ฟัง"',
        outcome: 'การรับฟังอย่างตั้งใจและยืนยันความรู้สึกของผู้อื่นคือทักษะการรับรู้ (Perceptive Skills) ที่สำคัญ เพื่อนจะรู้สึกไม่โดดเดี่ยวและได้รับการยอมรับ'
      },
      {
        text: 'บอกว่า "สู้ๆ นะ! คิดบวกเข้าไว้" แล้วเปลี่ยนเรื่องคุย',
        outcome: 'การบอกให้ "คิดบวก" โดยไม่รับฟังทำให้ผู้ที่กำลังเจ็บปวดรู้สึกไม่ได้รับการยอมรับ และอาจทำให้สัมพันธภาพเสียหาย'
      }
    ],
    correctOption: 0
  },
  '2-3': {
    story: `คุณมีงานส่งพรุ่งนี้ แต่กลุ่มเพื่อนชวนออกไปเที่ยว\nทุกคนกดดันและพูดว่า "ไม่ไปก็เชย"\nคุณรู้ว่าถ้าไปจะทำงานไม่ทัน แต่ก็ไม่อยากให้เพื่อนน้อยใจ`,
    mission: 'ถูกแรงกดดันจากกลุ่มเพื่อน (Peer Pressure) คุณจะจัดการกับสถานการณ์นี้อย่างไร?',
    options: [
      {
        text: 'ปฏิเสธอย่างสุภาพ อธิบายเหตุผล และเสนอนัดเที่ยวด้วยกันในวันอื่น',
        outcome: 'การจัดการแรงกดดันจากกลุ่มอย่างสร้างสรรค์คือทักษะทางความรู้ความเข้าใจ (Cognitive Ability) ที่สำคัญ คุณรักษาทั้งความรับผิดชอบและสัมพันธภาพได้พร้อมกัน'
      },
      {
        text: 'ยอมไปแม้รู้ว่างานไม่เสร็จ เพราะไม่อยากให้เพื่อนไม่พอใจ',
        outcome: 'การยอมต่อแรงกดดันทุกครั้งทำให้สูญเสียความสามารถในการตัดสินใจเพื่อตนเอง และเพิ่มความเครียดสะสม'
      }
    ],
    correctOption: 0
  },

  // ── บทที่ 3: การแสดงอาการ ──────────────────────────────────
  '3-1': {
    story: `มิตรสหายเล่าให้ฟังว่า เพื่อนร่วมงานของเขาเปลี่ยนไปมาก\n[[quote]]"เขาเคยร่าเริง ชอบออกไปกินข้าวกับพวกเรา แต่สองอาทิตย์นี้ดูหดหู่ตลอดเวลา ไม่พูด ไม่ยิ้ม นั่งเงียบๆ ไม่อยากทำอะไร"[[/quote]]\nคุณสังเกตว่านี่อาจเป็นสัญญาณของโรคซึมเศร้า`,
    mission: 'คุณสังเกตเห็นอาการทางอารมณ์ในเพื่อนร่วมงาน คุณจะทำอย่างไร?',
    options: [
      {
        text: 'ชวนคุยส่วนตัว รับฟังด้วยความเข้าใจ และแนะนำให้ปรึกษาผู้เชี่ยวชาญ',
        outcome: 'การรับฟังและแนะนำอย่างอ่อนโยนเป็นสิ่งที่ดีที่สุดที่คุณทำได้ อาการหดหู่ต่อเนื่อง 2 สัปดาห์คือสัญญาณที่ควรได้รับการดูแล'
      },
      {
        text: 'บอกให้เขา "อย่าคิดมาก" แล้วผ่านไป',
        outcome: 'การพูดว่า "อย่าคิดมาก" ต่อผู้ที่มีอาการซึมเศร้าทำให้เขารู้สึกไม่ได้รับความเข้าใจ และอาจทำให้ไม่กล้าขอความช่วยเหลือ'
      }
    ],
    correctOption: 0
  },
  '3-2': {
    story: `คุณกำลังช่วยเหลือน้องที่มีผลการเรียนตกลง\nน้องบอกว่า "อ่านหนังสือไม่รู้เรื่องเลย สมาธิหายไปหมด คิดอะไรไม่ออก"\nพร้อมกับพูดว่า [[quote]]"บางทีก็คิดว่าตัวเองไร้ค่า ไม่มีประโยชน์อะไรเลย"[[/quote]]`,
    mission: 'น้องแสดงอาการทางความคิดที่น่าเป็นห่วง คุณควรทำอย่างไร?',
    options: [
      {
        text: 'รับฟังอย่างตั้งใจ ถามว่ามีความคิดทำร้ายตัวเองไหม และช่วยพาไปพบผู้เชี่ยวชาญ',
        outcome: 'การถามตรงๆ เกี่ยวกับความคิดทำร้ายตัวเองไม่ได้ทำให้สถานการณ์แย่ลง แต่ช่วยให้รับมือได้ทันเวลา ผู้เชี่ยวชาญสามารถช่วยได้ดีที่สุด'
      },
      {
        text: 'บอกว่า "ทุกคนก็เครียด สู้ๆ ขยันขึ้นก็แล้วกัน"',
        outcome: 'การตอบสนองแบบนี้ทำให้น้องรู้สึกว่าไม่มีใครเข้าใจ และอาจไม่กล้าขอความช่วยเหลืออีกในอนาคต'
      }
    ],
    correctOption: 0
  },
  '3-3': {
    story: `นาฬิกาปลุกดังขึ้น แต่คุณยังนอนอยู่บนเตียง\nรู้สึกเหนื่อยมากทั้งที่นอนหลับมา 10 ชั่วโมงแล้ว\nทุกอย่างดูน่าเบื่อ ไม่อยากลุกขึ้น ไม่อยากทำอะไรเลย\nแม้แต่กิจกรรมที่เคยชอบก็รู้สึกว่าไม่มีความหมาย`,
    mission: 'คุณสังเกตว่าตัวเองหมดแรงจูงใจอย่างผิดปกติมาหลายวัน คุณจะทำอย่างไร?',
    options: [
      {
        text: 'ลุกขึ้นมาทำกิจกรรมเล็กๆ ก่อน เช่น ล้างหน้า เดิน 5 นาที แม้จะยังไม่อยากทำ',
        outcome: 'Behavioral Activation — การกระทำนำหน้าความรู้สึก เริ่มจากสิ่งเล็กๆ ช่วยกระตุ้นแรงจูงใจกลับมาทีละน้อย และหากอาการไม่ดีขึ้น ควรปรึกษาผู้เชี่ยวชาญ'
      },
      {
        text: 'นอนต่อและรอให้รู้สึกอยากทำอะไรก่อนค่อยลุก',
        outcome: 'การรอให้มีแรงจูงใจก่อนลงมือทำมักไม่ได้ผลในภาวะ Avolition เพราะสมองต้องได้รับกระตุ้นจากการกระทำก่อนจึงจะรู้สึกอยากทำ'
      }
    ],
    correctOption: 0
  },
  '3-4': {
    story: `คุณสังเกตว่าตัวเองมีอาการแปลกๆ ตลอดเดือนที่ผ่านมา\nนอนไม่หลับบ้าง นอนมากเกินไปบ้าง เบื่ออาหาร น้ำหนักลด\nปวดหัวบ่อย อ่อนเพลีย และไม่รู้สึกอยากดูแลตัวเอง`,
    mission: 'อาการทางร่างกายสะสมมาหลายสัปดาห์ คุณจะทำอย่างไร?',
    options: [
      {
        text: 'ไปพบแพทย์เพื่อตรวจสุขภาพและพูดคุยเรื่องอาการเหล่านี้ทั้งหมด',
        outcome: 'อาการทางร่างกายอาจเป็นสัญญาณของโรคซึมเศร้า การพบแพทย์ช่วยให้ได้รับการวินิจฉัยและรักษาอย่างถูกต้อง โรคซึมเศร้าไม่ใช่แค่เรื่องของจิตใจ — ร่างกายก็ได้รับผลกระทบด้วย'
      },
      {
        text: 'คิดว่าเป็นแค่ความเครียดชั่วคราว รอให้หายเอง',
        outcome: 'อาการทางร่างกายที่ต่อเนื่องควรได้รับการตรวจ การรอนานเกินไปอาจทำให้อาการรุนแรงขึ้นและรักษายากขึ้น'
      }
    ],
    correctOption: 0
  },
  '3-5': {
    story: `เพื่อนสนิทที่เคยชวนออกไปทำกิจกรรมด้วยกันเสมอ\nเริ่มปฏิเสธทุกคำเชิญและไม่ตอบข้อความ\nเมื่อคุณไปหาถึงบ้าน พบว่าเขาอยู่แต่ในห้อง ไม่ค่อยอาบน้ำ และดูเหนื่อยมาก\n[[quote]]"ฉันไม่อยากเจอใคร... ฉันคงเป็นภาระของทุกคน"[[/quote]]`,
    mission: 'เพื่อนแสดงสัญญาณการถอนตัวจากสังคมอย่างชัดเจน คุณจะทำอย่างไร?',
    options: [
      {
        text: 'อยู่เคียงข้างเงียบๆ ไม่บังคับ บอกว่า "ฉันอยู่ตรงนี้นะ ไม่ว่าจะเกิดอะไรขึ้น" และช่วยติดต่อผู้เชี่ยวชาญ',
        outcome: 'การอยู่เคียงข้างโดยไม่บังคับและไม่ตัดสินคือสิ่งที่ผู้ป่วยซึมเศร้าต้องการมากที่สุด การช่วยติดต่อผู้เชี่ยวชาญก็เป็นการช่วยเหลือที่สำคัญมาก'
      },
      {
        text: 'ดุว่าทำไมไม่ออกไปเจอโลกบ้าง และบอกว่าเพื่อนๆ รอ',
        outcome: 'การดุหรือกดดันผู้ที่มีอาการซึมเศร้าให้ออกสังคมทำให้เขารู้สึกไม่เข้าใจและอาจแย่ลงได้ ความเห็นอกเห็นใจสำคัญกว่าการบอกให้ทำอะไร'
      }
    ],
    correctOption: 0
  },

  // ── บทที่ 4: การรับมือและการรักษา ───────────────────────────────
  '4-1': {
    story: `วันเกิดของคุณมาถึง เพื่อนๆ จัดปาร์ตี้เซอร์ไพรส์ให้\nทุกคนหัวเราะร้องเพลงอย่างสนุกสนาน แต่คุณรู้สึกว่า...\nมันจืดชืด ไม่มีความหมาย ทั้งที่รู้ว่าทุกคนทำด้วยความรัก\n[[quote]]"ทำไมฉันรู้สึกอะไรไม่ได้เลย ทั้งที่นี่คือวันสำคัญ?"[[/quote]]`,
    mission: 'คุณสังเกตว่าตัวเองไม่สามารถรู้สึกมีความสุขได้ แม้ในโอกาสสำคัญ คุณจะทำอย่างไร?',
    options: [
      {
        text: 'พูดคุยกับแพทย์หรือนักจิตวิทยาเกี่ยวกับความรู้สึกนี้ เพราะ Anhedonia อาจเป็นอาการที่ต้องการการดูแล',
        outcome: 'Anhedonia คือสัญญาณสำคัญของโรคซึมเศร้าที่ต้องได้รับการดูแลจากผู้เชี่ยวชาญ การขอความช่วยเหลือไม่ใช่ความอ่อนแอ แต่คือความกล้า'
      },
      {
        text: 'บังคับตัวเองให้แสดงความสุขออกมาให้คนอื่นเห็น ซ่อนความรู้สึกไว้คนเดียว',
        outcome: 'การซ่อนความรู้สึกทำให้อาการแย่ลงและเพิ่มภาระทางจิตใจ การพูดคุยกับผู้เชี่ยวชาญช่วยได้มากกว่า'
      }
    ],
    correctOption: 0
  },
  '4-2': {
    story: `ในกลุ่มไลน์ คุณโพสต์รูปงานที่ตั้งใจทำมาก\nมีคนกดไลก์แค่ 2 คน และมีคนหนึ่งคอมเมนต์สั้นๆ ว่า "โอเค"\nคุณรู้สึกถูกปฏิเสธอย่างรุนแรง ทั้งที่โดยปกติก็รู้ว่านั่นไม่ใช่เรื่องใหญ่`,
    mission: 'ความไวต่อการถูกปฏิเสธทำให้รู้สึกเจ็บปวดจากเรื่องเล็กน้อย คุณจะจัดการความรู้สึกนี้อย่างไร?',
    options: [
      {
        text: 'หยุดก่อน แล้วถามตัวเองว่า "มีการตีความอื่นที่เป็นไปได้ไหม? บางทีคนอื่นแค่ยุ่งหรือเงียบ ไม่ได้หมายความว่าไม่ชอบ"',
        outcome: 'การตั้งคำถามกับการตีความของตัวเอง (Cognitive Restructuring) ช่วยลดความเจ็บปวดจาก Rejection Sensitivity และฝึกมองสถานการณ์อย่างสมดุลมากขึ้น'
      },
      {
        text: 'ลบโพสต์และเลิกแชร์สิ่งที่ทำ เพราะกลัวถูกปฏิเสธอีก',
        outcome: 'การหลีกเลี่ยงทำให้ความกลัวการถูกปฏิเสธแข็งแกร่งขึ้น การค่อยๆ เผชิญกับสถานการณ์ (Exposure) ในระดับที่เหมาะสมช่วยลด Rejection Sensitivity ในระยะยาว'
      }
    ],
    correctOption: 0
  },
  '4-3': {
    story: `เพื่อนร่วมงานขอให้คุณทำงานพิเศษในวันหยุดโดยไม่มีค่าตอบแทน\nคุณรู้ว่าไม่ยุติธรรม แต่รู้สึกว่า "ฉันปฏิเสธไม่ได้ ไม่งั้นเขาจะไม่ชอบ"\nแล้วก็รับงานโดยยิ้มบอกว่า "ไม่เป็นไร"`,
    mission: 'คุณยอมรับงานที่ไม่ยุติธรรมเพราะกลัวความขัดแย้ง นี่เป็นรูปแบบที่ควรแก้ไข คุณจะเริ่มอย่างไร?',
    options: [
      {
        text: 'ฝึกพูดว่า "ฉันรับไม่ได้ในครั้งนี้ครับ/ค่ะ" อย่างสุภาพ และเสนอทางเลือกอื่น',
        outcome: 'การเรียนรู้ที่จะปฏิเสธอย่างสุภาพคือทักษะสำคัญในการปกป้องสุขภาพจิตตัวเอง ความสัมพันธ์ที่ดีสร้างได้โดยไม่ต้องยอมทุกอย่าง'
      },
      {
        text: 'ยอมรับทุกครั้งเพราะกลัวความขัดแย้ง และรู้สึกไม่มีสิทธิ์ปฏิเสธ',
        outcome: 'การยอมรับสิ่งที่ไม่ยุติธรรมซ้ำๆ สะสมเป็นความเครียดและความรู้สึกถูกเอาเปรียบ ซึ่งเป็นปัจจัยเสี่ยงต่อโรคซึมเศร้า'
      }
    ],
    correctOption: 0
  },
  '4-4': {
    story: `ระหว่างประชุมออนไลน์ เพื่อนร่วมงานขอตัวไปเข้าห้องน้ำ\nทันใดนั้นความคิดผุดขึ้นในหัวว่า [[quote]]"เขาคงรำคาญการประชุมเพราะเรา เขาไม่อยากคุยด้วย"[[/quote]]\nคุณรู้สึกหดหู่ลงทันที ทั้งที่นี่คือเรื่องธรรมดาของร่างกาย`,
    mission: 'ความคิดเชิงลบเกิดขึ้นโดยอัตโนมัติ คุณจะจัดการอย่างไร?',
    options: [
      {
        text: 'สังเกตความคิดแล้วถามว่า "มีหลักฐานอะไรสนับสนุนความคิดนี้? น่าจะแค่เข้าห้องน้ำจริงๆ"',
        outcome: 'การสังเกตและตั้งคำถามต่อความคิดอัตโนมัติ (Automatic Negative Thoughts) คือหัวใจของ CBT ซึ่งช่วยลดการตีความสถานการณ์ในแง่ลบโดยไม่มีหลักฐาน'
      },
      {
        text: 'เชื่อความคิดนั้นทันที และเริ่มถามตัวเองว่าทำอะไรผิดไป',
        outcome: 'การเชื่อความคิดลบโดยไม่ตั้งคำถามทำให้วงจร Cognitive Distortion แข็งแกร่งขึ้น และเพิ่มความทุกข์ทางอารมณ์โดยไม่จำเป็น'
      }
    ],
    correctOption: 0
  },
  '4-5': {
    story: `คุณรู้ว่าตัวเองมีอาการซึมเศร้าและได้รับยาจากจิตแพทย์\nพอรู้สึกดีขึ้นเล็กน้อย คุณเริ่มคิดว่า "หายแล้ว ไม่ต้องกินยาแล้ว"\nเพราะยากินทุกวันน่าเบื่อ และกังวลเรื่องผลข้างเคียง`,
    mission: 'รู้สึกดีขึ้นและอยากหยุดยา คุณควรทำอย่างไร?',
    options: [
      {
        text: 'โทรปรึกษาแพทย์ก่อนตัดสินใจหยุดยา และพูดคุยถึงความกังวลเรื่องผลข้างเคียง',
        outcome: 'การหยุดยาต้านซึมเศร้าโดยไม่ปรึกษาแพทย์อาจทำให้อาการกลับมาได้ การปรึกษาแพทย์ช่วยให้วางแผนการรักษาที่เหมาะสมที่สุดสำหรับคุณ'
      },
      {
        text: 'หยุดยาเองทันทีเพราะรู้สึกดีขึ้นแล้ว',
        outcome: 'การหยุดยาต้านซึมเศร้ากะทันหันโดยไม่ได้รับคำแนะนำจากแพทย์อาจทำให้เกิด Withdrawal Symptoms และอาการซึมเศร้ากลับมารุนแรงขึ้นได้'
      }
    ],
    correctOption: 0
  },
  '4-6': {
    story: `เพื่อนมาบอกว่า ลูกพี่ลูกน้องของเขาเพิ่งออกจากโรงพยาบาลหลังจากรักษาโรคซึมเศร้า\nและกำลังจะกลับมาทำงานสัปดาห์หน้า\n[[quote]]"ไม่รู้จะพูดอะไรดีเวลาเจอเขา กลัวพูดผิดแล้วทำให้เขาแย่"[[/quote]]`,
    mission: 'เพื่อนไม่รู้ว่าจะแสดงความเห็นอกเห็นใจอย่างไร คุณจะแนะนำอะไร?',
    options: [
      {
        text: 'แนะนำว่า "รับฟัง ถามว่าเขาสบายดีไหม และบอกว่าพวกเราดีใจที่เขากลับมา ไม่ต้องพูดอะไรมากก็พอ"',
        outcome: 'การต้อนรับอย่างอบอุ่นและไม่ถามเรื่องโรคมากเกินไปช่วยให้ผู้ที่เพิ่งออกจากโรงพยาบาลรู้สึกปลอดภัยและยอมรับ Empathy ไม่ต้องพูดมาก แต่ต้องจริงใจ'
      },
      {
        text: 'แนะนำว่า "อย่าพูดถึงเรื่องโรคเลย ทำเป็นว่าไม่มีอะไรเกิดขึ้น"',
        outcome: 'การเมินเฉยต่อประสบการณ์ของผู้ป่วยทำให้เขารู้สึกว่าต้องซ่อนตัวตนที่แท้จริง การยอมรับด้วยความเคารพดีกว่าการทำเป็นว่าไม่รู้ไม่เห็น'
      }
    ],
    correctOption: 0
  },
  '4-7': {
    story: `คุณเริ่มรู้สึกว่าอาการหดหู่ของตัวเองกลับมาอีกครั้ง\nคุณมีรายการสัญญาณเตือนของตัวเองว่า: นอนไม่หลับ, ไม่อยากอาบน้ำ, หยุดทำกิจกรรมที่ชอบ\nและสัปดาห์นี้ทั้งสามอย่างเกิดขึ้นพร้อมกัน`,
    mission: 'สัญญาณเตือนปรากฏชัดเจน คุณรู้จักตัวเองดีพอที่จะรับมือ คุณจะทำอย่างไร?',
    options: [
      {
        text: 'โทรหาแพทย์หรือผู้ที่ไว้วางใจทันที และบอกว่าสัญญาณเตือนกำลังเกิดขึ้น',
        outcome: 'Self-awareness ที่ดีช่วยให้รับมือกับอาการก่อนที่จะรุนแรง การขอความช่วยเหลือตั้งแต่เนิ่นๆ คือการดูแลตัวเองที่ฉลาดที่สุด'
      },
      {
        text: 'รอดูก่อน บางทีอาจหายเอง',
        outcome: 'การเพิกเฉยต่อสัญญาณเตือนที่รู้จักดีอยู่แล้วมักทำให้อาการรุนแรงขึ้น การรับมือเร็วช่วยให้ฟื้นตัวได้เร็วกว่า'
      }
    ],
    correctOption: 0
  },
  '4-8': {
    story: `ครอบครัวของคุณไม่เข้าใจเรื่องสุขภาพจิต\nพ่อแม่คิดว่าโรคซึมเศร้าเป็นแค่การอ่อนแอทางจิตใจ\nคุณอยากสร้าง Support Network แต่ไม่รู้จะเริ่มจากไหน`,
    mission: 'ครอบครัวไม่เข้าใจและยังไม่พร้อมเป็น Support ให้คุณ คุณจะสร้างระบบสนับสนุนอย่างไร?',
    options: [
      {
        text: 'หาชุมชนออนไลน์ที่ปลอดภัย กลุ่มสนับสนุน หรือเพื่อนที่เข้าใจเรื่องสุขภาพจิต',
        outcome: 'Support Network ไม่จำเป็นต้องมาจากครอบครัวเสมอ การหาชุมชนที่เข้าใจช่วยให้รู้สึกไม่โดดเดี่ยวและได้รับการสนับสนุนที่จำเป็น'
      },
      {
        text: 'สรุปว่าไม่มีใครช่วยได้ และต้องผ่านทุกอย่างคนเดียว',
        outcome: 'การเชื่อว่าต้องผ่านทุกอย่างคนเดียวเป็น Cognitive Distortion ที่พบบ่อย ทุกคนมีสิทธิ์ขอและรับความช่วยเหลือ'
      }
    ],
    correctOption: 0
  }
};

export function getChapterById(id) {
  const numId = parseInt(id, 10)
  const ch = CHAPTERS.find(c => c.id === numId)
  if (!ch) return null

  // Flatten stages from subchapters and inject scenario data
  const stages = (ch.subchapters || []).flatMap(sub =>
    (sub.stages || []).map(stage => {
      const key = `${numId}-${stage.id}`;
      return SCENARIOS[key]
        ? { ...stage, scenario: SCENARIOS[key] }
        : stage;
    })
  );

  const mapped = { ...ch, stages };
  const lang = window.i18n ? window.i18n.getLang() : 'th';
  if (lang === 'en') {
    return translateChapter(mapped);
  }
  return mapped;
}

export function getStageById(chapterId, stageId) {
  const ch = getChapterById(chapterId)
  if (!ch) return null
  return ch.stages.find(s => s.id === parseInt(stageId, 10)) || null
}

export function getAllStages() {
  return getAllChapters().flatMap(ch =>
    ch.stages.map(s => ({ ...s, chapterId: ch.id }))
  )
}

export function getStage(chapterId, stageId) {
  const chapter = getChapter(chapterId)
  if (!chapter) return null
  for (const sub of chapter.subchapters) {
    const stage = sub.stages.find(s => s.id === stageId)
    if (stage) return { chapter, subchapter: sub, stage }
  }
  return null
}

export function getChapter(chapterId) {
  const ch = CHAPTERS.find(c => c.id === chapterId) || null
  if (!ch) return null
  const lang = window.i18n ? window.i18n.getLang() : 'th';
  if (lang === 'en') {
    return translateChapter(ch);
  }
  return ch;
}

export function getChapterStages(chapterId) {
  const chapter = getChapter(chapterId)
  if (!chapter) return []
  return chapter.subchapters.flatMap(sub => sub.stages)
}

// ─── Expose to window ─────────────────────────────────────────
window.content = {
  get CHAPTERS() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? CHAPTERS.map(ch => translateChapter(ch)) : CHAPTERS;
  },
  getAllChapters,
  getChapterById,
  getStageById,
  getAllStages,
  getStage,
  getChapter,
  getChapterStages,
  getStageStory,
  STAGE_STORIES,
  get QUESTIONS_2Q() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? QUESTIONS_2Q_EN : QUESTIONS_2Q;
  },
  get QUESTIONS_9Q() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? QUESTIONS_9Q_EN : QUESTIONS_9Q;
  },
  get QUESTIONS_8Q() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? QUESTIONS_8Q_EN : QUESTIONS_8Q;
  },
  get OPTIONS_9Q() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? OPTIONS_9Q_EN : OPTIONS_9Q;
  },
  get OPTIONS_8Q() {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? OPTIONS_8Q_EN : OPTIONS_8Q;
  },
  interpret2Q: (score) => {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? interpret2Q_EN(score) : interpret2Q(score);
  },
  interpret9Q: (score) => {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? interpret9Q_EN(score) : interpret9Q(score);
  },
  interpret8Q: (score, answers) => {
    const lang = window.i18n ? window.i18n.getLang() : 'th';
    return lang === 'en' ? interpret8Q_EN(score, answers) : interpret8Q(score, answers);
  }
}


