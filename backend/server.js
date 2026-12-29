
const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
require("dotenv").config();

const { pool, connectDB } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");

const app = express();
const server = http.createServer(app);

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/meetings", meetingRoutes);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL,
        methods: ["GET", "POST"],
        credentials: true
    }
});

app.get("/", (req, res) => {
    res.json({ message: "Welcome to Meetly API!" });
});

// Socket authentication
io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication required"));
        }

        socket.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
});

io.on("connection", (socket) => {
    console.log("Authenticated user connected:", socket.user.id);

    // Join meeting room
    socket.on("join-room", async (roomId) => {
        try {
            const [meetings] = await pool.execute(
                "SELECT id FROM meetings WHERE room_id = ?",
                [roomId]
            );

            if (meetings.length === 0) {
                return socket.emit("room-error", {
                    message: "Meeting not found"
                });
            }

            const meetingId = meetings[0].id;

            const [members] = await pool.execute(
                "SELECT id FROM meeting_participants WHERE meeting_id = ? AND user_id = ?",
                [meetingId, socket.user.id]
            );

            if (members.length === 0) {
                return socket.emit("room-error", {
                    message: "You are not a member of this meeting"
                });
            }

            // Get current user's name
            const [currentUsers] = await pool.execute(
                "SELECT name FROM users WHERE id = ?",
                [socket.user.id]
            );

            if (currentUsers.length === 0) {
                return socket.emit("room-error", {
                    message: "User account not found"
                });
            }

            socket.name = currentUsers[0].name;
            socket.isMuted = false;
            socket.cameraOff = false;

            // Leave previous room if switching meetings
            if (socket.roomId && socket.roomId !== roomId) {
                socket.leave(socket.roomId);
            }

            // Get participants already connected to this room
            const existingSocketIds = [
                ...(io.sockets.adapter.rooms.get(roomId) || [])
            ].filter(id => id !== socket.id);

            const existingParticipants = existingSocketIds.map(socketId => {
                const participantSocket = io.sockets.sockets.get(socketId);

                return {
                    socketId,
                    name: participantSocket?.name || "Participant",
                    isMuted: participantSocket?.isMuted ?? false,
                    cameraOff: participantSocket?.cameraOff ?? false
                };
            });

            socket.join(roomId);
            socket.meetingId = meetingId;
            socket.roomId = roomId;

            // Send existing participants with their names and media status
            socket.emit("existing-participants", existingParticipants);

            // Notify existing participants about the new user
            socket.to(roomId).emit("user-joined", {
                socketId: socket.id,
                name: socket.name,
                isMuted: socket.isMuted,
                cameraOff: socket.cameraOff
            });

            // Load chat history
            const [messages] = await pool.execute(
                `SELECT mm.id, mm.user_id, mm.message, mm.created_at, u.name
                 FROM meeting_messages mm
                 JOIN users u ON mm.user_id = u.id
                 WHERE mm.meeting_id = ?
                 ORDER BY mm.created_at ASC
                 LIMIT 100`,
                [meetingId]
            );

            socket.emit("room-joined", { messages });

        } catch (error) {
            console.error("Join room error:", error);
            socket.emit("room-error", {
                message: "Could not join meeting"
            });
        }
    });

    // Real-time microphone and camera status
    socket.on("participant-media-status", (data) => {
        if (!socket.roomId) return;

        const isMuted = data?.isMuted;
        const cameraOff = data?.cameraOff;

        if (
            typeof isMuted !== "boolean" ||
            typeof cameraOff !== "boolean"
        ) {
            return;
        }

        socket.isMuted = isMuted;
        socket.cameraOff = cameraOff;

        socket.to(socket.roomId).emit("participant-media-status", {
            socketId: socket.id,
            isMuted,
            cameraOff
        });
    });

    // Real-time chat
    socket.on("send-message", async (data) => {
        try {
            if (!socket.roomId || !socket.meetingId) return;

            const message = String(data?.message || "").trim();

            if (!message || message.length > 1000) return;

            const [result] = await pool.execute(
                "INSERT INTO meeting_messages (meeting_id, user_id, message) VALUES (?, ?, ?)",
                [socket.meetingId, socket.user.id, message]
            );

            const chatMessage = {
                id: result.insertId,
                user_id: socket.user.id,
                name: socket.name || "Participant",
                message,
                created_at: new Date()
            };

            io.to(socket.roomId).emit("new-message", chatMessage);

        } catch (error) {
            console.error("Send message error:", error);
        }
    });

    // WebRTC: Send video offer
    socket.on("webrtc-offer", ({ to, offer }) => {
        if (!socket.roomId || !to || !offer) return;

        if (io.sockets.sockets.get(to)?.roomId !== socket.roomId) return;

        io.to(to).emit("webrtc-offer", {
            from: socket.id,
            offer
        });
    });

    // WebRTC: Send video answer
    socket.on("webrtc-answer", ({ to, answer }) => {
        if (!socket.roomId || !to || !answer) return;

        if (io.sockets.sockets.get(to)?.roomId !== socket.roomId) return;

        io.to(to).emit("webrtc-answer", {
            from: socket.id,
            answer
        });
    });

    // WebRTC: Exchange ICE candidates
    socket.on("webrtc-ice-candidate", ({ to, candidate }) => {
        if (!socket.roomId || !to || !candidate) return;

        if (io.sockets.sockets.get(to)?.roomId !== socket.roomId) return;

        io.to(to).emit("webrtc-ice-candidate", {
            from: socket.id,
            candidate
        });
    });

    // Participant disconnect
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.user.id);

        if (socket.roomId) {
            socket.to(socket.roomId).emit("user-left", {
                socketId: socket.id
            });
        }
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    server.listen(PORT, () => {
        console.log(`Meetly server running on port ${PORT}`);
    });
};

startServer();

module.exports = { app, server, io };
