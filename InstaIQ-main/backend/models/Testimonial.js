const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  role: {
    type: String,
    required: [true, 'Please provide a role'],
    trim: true,
    maxlength: [100, 'Role cannot be more than 100 characters']
  },
  company: {
    type: String,
    trim: true,
    maxlength: [100, 'Company cannot be more than 100 characters']
  },
  course: {
    type: String,
    trim: true,
    maxlength: [200, 'Course cannot be more than 200 characters']
  },
  content: {
    type: String,
    required: [true, 'Please provide testimonial content'],
    maxlength: [1000, 'Content cannot be more than 1000 characters']
  },
  image: {
    type: String,
    required: [true, 'Please provide an image']
  },
  type: {
    type: String,
    enum: ['client', 'student'],
    required: [true, 'Please specify testimonial type']
  },
  status: {
    type: String,
    enum: ['pending', 'published', 'rejected'],
    default: 'pending'
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 5
  },
  featured: {
    type: Boolean,
    default: false
  },
  verified: {
    type: Boolean,
    default: false
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  linkedin: {
    type: String,
    trim: true
  },
  website: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  industry: {
    type: String,
    trim: true
  },
  experience: {
    type: String,
    enum: ['student', '1-3 years', '4-6 years', '7-10 years', '10+ years']
  },
  placementCompany: {
    type: String,
    trim: true
  },
  placementYear: {
    type: Number
  },
  package: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    maxlength: [500, 'Rejection reason cannot be more than 500 characters']
  },
  viewCount: {
    type: Number,
    default: 0
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for search functionality
testimonialSchema.index({ 
  name: 'text', 
  content: 'text', 
  company: 'text',
  course: 'text',
  tags: 'text'
});

// Virtual for full name with role
testimonialSchema.virtual('fullNameWithRole').get(function() {
  if (this.type === 'client') {
    return `${this.name} - ${this.role} at ${this.company}`;
  } else {
    return `${this.name} - ${this.role}`;
  }
});

// Virtual for display title
testimonialSchema.virtual('displayTitle').get(function() {
  if (this.type === 'client') {
    return `${this.role} at ${this.company}`;
  } else {
    return this.course || this.role;
  }
});

// Method to approve testimonial
testimonialSchema.methods.approve = function(adminId) {
  this.status = 'published';
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  this.rejectionReason = undefined;
};

// Method to reject testimonial
testimonialSchema.methods.reject = function(adminId, reason) {
  this.status = 'rejected';
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  this.rejectionReason = reason;
};

// Pre-save middleware to handle status changes
testimonialSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'published') {
    this.approvedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Testimonial', testimonialSchema);
