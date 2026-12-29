
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Send, ArrowLeft, Video, Copy, Users } from "lucide-react";
import socket from "../services/socket";
import { useAuth } from "../context/AuthContext";
import useWebRTC from "../hooks/useWebRTC";
import VideoPlayer from "../components/VideoPlayer";
import MeetingControls from "../components/MeetingControls";

function MeetingRoom() {
    const { roomId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [connected, setConnected] = useState(false);
    const [copied, setCopied] = useState(false);

    const {
        localStream,
        remoteStreams,
        remoteNames,
        remoteMediaStatus,
        isMuted,
        isCameraOff,
        mediaError,
        toggleMic,
        toggleCamera
    } = useWebRTC();

    useEffect(() => {
        const token = localStorage.getItem("meetly_token");

        socket.auth = { token };

        const handleConnect = () => {
            setConnected(true);
            socket.emit("join-room", roomId);
        };

        const handleRoomJoined = (data) => {
            setMessages(data.messages || []);
        };

        const handleNewMessage = (data) => {
            setMessages(prev => [...prev, data]);
        };

        const handleRoomError = (data) => {
            alert(data.message);
            navigate("/dashboard");
        };

        const handleDisconnect = () => {
            setConnected(false);
        };

        socket.on("connect", handleConnect);
        socket.on("room-joined", handleRoomJoined);
        socket.on("new-message", handleNewMessage);
        socket.on("room-error", handleRoomError);
        socket.on("disconnect", handleDisconnect);

        socket.connect();

        if (socket.connected) {
            handleConnect();
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("room-joined", handleRoomJoined);
            socket.off("new-message", handleNewMessage);
            socket.off("room-error", handleRoomError);
            socket.off("disconnect", handleDisconnect);
            socket.disconnect();
        };
    }, [roomId, navigate]);

    const copyRoomId = async () => {
        try {
            await navigator.clipboard.writeText(roomId);
            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch (error) {
            console.error("Could not copy room ID:", error);
            alert("Could not copy Room ID");
        }
    };

    const sendMessage = (e) => {
        e.preventDefault();

        if (!message.trim() || !connected) return;

        socket.emit("send-message", {
            roomId,
            message: message.trim()
        });

        setMessage("");
    };

    const leaveMeeting = () => {
        navigate("/dashboard");
    };

    return (
        <div className="meeting-page">
            <header className="meeting-header">
                <button
                    className="back-dashboard-btn"
                    onClick={leaveMeeting}
                >
                    <ArrowLeft size={18} />
                    <span>Dashboard</span>
                </button>

                <div className="meeting-brand">
                    <h2><Video size={22} /> Meetly</h2>

                    <span>Room: {roomId}</span>

                    <button
                        className="copy-room-btn"
                        onClick={copyRoomId}
                    >
                        <Copy size={14} />
                        {copied ? "Copied!" : "Copy ID"}
                    </button>
                </div>

                <div className="meeting-info">
                    <span className="participant-count">
                        <Users size={17} />
                        {Object.keys(remoteStreams).length + 1} Participants
                    </span>

                    <span className={connected ? "online-status" : "offline-status"}>
                        {connected ? "Connected" : "Connecting..."}
                    </span>
                </div>
            </header>

            <main className="meeting-layout">
                <section className="video-section">
                    <div className="video-grid">
                        <VideoPlayer
                            stream={localStream}
                            name={user?.name || "You"}
                            muted={true}
                            isLocal={true}
                            cameraOff={isCameraOff}
                            isMuted={isMuted}
                        />

                        {Object.entries(remoteStreams).map(([id, stream]) => (
                            <VideoPlayer
                                key={id}
                                stream={stream}
                                name={remoteNames[id] || "Participant"}
                                cameraOff={remoteMediaStatus[id]?.cameraOff || false}
                                isMuted={remoteMediaStatus[id]?.isMuted || false}
                            />
                        ))}
                    </div>

                    {mediaError && (
                        <div className="media-error">
                            {mediaError}
                        </div>
                    )}

                    <MeetingControls
                        isMuted={isMuted}
                        isCameraOff={isCameraOff}
                        toggleMic={toggleMic}
                        toggleCamera={toggleCamera}
                        leaveMeeting={leaveMeeting}
                    />
                </section>

                <section className="chat-panel">
                    <h3>Meeting Chat</h3>

                    <div className="chat-messages">
                        {messages.length === 0 && (
                            <p className="empty-chat">
                                No messages yet. Say hello!
                            </p>
                        )}

                        {messages.map((msg, index) => (
                            <div
                                key={msg.id || index}
                                className={`chat-message ${
                                    msg.user_id === user?.id ? "my-message" : ""
                                }`}
                            >
                                <strong>{msg.name}</strong>
                                <p>{msg.message}</p>
                                <small>
                                    {msg.created_at
                                        ? new Date(msg.created_at).toLocaleTimeString()
                                        : "Just now"}
                                </small>
                            </div>
                        ))}
                    </div>

                    <form className="chat-form" onSubmit={sendMessage}>
                        <input
                            value={message}
                            onChange={e => setMessage(e.target.value)}
                            placeholder="Type a message..."
                            maxLength={1000}
                        />

                        <button
                            type="submit"
                            disabled={!connected || !message.trim()}
                        >
                            <Send size={19} />
                        </button>
                    </form>
                </section>
            </main>
        </div>
    );
}

export default MeetingRoom;
