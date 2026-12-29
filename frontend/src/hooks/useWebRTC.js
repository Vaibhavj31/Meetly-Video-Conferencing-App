
import { useEffect, useRef, useState } from "react";
import socket from "../services/socket";

const ICE_SERVERS = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" }
    ]
};

function useWebRTC() {
    const [localStream, setLocalStream] = useState(null);
    const [remoteStreams, setRemoteStreams] = useState({});
    const [remoteNames, setRemoteNames] = useState({});
    const [remoteMediaStatus, setRemoteMediaStatus] = useState({});
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [mediaError, setMediaError] = useState("");

    const peersRef = useRef(new Map());
    const localStreamRef = useRef(null);
    const pendingCandidatesRef = useRef(new Map());

    const mediaReadyRef = useRef(null);
    const resolveMediaReadyRef = useRef(null);

    if (!mediaReadyRef.current) {
        mediaReadyRef.current = new Promise(resolve => {
            resolveMediaReadyRef.current = resolve;
        });
    }

    // Get camera and microphone
    useEffect(() => {
        let active = true;

        const startMedia = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });

                if (!active) {
                    stream.getTracks().forEach(track => track.stop());
                    return;
                }

                localStreamRef.current = stream;
                setLocalStream(stream);

                resolveMediaReadyRef.current(stream);

                peersRef.current.forEach(peer => {
                    stream.getTracks().forEach(track => {
                        peer.addTrack(track, stream);
                    });
                });

            } catch (error) {
                console.error("Camera/microphone error:", error);

                setMediaError(
                    "Camera or microphone access denied. Please allow permissions."
                );

                resolveMediaReadyRef.current(null);
            }
        };

        startMedia();

        return () => {
            active = false;

            localStreamRef.current?.getTracks().forEach(track => {
                track.stop();
            });

            peersRef.current.forEach(peer => peer.close());
            peersRef.current.clear();
            localStreamRef.current = null;
        };
    }, []);

    // Create peer connection
    const createPeer = (remoteId) => {
        if (peersRef.current.has(remoteId)) {
            return peersRef.current.get(remoteId);
        }

        const peer = new RTCPeerConnection(ICE_SERVERS);

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                peer.addTrack(track, localStreamRef.current);
            });
        }

        peer.onicecandidate = event => {
            if (event.candidate) {
                socket.emit("webrtc-ice-candidate", {
                    to: remoteId,
                    candidate: event.candidate
                });
            }
        };

        peer.ontrack = event => {
            const stream = event.streams[0];

            if (stream) {
                setRemoteStreams(prev => ({
                    ...prev,
                    [remoteId]: stream
                }));
            }
        };

        peer.onconnectionstatechange = () => {
            if (
                peer.connectionState === "failed" ||
                peer.connectionState === "closed"
            ) {
                setRemoteStreams(prev => {
                    const updated = { ...prev };
                    delete updated[remoteId];
                    return updated;
                });
            }
        };

        peersRef.current.set(remoteId, peer);

        return peer;
    };

    // Process queued ICE candidates
    const addPendingCandidates = async (remoteId, peer) => {
        const candidates = pendingCandidatesRef.current.get(remoteId) || [];

        for (const candidate of candidates) {
            try {
                await peer.addIceCandidate(candidate);
            } catch (error) {
                console.error("ICE candidate error:", error);
            }
        }

        pendingCandidatesRef.current.delete(remoteId);
    };

    // Create offer
    const makeOffer = async (remoteId) => {
        try {
            await mediaReadyRef.current;

            const peer = createPeer(remoteId);

            if (peer.signalingState !== "stable") return;

            const offer = await peer.createOffer();
            await peer.setLocalDescription(offer);

            socket.emit("webrtc-offer", {
                to: remoteId,
                offer
            });

        } catch (error) {
            console.error("Offer error:", error);
        }
    };

    // Handle incoming offer
    const handleOffer = async ({ from, offer }) => {
        try {
            await mediaReadyRef.current;

            const peer = createPeer(from);

            await peer.setRemoteDescription(
                new RTCSessionDescription(offer)
            );

            await addPendingCandidates(from, peer);

            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);

            socket.emit("webrtc-answer", {
                to: from,
                answer
            });

        } catch (error) {
            console.error("Incoming offer error:", error);
        }
    };

    // Handle answer
    const handleAnswer = async ({ from, answer }) => {
        try {
            const peer = peersRef.current.get(from);

            if (!peer) return;

            await peer.setRemoteDescription(
                new RTCSessionDescription(answer)
            );

            await addPendingCandidates(from, peer);

        } catch (error) {
            console.error("Incoming answer error:", error);
        }
    };

    // Handle ICE candidates
    const handleCandidate = async ({ from, candidate }) => {
        try {
            const peer = peersRef.current.get(from);

            if (peer?.remoteDescription) {
                await peer.addIceCandidate(
                    new RTCIceCandidate(candidate)
                );
            } else {
                const pending =
                    pendingCandidatesRef.current.get(from) || [];

                pending.push(new RTCIceCandidate(candidate));
                pendingCandidatesRef.current.set(from, pending);
            }

        } catch (error) {
            console.error("ICE candidate error:", error);
        }
    };

    // WebRTC signaling and participant listeners
    useEffect(() => {
        const handleExistingParticipants = (participants) => {
            participants.forEach(participant => {
                const { socketId, name } = participant;

                setRemoteNames(prev => ({
                    ...prev,
                    [socketId]: name
                }));

                setRemoteMediaStatus(prev => ({
                    ...prev,
                    [socketId]: {
                        isMuted: participant.isMuted ?? false,
                        cameraOff: participant.cameraOff ?? false
                    }
                }));

                if (socket.id > socketId) {
                    makeOffer(socketId);
                }
            });
        };

        const handleUserJoined = ({ socketId, name }) => {
            setRemoteNames(prev => ({
                ...prev,
                [socketId]: name
            }));

            setRemoteMediaStatus(prev => ({
                ...prev,
                [socketId]: {
                    isMuted: false,
                    cameraOff: false
                }
            }));

            if (socket.id > socketId) {
                makeOffer(socketId);
            }
        };

        // Receive microphone and camera status
        const handleParticipantMediaStatus = ({
            socketId,
            isMuted,
            cameraOff
        }) => {
            setRemoteMediaStatus(prev => ({
                ...prev,
                [socketId]: {
                    isMuted,
                    cameraOff
                }
            }));
        };

        const handleUserLeft = ({ socketId }) => {
            const peer = peersRef.current.get(socketId);

            if (peer) {
                peer.close();
                peersRef.current.delete(socketId);
            }

            pendingCandidatesRef.current.delete(socketId);

            setRemoteStreams(prev => {
                const updated = { ...prev };
                delete updated[socketId];
                return updated;
            });

            setRemoteNames(prev => {
                const updated = { ...prev };
                delete updated[socketId];
                return updated;
            });

            setRemoteMediaStatus(prev => {
                const updated = { ...prev };
                delete updated[socketId];
                return updated;
            });
        };

        socket.on("existing-participants", handleExistingParticipants);
        socket.on("user-joined", handleUserJoined);
        socket.on("participant-media-status", handleParticipantMediaStatus);
        socket.on("webrtc-offer", handleOffer);
        socket.on("webrtc-answer", handleAnswer);
        socket.on("webrtc-ice-candidate", handleCandidate);
        socket.on("user-left", handleUserLeft);

        return () => {
            socket.off("existing-participants", handleExistingParticipants);
            socket.off("user-joined", handleUserJoined);
            socket.off("participant-media-status", handleParticipantMediaStatus);
            socket.off("webrtc-offer", handleOffer);
            socket.off("webrtc-answer", handleAnswer);
            socket.off("webrtc-ice-candidate", handleCandidate);
            socket.off("user-left", handleUserLeft);
        };
    }, []);

    // Toggle microphone
    const toggleMic = () => {
        const nextMuted = !isMuted;

        localStreamRef.current?.getAudioTracks().forEach(track => {
            track.enabled = !nextMuted;
        });

        setIsMuted(nextMuted);

        socket.emit("participant-media-status", {
            isMuted: nextMuted,
            cameraOff: isCameraOff
        });
    };

    // Toggle camera
    const toggleCamera = () => {
        const nextCameraOff = !isCameraOff;

        localStreamRef.current?.getVideoTracks().forEach(track => {
            track.enabled = !nextCameraOff;
        });

        setIsCameraOff(nextCameraOff);

        socket.emit("participant-media-status", {
            isMuted,
            cameraOff: nextCameraOff
        });
    };

    return {
        localStream,
        remoteStreams,
        remoteNames,
        remoteMediaStatus,
        isMuted,
        isCameraOff,
        mediaError,
        toggleMic,
        toggleCamera
    };
}

export default useWebRTC;
