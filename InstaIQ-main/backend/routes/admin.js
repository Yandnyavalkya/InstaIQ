const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Course = require('../models/Course');
const Event = require('../models/Event');
const Testimonial = require('../models/Testimonial');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorize('admin'));

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
router.get('/dashboard', async (req, res) => {
  try {
    // Get user statistics
    const userStats = await User.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          activeUsers: { $sum: { $cond: ['$isActive', 1, 0] } },
          students: { $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] } },
          instructors: { $sum: { $cond: [{ $eq: ['$role', 'instructor'] }, 1, 0] } },
          admins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
          verifiedUsers: { $sum: { $cond: ['$emailVerified', 1, 0] } }
        }
      }
    ]);

    // Get course statistics
    const courseStats = await Course.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalCourses: { $sum: 1 },
          activeCourses: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
          totalEnrollments: { $sum: '$enrollments' },
          totalRevenue: { $sum: { $multiply: ['$price', '$enrollments'] } },
          averageRating: { $avg: '$rating' },
          featuredCourses: { $sum: { $cond: ['$isFeatured', 1, 0] } }
        }
      }
    ]);

    // Get event statistics
    const eventStats = await Event.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          upcomingEvents: { $sum: { $cond: [{ $eq: ['$status', 'upcoming'] }, 1, 0] } },
          ongoingEvents: { $sum: { $cond: [{ $eq: ['$status', 'ongoing'] }, 1, 0] } },
          totalRegistrations: { $sum: '$registrations' },
          featuredEvents: { $sum: { $cond: ['$isFeatured', 1, 0] } }
        }
      }
    ]);

    // Get testimonial statistics
    const testimonialStats = await Testimonial.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalTestimonials: { $sum: 1 },
          publishedTestimonials: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          pendingTestimonials: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          clientTestimonials: { $sum: { $cond: [{ $eq: ['$type', 'client'] }, 1, 0] } },
          studentTestimonials: { $sum: { $cond: [{ $eq: ['$type', 'student'] }, 1, 0] } },
          featuredTestimonials: { $sum: { $cond: ['$featured', 1, 0] } }
        }
      }
    ]);

    // Get recent activities
    const recentUsers = await User.find({ isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email role createdAt');

    const recentCourses = await Course.find({ isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title instructor enrollments createdAt');

    const recentEvents = await Event.find({ isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title organizer registrations createdAt');

    const pendingTestimonials = await Testimonial.find({ 
      status: 'pending', 
      isDeleted: { $ne: true } 
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name type content createdAt');

    res.json({
      success: true,
      data: {
        userStats: userStats[0] || {
          totalUsers: 0,
          activeUsers: 0,
          students: 0,
          instructors: 0,
          admins: 0,
          verifiedUsers: 0
        },
        courseStats: courseStats[0] || {
          totalCourses: 0,
          activeCourses: 0,
          totalEnrollments: 0,
          totalRevenue: 0,
          averageRating: 0,
          featuredCourses: 0
        },
        eventStats: eventStats[0] || {
          totalEvents: 0,
          upcomingEvents: 0,
          ongoingEvents: 0,
          totalRegistrations: 0,
          featuredEvents: 0
        },
        testimonialStats: testimonialStats[0] || {
          totalTestimonials: 0,
          publishedTestimonials: 0,
          pendingTestimonials: 0,
          clientTestimonials: 0,
          studentTestimonials: 0,
          featuredTestimonials: 0
        },
        recentActivities: {
          recentUsers,
          recentCourses,
          recentEvents,
          pendingTestimonials
        }
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get all users (admin only)
// @route   GET /api/admin/users
// @access  Private (Admin)
router.get('/users', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('role').optional().isIn(['student', 'instructor', 'admin']).withMessage('Invalid role'),
  query('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
  query('search').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    let query = { isDeleted: { $ne: true } };

    if (req.query.role) {
      query.role = req.query.role;
    }

    if (req.query.status) {
      query.isActive = req.query.status === 'active';
    }

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update user (admin only)
// @route   PUT /api/admin/users/:id
// @access  Private (Admin)
router.put('/users/:id', [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('role').optional().isIn(['student', 'instructor', 'admin']).withMessage('Invalid role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  body('emailVerified').optional().isBoolean().withMessage('emailVerified must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deactivating themselves
    if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate your own account'
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete user (admin only)
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    // Soft delete
    user.isDeleted = true;
    await user.save();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get user details with enrollments and registrations
// @route   GET /api/admin/users/:id
// @access  Private (Admin)
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('enrolledCourses.courseId', 'title imageUrl price')
      .populate('registeredEvents.eventId', 'title img price');

    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private (Admin)
router.get('/stats', async (req, res) => {
  try {
    // Get monthly statistics for the last 12 months
    const monthlyStats = await Promise.all([
      // Monthly user registrations
      User.aggregate([
        {
          $match: {
            createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 11)) },
            isDeleted: { $ne: true }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),

      // Monthly course enrollments
      Course.aggregate([
        {
          $match: {
            isDeleted: { $ne: true }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            enrollments: { $sum: '$enrollments' },
            revenue: { $sum: { $multiply: ['$price', '$enrollments'] } }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),

      // Monthly event registrations
      Event.aggregate([
        {
          $match: {
            isDeleted: { $ne: true }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            registrations: { $sum: '$registrations' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        monthlyUserRegistrations: monthlyStats[0],
        monthlyCourseStats: monthlyStats[1],
        monthlyEventStats: monthlyStats[2]
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create default admin user
// @route   POST /api/admin/create-default-admin
// @access  Private (Admin)
router.post('/create-default-admin', async (req, res) => {
  try {
    // Check if default admin already exists
    const existingAdmin = await User.findOne({ 
      email: process.env.ADMIN_EMAIL || 'admin@instaiq.com' 
    });

    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Default admin already exists'
      });
    }

    // Create default admin
    const admin = await User.create({
      name: 'Admin',
      email: process.env.ADMIN_EMAIL || 'admin@instaiq.com',
      password: process.env.ADMIN_PASSWORD || 'admin123456',
      role: 'admin',
      isActive: true,
      emailVerified: true
    });

    res.status(201).json({
      success: true,
      message: 'Default admin created successfully',
      data: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('Create default admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
