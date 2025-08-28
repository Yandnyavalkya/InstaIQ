const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Event = require('../models/Event');
const User = require('../models/User');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all events
// @route   GET /api/events
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('category').optional().trim(),
  query('status').optional().isIn(['upcoming', 'ongoing', 'completed', 'cancelled']).withMessage('Invalid status'),
  query('search').optional().trim(),
  query('sort').optional().isIn(['fullDate', '-fullDate', 'priceAmount', '-priceAmount', 'registrations', '-registrations', 'createdAt', '-createdAt']).withMessage('Invalid sort field'),
  query('featured').optional().isBoolean().withMessage('Featured must be boolean'),
  query('popular').optional().isBoolean().withMessage('Popular must be boolean'),
  query('isOnline').optional().isBoolean().withMessage('isOnline must be boolean')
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

    // Status filter
    if (req.query.status) {
      query.status = req.query.status;
    } else {
      // Default to upcoming events
      query.status = { $in: ['upcoming', 'ongoing'] };
    }

    // Category filter
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Featured filter
    if (req.query.featured === 'true') {
      query.isFeatured = true;
    }

    // Popular filter
    if (req.query.popular === 'true') {
      query.isPopular = true;
    }

    // Online/Offline filter
    if (req.query.isOnline !== undefined) {
      query.isOnline = req.query.isOnline === 'true';
    }

    // Search filter
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    // Build sort
    let sort = { fullDate: 1 };
    if (req.query.sort) {
      sort = { [req.query.sort.replace('-', '')]: req.query.sort.startsWith('-') ? -1 : 1 };
    }

    const events = await Event.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('organizerId', 'name email');

    const total = await Event.countDocuments(query);

    // Add registration status for authenticated users
    if (req.user) {
      const user = await User.findById(req.user._id).populate('registeredEvents.eventId');
      events.forEach(event => {
        const registration = user.registeredEvents.find(r => r.eventId._id.toString() === event._id.toString());
        event.isRegistered = !!registration;
        if (registration) {
          event.registrationDate = registration.registeredAt;
          event.attended = registration.attended;
        }
      });
    }

    res.json({
      success: true,
      data: events,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizerId', 'name email profileImage');

    if (!event || event.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Increment view count
    event.viewCount += 1;
    await event.save();

    // Add registration status for authenticated users
    if (req.user) {
      const user = await User.findById(req.user._id).populate('registeredEvents.eventId');
      const registration = user.registeredEvents.find(r => r.eventId._id.toString() === event._id.toString());
      event.isRegistered = !!registration;
      if (registration) {
        event.registrationDate = registration.registeredAt;
        event.attended = registration.attended;
      }
    }

    res.json({
      success: true,
      data: event
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create event
// @route   POST /api/events
// @access  Private (Admin/Instructor)
router.post('/', protect, authorize('admin', 'instructor'), [
  body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('date').trim().notEmpty().withMessage('Date is required'),
  body('month').trim().notEmpty().withMessage('Month is required'),
  body('fullDate').isISO8601().withMessage('Full date must be a valid date'),
  body('time').trim().notEmpty().withMessage('Time is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('price').trim().notEmpty().withMessage('Price is required'),
  body('category').isIn(['Webinar', 'Bootcamp', 'Training', 'Workshop', 'Assessment', 'Seminar', 'Conference', 'Other']).withMessage('Invalid category'),
  body('img').trim().notEmpty().withMessage('Image URL is required'),
  body('organizer').trim().notEmpty().withMessage('Organizer is required'),
  body('isOnline').optional().isBoolean().withMessage('isOnline must be boolean'),
  body('meetingLink').optional().trim(),
  body('platform').optional().isIn(['Zoom', 'Google Meet', 'Microsoft Teams', 'Other']).withMessage('Invalid platform'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('agenda').optional().isArray().withMessage('Agenda must be an array'),
  body('speakers').optional().isArray().withMessage('Speakers must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const eventData = {
      ...req.body,
      organizerId: req.user.role === 'instructor' ? req.user._id : req.body.organizerId,
      priceAmount: req.body.price === 'Free' ? 0 : parseFloat(req.body.price.replace(/[^\d.]/g, '')) || 0
    };

    const event = await Event.create(eventData);

    res.status(201).json({
      success: true,
      data: event
    });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Admin/Instructor)
router.put('/:id', protect, authorize('admin', 'instructor'), [
  body('title').optional().trim().isLength({ min: 5, max: 100 }).withMessage('Title must be between 5 and 100 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('date').optional().trim().notEmpty().withMessage('Date is required'),
  body('month').optional().trim().notEmpty().withMessage('Month is required'),
  body('fullDate').optional().isISO8601().withMessage('Full date must be a valid date'),
  body('time').optional().trim().notEmpty().withMessage('Time is required'),
  body('location').optional().trim().notEmpty().withMessage('Location is required'),
  body('capacity').optional().isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('price').optional().trim().notEmpty().withMessage('Price is required'),
  body('category').optional().isIn(['Webinar', 'Bootcamp', 'Training', 'Workshop', 'Assessment', 'Seminar', 'Conference', 'Other']).withMessage('Invalid category'),
  body('img').optional().trim().notEmpty().withMessage('Image URL is required'),
  body('organizer').optional().trim().notEmpty().withMessage('Organizer is required'),
  body('isOnline').optional().isBoolean().withMessage('isOnline must be boolean'),
  body('meetingLink').optional().trim(),
  body('platform').optional().isIn(['Zoom', 'Google Meet', 'Microsoft Teams', 'Other']).withMessage('Invalid platform'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('features').optional().isArray().withMessage('Features must be an array'),
  body('agenda').optional().isArray().withMessage('Agenda must be an array'),
  body('speakers').optional().isArray().withMessage('Speakers must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if user can update this event
    if (req.user.role === 'instructor' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this event'
      });
    }

    // Update price amount if price is provided
    if (req.body.price) {
      req.body.priceAmount = req.body.price === 'Free' ? 0 : parseFloat(req.body.price.replace(/[^\d.]/g, '')) || 0;
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedEvent
    });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Admin/Instructor)
router.delete('/:id', protect, authorize('admin', 'instructor'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if user can delete this event
    if (req.user.role === 'instructor' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this event'
      });
    }

    // Soft delete
    event.isDeleted = true;
    await event.save();

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Register for event
// @route   POST /api/events/:id/register
// @access  Private
router.post('/:id/register', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event || event.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event is full
    if (event.registrations >= event.maxRegistrations) {
      return res.status(400).json({
        success: false,
        message: 'Event is full'
      });
    }

    // Check if registration is open
    if (!event.registrationOpen) {
      return res.status(400).json({
        success: false,
        message: 'Event registration is not open'
      });
    }

    const user = await User.findById(req.user._id);
    
    // Check if already registered
    const alreadyRegistered = user.registeredEvents.find(
      registration => registration.eventId.toString() === event._id.toString()
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'Already registered for this event'
      });
    }

    // Add registration
    user.registeredEvents.push({
      eventId: event._id,
      registeredAt: new Date()
    });

    // Increment event registrations
    event.registrations += 1;

    await Promise.all([user.save(), event.save()]);

    res.json({
      success: true,
      message: 'Successfully registered for event'
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Cancel event registration
// @route   DELETE /api/events/:id/register
// @access  Private
router.delete('/:id/register', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event || event.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    const user = await User.findById(req.user._id);
    
    // Check if registered
    const registrationIndex = user.registeredEvents.findIndex(
      registration => registration.eventId.toString() === event._id.toString()
    );

    if (registrationIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'Not registered for this event'
      });
    }

    // Remove registration
    user.registeredEvents.splice(registrationIndex, 1);

    // Decrement event registrations
    event.registrations = Math.max(0, event.registrations - 1);

    await Promise.all([user.save(), event.save()]);

    res.json({
      success: true,
      message: 'Registration cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get event categories
// @route   GET /api/events/categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await Event.distinct('category', { isDeleted: false });
    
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
