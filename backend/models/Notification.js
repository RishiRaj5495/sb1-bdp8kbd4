import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  sender: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true
    }
  },
  receivers: [{
    name: String,
    email: String,
    fcmToken: String,
    delivered: {
      type: Boolean,
      default: false
    },
    deliveredAt: Date,
    clicked: {
      type: Boolean,
      default: false
    },
    clickedAt: Date
  }],
  location: {
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    accuracy: Number,
    address: String
  },
  message: {
    type: String,
    default: "shared their location with you",
    maxlength: 500
  },
  locationLink: {
    type: String,
    required: true
  },
  mapProvider: {
    type: String,
    enum: ['google', 'mapbox', 'apple'],
    default: 'google'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
  }
}, {
  timestamps: true
});

notificationSchema.index({ "sender.email": 1 });
notificationSchema.index({ "receivers.email": 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Notification", notificationSchema);