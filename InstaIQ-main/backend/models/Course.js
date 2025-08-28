const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a course title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a course description'],
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [200, 'Short description cannot be more than 200 characters']
  },
  price: {
    type: Number,
    required: [true, 'Please provide a price'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative']
  },
  duration: {
    type: String,
    required: [true, 'Please provide course duration']
  },
  category: {
    type: String,
    required: [true, 'Please provide a category'],
    enum: ['Aptitude', 'Technical', 'Mock Test', 'Assessment', 'Communication', 'Interview Prep', 'Other']
  },
  instructor: {
    type: String,
    required: [true, 'Please provide instructor name']
  },
  instructorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  imageUrl: {
    type: String,
    required: [true, 'Please provide a course image']
  },
  bannerImage: {
    type: String
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'draft'],
    default: 'active'
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  language: {
    type: String,
    default: 'English'
  },
  tags: [{
    type: String,
    trim: true
  }],
  features: [{
    type: String,
    trim: true
  }],
  syllabus: [{
    title: String,
    description: String,
    duration: String,
    videoUrl: String
  }],
  requirements: [{
    type: String,
    trim: true
  }],
  learningOutcomes: [{
    type: String,
    trim: true
  }],
  enrollments: {
    type: Number,
    default: 0
  },
  maxEnrollments: {
    type: Number,
    default: 1000
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalRatings: {
    type: Number,
    default: 0
  },
  reviews: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: [500, 'Review comment cannot be more than 500 characters']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isFeatured: {
    type: Boolean,
    default: false
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  discountPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  discountEndDate: {
    type: Date
  },
  certificateIncluded: {
    type: Boolean,
    default: false
  },
  lifetimeAccess: {
    type: Boolean,
    default: true
  },
  mobileAccess: {
    type: Boolean,
    default: true
  },
  assignments: {
    type: Boolean,
    default: false
  },
  certificate: {
    type: Boolean,
    default: false
  },
  downloadableContent: {
    type: Boolean,
    default: false
  },
  accessDuration: {
    type: Number, // in days, 0 means lifetime
    default: 0
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  enrollmentStartDate: {
    type: Date
  },
  enrollmentEndDate: {
    type: Date
  },
  seoTitle: {
    type: String,
    maxlength: [60, 'SEO title cannot be more than 60 characters']
  },
  seoDescription: {
    type: String,
    maxlength: [160, 'SEO description cannot be more than 160 characters']
  },
  seoKeywords: [{
    type: String,
    trim: true
  }],
  viewCount: {
    type: Number,
    default: 0
  },
  shareCount: {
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
courseSchema.index({ 
  title: 'text', 
  description: 'text', 
  category: 'text',
  tags: 'text'
});

// Virtual for discounted price
courseSchema.virtual('discountedPrice').get(function() {
  if (this.discountPercentage > 0 && this.discountEndDate > new Date()) {
    return this.price - (this.price * this.discountPercentage / 100);
  }
  return this.price;
});

// Virtual for enrollment percentage
courseSchema.virtual('enrollmentPercentage').get(function() {
  return (this.enrollments / this.maxEnrollments) * 100;
});

// Method to update rating
courseSchema.methods.updateRating = function() {
  if (this.reviews.length > 0) {
    const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
    this.rating = totalRating / this.reviews.length;
    this.totalRatings = this.reviews.length;
  }
};

// Pre-save middleware to update rating
courseSchema.pre('save', function(next) {
  this.updateRating();
  next();
});

module.exports = mongoose.model('Course', courseSchema);
