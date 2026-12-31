import 'dotenv/config';
import { getPool, closePool } from '../config/database.js';

const projects = [
  {
    id: 'smart-restaurant-menu-order-management',
    title: 'Smart Restaurant Menu and Order Management System',
    titleAm: 'ዘመናዊ የሬስቶራንት ሜኑ እና የትዕዛዝ አስተዳደር ስርዓት',
    description: 'A group-developed restaurant management application designed to help restaurants manage digital menus, food items, customer orders, and order processing efficiently.',
    descriptionAm: 'ሬስቶራንቶች ዲጂታል ሜኑዎችን፣ የምግብ ዝርዝሮችን፣ የደንበኞችን ትዕዛዞች እና የትዕዛዝ ሂደትን በብቃት እንዲያስተዳድሩ ለመርዳት በቡድን የተዘጋጀ የሬስቶራንት አስተዳደር መተግበሪያ።',
    projectType: 'Group Project',
    projectTypeAm: 'የቡድን ፕሮጀክት',
    technologies: ['React.js', 'Node.js', 'Express.js', 'PostgreSQL'],
    theme: 'violet',
    displayOrder: 1,
  },
  {
    id: 'sheba-book-salon-booking-system',
    title: 'Sheba Book – Salon Booking System',
    titleAm: 'ሸባ ቡክ – የሳሎን ቀጠሮ ማስያዣ ስርዓት',
    description: 'A salon booking application that allows customers to discover salon services, book appointments, and manage bookings.',
    descriptionAm: 'ደንበኞች የሳሎን አገልግሎቶችን እንዲያገኙ፣ ቀጠሮ እንዲይዙ እና ማስያዣዎቻቸውን እንዲያስተዳድሩ የሚያስችል የሳሎን ቀጠሮ ማስያዣ መተግበሪያ።',
    projectType: 'Salon Booking Application',
    projectTypeAm: 'የሳሎን ቀጠሮ ማስያዣ መተግበሪያ',
    technologies: ['React.js', 'Node.js', 'Express.js', 'PostgreSQL'],
    theme: 'blue',
    displayOrder: 2,
  },
];

const pool = getPool();

try {
  for (const project of projects) {
    await pool.query(`
      INSERT INTO projects (
        id, title, title_am, description, description_am, project_type, project_type_am,
        technologies, theme, display_order, published
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        title_am = EXCLUDED.title_am,
        description = EXCLUDED.description,
        description_am = EXCLUDED.description_am,
        project_type = EXCLUDED.project_type,
        project_type_am = EXCLUDED.project_type_am,
        technologies = EXCLUDED.technologies,
        theme = EXCLUDED.theme,
        display_order = EXCLUDED.display_order,
        published = TRUE,
        updated_at = NOW()
    `, [
      project.id,
      project.title,
      project.titleAm,
      project.description,
      project.descriptionAm,
      project.projectType,
      project.projectTypeAm,
      project.technologies,
      project.theme,
      project.displayOrder,
    ]);
  }
  console.log(`Seeded ${projects.length} portfolio projects.`);
} catch (error) {
  console.error('Project seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await closePool();
}
