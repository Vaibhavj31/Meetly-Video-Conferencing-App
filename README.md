# Meetly – Real-Time Video Conferencing Platform

<p align="center">
  <strong>Connect. Communicate. Collaborate.</strong>
</p>

<p align="center">
  A full-stack video conferencing application featuring real-time video communication, audio controls, meeting rooms, and instant messaging.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-blue?logo=react" />
  <img src="https://img.shields.io/badge/Node.js-Backend-green?logo=node.js" />
  <img src="https://img.shields.io/badge/MySQL-Database-blue?logo=mysql" />
  <img src="https://img.shields.io/badge/WebRTC-Video%20Calling-orange" />
  <img src="https://img.shields.io/badge/Socket.IO-Real--Time-black?logo=socket.io" />
</p>

---

## Overview

**Meetly** is a full-stack real-time communication platform designed to make online meetings simple and accessible.

Users can create meeting rooms, invite participants through unique room IDs, communicate through live video and audio, and exchange messages using an integrated real-time chat system.

The application combines modern frontend technologies with backend APIs, WebRTC, and Socket.IO to provide an interactive meeting experience.

## Key Features

| Feature | Description |
|---|---|
| User Authentication | Secure registration and login using JWT authentication. |
| Meeting Creation | Create meeting rooms with unique room IDs. |
| Meeting Joining | Join existing rooms using a meeting ID. |
| Live Video Calling | Real-time peer-to-peer video communication using WebRTC. |
| Audio Controls | Mute and unmute the microphone. |
| Camera Controls | Turn the camera on and off. |
| Real-Time Chat | Exchange instant messages using Socket.IO. |
| Participant Information | Display participant names and media status. |
| Responsive UI | Clean and user-friendly application interface. |

## Technology Stack

### Frontend
- React.js
- Vite
- React Router DOM
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- MySQL
- JSON Web Tokens (JWT)
- bcryptjs

### Real-Time Communication
- **WebRTC** – Peer-to-peer audio and video communication.
- **Socket.IO** – Real-time messaging and WebRTC signaling.

## Project Screenshots

### 1. Meetly Dashboard

![Meetly Dashboard](screenshots/dashboard.jpeg)

### 2. Meeting Room

![Meetly Meeting Room](screenshots/meeting-room.jpeg)

### 3. Live Video Calling

![Meetly Video Calling](screenshots/video-call.jpeg)

### 4. Real-Time Chat

![Meetly Real-Time Chat](screenshots/chat.jpeg)

## Project Architecture

```text
Meetly/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── meetingController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── meetingRoutes.js
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
│
├── screenshots/
│   ├── dashboard.jpeg
│   ├── meeting-room.jpeg
│   ├── video-call.jpeg
│   └── chat.jpeg
│
├── .gitignore
└── README.md
```

## Installation and Setup

Follow these steps to run Meetly locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Vaibhavj31/Meetly-Video-Conferencing-App.git

cd Meetly-Video-Conferencing-App
```

### 2. Configure the Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE meetly_db;
```

The application requires the following tables:

- `users`
- `meetings`
- `meeting_participants`
- `meeting_messages`

Create these tables using the database schema from the project. Configure your MySQL credentials in the backend environment file.

### 3. Configure the Backend

Open a terminal:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=meetly_db
JWT_SECRET=YOUR_SECRET_KEY
CLIENT_URL=http://localhost:5173
```

Start the backend server:

```bash
npm start
```

Backend URL:

`http://localhost:5000`

### 4. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the application:

`http://localhost:5173`

## How to Use Meetly

1. Register an account or log in.
2. Create a new meeting room.
3. Copy and share the unique meeting ID with another participant.
4. Join the meeting using the shared ID.
5. Enable or disable your camera and microphone.
6. Communicate through live video, audio, and real-time chat.

## Future Enhancements

- Screen sharing functionality.
- Meeting recording.
- TURN server integration for improved connectivity.
- Support for larger group meetings.
- Meeting scheduling and calendar integration.

## Developer

**Vaibhav Jain**

B.Tech CSE Student | Java Developer | DSA Enthusiast

- GitHub: [@Vaibhavj31](https://github.com/Vaibhavj31)
- Project Repository: [Meetly – Video Conferencing App](https://github.com/Vaibhavj31/Meetly-Video-Conferencing-App)

## License

This project is developed for educational, learning, and portfolio purposes.