const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Course = require('./models/Course');
const Event = require('./models/Event');
const Testimonial = require('./models/Testimonial');

// Sample data
const sampleCourses = [
  {
    title: "ALL INDIA PLACEMENT APTITUDE TEST",
    description: "Comprehensive aptitude test preparation for campus placements covering quantitative aptitude, logical reasoning, verbal ability, and data interpretation.",
    shortDescription: "Master placement aptitude with comprehensive test preparation",
    price: 0,
    originalPrice: 999,
    duration: "3 months",
    category: "Aptitude",
    instructor: "Insta iQ",
    imageUrl: "assets/images/courses/course1.jpg",
    status: "active",
    level: "beginner",
    language: "English",
    tags: ["aptitude", "placement", "test", "campus"],
    features: [
      "Comprehensive study material",
      "Mock tests with detailed solutions",
      "Performance analytics",
      "Expert guidance",
      "Certificate on completion"
    ],
    requirements: [
      "Basic mathematical skills",
      "Logical thinking ability",
      "Regular practice commitment"
    ],
    learningOutcomes: [
      "Master quantitative aptitude",
      "Develop logical reasoning skills",
      "Improve verbal ability",
      "Excel in data interpretation",
      "Build confidence for placements"
    ],
    isFeatured: true,
    isPopular: true,
    certificateIncluded: true,
    lifetimeAccess: true,
    mobileAccess: true
  },
  {
    title: "PLACEMENT APTITUDE COURSE",
    description: "Complete course covering all aspects of placement aptitude including advanced problem-solving techniques and industry-specific preparation.",
    shortDescription: "Advanced placement aptitude training for career success",
    price: 6999,
    originalPrice: 9999,
    duration: "6 months",
    category: "Aptitude",
    instructor: "Insta Education",
    imageUrl: "assets/images/courses/course2.jpg",
    status: "active",
    level: "intermediate",
    language: "English",
    tags: ["aptitude", "placement", "advanced", "career"],
    features: [
      "Advanced problem-solving techniques",
      "Industry-specific preparation",
      "One-on-one mentoring",
      "Resume building guidance",
      "Interview preparation"
    ],
    requirements: [
      "Basic aptitude knowledge",
      "Commitment to regular practice",
      "Willingness to learn advanced concepts"
    ],
    learningOutcomes: [
      "Advanced problem-solving skills",
      "Industry-specific knowledge",
      "Interview confidence",
      "Resume optimization",
      "Career guidance"
    ],
    isFeatured: true,
    isPopular: true,
    certificateIncluded: true,
    lifetimeAccess: true,
    mobileAccess: true
  },
  {
    title: "ADVANCE EXCEL & DATA ANALYSIS",
    description: "Master Excel and data analysis for business intelligence, including advanced formulas, pivot tables, and data visualization techniques.",
    shortDescription: "Excel mastery for data analysis and business intelligence",
    price: 4500,
    originalPrice: 6000,
    duration: "4 months",
    category: "Technical",
    instructor: "Insta Education",
    imageUrl: "assets/images/courses/course3.jpg",
    status: "active",
    level: "intermediate",
    language: "English",
    tags: ["excel", "data analysis", "business intelligence", "technical"],
    features: [
      "Advanced Excel formulas",
      "Pivot tables and charts",
      "Data visualization",
      "Business intelligence tools",
      "Real-world projects"
    ],
    requirements: [
      "Basic computer skills",
      "Familiarity with Excel basics",
      "Interest in data analysis"
    ],
    learningOutcomes: [
      "Master advanced Excel functions",
      "Create compelling data visualizations",
      "Analyze complex datasets",
      "Build business intelligence reports",
      "Apply data-driven decision making"
    ],
    isFeatured: false,
    isPopular: true,
    certificateIncluded: true,
    lifetimeAccess: true,
    mobileAccess: true
  }
];

const sampleEvents = [
  {
    title: "Webinar on Generative AI",
    description: "An AI-driven system that recommends tailored study plans, practice tests, and resources based on user performance, role preferences, and career goals.",
    shortDescription: "Explore the future of AI in education and career planning",
    date: "15",
    month: "July",
    fullDate: new Date("2024-07-15"),
    time: "9:00am - 10:00am",
    location: "Nagpur, India",
    capacity: 100,
    price: "₹1,500",
    priceAmount: 1500,
    category: "Webinar",
    img: "assets/images/event/1.png",
    status: "upcoming",
    organizer: "Insta iQ",
    isOnline: true,
    platform: "Zoom",
    meetingLink: "https://zoom.us/j/123456789",
    tags: ["AI", "education", "career planning", "webinar"],
    features: [
      "Live Q&A session",
      "Interactive demonstrations",
      "Resource materials",
      "Certificate of participation"
    ],
    isFeatured: true,
    isPopular: true,
    certificateIncluded: true,
    materialsIncluded: true
  },
  {
    title: "Resume Building Bootcamp",
    description: "An online tool to create professional resumes and is a hands-on workshop where participants learn how to create job-winning resumes tailored for campus placements, with templates optimized for ATS.",
    shortDescription: "Create job-winning resumes optimized for ATS systems",
    date: "21",
    month: "August",
    fullDate: new Date("2024-08-21"),
    time: "11:00am - 12:00am",
    location: "Nagpur, India",
    capacity: 50,
    price: "₹800",
    priceAmount: 800,
    category: "Bootcamp",
    img: "assets/images/event/2.png",
    status: "upcoming",
    organizer: "Insta Education",
    isOnline: false,
    tags: ["resume", "career", "bootcamp", "ATS"],
    features: [
      "Hands-on resume building",
      "ATS optimization guidance",
      "Professional templates",
      "One-on-one feedback"
    ],
    isFeatured: false,
    isPopular: true,
    certificateIncluded: true,
    materialsIncluded: true
  },
  {
    title: "Communication Assessment",
    description: "Enhance your speaking, listening, and presentation skills with our Communication Assessment event. This interactive session helps you identify strengths, improve clarity, and build confidence in expressing ideas effectively.",
    shortDescription: "Improve communication skills for professional success",
    date: "29",
    month: "October",
    fullDate: new Date("2024-10-29"),
    time: "7:00am - 8:00am",
    location: "Nagpur, India",
    capacity: 50,
    price: "Free",
    priceAmount: 0,
    category: "Assessment",
    img: "assets/images/event/6.png",
    status: "upcoming",
    organizer: "Insta iQ",
    isOnline: true,
    platform: "Google Meet",
    meetingLink: "https://meet.google.com/abc-defg-hij",
    tags: ["communication", "assessment", "skills", "free"],
    features: [
      "Interactive assessment",
      "Personalized feedback",
      "Skill development tips",
      "Free participation"
    ],
    isFeatured: true,
    isPopular: false,
    certificateIncluded: false,
    materialsIncluded: true
  }
];

const sampleClientTestimonials = [
  {
    name: "Sarah Johnson",
    role: "HR Manager",
    company: "TechCorp",
    content: "InstaIQ has transformed our hiring process. The quality of candidates we receive now is exceptional. Their aptitude training programs are industry-leading and consistently produce well-prepared professionals.",
    image: "assets/images/testimonials/pic1.jpg",
    type: "client",
    status: "published",
    rating: 5,
    featured: true,
    verified: true,
    email: "sarah.johnson@techcorp.com",
    industry: "Technology",
    experience: "7-10 years"
  },
  {
    name: "Michael Chen",
    role: "Director",
    company: "Innovation Labs",
    content: "We've been partnering with InstaIQ for over 2 years. Their students consistently demonstrate strong problem-solving skills and technical aptitude. The training quality is outstanding.",
    image: "assets/images/testimonials/pic2.jpg",
    type: "client",
    status: "published",
    rating: 5,
    featured: true,
    verified: true,
    email: "michael.chen@innovationlabs.com",
    industry: "Research & Development",
    experience: "10+ years"
  },
  {
    name: "Emily Rodriguez",
    role: "CEO",
    company: "StartupXYZ",
    content: "The candidates from InstaIQ are well-prepared and ready to contribute from day one. Their training methodology is truly effective and produces results.",
    image: "assets/images/testimonials/pic3.jpg",
    type: "client",
    status: "published",
    rating: 5,
    featured: false,
    verified: true,
    email: "emily.rodriguez@startupxyz.com",
    industry: "Startup",
    experience: "4-6 years"
  }
];

const sampleStudentTestimonials = [
  {
    name: "MISS KIRTI JAISWAL",
    role: "SAINT OBAIN",
    course: "MBA - SRI BALAJI UNIVERSITY, PUNE",
    content: "The CRT program and continuous counselling significantly shaped my career path, making me proud and thankful for the opportunity to be placed with the skills and confidence I gained.",
    image: "assets/images/testimonials/students/miss kirti jaiswal.png",
    type: "student",
    status: "published",
    rating: 5,
    featured: true,
    verified: true,
    placementCompany: "Saint Obain",
    placementYear: 2023,
    package: "6.5 LPA"
  },
  {
    name: "MISS FAIZA KAN",
    role: "ADANI GROUP",
    course: "MBA - SRI BALAJI UNIVERSITY, PUNE",
    content: "I thank the team for providing the right guidance and preparation through the CRT program and counselling, which helped me achieve placement. I express gratitude for their constant support and motivation.",
    image: "assets/images/testimonials/students/miss faiza kan.png",
    type: "student",
    status: "published",
    rating: 5,
    featured: true,
    verified: true,
    placementCompany: "Adani Group",
    placementYear: 2023,
    package: "7.2 LPA"
  },
  {
    name: "MR VEDANT NANDANWAR",
    role: "TCS IGNITE",
    course: "B.VOC - ST VINCENT PALLOTI COE, NAGPUR",
    content: "The structured approach, comprehensive material, and regular practice tests helped me build a strong foundation in problem-solving and logical reasoning. The trainers' clear explanations, shortcuts, and constant motivation boosted my confidence, enabling me to successfully clear the TCS placement process.",
    image: "assets/images/testimonials/students/mr vedant nandanwar.png",
    type: "student",
    status: "published",
    rating: 5,
    featured: true,
    verified: true,
    placementCompany: "TCS Ignite",
    placementYear: 2023,
    package: "3.36 LPA"
  }
];

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

// Seed function
const seedDatabase = async () => {
  try {
    console.log('Starting database seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Course.deleteMany({});
    await Event.deleteMany({});
    await Testimonial.deleteMany({});

    console.log('Cleared existing data');

    // Create default admin user
    const adminUser = await User.create({
      name: 'Admin',
      email: process.env.ADMIN_EMAIL || 'admin@instaiq.com',
      password: process.env.ADMIN_PASSWORD || 'admin123456',
      role: 'admin',
      isActive: true,
      emailVerified: true
    });

    console.log('Created admin user:', adminUser.email);

    // Create sample courses
    const courses = await Course.create(sampleCourses);
    console.log(`Created ${courses.length} courses`);

    // Create sample events
    const events = await Event.create(sampleEvents);
    console.log(`Created ${events.length} events`);

    // Create sample testimonials
    const clientTestimonials = await Testimonial.create(sampleClientTestimonials);
    const studentTestimonials = await Testimonial.create(sampleStudentTestimonials);
    console.log(`Created ${clientTestimonials.length} client testimonials`);
    console.log(`Created ${studentTestimonials.length} student testimonials`);

    console.log('Database seeding completed successfully!');
    console.log('\nDefault Admin Credentials:');
    console.log('Email:', process.env.ADMIN_EMAIL || 'admin@instaiq.com');
    console.log('Password:', process.env.ADMIN_PASSWORD || 'admin123456');

  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run seed if this file is executed directly
if (require.main === module) {
  connectDB().then(() => {
    seedDatabase().then(() => {
      console.log('Seeding completed. Exiting...');
      process.exit(0);
    });
  });
}

module.exports = { seedDatabase };
