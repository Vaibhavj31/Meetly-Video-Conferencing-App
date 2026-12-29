
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    PhoneOff
} from "lucide-react";

function MeetingControls({
    isMuted,
    isCameraOff,
    toggleMic,
    toggleCamera,
    leaveMeeting
}) {
    return (
        <div className="meeting-controls">
            <button
                className={isMuted ? "control-button disabled-control" : "control-button"}
                onClick={toggleMic}
                title={isMuted ? "Turn microphone on" : "Mute microphone"}
            >
                {isMuted ? <MicOff /> : <Mic />}
                <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            <button
                className={isCameraOff ? "control-button disabled-control" : "control-button"}
                onClick={toggleCamera}
                title={isCameraOff ? "Turn camera on" : "Turn camera off"}
            >
                {isCameraOff ? <VideoOff /> : <Video />}
                <span>{isCameraOff ? "Camera On" : "Camera Off"}</span>
            </button>

            <button
                className="control-button leave-control"
                onClick={leaveMeeting}
                title="Leave meeting"
            >
                <PhoneOff />
                <span>Leave</span>
            </button>
        </div>
    );
}

export default MeetingControls;
