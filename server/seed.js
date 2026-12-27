// يُستخدم مرة وحدة فقط: أول تشغيل على قاعدة بيانات فاضية
export const SETTINGS = {
  name: { en: 'Kawthar', ar: 'كوثر' },
  line: {
    en: 'I draw it in Figma, then I build it in code.',
    ar: 'أرسمها في فيقما، وبعدها أبنيها بالكود.',
  },
  about: {
    en: 'I’m Kawthar Alkhawajah, a software engineering student at KFUPM. I work on front ends in React, back ends in Node and Java, and the graphics in between.',
    ar: 'أنا كوثر الخواجة، طالبة هندسة برمجيات في جامعة الملك فهد للبترول والمعادن. أشتغل على الواجهات بـ React، والباك إند بـ Node و Java، والتصاميم اللي بينهم.',
  },
  skills: ['React', 'JavaScript', 'HTML & CSS', 'Node.js', 'Express', 'Java', 'SQL', 'Figma'],
  apps: ['Figma', 'Illustrator', 'Procreate', 'Affinity Designer'].map((name) => ({ name, icon: null })),
  photo: null,
  email: '',
  links: [{ label: 'GitHub', url: 'https://github.com/kawthar1235' }],
};

export const PROJECTS = [
  {
    title: { en: 'Glamify', ar: 'Glamify' },
    summary: { en: 'A platform for booking beauty appointments.', ar: 'منصة لحجز مواعيد التجميل.' },
    body: { en: 'Built with a team as a university project.', ar: 'مشروع جامعي بنيناه كفريق.' },
    tools: [], year: '', demo: '', repo: '', color: 'ballet',
  },
  {
    title: { en: 'Study Buddy', ar: 'Study Buddy' },
    summary: { en: 'A task tracker for studying.', ar: 'متتبّع مهام للدراسة.' },
    body: { en: 'A team project, built in React.', ar: 'مشروع مع فريق، مبني بـ React.' },
    tools: ['React'], year: '', demo: '', repo: '', color: 'butter',
  },
  {
    title: { en: 'My first portfolio', ar: 'بورتفوليو الأول' },
    summary: { en: 'The site that came before this one.', ar: 'الموقع اللي كان قبل هذا.' },
    body: {
      en: 'English and Arabic, light and dark, with its own dashboard for editing the content.',
      ar: 'عربي وإنجليزي، فاتح وداكن، ومعه لوحة تحكم لتعديل المحتوى.',
    },
    tools: ['React', 'Node.js', 'Express', 'MongoDB'], year: '',
    demo: 'https://kawthar-dev.vercel.app', repo: 'https://github.com/kawthar1235/portfolio1', color: 'attic',
  },
];
