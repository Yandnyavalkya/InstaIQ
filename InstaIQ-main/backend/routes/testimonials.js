const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Testimonial = require('../models/Testimonial');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all testimonials
// @route   GET /api/testimonials
// @access  Public
router.get('/', [
  query('type').optional().isIn(['client', 'student']).withMessage('Invalid type'),
  query('status').optional().isIn(['pending', 'published', 'rejected']).withMessage('Invalid status'),
  query('featured').optional().isBoolean().withMessage('Featured must be boolean'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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
    let query = { isDeleted: false };

    // Type filter
    if (req.query.type) {
      query.type = req.query.type;
    }

    // Status filter - for public access, only show published
    if (req.user && req.user.role === 'admin') {
      if (req.query.status) {
        query.status = req.query.status;
      }
    } else {
      query.status = 'published';
    }

    // Featured filter
    if (req.query.featured === 'true') {
      query.featured = true;
    }

    const testimonials = await Testimonial.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('approvedBy', 'name');

    const total = await Testimonial.countDocuments(query);

    res.json({
      success: true,
      data: testimonials,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get testimonials error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single testimonial
// @route   GET /api/testimonials/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id)
      .populate('approvedBy', 'name');

    if (!testimonial || testimonial.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    // Check if user can view this testimonial
    if (testimonial.status !== 'published' && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    // Increment view count
    testimonial.viewCount += 1;
    await testimonial.save();

    res.json({
      success: true,
      data: testimonial
    });
  } catch (error) {
    console.error('Get testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create testimonial
// @route   POST /api/testimonials
// @access  Public (for submissions)
router.post('/', [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('role').trim().isLength({ min: 2, max: 100 }).withMessage('Role must be between 2 and 100 characters'),
  body('content').trim().isLength({ min: 10, max: 1000 }).withMessage('Content must be between 10 and 1000 characters'),
  body('image').trim().notEmpty().withMessage('Image URL is required'),
  body('type').isIn(['client', 'student']).withMessage('Invalid type'),
  body('company').optional().trim().isLength({ max: 100 }).withMessage('Company cannot exceed 100 characters'),
  body('course').optional().trim().isLength({ max: 200 }).withMessage('Course cannot exceed 200 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('phone').optional().trim(),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const testimonialData = {
      ...req.body,
      status: 'pending' // All new testimonials start as pending
    };

    const testimonial = await Testimonial.create(testimonialData);

    res.status(201).json({
      success: true,
      data: testimonial,
      message: 'Testimonial submitted successfully and is pending approval'
    });
  } catch (error) {
    console.error('Create testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update testimonial
// @route   PUT /api/testimonials/:id
// @access  Private (Admin)
router.put('/:id', protect, authorize('admin'), [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('role').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Role must be between 2 and 100 characters'),
  body('content').optional().trim().isLength({ min: 10, max: 1000 }).withMessage('Content must be between 10 and 1000 characters'),
  body('image').optional().trim().notEmpty().withMessage('Image URL is required'),
  body('type').optional().isIn(['client', 'student']).withMessage('Invalid type'),
  body('company').optional().trim().isLength({ max: 100 }).withMessage('Company cannot exceed 100 characters'),
  body('course').optional().trim().isLength({ max: 200 }).withMessage('Course cannot exceed 200 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('phone').optional().trim(),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('status').optional().isIn(['pending', 'published', 'rejected']).withMessage('Invalid status'),
  body('featured').optional().isBoolean().withMessage('Featured must be boolean'),
  body('verified').optional().isBoolean().withMessage('Verified must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    const updatedTestimonial = await Testimonial.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('approvedBy', 'name');

    res.json({
      success: true,
      data: updatedTestimonial
    });
  } catch (error) {
    console.error('Update testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete testimonial
// @route   DELETE /api/testimonials/:id
// @access  Private (Admin)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    // Soft delete
    testimonial.isDeleted = true;
    await testimonial.save();

    res.json({
      success: true,
      message: 'Testimonial deleted successfully'
    });
  } catch (error) {
    console.error('Delete testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Approve testimonial
// @route   PUT /api/testimonials/:id/approve
// @access  Private (Admin)
router.put('/:id/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    testimonial.approve(req.user._id);
    await testimonial.save();

    res.json({
      success: true,
      message: 'Testimonial approved successfully',
      data: testimonial
    });
  } catch (error) {
    console.error('Approve testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Reject testimonial
// @route   PUT /api/testimonials/:id/reject
// @access  Private (Admin)
router.put('/:id/reject', protect, authorize('admin'), [
  body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Rejection reason must be between 5 and 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    testimonial.reject(req.user._id, req.body.reason);
    await testimonial.save();

    res.json({
      success: true,
      message: 'Testimonial rejected successfully',
      data: testimonial
    });
  } catch (error) {
    console.error('Reject testimonial error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Toggle featured status
// @route   PUT /api/testimonials/:id/toggle-featured
// @access  Private (Admin)
router.put('/:id/toggle-featured', protect, authorize('admin'), async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    testimonial.featured = !testimonial.featured;
    await testimonial.save();

    res.json({
      success: true,
      message: `Testimonial ${testimonial.featured ? 'featured' : 'unfeatured'} successfully`,
      data: testimonial
    });
  } catch (error) {
    console.error('Toggle featured error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Mark testimonial as helpful
// @route   POST /api/testimonials/:id/helpful
// @access  Public
router.post('/:id/helpful', async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial || testimonial.isDeleted || testimonial.status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found'
      });
    }

    testimonial.helpfulCount += 1;
    await testimonial.save();

    res.json({
      success: true,
      message: 'Thank you for your feedback',
      data: { helpfulCount: testimonial.helpfulCount }
    });
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get testimonial statistics
// @route   GET /api/testimonials/stats
// @access  Private (Admin)
router.get('/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const stats = await Testimonial.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          published: {
            $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
          },
          featured: {
            $sum: { $cond: ['$featured', 1, 0] }
          },
          client: {
            $sum: { $cond: [{ $eq: ['$type', 'client'] }, 1, 0] }
          },
          student: {
            $sum: { $cond: [{ $eq: ['$type', 'student'] }, 1, 0] }
          },
          totalViews: { $sum: '$viewCount' },
          totalHelpful: { $sum: '$helpfulCount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: stats[0] || {
        total: 0,
        published: 0,
        pending: 0,
        rejected: 0,
        featured: 0,
        client: 0,
        student: 0,
        totalViews: 0,
        totalHelpful: 0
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

module.exports = router;
