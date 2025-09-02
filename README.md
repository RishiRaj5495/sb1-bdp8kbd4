# 🚀 Hackathon Geo PWA

A Progressive Web App (PWA) for instant location sharing with push notifications, real-time tracking, and comprehensive history management.

![Geo Share PWA](https://images.pexels.com/photos/1366919/pexels-photo-1366919.jpeg?auto=compress&cs=tinysrgb&w=1200&h=600&fit=crop)

## ✨ Features

### 🎯 Core Functionality
- **Instant Location Sharing**: Share your real-time location with one click
- **Push Notifications**: Receivers get instant notifications via FCM
- **Interactive Maps**: Click to open Google Maps with turn-by-turn directions
- **Comprehensive History**: Track all sent and received location shares
- **Multi-User Support**: Share with multiple people simultaneously

### 📱 Progressive Web App
- **Installable**: Add to home screen on mobile and desktop
- **Offline Capable**: Works without internet connection
- **Background Sync**: Pending shares sync when connection returns
- **App Shortcuts**: Quick actions from home screen
- **Responsive Design**: Optimized for all device sizes

### 🎨 Premium Design
- **Apple-Level Aesthetics**: Clean, sophisticated design with attention to detail
- **Smooth Animations**: Micro-interactions and hover effects throughout
- **Modern UI**: Card-based layouts with gradients and shadows
- **Dark Mode Support**: Automatic theme switching based on system preference
- **Accessibility**: Full keyboard navigation and screen reader support

## 🛠 Technology Stack

### Frontend
- **Vanilla JavaScript**: Lightweight, no framework dependencies
- **PWA**: Service Worker, Web App Manifest, offline capabilities
- **CSS Variables**: Comprehensive design system with 8px spacing grid
- **Responsive Design**: Mobile-first approach with breakpoints
- **Web APIs**: Geolocation, Notifications, Service Worker

### Backend
- **Node.js + Express**: RESTful API server
- **MongoDB + Mongoose**: Document database with proper schemas
- **Firebase Cloud Messaging**: Push notification delivery
- **CORS Support**: Cross-origin request handling
- **Environment Configuration**: Secure environment variable management

## 📂 Project Structure

```
hackathon-geo-pwa/
├── backend/
│   ├── server.js                 # Main Express server
│   ├── package.json             # Backend dependencies
│   ├── .env.example             # Environment variables template
│   ├── models/
│   │   ├── User.js              # User schema with FCM tokens
│   │   └── Notification.js      # Notification tracking schema
│   └── routes/
│       ├── users.js             # User registration and management
│       └── notifications.js     # Location sharing and history
├── frontend/
│   ├── index.html               # Main PWA interface
│   ├── history.html             # Notification history page
│   ├── styles.css               # Comprehensive design system
│   ├── app.js                   # Main application logic
│   ├── history.js               # History page functionality
│   ├── manifest.json            # PWA configuration
│   └── service-worker.js        # Offline functionality
└── README.md                    # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- MongoDB running locally or Atlas connection
- Firebase project with FCM enabled

### 1. Clone & Setup
```bash
git clone <repository-url>
cd hackathon-geo-pwa
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and FCM server key
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
# Serve with any static server (e.g., Python, Live Server, etc.)
python -m http.server 3000
# OR use VS Code Live Server extension
```

### 4. Firebase Configuration

1. **Create Firebase Project**:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create new project
   - Enable Cloud Messaging

2. **Get Server Key**:
   - Project Settings → Cloud Messaging
   - Copy Server Key to `.env` file

3. **Web App Setup**:
   - Add web app to Firebase project
   - Get config keys for frontend integration

## 🔧 Environment Variables

Create `backend/.env` file:

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/hackathon-geo-pwa

# Firebase Cloud Messaging
FCM_SERVER_KEY=your_firebase_server_key_here

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

## 📡 API Endpoints

### Users
- `POST /api/users/register` - Register user with FCM token
- `GET /api/users` - Get all active users
- `PUT /api/users/:email/activity` - Update user activity

### Notifications
- `POST /api/notifications/send` - Send location notification
- `GET /api/notifications/history/:email` - Get user's notification history
- `PUT /api/notifications/:id/click` - Mark notification as clicked

## 🧪 Testing

### Manual Testing Checklist

#### Location Sharing
- [ ] User can register with name and email
- [ ] Location permission is requested appropriately
- [ ] Selected receivers get push notifications
- [ ] Google Maps link opens with correct coordinates
- [ ] Sharing works on mobile and desktop

#### PWA Features
- [ ] App can be installed on mobile
- [ ] Works offline after first load
- [ ] Service worker caches resources properly
- [ ] Install banner appears appropriately

#### History & Analytics
- [ ] All notifications are saved to database
- [ ] History page shows sent and received items
- [ ] Click tracking works correctly
- [ ] Pagination loads additional items

## 🎯 Hackathon Deployment

### Heroku Deployment (Backend)
```bash
# Install Heroku CLI
npm install -g heroku

# Login and create app
heroku login
heroku create geo-pwa-backend

# Set environment variables
heroku config:set MONGO_URI=your_atlas_uri
heroku config:set FCM_SERVER_KEY=your_fcm_key
heroku config:set NODE_ENV=production

# Deploy
git subtree push --prefix backend heroku main
```

### Netlify Deployment (Frontend)
```bash
# Build for production
npm run build

# Deploy to Netlify
# - Drag and drop dist/ folder to Netlify
# - Or connect GitHub repo for automatic deployments
```

### MongoDB Atlas Setup
1. Create free cluster at [MongoDB Atlas](https://cloud.mongodb.com/)
2. Create database user and get connection string
3. Update `MONGO_URI` in environment variables

## 🏆 Hackathon Presentation Tips

### Demo Script
1. **Setup** (30 seconds): Show user registration
2. **Core Feature** (60 seconds): Demonstrate location sharing
3. **Notifications** (30 seconds): Show push notification received
4. **History** (30 seconds): Browse through shared locations
5. **PWA** (30 seconds): Install app and show offline capability

### Key Talking Points
- **Real-world utility**: Useful for finding friends, emergency situations
- **Technical excellence**: Full-stack implementation with modern best practices
- **User experience**: Intuitive design with smooth interactions
- **Scalability**: Clean architecture ready for production deployment
- **Innovation**: PWA features provide native app experience

## 🎨 Design System

### Color Palette
- **Primary**: Blue (#0074D9) - Trust, reliability
- **Secondary**: Green (#22c55e) - Success, confirmation
- **Accent**: Orange (#f97316) - Attention, energy
- **Neutrals**: Gray scale for text and backgrounds

### Typography
- **Headings**: 700 weight, proper hierarchy
- **Body**: 400 weight, 1.6 line height
- **Interface**: 600 weight for buttons and labels

### Spacing
- **8px Grid**: Consistent spacing throughout
- **Mobile-first**: Responsive design with appropriate breakpoints

## 🔒 Security & Privacy

- **Location Data**: Only shared when explicitly requested
- **User Consent**: Clear permission requests for location and notifications
- **Data Retention**: Notifications expire after 24 hours
- **HTTPS**: Secure transmission of all data
- **Input Validation**: Server-side validation for all inputs

## 📈 Potential Enhancements

### Short Term
- **Real-time Updates**: WebSocket connection for live location tracking
- **Custom Messages**: Personalized messages with location shares
- **Location Groups**: Create groups for easier sharing
- **Map Previews**: Embedded map thumbnails in history

### Long Term
- **Live Tracking**: Continuous location sharing for specific duration
- **Arrival Notifications**: Alert when person reaches destination
- **Integration**: Calendar, contacts, and social media integration
- **Analytics**: Usage metrics and user behavior insights

## 👥 Team & Contributions

Perfect for hackathon teams of 2-4 people:
- **Frontend Developer**: UI/UX, PWA features, responsive design
- **Backend Developer**: API development, database design, FCM integration
- **Full-Stack Developer**: End-to-end feature implementation
- **Designer/PM**: User research, design system, presentation

## 📄 License

MIT License - See LICENSE file for details

---

**Built with ❤️ for hackathons** - Ready to impress judges with production-quality code and beautiful design!