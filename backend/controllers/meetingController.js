
const { pool } = require("../config/db");
const { randomUUID } = require("crypto");

const createMeeting = async (req, res) => {
    try {
        const { title } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: "Meeting title is required" });
        }

        const roomId = randomUUID().slice(0, 8);

        const [result] = await pool.execute(
            "INSERT INTO meetings (room_id, title, host_id) VALUES (?, ?, ?)",
            [roomId, title.trim(), req.user.id]
        );

        await pool.execute(
            "INSERT INTO meeting_participants (meeting_id, user_id) VALUES (?, ?)",
            [result.insertId, req.user.id]
        );

        res.status(201).json({
            message: "Meeting created successfully",
            meeting: {
                id: result.insertId,
                room_id: roomId,
                title: title.trim()
            }
        });
    } catch (error) {
        console.error("Create meeting error:", error);
        res.status(500).json({ message: "Could not create meeting" });
    }
};

const joinMeeting = async (req, res) => {
    try {
        const { room_id } = req.body;

        if (!room_id) {
            return res.status(400).json({ message: "Room ID is required" });
        }

        const [meetings] = await pool.execute(
            "SELECT * FROM meetings WHERE room_id = ?",
            [room_id]
        );

        if (meetings.length === 0) {
            return res.status(404).json({ message: "Meeting not found" });
        }

        const meeting = meetings[0];

        await pool.execute(
            "INSERT IGNORE INTO meeting_participants (meeting_id, user_id) VALUES (?, ?)",
            [meeting.id, req.user.id]
        );

        res.json({
            message: "Joined meeting successfully",
            meeting: {
                id: meeting.id,
                room_id: meeting.room_id,
                title: meeting.title
            }
        });
    } catch (error) {
        console.error("Join meeting error:", error);
        res.status(500).json({ message: "Could not join meeting" });
    }
};

const getMyMeetings = async (req, res) => {
    try {
        const [meetings] = await pool.execute(
            `SELECT m.id, m.room_id, m.title, m.host_id, m.created_at
             FROM meetings m
             INNER JOIN meeting_participants mp ON m.id = mp.meeting_id
             WHERE mp.user_id = ?
             ORDER BY m.created_at DESC`,
            [req.user.id]
        );

        res.json({ meetings });
    } catch (error) {
        console.error("Fetch meetings error:", error);
        res.status(500).json({ message: "Could not fetch meetings" });
    }
};

module.exports = { createMeeting, joinMeeting, getMyMeetings };
