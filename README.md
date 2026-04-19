# FuelFind Pro

India's Smart Petrol Pump Network — A web application to find nearby fuel stations, manage availability, and access emergency services.

![FuelFind Pro](https://img.shields.io/badge/Version-1.0.0-orange?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## 📋 Overview

**FuelFind Pro** is a responsive web application that connects users with nearby petrol pumps in India. It offers two distinct interfaces:

| Role | Capabilities |
|------|--------------|
| **User** | Search nearby pumps, filter by fuel type, call pump owners, get directions, access emergency services |
| **Owner** | Register fuel station, manage availability status, update pump details |

---

## ✨ Features

### 🔐 Authentication
- Separate login/register flows for Users and Owners
- Local storage-based session management
- Password visibility toggle
- Role-based access control

### 🛣️ User Dashboard
- **Search** — Find pumps by name or location
- **Filters** — Filter by fuel type (Petrol, Diesel, CNG, All Fuels)
- **Availability** — Quick visual indicator for open/closed stations
- **Distance** — Display distance from user location
- **Timing** — Operating hours for each station

### 📞 User Actions
- **Call Pump** — Direct phone call to pump owner
- **Get Directions** — Open location in maps
- **Locate Me** — Get user's current GPS location

### 🚨 Emergency Services
- One-tap emergency modal with quick-access tiles
- Emergency contacts: Police, Ambulance, Fire, Roadside Assistance
- Copy contact numbers, open in dialer, or share via WhatsApp

### 🏪 Owner Dashboard
- Register new fuel station
- Set availability status (Open/Closed)
- Manage pump details (name, address, phone, timing, fuel types)
- View listing preview

### 🎨 UI/UX
- Dark theme with glassmorphism effects
- Responsive design (Mobile → Tablet → Desktop)
- Smooth animations and transitions
- Custom fonts: Syne (headings) + DM Sans (body)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **HTML** | Semantic HTML5 |
| **CSS** | Custom CSS with CSS Variables |
| **JavaScript** | Vanilla JS (ES6+) |
| **Storage** | localStorage (client-side) |
| **Fonts** | Google Fonts (Syne, DM Sans) |

---

## 📁 Project Structure

```
FuelFind/
├── index.html    # Main HTML structure with all screens
├── app.js        # Application logic, routing, authentication
├── style.css     # Styling, animations, responsive breakpoints
└── README.md     # This file
```

---

## 🚀 Getting Started

### 1. Clone the Repository
```bash
git clone <repository-url>
cd FuelFind
```

### 2. Open in Browser
Simply open `index.html` in any modern web browser:

```bash
# Using VS Code Live Server
npx serve .

# Or directly
start index.html
```

### 3. Usage Flow

**For Users:**
1. Select "I'm a User" on splash screen
2. Register or login
3. Search for nearby fuel stations
4. Use filters to narrow results
5. Call, get directions, or access emergency services

**For Owners:**
1. Select "I'm an Owner" on splash screen
2. Register your fuel station
3. Manage availability and pump details
4. View how your listing appears to users

---

## 📱 Responsive Breakpoints

| Device | Width |
|--------|-------|
| Mobile | 320px – 767px |
| Tablet | 768px – 1199px |
| Desktop | 1200px+ |

---

## 🔧 Configuration

### Sample Data
The app includes pre-loaded sample pump data in `app.js`:

```javascript
const pumpsData = [
  { id:1, name:"Star Petrol Pump", location:"Gandhi Chowk, Nagpur", ... },
  { id:2, name:"Hindustan Fuel Station", location:"Ring Road, Wardha", ... },
  // ... more stations
];
```

### Data Storage
- **Users**: Stored in `localStorage` under key `ff_users`
- **Session**: Stored in `localStorage` under key `ff_session`

> **Note**: In Phase 2, this will be replaced with a MongoDB API backend.

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 🙌 Acknowledgments

- Font: [Syne](https://fonts.google.com/specimen/Syne) & [DM Sans](https://fonts.google.com/specimen/DM+Sans) by Google Fonts
- Icons: Native emoji and Unicode symbols