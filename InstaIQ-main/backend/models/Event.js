const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide an event title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide an event description'],
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [200, 'Short description cannot be more than 200 characters']
  },
  date: {
    type: String,
    required: [true, 'Please provide event date']
  },
  month: {
    type: String,
    required: [true, 'Please provide event month']
  },
  fullDate: {
    type: Date,
    required: [true, 'Please provide full event date']
  },
  time: {
    type: String,
    required: [true, 'Please provide event time']
  },
  location: {
    type: String,
    required: [true, 'Please provide event location']
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  capacity: {
    type: Number,
    required: [true, 'Please provide event capacity'],
    min: [1, 'Capacity must be at least 1']
  },
  price: {
    type: String,
    required: [true, 'Please provide event price']
  },
  priceAmount: {
    type: Number,
    default: 0
  },
  category: {
    type: String,
    required: [true, 'Please provide event category'],
    enum: ['Webinar', 'Bootcamp', 'Training', 'Workshop', 'Assessment', 'Seminar', 'Conference', 'Other']
  },
  img: {
    type: String,
    required: [true, 'Please provide event image']
  },
  bannerImage: {
    type: String
  },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  organizer: {
    type: String,
    required: [true, 'Please provide organizer name']
  },
  organizerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  tags: [{
    type: String,
    trim: true
  }],
  features: [{
    type: String,
    trim: true
  }],
  agenda: [{
    time: String,
    title: String,
    description: String,
    speaker: String
  }],
  speakers: [{
    name: String,
    designation: String,
    company: String,
    bio: String,
    image: String
  }],
  registrations: {
    type: Number,
    default: 0
  },
  maxRegistrations: {
    type: Number,
    default: 1000
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  meetingLink: {
    type: String
  },
  meetingPassword: {
    type: String
  },
  platform: {
    type: String,
    enum: ['Zoom', 'Google Meet', 'Microsoft Teams', 'Other']
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  registrationStartDate: {
    type: Date
  },
  registrationEndDate: {
    type: Date
  },
  earlyBirdEndDate: {
    type: Date
  },
  earlyBirdPrice: {
    type: String
  },
  earlyBirdPriceAmount: {
    type: Number
  },
  certificateIncluded: {
    type: Boolean,
    default: false
  },
  materialsIncluded: {
    type: Boolean,
    default: false
  },
  refreshmentsIncluded: {
    type: Boolean,
    default: false
  },
  parkingAvailable: {
    type: Boolean,
    default: false
  },
  wheelchairAccessible: {
    type: Boolean,
    default: false
  },
  ageRestriction: {
    minAge: Number,
    maxAge: Number
  },
  dressCode: {
    type: String
  },
  whatToBring: [{
    type: String,
    trim: true
  }],
  cancellationPolicy: {
    type: String,
    maxlength: [500, 'Cancellation policy cannot be more than 500 characters']
  },
  refundPolicy: {
    type: String,
    maxlength: [500, 'Refund policy cannot be more than 500 characters']
  },
  termsAndConditions: {
    type: String,
    maxlength: [1000, 'Terms and conditions cannot be more than 1000 characters']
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
eventSchema.index({ 
  title: 'text', 
  description: 'text', 
  category: 'text',
  tags: 'text'
});

// Virtual for registration percentage
eventSchema.virtual('registrationPercentage').get(function() {
  return (this.registrations / this.maxRegistrations) * 100;
});

// Virtual for available spots
eventSchema.virtual('availableSpots').get(function() {
  return this.maxRegistrations - this.registrations;
});

// Virtual for is full
eventSchema.virtual('isFull').get(function() {
  return this.registrations >= this.maxRegistrations;
});

// Virtual for registration open
eventSchema.virtual('registrationOpen').get(function() {
  const now = new Date();
  const startDate = this.registrationStartDate || new Date(0);
  const endDate = this.registrationEndDate || new Date(8640000000000000); // Max date
  return now >= startDate && now <= endDate && !this.isFull;
});

// Virtual for early bird available
eventSchema.virtual('earlyBirdAvailable').get(function() {
  if (!this.earlyBirdEndDate) return false;
  return new Date() <= this.earlyBirdEndDate;
});

module.exports = mongoose.model('Event', eventSchema);
