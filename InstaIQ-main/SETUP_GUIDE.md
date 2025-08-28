# InstaIQ Backend Setup Guide

This guide will walk you through setting up the complete backend for your InstaIQ educational platform with MongoDB Atlas integration.

## Prerequisites

- Node.js (v14 or higher) installed on your system
- A code editor (VS Code recommended)
- Git (for version control)
- Postman or similar API testing tool

## Step 1: MongoDB Atlas Database Setup

### 1.1 Create MongoDB Atlas Account
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Click "Try Free" and create an account
3. Verify your email address

### 1.2 Create a New Project
1. Click "New Project"
2. Name it "InstaIQ"
3. Click "Create Project"

### 1.3 Create Database Cluster
1. Click "Build a Database"
2. Choose "FREE" tier (M0)
3. Select your preferred cloud provider (AWS/Google Cloud/Azure)
4. Choose a region close to your location
5. Click "Create Cluster"
6. Wait for cluster creation (takes 2-3 minutes)

### 1.4 Set Up Database Access
1. In the left sidebar, click "Database Access"
2. Click "Add New Database User"
3. Create a username (e.g., `instaiq_admin`)
4. Create a strong password (save this securely!)
5. Select "Read and write to any database"
6. Click "Add User"

### 1.5 Set Up Network Access
1. In the left sidebar, click "Network Access"
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (for development)
4. Click "Confirm"

### 1.6 Get Connection String
1. Go to "Database" in the left sidebar
2. Click "Connect"
3. Choose "Connect your application"
4. Copy the connection string
5. Replace `<password>` with your actual password
6. Replace `<dbname>` with `instaiq`

Your connection string should look like:
```
mongodb+srv://instaiq_admin:your_password@cluster0.xxxxx.mongodb.net/instaiq?retryWrites=true&w=majority
```

## Step 2: Backend Setup

### 2.1 Navigate to Backend Directory
```bash
cd backend
```

### 2.2 Install Dependencies
```bash
npm install
```

### 2.3 Create Environment File
```bash
cp env.example .env
```

### 2.4 Configure Environment Variables
Edit the `.env` file with your actual values:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb+srv://instaiq_admin:your_actual_password@cluster0.xxxxx.mongodb.net/instaiq?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random_at_least_32_characters
JWT_EXPIRE=7d

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173

# Admin Default Credentials
ADMIN_EMAIL=admin@instaiq.com
ADMIN_PASSWORD=admin123456
```

**Important Notes:**
- Replace `your_actual_password` with the password you created in MongoDB Atlas
- Generate a strong JWT_SECRET (you can use an online generator or create a random string)
- The ADMIN_EMAIL and ADMIN_PASSWORD will be used to create the default admin account

### 2.5 Seed the Database
```bash
npm run seed
```

This will create:
- Default admin user
- Sample courses
- Sample events
- Sample testimonials

### 2.6 Start the Development Server
```bash
npm run dev
```

You should see output like:
```
MongoDB Connected: cluster0.xxxxx.mongodb.net
Server running on port 5000
Environment: development
Frontend URL: http://localhost:5173
```

## Step 3: Test the API

### 3.1 Test Health Check
Open your browser or Postman and visit:
```
GET http://localhost:5000/api/health
```

You should get:
```json
{
  "status": "OK",
  "message": "InstaIQ Backend is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 3.2 Test Admin Login
```bash
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "admin@instaiq.com",
  "password": "admin123456"
}
```

You should get a JWT token in response.

### 3.3 Test Course Retrieval
```bash
GET http://localhost:5000/api/courses
```

This should return the sample courses.

## Step 4: Frontend Integration

### 4.1 Update Frontend Environment
In your frontend project, create or update `.env` file:
```env
VITE_BACKEND_URL=http://localhost:5000/api
```

### 4.2 Test Frontend-Backend Connection
Start your frontend development server and verify that:
- Courses are loading from the backend
- Events are loading from the backend
- Testimonials are loading from the backend

## Step 5: Admin Panel Access

### 5.1 Login to Admin Panel
1. Go to your frontend admin panel
2. Login with:
   - Email: `admin@instaiq.com`
   - Password: `admin123456`

### 5.2 Verify Admin Features
- Dashboard statistics
- Course management
- Event management
- User management
- Testimonial approval

## Step 6: File Upload Setup

### 6.1 Create Upload Directories
The backend will automatically create upload directories when needed:
- `uploads/profiles/` - For user profile images
- `uploads/courses/` - For course images
- `uploads/events/` - For event images
- `uploads/testimonials/` - For testimonial images

### 6.2 Test File Upload
Use Postman to test file upload:
```bash
POST http://localhost:5000/api/upload/course
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: multipart/form-data

Form Data:
- course: [select an image file]
```

## Step 7: Production Deployment Preparation

### 7.1 Environment Variables for Production
When deploying to production, update your `.env`:
```env
NODE_ENV=production
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_production_jwt_secret
FRONTEND_URL=https://yourdomain.com
```

### 7.2 Security Considerations
- Use strong, unique passwords
- Generate a secure JWT_SECRET
- Enable MongoDB Atlas network restrictions for production
- Use HTTPS in production
- Regularly update dependencies

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Verify your connection string
   - Check if your IP is whitelisted
   - Ensure username/password are correct

2. **JWT Token Issues**
   - Verify JWT_SECRET is set
   - Check token expiration
   - Ensure proper Authorization header format

3. **CORS Errors**
   - Verify FRONTEND_URL is correct
   - Check if frontend is running on the expected port

4. **File Upload Issues**
   - Check file size (max 5MB)
   - Ensure file is an image
   - Verify upload directory permissions

### Useful Commands

```bash
# Check if backend is running
curl http://localhost:5000/api/health

# View logs
npm run dev

# Reset database
npm run seed

# Check MongoDB connection
# (Check the console output when starting the server)
```

## API Testing with Postman

### Import Collection
1. Create a new collection in Postman
2. Add the base URL: `http://localhost:5000/api`
3. Create requests for each endpoint

### Authentication Flow
1. Register a new user: `POST /auth/register`
2. Login: `POST /auth/login`
3. Copy the token from response
4. Add Authorization header: `Bearer YOUR_TOKEN`

### Test All Endpoints
- Authentication endpoints
- Course management
- Event management
- User management
- File upload
- Admin dashboard

## Next Steps

1. **Customize the Data**: Update the seed script with your actual courses and events
2. **Add More Features**: Implement additional endpoints as needed
3. **Enhance Security**: Add more validation and security measures
4. **Performance Optimization**: Add caching, pagination, and optimization
5. **Monitoring**: Add logging and monitoring tools
6. **Testing**: Write unit and integration tests

## Support

If you encounter any issues:
1. Check the console logs for error messages
2. Verify all environment variables are set correctly
3. Ensure MongoDB Atlas is properly configured
4. Check network connectivity and firewall settings

## Additional Resources

- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [Express.js Documentation](https://expressjs.com/)
- [JWT Documentation](https://jwt.io/)
- [Mongoose Documentation](https://mongoosejs.com/)

---

**Congratulations!** Your InstaIQ backend is now fully set up and ready to use. You have a complete educational platform backend with user management, course management, event management, testimonials, and admin functionality.
