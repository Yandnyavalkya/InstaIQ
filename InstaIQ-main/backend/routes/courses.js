const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Course = require('../models/Course');
const User = require('../models/User');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('category').optional().trim(),
  query('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
  query('priceMin').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  query('priceMax').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  query('search').optional().trim(),
  query('sort').optional().isIn(['price', '-price', 'rating', '-rating', 'enrollments', '-enrollments', 'createdAt', '-createdAt']).withMessage('Invalid sort field'),
  query('featured').optional().isBoolean().withMessage('Featured must be boolean'),
  query('popular').optional().isBoolean().withMessage('Popular must be boolean')
], optionalAuth, async (req, res) => {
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
    let query = { status: 'active', isDeleted: false };

    // Category filter
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Level filter
    if (req.query.level) {
      query.level = req.query.level;
    }

    // Price range filter
    if (req.query.priceMin || req.query.priceMax) {
      query.price = {};
      if (req.query.priceMin) query.price.$gte = parseFloat(req.query.priceMin);
      if (req.query.priceMax) query.price.$lte = parseFloat(req.query.priceMax);
    }

    // Featured filter
    if (req.query.featured === 'true') {
      query.isFeatured = true;
    }

    // Popular filter
    if (req.query.popular === 'true') {
      query.isPopular = true;
    }

    // Search filter
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    // Build sort
    let sort = { createdAt: -1 };
    if (req.query.sort) {
      sort = { [req.query.sort.replace('-', '')]: req.query.sort.startsWith('-') ? -1 : 1 };
    }

    const courses = await Course.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('instructorId', 'name email');

    const total = await Course.countDocuments(query);

    // Add enrollment status for authenticated users
    if (req.user) {
      const user = await User.findById(req.user._id).populate('enrolledCourses.courseId');
      courses.forEach(course => {
        const enrollment = user.enrolledCourses.find(e => e.courseId._id.toString() === course._id.toString());
        course.isEnrolled = !!enrollment;
        if (enrollment) {
          course.enrollmentProgress = enrollment.progress;
          course.enrollmentCompleted = enrollment.completed;
        }
      });
    }

    res.json({
      success: true,
      data: courses,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single course
// @route   GET /api/courses/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructorId', 'name email profileImage')
      .populate('reviews.userId', 'name profileImage');

    if (!course || course.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Increment view count
    course.viewCount += 1;
    await course.save();

    // Add enrollment status for authenticated users
    if (req.user) {
      const user = await User.findById(req.user._id).populate('enrolledCourses.courseId');
      const enrollment = user.enrolledCourses.find(e => e.courseId._id.toString() === course._id.toString());
      course.isEnrolled = !!enrollment;
      if (enrollment) {
        course.enrollmentProgress = enrollment.progress;
        course.enrollmentCompleted = enrollment.completed;
      }
    }

    res.json({
      success: true,
      data: course
    });
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create course
// @route   POST /api/courses
// @access  Private (Admin/Instructor)
router.post('/', protect, authorize('admin', 'instructor'), [
  body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('duration').trim().notEmpty().withMessage('Duration is required'),
  body('category').isIn(['Aptitude', 'Technical', 'Mock Test', 'Assessment', 'Communication', 'Interview Prep', 'Other']).withMessage('Invalid category'),
  body('instructor').trim().notEmpty().withMessage('Instructor is required'),
  body('imageUrl').trim().notEmpty().withMessage('Image URL is required'),
  body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
  body('language').optional().trim(),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('requirements').optional().isArray().withMessage('Requirements must be an array'),
  body('learningOutcomes').optional().isArray().withMessage('Learning outcomes must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const courseData = {
      ...req.body,
      instructorId: req.user.role === 'instructor' ? req.user._id : req.body.instructorId
    };

    const course = await Course.create(courseData);

    res.status(201).json({
      success: true,
      data: course
    });
  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Private (Admin/Instructor)
router.put('/:id', protect, authorize('admin', 'instructor'), [
  body('title').optional().trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('duration').optional().trim().notEmpty().withMessage('Duration is required'),
  body('category').optional().isIn(['Aptitude', 'Technical', 'Mock Test', 'Assessment', 'Communication', 'Interview Prep', 'Other']).withMessage('Invalid category'),
  body('instructor').optional().trim().notEmpty().withMessage('Instructor is required'),
  body('imageUrl').optional().trim().notEmpty().withMessage('Image URL is required'),
  body('level').optional().isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid level'),
  body('language').optional().trim(),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('requirements').optional().isArray().withMessage('Requirements must be an array'),
  body('learningOutcomes').optional().isArray().withMessage('Learning outcomes must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user can update this course
    if (req.user.role === 'instructor' && course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this course'
      });
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedCourse
    });
  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Private (Admin/Instructor)
router.delete('/:id', protect, authorize('admin', 'instructor'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user can delete this course
    if (req.user.role === 'instructor' && course.instructorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this course'
      });
    }

    // Soft delete
    course.isDeleted = true;
    await course.save();

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Enroll in course
// @route   POST /api/courses/:id/enroll
// @access  Private
router.post('/:id/enroll', protect, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || course.isDeleted || course.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not available'
      });
    }

    const user = await User.findById(req.user._id);
    
    // Check if already enrolled
    const alreadyEnrolled = user.enrolledCourses.find(
      enrollment => enrollment.courseId.toString() === course._id.toString()
    );

    if (alreadyEnrolled) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }

    // Add enrollment
    user.enrolledCourses.push({
      courseId: course._id,
      enrolledAt: new Date()
    });

    // Increment course enrollments
    course.enrollments += 1;

    await Promise.all([user.save(), course.save()]);

    res.json({
      success: true,
      message: 'Successfully enrolled in course'
    });
  } catch (error) {
    console.error('Enroll error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Add course review
// @route   POST /api/courses/:id/reviews
// @access  Private
router.post('/:id/reviews', protect, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 500 }).withMessage('Comment cannot exceed 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const course = await Course.findById(req.params.id);
    if (!course || course.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user is enrolled
    const user = await User.findById(req.user._id);
    const isEnrolled = user.enrolledCourses.find(
      enrollment => enrollment.courseId.toString() === course._id.toString()
    );

    if (!isEnrolled) {
      return res.status(400).json({
        success: false,
        message: 'Must be enrolled to review this course'
      });
    }

    // Check if already reviewed
    const alreadyReviewed = course.reviews.find(
      review => review.userId.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: 'Already reviewed this course'
      });
    }

    // Add review
    course.reviews.push({
      userId: req.user._id,
      rating: req.body.rating,
      comment: req.body.comment
    });

    await course.save();

    res.json({
      success: true,
      message: 'Review added successfully'
    });
  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get course categories
// @route   GET /api/courses/categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await Course.distinct('category', { status: 'active', isDeleted: false });
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
