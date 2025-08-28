const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('enrolledCourses.courseId', 'title imageUrl price')
      .populate('registeredEvents.eventId', 'title img price');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('phone').optional().trim(),
  body('dateOfBirth').optional().isISO8601().withMessage('Invalid date format'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('address.street').optional().trim(),
  body('address.city').optional().trim(),
  body('address.state').optional().trim(),
  body('address.zipCode').optional().trim(),
  body('address.country').optional().trim(),
  body('education.institution').optional().trim(),
  body('education.degree').optional().trim(),
  body('education.field').optional().trim(),
  body('education.graduationYear').optional().isInt({ min: 1900, max: new Date().getFullYear() }).withMessage('Invalid graduation year'),
  body('profileImage').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields
    const fieldsToUpdate = ['name', 'phone', 'dateOfBirth', 'gender', 'address', 'education', 'profileImage'];
    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    const updatedUser = await user.save();

    res.json({
      success: true,
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        dateOfBirth: updatedUser.dateOfBirth,
        gender: updatedUser.gender,
        address: updatedUser.address,
        education: updatedUser.education,
        profileImage: updatedUser.profileImage
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get user enrollments
// @route   GET /api/users/enrollments
// @access  Private
router.get('/enrollments', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('enrolledCourses.courseId', 'title imageUrl price duration category instructor');

    res.json({
      success: true,
      data: user.enrolledCourses
    });
  } catch (error) {
    console.error('Get enrollments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get user event registrations
// @route   GET /api/users/registrations
// @access  Private
router.get('/registrations', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('registeredEvents.eventId', 'title img price date month time location');

    res.json({
      success: true,
      data: user.registeredEvents
    });
  } catch (error) {
    console.error('Get registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update course progress
// @route   PUT /api/users/enrollments/:courseId/progress
// @access  Private
router.put('/enrollments/:courseId/progress', protect, [
  body('progress').isInt({ min: 0, max: 100 }).withMessage('Progress must be between 0 and 100'),
  body('completed').optional().isBoolean().withMessage('Completed must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { courseId } = req.params;
    const { progress, completed } = req.body;

    const user = await User.findById(req.user._id);
    const enrollment = user.enrolledCourses.find(
      e => e.courseId.toString() === courseId
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Course enrollment not found'
      });
    }

    enrollment.progress = progress;
    if (completed !== undefined) {
      enrollment.completed = completed;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Progress updated successfully',
      data: enrollment
    });
  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Mark event as attended
// @route   PUT /api/users/registrations/:eventId/attend
// @access  Private
router.put('/registrations/:eventId/attend', protect, async (req, res) => {
  try {
    const { eventId } = req.params;

    const user = await User.findById(req.user._id);
    const registration = user.registeredEvents.find(
      r => r.eventId.toString() === eventId
    );

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Event registration not found'
      });
    }

    registration.attended = true;
    await user.save();

    res.json({
      success: true,
      message: 'Event marked as attended',
      data: registration
    });
  } catch (error) {
    console.error('Mark attended error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
