"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import {
  Room,
  RemoteParticipant,
  LocalParticipant,
  Track,
  ConnectionState,
  RoomEvent,
  RemoteTrackPublication,
  RemoteTrack,
  LocalTrackPublication,
  LocalTrack,
  Participant,
  TrackPublication,
} from "livekit-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  MessageSquare,
  Users,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { motion } from "framer-motion";

interface PatientMeetingRoomProps {
  room: Room;
  token: string;
  wsUrl: string;
  onLeave: () => void;
  patientName: string;
  doctorName: string;
}

interface ParticipantInfo {
  participant: Participant;
  videoTrack?: Track;
  audioTrack?: Track;
}

export default function PatientMeetingRoom({
  room,
  token,
  wsUrl,
  onLeave,
  patientName,
  doctorName,
}: PatientMeetingRoomProps) {
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    room.state
  );
  const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
  const [localParticipant, setLocalParticipant] =
    useState<LocalParticipant | null>(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    Array<{
      sender: string;
      message: string;
      timestamp: Date;
    }>
  >([]);
  const [newMessage, setNewMessage] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const containerRef = useRef<HTMLDivElement>(null);

  // Get local media stream for immediate display
  useEffect(() => {
    const getLocalMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          console.log("🎥 Local stream attached to video element");
        }
      } catch (error) {
        console.error("Failed to get local media:", error);
      }
    };

    getLocalMedia();

    return () => {
      // Cleanup will be handled when localStream changes
    };
  }, []);

  // Cleanup local stream when component unmounts
  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [localStream]);

  // Connect to room
  useEffect(() => {
    const connectToRoom = async () => {
      try {
        await room.connect(wsUrl, token);
        setLocalParticipant(room.localParticipant);

        // Enable camera and microphone by default
        await room.localParticipant.enableCameraAndMicrophone();

        console.log("🎥 Camera and microphone enabled, waiting for tracks...");

        // Wait a bit for tracks to be published
        setTimeout(async () => {
          updateParticipants();
          console.log(
            "Local participant tracks:",
            room.localParticipant.getTrackPublications()
          );

          // Debug: Check if video track exists
          const videoPublication = room.localParticipant.getTrackPublication(
            Track.Source.Camera
          );
          console.log("🎥 Video publication:", videoPublication);

          if (videoPublication?.track) {
            console.log("🎥 Video track found, attaching to element");
            if (localVideoRef.current) {
              localVideoRef.current.srcObject = null; // Clear existing stream
              videoPublication.track.attach(localVideoRef.current);
            }
          } else {
            console.log(
              "🎥 No video track found, attempting manual publish..."
            );

            // Fallback: Manually publish camera track if it wasn't auto-published
            try {
              if (localStream) {
                const videoTrack = localStream.getVideoTracks()[0];
                if (videoTrack) {
                  console.log("🎥 Publishing video track manually...");
                  await room.localParticipant.publishTrack(videoTrack, {
                    source: Track.Source.Camera,
                    name: "camera",
                  });
                }
              }
            } catch (error) {
              console.error(
                "🎥 Failed to manually publish video track:",
                error
              );
            }
          }
        }, 2000); // Increased timeout to 2 seconds

        console.log("Connected to LiveKit room:", room.name);
      } catch (error) {
        console.error("Failed to connect to room:", error);
      }
    };

    connectToRoom();

    // Room event listeners
    room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
      console.log("Connection state changed:", state);
      setConnectionState(state);
    });

    room.on(
      RoomEvent.ParticipantConnected,
      (participant: RemoteParticipant) => {
        console.log("Participant connected:", participant.identity);
        updateParticipants();
      }
    );

    room.on(
      RoomEvent.ParticipantDisconnected,
      (participant: RemoteParticipant) => {
        console.log("Participant disconnected:", participant.identity);
        cleanupParticipantAudio(participant.sid);
        updateParticipants();
      }
    );

    room.on(
      RoomEvent.TrackSubscribed,
      (
        track: RemoteTrack,
        publication: RemoteTrackPublication,
        participant: RemoteParticipant
      ) => {
        console.log(
          "🎬 Patient: Track subscribed:",
          track.kind,
          participant.identity
        );

        // Subscribe to all video qualities for better reliability
        if (
          track.kind === Track.Kind.Video &&
          publication instanceof RemoteTrackPublication
        ) {
          publication.setSubscribed(true);
          console.log("🎬 Patient: Explicitly subscribed to video track");
        }

        updateParticipants();
        attachTrack(track, participant);
      }
    );

    room.on(
      RoomEvent.TrackUnsubscribed,
      (
        track: RemoteTrack,
        _publication: RemoteTrackPublication,
        participant: RemoteParticipant
      ) => {
        console.log("Track unsubscribed:", track.kind, participant.identity);
        updateParticipants();
        detachTrack(track);
      }
    );

    room.on(
      RoomEvent.LocalTrackPublished,
      (publication: LocalTrackPublication, participant: LocalParticipant) => {
        console.log(
          "🎬 Local track published:",
          publication.kind,
          publication.source,
          "for participant:",
          participant.identity
        );

        // Attach the track immediately if it's a video track
        if (publication.track) {
          attachLocalTrack(publication.track);
        }

        updateParticipants();
      }
    );

    // Add track muted/unmuted event listeners
    room.on(
      RoomEvent.TrackMuted,
      (publication: TrackPublication, participant: Participant) => {
        console.log(
          `Track muted: ${publication.kind} for ${participant.identity}`
        );
        if (participant === room.localParticipant) {
          updateLocalTrackStates();
        }
        updateParticipants();
      }
    );

    room.on(
      RoomEvent.TrackUnmuted,
      (publication: TrackPublication, participant: Participant) => {
        console.log(
          `Track unmuted: ${publication.kind} for ${participant.identity}`
        );
        if (participant === room.localParticipant) {
          updateLocalTrackStates();
        }
        updateParticipants();
      }
    );

    room.on(
      RoomEvent.DataReceived,
      (payload: Uint8Array, participant?: RemoteParticipant) => {
        const message = new TextDecoder().decode(payload);
        try {
          const data = JSON.parse(message);
          if (data.type === "chat") {
            setChatMessages((prev) => [
              ...prev,
              {
                sender: participant?.identity || "Unknown",
                message: data.message,
                timestamp: new Date(),
              },
            ]);
          }
        } catch (error) {
          console.error("Failed to parse data message:", error);
        }
      }
    );

    return () => {
      room.disconnect();
      // Cleanup all audio elements created by this component
      const audioElements = document.querySelectorAll('audio[id^="audio-"]');
      audioElements.forEach((audioElement) => {
        console.log(`🔊 Patient: Cleaning up audio element on unmount`);
        audioElement.remove();
      });
    };
  }, [room, token, wsUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ensure video tracks are attached when participant or video refs change
  useEffect(() => {
    if (localParticipant && localVideoRef.current) {
      const videoPublication = localParticipant.getTrackPublication(
        Track.Source.Camera
      );
      const videoTrack = videoPublication?.track;

      console.log("🎥 Checking local video track:");
      console.log("  - Publication:", videoPublication);
      console.log("  - Track:", videoTrack);
      console.log("  - Video element:", localVideoRef.current);

      if (videoTrack && videoTrack.kind === Track.Kind.Video) {
        console.log(
          "🎥 Attaching local video track to element (replacing local stream)"
        );
        // Clear the srcObject first to avoid conflicts
        localVideoRef.current.srcObject = null;
        videoTrack.attach(localVideoRef.current);
      } else {
        console.log(
          "🎥 No local video track available yet, keeping local stream"
        );
        // Keep showing the local stream until LiveKit track is available
        if (localStream && !localVideoRef.current.srcObject) {
          localVideoRef.current.srcObject = localStream;
        }
      }
    }
  }, [localParticipant, localStream]);

  const updateParticipants = () => {
    const participantInfos: ParticipantInfo[] = [];

    console.log("🔄 Updating participants...");
    console.log("🔄 Room:", room);
    console.log("🔄 Local participant:", room.localParticipant);

    // Add local participant
    if (room.localParticipant) {
      const localVideoTrack = room.localParticipant.getTrackPublication(
        Track.Source.Camera
      )?.track;
      const localAudioTrack = room.localParticipant.getTrackPublication(
        Track.Source.Microphone
      )?.track;

      console.log("🔄 Local video track:", localVideoTrack);
      console.log("🔄 Local audio track:", localAudioTrack);

      participantInfos.push({
        participant: room.localParticipant,
        videoTrack: localVideoTrack,
        audioTrack: localAudioTrack,
      });

      // Attach local video track to video element
      if (localVideoTrack && localVideoRef.current) {
        console.log("🔄 Attaching local video track in updateParticipants");
        localVideoTrack.attach(localVideoRef.current);
      }
    }

    // Add remote participants
    room.remoteParticipants.forEach((participant) => {
      const remoteVideoTrack = participant.getTrackPublication(
        Track.Source.Camera
      )?.track;
      const remoteAudioTrack = participant.getTrackPublication(
        Track.Source.Microphone
      )?.track;

      participantInfos.push({
        participant,
        videoTrack: remoteVideoTrack,
        audioTrack: remoteAudioTrack,
      });

      // Attach remote video track to video element
      if (remoteVideoTrack) {
        const videoElement = remoteVideoRefs.current.get(participant.sid);
        if (videoElement) {
          remoteVideoTrack.attach(videoElement);
        }
      }
    });

    setParticipants(participantInfos);
  };

  // Update local track states based on actual LiveKit track status
  const updateLocalTrackStates = useCallback(() => {
    if (!localParticipant) return;

    const videoPublication = localParticipant.getTrackPublication(
      Track.Source.Camera
    );
    const audioPublication = localParticipant.getTrackPublication(
      Track.Source.Microphone
    );

    const videoEnabled = videoPublication?.track && !videoPublication.isMuted;
    const audioEnabled = audioPublication?.track && !audioPublication.isMuted;

    console.log(
      "🎮 Patient: Updating track states - Video:",
      videoEnabled,
      "Audio:",
      audioEnabled
    );

    setIsVideoEnabled(!!videoEnabled);
    setIsAudioEnabled(!!audioEnabled);
  }, [localParticipant]);

  const attachTrack = (track: Track, participant: Participant) => {
    console.log(
      `🎥 Patient: attachTrack called for ${participant.identity}, track kind: ${track.kind}`
    );

    if (track.kind === Track.Kind.Video) {
      const isLocal = participant === room?.localParticipant;

      if (isLocal && localVideoRef.current) {
        console.log("🎥 Patient: Attaching local video track");
        try {
          // Clear any existing srcObject first
          localVideoRef.current.srcObject = null;
          track.attach(localVideoRef.current);
        } catch (error) {
          console.error(
            "🎥 Patient: Failed to attach local video track:",
            error
          );
        }
      } else if (!isLocal) {
        const videoRef = remoteVideoRefs.current.get(participant.sid);
        if (videoRef) {
          console.log(
            `🎥 Patient: Attaching remote video track for ${participant.identity}`
          );
          try {
            track.attach(videoRef);
          } catch (error) {
            console.error(
              `🎥 Patient: Failed to attach remote video track for ${participant.identity}:`,
              error
            );
          }
        } else {
          console.warn(
            `🎥 Patient: No video element found for participant ${participant.identity}`
          );
        }
      }
    } else if (track.kind === Track.Kind.Audio) {
      const isLocal = participant === room?.localParticipant;

      if (!isLocal) {
        console.log(
          `🔊 Patient: Attaching remote audio track for ${participant.identity}`
        );
        try {
          // Create or get audio element for remote participant
          let audioElement = document.getElementById(
            `audio-${participant.sid}`
          ) as HTMLAudioElement;
          if (!audioElement) {
            audioElement = document.createElement("audio");
            audioElement.id = `audio-${participant.sid}`;
            audioElement.autoplay = true;
            document.body.appendChild(audioElement);
            console.log(
              `🔊 Patient: Created audio element for ${participant.identity}`
            );
          }
          track.attach(audioElement);
        } catch (error) {
          console.error(
            `🔊 Patient: Failed to attach remote audio track for ${participant.identity}:`,
            error
          );
        }
      }
    }
  };

  const detachTrack = (track: Track) => {
    track.detach();
  };

  // Cleanup audio elements when participant disconnects
  const cleanupParticipantAudio = (participantSid: string) => {
    const audioElement = document.getElementById(`audio-${participantSid}`);
    if (audioElement) {
      console.log(
        `🔊 Patient: Removing audio element for participant ${participantSid}`
      );
      audioElement.remove();
    }
  };

  const attachLocalTrack = (track: LocalTrack) => {
    if (track.kind === Track.Kind.Video && localVideoRef.current) {
      console.log("🎥 attachLocalTrack called with track:", track);
      // Clear srcObject to avoid conflicts with getUserMedia stream
      localVideoRef.current.srcObject = null;
      track.attach(localVideoRef.current);
    }
  };

  const toggleVideo = async () => {
    if (localParticipant) {
      try {
        if (isVideoEnabled) {
          await localParticipant.setCameraEnabled(false);
        } else {
          await localParticipant.setCameraEnabled(true);
        }
        // State will be updated via event listeners
        console.log("🎮 Patient: Video toggle completed");
      } catch (error) {
        console.error("🎮 Patient: Failed to toggle video:", error);
      }
    }
  };

  const toggleAudio = async () => {
    if (localParticipant) {
      try {
        if (isAudioEnabled) {
          await localParticipant.setMicrophoneEnabled(false);
        } else {
          await localParticipant.setMicrophoneEnabled(true);
        }
        // State will be updated via event listeners
        console.log("🎮 Patient: Audio toggle completed");
      } catch (error) {
        console.error("🎮 Patient: Failed to toggle audio:", error);
      }
    }
  };

  // Sync track states when local participant changes
  useEffect(() => {
    if (localParticipant) {
      updateLocalTrackStates();
    }
  }, [localParticipant, updateLocalTrackStates]);

  // Monitor track publications and ensure proper track states
  useEffect(() => {
    if (!localParticipant) return;

    const checkTrackPublications = () => {
      const videoPublication = localParticipant.getTrackPublication(
        Track.Source.Camera
      );
      const audioPublication = localParticipant.getTrackPublication(
        Track.Source.Microphone
      );

      // Log track publication status
      console.log("🔍 Patient: Track publications check:", {
        video: {
          publication: !!videoPublication,
          track: !!videoPublication?.track,
          muted: videoPublication?.isMuted,
        },
        audio: {
          publication: !!audioPublication,
          track: !!audioPublication?.track,
          muted: audioPublication?.isMuted,
        },
      });

      updateLocalTrackStates();
    };

    // Check immediately
    checkTrackPublications();

    // Set up a periodic check for track publications
    const interval = setInterval(checkTrackPublications, 1000);

    return () => clearInterval(interval);
  }, [localParticipant, updateLocalTrackStates]);

  const leaveRoom = () => {
    room.disconnect();
    onLeave();
  };

  const sendChatMessage = () => {
    if (newMessage.trim() && room.localParticipant) {
      const data = {
        type: "chat",
        message: newMessage.trim(),
      };

      const encoder = new TextEncoder();
      room.localParticipant.publishData(encoder.encode(JSON.stringify(data)));

      setChatMessages((prev) => [
        ...prev,
        {
          sender: "You",
          message: newMessage.trim(),
          timestamp: new Date(),
        },
      ]);

      setNewMessage("");
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Connection status indicator
  const getConnectionStatusColor = () => {
    switch (connectionState) {
      case ConnectionState.Connected:
        return "bg-green-500";
      case ConnectionState.Connecting:
        return "bg-yellow-500";
      case ConnectionState.Disconnected:
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  if (connectionState === ConnectionState.Connecting) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold mb-2">
            Connecting to consultation...
          </h2>
          <p className="text-gray-300">
            Please wait while we connect you with Dr. {doctorName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${getConnectionStatusColor()}`}
            ></div>
            <span className="text-white font-medium">
              Video Consultation with Dr. {doctorName}
            </span>
          </div>
          <Badge variant="outline" className="text-white border-white">
            <Users className="h-3 w-3 mr-1" />
            {participants.length} participants
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowChat(!showChat)}
            className="text-white hover:bg-gray-700"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleFullscreen}
            className="text-white hover:bg-gray-700"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Area */}
        <div className="flex-1 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
            {participants.map((participantInfo) => {
              const isLocal = participantInfo.participant === localParticipant;
              return (
                <motion.div
                  key={participantInfo.participant.sid}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative bg-gray-800 rounded-lg overflow-hidden"
                >
                  <video
                    ref={
                      isLocal
                        ? localVideoRef
                        : (ref) => {
                            if (ref)
                              remoteVideoRefs.current.set(
                                participantInfo.participant.sid,
                                ref
                              );
                          }
                    }
                    autoPlay
                    playsInline
                    muted={isLocal}
                    className="w-full h-full object-cover"
                  />

                  {/* Participant Info Overlay */}
                  <div className="absolute bottom-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
                    {isLocal
                      ? patientName + " (You)"
                      : participantInfo.participant.identity}
                  </div>

                  {/* Muted Indicators */}
                  <div className="absolute top-4 right-4 flex gap-2">
                    {!participantInfo.videoTrack && (
                      <div className="bg-red-500 p-2 rounded-full">
                        <VideoOff className="h-4 w-4 text-white" />
                      </div>
                    )}
                    {!participantInfo.audioTrack && (
                      <div className="bg-red-500 p-2 rounded-full">
                        <MicOff className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <motion.div
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col"
          >
            <div className="p-4 border-b border-gray-700">
              <h3 className="text-white font-medium">Chat</h3>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {chatMessages.map((msg, index) => (
                <div key={index} className="text-sm">
                  <div className="text-gray-400 text-xs">{msg.sender}</div>
                  <div className="text-white">{msg.message}</div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-gray-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendChatMessage()}
                  placeholder="Type a message..."
                  className="flex-1 bg-gray-700 text-white px-3 py-2 rounded-md text-sm"
                />
                <Button size="sm" onClick={sendChatMessage}>
                  Send
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gray-800 p-4">
        <div className="flex items-center justify-center gap-4">
          <Button
            variant={isVideoEnabled ? "default" : "destructive"}
            size="lg"
            onClick={toggleVideo}
            className="rounded-full h-12 w-12"
          >
            {isVideoEnabled ? (
              <Video className="h-5 w-5" />
            ) : (
              <VideoOff className="h-5 w-5" />
            )}
          </Button>

          <Button
            variant={isAudioEnabled ? "default" : "destructive"}
            size="lg"
            onClick={toggleAudio}
            className="rounded-full h-12 w-12"
          >
            {isAudioEnabled ? (
              <Mic className="h-5 w-5" />
            ) : (
              <MicOff className="h-5 w-5" />
            )}
          </Button>

          <Button
            variant="destructive"
            size="lg"
            onClick={leaveRoom}
            className="rounded-full h-12 w-12"
          >
            <PhoneOff className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
