# InstaIQ Backend API

A comprehensive Node.js/Express backend API for the InstaIQ educational platform, featuring user management, course management, event management, testimonials, and admin functionality.

## Features

- **User Authentication & Authorization**: JWT-based authentication with role-based access control
- **Course Management**: CRUD operations for courses with enrollment tracking
- **Event Management**: Event creation, registration, and management
- **Testimonials System**: Client and student testimonials with approval workflow
- **File Upload**: Image upload functionality for profiles, courses, events, and testimonials
- **Admin Dashboard**: Comprehensive admin panel with statistics and user management
- **Database Integration**: MongoDB with Mongoose ODM
- **Security**: Input validation, rate limiting, CORS, and security headers
- **Error Handling**: Comprehensive error handling and logging

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Validation**: Express-validator
- **Security**: Helmet, CORS, Rate limiting
- **Logging**: Morgan

## Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account or local MongoDB installation
- npm or yarn package manager

## Installation

1. **Clone the repository and navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create environment file:**
   ```bash
   cp env.example .env
   ```

4. **Configure environment variables in `.env`:**
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # MongoDB Configuration
   MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/instaiq?retryWrites=true&w=majority

   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
   JWT_EXPIRE=7d

   # Frontend URL (for CORS)
   FRONTEND_URL=http://localhost:5173

   # Admin Default Credentials
   ADMIN_EMAIL=admin@instaiq.com
   ADMIN_PASSWORD=admin123456
   ```

5. **Set up MongoDB Atlas:**
   - Create a MongoDB Atlas account
   - Create a new cluster
   - Set up database access (username/password)
   - Set up network access (allow from anywhere for development)
   - Get your connection string and update `MONGODB_URI` in `.env`

6. **Seed the database with initial data:**
   ```bash
   npm run seed
   ```

7. **Start the development server:**
   ```bash
   npm run dev
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password
- `POST /api/auth/forgot-password` - Forgot password
- `PUT /api/auth/reset-password/:resetToken` - Reset password
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/enrollments` - Get user course enrollments
- `GET /api/users/registrations` - Get user event registrations
- `PUT /api/users/enrollments/:courseId/progress` - Update course progress
- `PUT /api/users/registrations/:eventId/attend` - Mark event as attended

### Courses
- `GET /api/courses` - Get all courses (with filtering and pagination)
- `GET /api/courses/:id` - Get single course
- `POST /api/courses` - Create course (Admin/Instructor only)
- `PUT /api/courses/:id` - Update course (Admin/Instructor only)
- `DELETE /api/courses/:id` - Delete course (Admin/Instructor only)
- `POST /api/courses/:id/enroll` - Enroll in course
- `POST /api/courses/:id/reviews` - Add course review
- `GET /api/courses/categories` - Get course categories

### Events
- `GET /api/events` - Get all events (with filtering and pagination)
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (Admin/Instructor only)
- `PUT /api/events/:id` - Update event (Admin/Instructor only)
- `DELETE /api/events/:id` - Delete event (Admin/Instructor only)
- `POST /api/events/:id/register` - Register for event
- `DELETE /api/events/:id/register` - Cancel event registration
- `GET /api/events/categories` - Get event categories

### Testimonials
- `GET /api/testimonials` - Get all testimonials (with filtering)
- `GET /api/testimonials/:id` - Get single testimonial
- `POST /api/testimonials` - Create testimonial (public)
- `PUT /api/testimonials/:id` - Update testimonial (Admin only)
- `DELETE /api/testimonials/:id` - Delete testimonial (Admin only)
- `PUT /api/testimonials/:id/approve` - Approve testimonial (Admin only)
- `PUT /api/testimonials/:id/reject` - Reject testimonial (Admin only)
- `PUT /api/testimonials/:id/toggle-featured` - Toggle featured status (Admin only)
- `POST /api/testimonials/:id/helpful` - Mark testimonial as helpful
- `GET /api/testimonials/stats` - Get testimonial statistics (Admin only)

### Admin
- `GET /api/admin/dashboard` - Get dashboard statistics
- `GET /api/admin/users` - Get all users (with filtering)
- `PUT /api/admin/users/:id` - Update user (Admin only)
- `DELETE /api/admin/users/:id` - Delete user (Admin only)
- `GET /api/admin/users/:id` - Get user details with enrollments
- `GET /api/admin/stats` - Get system statistics
- `POST /api/admin/create-default-admin` - Create default admin user

### File Upload
- `POST /api/upload/profile` - Upload profile image
- `POST /api/upload/course` - Upload course image (Admin/Instructor only)
- `POST /api/upload/event` - Upload event image (Admin/Instructor only)
- `POST /api/upload/testimonial` - Upload testimonial image (public)
- `POST /api/upload/general` - Upload general image (Admin only)
- `DELETE /api/upload/:filename` - Delete uploaded file (Admin only)

## Database Models

### User
- Authentication fields (name, email, password)
- Role-based access (student, instructor, admin)
- Profile information (phone, address, education)
- Course enrollments and event registrations
- Account status and verification

### Course
- Course details (title, description, price, duration)
- Category and level classification
- Instructor information
- Features, requirements, and learning outcomes
- Enrollment tracking and ratings
- SEO and marketing fields

### Event
- Event details (title, description, date, time, location)
- Capacity and registration management
- Online/offline event support
- Pricing and early bird options
- Agenda and speaker information

### Testimonial
- Client and student testimonials
- Approval workflow (pending, published, rejected)
- Rating and verification system
- Placement information for students
- Featured and helpful tracking

## Authentication & Authorization

### JWT Token Structure
```json
{
  "id": "user_id",
  "iat": "issued_at",
  "exp": "expiration_time"
}
```

### Role-Based Access Control
- **Student**: Can enroll in courses, register for events, submit testimonials
- **Instructor**: Can create and manage their own courses and events
- **Admin**: Full access to all features and admin dashboard

### Protected Routes
- Routes requiring authentication use the `protect` middleware
- Routes with role restrictions use the `authorize` middleware
- Optional authentication is available for some public routes

## File Upload

### Supported File Types
- Images only (JPEG, PNG, GIF, etc.)
- Maximum file size: 5MB
- Organized in subdirectories by type (profiles, courses, events, testimonials)

### Upload Endpoints
- Each upload endpoint is specific to content type
- Files are stored locally in the `uploads` directory
- URLs are generated for easy access

## Error Handling

### Standard Error Response Format
```json
{
  "success": false,
  "error": "Error message",
  "stack": "Error stack trace (development only)"
}
```

### Common HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Development

### Scripts
```bash
npm run dev          # Start development server with nodemon
npm start           # Start production server
npm run seed        # Seed database with sample data
```

### Environment Variables
- `NODE_ENV`: Environment mode (development/production)
- `PORT`: Server port (default: 5000)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `JWT_EXPIRE`: JWT token expiration time
- `FRONTEND_URL`: Frontend URL for CORS

### Database Seeding
The seed script creates:
- Default admin user
- Sample courses
- Sample events
- Sample testimonials (client and student)

## Security Features

- **Input Validation**: All inputs are validated using express-validator
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS**: Cross-origin resource sharing configuration
- **Security Headers**: Helmet.js for security headers
- **Password Hashing**: bcryptjs for password encryption
- **JWT Security**: Secure token generation and validation

## Production Deployment

1. **Set environment variables for production:**
   ```env
   NODE_ENV=production
   MONGODB_URI=your_production_mongodb_uri
   JWT_SECRET=your_production_jwt_secret
   FRONTEND_URL=your_production_frontend_url
   ```

2. **Install production dependencies:**
   ```bash
   npm install --production
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

## API Documentation

For detailed API documentation, refer to the individual route files or use tools like Postman to test the endpoints.

## Support

For support and questions, please refer to the project documentation or contact the development team.

## License

This project is licensed under the MIT License.
