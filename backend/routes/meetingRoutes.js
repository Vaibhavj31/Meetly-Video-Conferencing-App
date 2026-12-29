
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    createMeeting,
    joinMeeting,
    getMyMeetings
} = require("../controllers/meetingController");

router.post("/create", authMiddleware, createMeeting);
router.post("/join", authMiddleware, joinMeeting);
router.get("/my", authMiddleware, getMyMeetings);

module.exports = router;
