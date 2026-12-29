
import { useEffect, useRef } from "react";
import { VideoOff, MicOff } from "lucide-react";

function VideoPlayer({
    stream,
    name,
    muted = false,
    isLocal = false,
    cameraOff = false,
    isMuted = false
}) {
    const videoRef = useRef(null);

    const initial = name?.charAt(0)?.toUpperCase() || "U";
    const showPlaceholder = cameraOff || !stream;

    useEffect(() => {
        const video = videoRef.current;

        if (video && stream && !cameraOff) {
            video.srcObject = stream;

            video.play().catch(error => {
                console.error("Video playback error:", error);
            });
        }

        return () => {
            if (video) {
                video.srcObject = null;
            }
        };
    }, [stream, cameraOff, showPlaceholder]);

    return (
        <div className="video-player">
            {showPlaceholder ? (
                <div className="video-placeholder-small camera-disabled">
                    <div className="participant-avatar">
                        {initial}
                    </div>

                    <span className="camera-off-icon">
                        <VideoOff size={17} />
                    </span>
                </div>
            ) : (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={muted}
                />
            )}

            <div className="video-name">
                <span className="video-participant-name">
                    {name} {isLocal ? "(You)" : ""}
                </span>

                {isMuted && (
                    <span className="video-mic-muted">
                        <MicOff size={15} />
                    </span>
                )}
            </div>
        </div>
    );
}

export default VideoPlayer;
