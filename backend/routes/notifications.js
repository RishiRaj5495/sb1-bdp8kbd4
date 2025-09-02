import express from "express";
import fetch from "node-fetch";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const router = express.Router();

// Send location notification
router.post("/send", async (req, res) => {
  try {
    const { sender, receiverEmails, location, message } = req.body;

    if (!sender || !receiverEmails || !location) {
      return res.status(400).json({ 
        error: "Sender, receivers, and location are required" 
      });
    }

    // Get receiver FCM tokens
    const receivers = await User.find({ 
      email: { $in: receiverEmails },
      isActive: true 
    });

    if (receivers.length === 0) {
      return res.status(404).json({ 
        error: "No active receivers found" 
      });
    }

    // Create Google Maps link with directions
    const directionsLink = `https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}&travelmode=driving`;
    
    // Create notification record
    const notification = new Notification({
      sender: {
        name: sender.name,
        email: sender.email
      },
      receivers: receivers.map(r => ({
        name: r.name,
        email: r.email,
        fcmToken: r.fcmToken
      })),
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        address: location.address
      },
      message: message || `${sender.name} shared their location with you`,
      locationLink: directionsLink,
      mapProvider: 'google'
    });

    await notification.save();

    // Send push notifications via FCM
    const fcmPromises = receivers.map(async (receiver) => {
      try {
        const response = await fetch("https://fcm.googleapis.com/fcm/send", {
          method: "POST",
          headers: {
            "Authorization": `key=${process.env.FCM_SERVER_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            to: receiver.fcmToken,
            notification: {
              title: "📍 New Location Shared",
              body: `${sender.name} shared their location with you`,
              icon: "/icons/icon-192.png",
              click_action: directionsLink,
              tag: `location-${notification._id}`
            },
            data: {
              type: "location_share",
              notificationId: notification._id.toString(),
              senderName: sender.name,
              locationLink: directionsLink,
              latitude: location.latitude.toString(),
              longitude: location.longitude.toString()
            }
          })
        });

        if (response.ok) {
          // Update delivery status
          await Notification.findOneAndUpdate(
            { 
              _id: notification._id,
              "receivers.fcmToken": receiver.fcmToken 
            },
            { 
              $set: { 
                "receivers.$.delivered": true,
                "receivers.$.deliveredAt": new Date()
              }
            }
          );
        }

        return response.ok;
      } catch (error) {
        console.error(`FCM send error for ${receiver.email}:`, error);
        return false;
      }
    });

    const results = await Promise.all(fcmPromises);
    const successCount = results.filter(Boolean).length;

    res.json({ 
      success: true, 
      notificationId: notification._id,
      locationLink: directionsLink,
      receiversCount: receivers.length,
      deliveredCount: successCount,
      message: `Location shared with ${successCount}/${receivers.length} receivers`
    });

  } catch (error) {
    console.error("Send notification error:", error);
    res.status(500).json({ 
      error: "Failed to send location notification",
      details: error.message 
    });
  }
});

// Get notification history
router.get("/history/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const { limit = 50, page = 1 } = req.query;

    const notifications = await Notification.find({
      $or: [
        { "sender.email": email },
        { "receivers.email": email }
      ],
      isActive: true
    })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Notification.countDocuments({
      $or: [
        { "sender.email": email },
        { "receivers.email": email }
      ],
      isActive: true
    });

    res.json({
      notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error("Get history error:", error);
    res.status(500).json({ 
      error: "Failed to fetch notification history",
      details: error.message 
    });
  }
});

// Mark notification as clicked
router.put("/:id/click", async (req, res) => {
  try {
    const { id } = req.params;
    const { userEmail } = req.body;

    await Notification.findOneAndUpdate(
      { 
        _id: id,
        "receivers.email": userEmail 
      },
      { 
        $set: { 
          "receivers.$.clicked": true,
          "receivers.$.clickedAt": new Date()
        }
      }
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Mark click error:", error);
    res.status(500).json({ 
      error: "Failed to mark notification as clicked",
      details: error.message 
    });
  }
});

export default router;