import express from "express";
import User from "../models/User.js";

const router = express.Router();

// Register or update user FCM token
router.post("/register", async (req, res) => {
  try {
    const { name, email, fcmToken } = req.body;

    if (!name || !email || !fcmToken) {
      return res.status(400).json({ 
        error: "Name, email, and FCM token are required" 
      });
    }

    const user = await User.findOneAndUpdate(
      { email },
      { 
        name, 
        email, 
        fcmToken, 
        lastSeen: new Date(),
        isActive: true 
      },
      { 
        upsert: true, 
        new: true 
      }
    );

    res.json({ 
      success: true, 
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error("User registration error:", error);
    res.status(500).json({ 
      error: "Failed to register user",
      details: error.message 
    });
  }
});

// Get all active users
router.get("/", async (req, res) => {
  try {
    const users = await User.find({ isActive: true })
      .select("name email")
      .sort({ name: 1 });
    
    res.json(users);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ 
      error: "Failed to fetch users",
      details: error.message 
    });
  }
});

// Update user activity
router.put("/:email/activity", async (req, res) => {
  try {
    const { email } = req.params;
    
    await User.findOneAndUpdate(
      { email },
      { lastSeen: new Date() }
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Update activity error:", error);
    res.status(500).json({ 
      error: "Failed to update activity",
      details: error.message 
    });
  }
});

export default router;