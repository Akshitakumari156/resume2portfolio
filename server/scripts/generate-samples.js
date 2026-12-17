/**
 * Generates SYNTHETIC sample resumes (fictional people, fictional data) for
 * demos and tests:  npm run samples
 *
 *   samples/sample-resume-full.pdf     – a complete student/developer resume
 *   samples/sample-resume-minimal.pdf  – a sparse resume (tests hidden sections)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../samples');
fs.mkdirSync(outDir, { recursive: true });

const ACCENT = '#1e3a8a';

const writePdf = (file, build) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 42, bottom: 42, left: 50, right: 50 } });
    const stream = fs.createWriteStream(path.join(outDir, file));
    doc.pipe(stream);
    build(doc);
    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });

const helpers = (doc) => {
  const W = doc.page.width - 100;
  return {
    heading(text) {
      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(12).fillColor(ACCENT).text(text.toUpperCase());
      const y = doc.y + 1;
      doc.moveTo(50, y).lineTo(50 + W, y).lineWidth(0.7).strokeColor(ACCENT).stroke();
      doc.moveDown(0.35);
      doc.fillColor('#111');
    },
    row(left, right, bold = true) {
      const y = doc.y;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10.5).fillColor('#111').text(left, 50, y, { width: W - 150 });
      const afterLeft = doc.y;
      if (right) doc.font('Helvetica').fontSize(10).fillColor('#444').text(right, 50 + W - 150, y, { width: 150, align: 'right' });
      doc.y = Math.max(afterLeft, doc.y);
      doc.x = 50;
    },
    line(text, italic = false) {
      doc.font(italic ? 'Helvetica-Oblique' : 'Helvetica').fontSize(10).fillColor('#333').text(text, 50, doc.y, { width: W });
    },
    bullets(items) {
      doc.font('Helvetica').fontSize(10).fillColor('#222');
      for (const item of items) doc.text(`•  ${item}`, 62, doc.y, { width: W - 12 });
      doc.x = 50;
      doc.moveDown(0.3);
    },
    W,
  };
};

// ---------------------------------------------------------------------------
await writePdf('sample-resume-full.pdf', (doc) => {
  const h = helpers(doc);
  doc.font('Helvetica-Bold').fontSize(24).fillColor('#0f172a').text('Aarav Mehta', { align: 'center' });
  doc.font('Helvetica').fontSize(12).fillColor(ACCENT).text('Full Stack Developer', { align: 'center' });
  doc.moveDown(0.2);
  doc.font('Helvetica').fontSize(9.5).fillColor('#333');
  doc.text('Jaipur, India | +91 98765 43210 | aarav.mehta.dev@example.com', { align: 'center' });
  const linksY = doc.y;
  doc.fillColor('#1d4ed8').text('linkedin.com/in/aarav-mehta-demo  |  github.com/aarav-mehta-demo  |  aaravmehta.dev', { align: 'center' });
  // Clickable link annotations (resumes often embed real URLs behind text)
  doc.link(140, linksY, 150, 12, 'https://www.linkedin.com/in/aarav-mehta-demo');
  doc.link(300, linksY, 130, 12, 'https://github.com/aarav-mehta-demo');

  h.heading('Summary');
  h.line(
    'Final-year Computer Science undergraduate who enjoys building fast, accessible web products end to end. Experienced with React, Node.js and cloud deployments through two internships and several open-source projects. Looking for full stack engineering roles where I can ship meaningful features.',
  );

  h.heading('Education');
  h.row('Indian Institute of Information Technology, Kota', 'Aug 2022 – May 2026');
  h.line('B.Tech in Computer Science and Engineering | CGPA: 8.7/10', true);
  doc.moveDown(0.3);
  h.row('Delhi Public School, Jaipur', '2020 – 2022');
  h.line('Class XII (CBSE) | Percentage: 94.2%', true);

  h.heading('Experience');
  h.row('Software Engineering Intern', 'May 2025 – Jul 2025');
  h.line('Nimbus Cloud Labs | Bengaluru, India', true);
  h.bullets([
    'Built a React + TypeScript analytics dashboard used by 40+ internal teams, cutting report preparation time by 60%.',
    'Designed REST APIs in Node.js/Express with PostgreSQL and added Redis caching, reducing p95 latency from 820 ms to 210 ms.',
    'Wrote integration tests with Jest and set up GitHub Actions CI for automated deployments.',
  ]);
  h.row('Web Development Intern', 'Dec 2024 – Feb 2025');
  h.line('BrightPath EdTech | Remote', true);
  h.bullets([
    'Developed responsive course pages in Next.js and improved Lighthouse performance score from 62 to 95.',
    'Integrated Razorpay test-mode checkout and email notifications for course enrolments.',
  ]);

  h.heading('Projects');
  h.row('DevCollab – Real-time Pair Programming Platform | React, Socket.io, Node.js, MongoDB', 'Mar 2025');
  h.bullets([
    'Real-time collaborative code editor with rooms, live cursors and chat supporting 50+ concurrent users.',
    'Containerised with Docker and deployed on AWS EC2 behind Nginx. github.com/aarav-mehta-demo/devcollab',
  ]);
  h.row('SpendWise – Personal Finance Tracker | Next.js, Prisma, PostgreSQL, Chart.js', 'Oct 2024');
  h.bullets([
    'Expense tracking app with category budgets, recurring transactions and interactive monthly charts.',
    'Implemented JWT authentication and role-based access with Prisma ORM.',
  ]);
  h.row('Campus Connect – College Event Portal | MERN Stack', 'Apr 2024');
  h.bullets(['Event discovery and registration portal adopted by 12 student clubs with 1,500+ registrations.']);

  h.heading('Technical Skills');
  h.line('Languages: JavaScript, TypeScript, Python, Java, C++, SQL');
  h.line('Frameworks & Libraries: React, Next.js, Node.js, Express, Tailwind CSS, Socket.io');
  h.line('Databases: PostgreSQL, MongoDB, Redis');
  h.line('Tools & Platforms: Git, Docker, AWS, GitHub Actions, Linux, Postman');

  h.heading('Certifications');
  h.bullets([
    'AWS Certified Cloud Practitioner – Amazon Web Services (2025)',
    'Meta Front-End Developer Professional Certificate – Coursera (2024)',
  ]);

  h.heading('Achievements');
  h.bullets([
    'Winner, Smart India Hackathon 2024 (Software Edition) among 200+ teams.',
    'Codeforces Specialist (max rating 1540); solved 600+ problems on LeetCode.',
    'Core member of the college Developer Student Club, mentored 80+ juniors in web development.',
  ]);
});

// ---------------------------------------------------------------------------
await writePdf('sample-resume-minimal.pdf', (doc) => {
  const h = helpers(doc);
  doc.font('Helvetica-Bold').fontSize(22).fillColor('#0f172a').text('Riya Kapoor');
  doc.font('Helvetica').fontSize(10).fillColor('#333').text('riya.kapoor.demo@example.com | +91 91234 56789');

  h.heading('Education');
  h.row('National Institute of Technology, Trichy', '2023 – 2027');
  h.line('B.Tech in Electronics and Communication Engineering | CGPA: 8.1/10', true);

  h.heading('Skills');
  h.line('Python, C, MATLAB, Embedded C, Arduino, Git');

  h.heading('Projects');
  h.row('Smart Irrigation System | Arduino, IoT, Python', '2024');
  h.bullets(['Soil-moisture based automatic irrigation controller with a mobile dashboard.']);
});

console.log(`Sample resumes written to ${outDir}`);
