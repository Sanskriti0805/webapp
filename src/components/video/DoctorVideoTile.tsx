"use client";

import { useEffect, useState, useRef } from "react";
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
  TrackPublication,
  Participant,
} from "livekit-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Phone,
  Users,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { motion } from "framer-motion";
import { forwardRef, useImperativeHandle } from "react";

interface DoctorVideoTileProps {
  appointmentId: string;
  patientName: string;
  doctorName: string;
  onCallStart?: () => void;
  onCallEnd?: () => void;
  isConsultationCompleted?: boolean;
}

export interface DoctorVideoTileRef {
  endCall: () => void;
}

interface ParticipantInfo {
  participant: Participant;
  videoTrack?: Track;
  audioTrack?: Track;
}

const DoctorVideoTile = forwardRef<DoctorVideoTileRef, DoctorVideoTileProps>(
  (
    {
      appointmentId,
      patientName,
      doctorName,
      onCallStart,
      onCallEnd,
      isConsultationCompleted = false,
    },
    ref
  ) => {
    const [room, setRoom] = useState<Room | null>(null);
    const [connectionState, setConnectionState] = useState<ConnectionState>(
      ConnectionState.Disconnected
    );
    const [participants, setParticipants] = useState<ParticipantInfo[]>([]);
    const [localParticipant, setLocalParticipant] =
      useState<LocalParticipant | null>(null);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

    // Expose endCall method to parent component
    useImperativeHandle(ref, () => ({
      endCall: () => {
        if (room) {
          room.disconnect();
          setRoom(null);
          setConnectionState(ConnectionState.Disconnected);
          setParticipants([]);
          setLocalParticipant(null);
          onCallEnd?.();
        }
      },
    }));

    // Initialize room connection data
    const initializeConnection = async () => {
      try {
        setIsConnecting(true);

        // First create/ensure room exists
        const roomResponse = await fetch("/api/livekit/room", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roomName: `appointment-${appointmentId}`,
            appointmentId,
            maxParticipants: 2,
          }),
        });

        if (!roomResponse.ok) {
          throw new Error("Failed to create room");
        }

        // Get access token
        const tokenResponse = await fetch("/api/livekit/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roomName: `appointment-${appointmentId}`,
            participantName: doctorName,
            participantRole: "doctor",
          }),
        });

        if (!tokenResponse.ok) {
          throw new Error("Failed to get access token");
        }

        const tokenData = await tokenResponse.json();

        return {
          success: true,
          token: tokenData.token,
          wsUrl: tokenData.wsUrl,
        };
      } catch (error) {
        console.error("Failed to initialize connection:", error);
        return { success: false, error: error };
      } finally {
        setIsConnecting(false);
      }
    };

    // Connect to room
    const connectToRoom = async (token: string, wsUrl: string) => {
      if (!token || !wsUrl) {
        console.error("No token or wsUrl");
        return;
      }

      try {
        const newRoom = new Room({
          adaptiveStream: true,
          dynacast: true,
          videoCaptureDefaults: {
            resolution: {
              width: 1280,
              height: 720,
            },
          },
        });

        setRoom(newRoom);

        // Room event listeners
        newRoom.on(
          RoomEvent.ConnectionStateChanged,
          (state: ConnectionState) => {
            console.log("Connection state changed:", state);
            setConnectionState(state);
          }
        );

        newRoom.on(
          RoomEvent.ParticipantConnected,
          (participant: RemoteParticipant) => {
            console.log("Participant connected:", participant.identity);
            updateParticipants(newRoom);
          }
        );

        newRoom.on(
          RoomEvent.ParticipantDisconnected,
          (participant: RemoteParticipant) => {
            console.log("Participant disconnected:", participant.identity);
            cleanupParticipantAudio(participant.sid);
            updateParticipants(newRoom);
          }
        );

        newRoom.on(
          RoomEvent.TrackSubscribed,
          (
            track: RemoteTrack,
            publication: RemoteTrackPublication,
            participant: RemoteParticipant
          ) => {
            console.log(
              "🎬 Doctor: Track subscribed:",
              track.kind,
              participant.identity
            );

            // Subscribe to all video qualities for better reliability
            if (
              track.kind === Track.Kind.Video &&
              publication instanceof RemoteTrackPublication
            ) {
              publication.setSubscribed(true);
              console.log("🎬 Doctor: Explicitly subscribed to video track");
            }

            updateParticipants(newRoom);
            attachTrack(track, participant);
          }
        );

        newRoom.on(
          RoomEvent.TrackUnsubscribed,
          (
            track: RemoteTrack,
            publication: RemoteTrackPublication,
            participant: RemoteParticipant
          ) => {
            console.log(
              "Track unsubscribed:",
              track.kind,
              participant.identity
            );
            updateParticipants(newRoom);
            detachTrack(track);
          }
        );

        newRoom.on(
          RoomEvent.LocalTrackPublished,
          (publication: LocalTrackPublication) => {
            console.log("Local track published:", publication.kind);
            updateParticipants(newRoom);
            if (publication.track) {
              attachLocalTrack(publication.track);
            }
          }
        );

        // Add track muted/unmuted event listeners
        newRoom.on(
          RoomEvent.TrackMuted,
          (publication: TrackPublication, participant: Participant) => {
            console.log(
              `Track muted: ${publication.kind} for ${participant.identity}`
            );
            if (participant === newRoom.localParticipant) {
              updateLocalTrackStates();
            }
            updateParticipants(newRoom);
          }
        );

        newRoom.on(
          RoomEvent.TrackUnmuted,
          (publication: TrackPublication, participant: Participant) => {
            console.log(
              `Track unmuted: ${publication.kind} for ${participant.identity}`
            );
            if (participant === newRoom.localParticipant) {
              updateLocalTrackStates();
            }
            updateParticipants(newRoom);
          }
        );

        // Connect to room
        await newRoom.connect(wsUrl, token);
        setLocalParticipant(newRoom.localParticipant);

        // Enable camera and microphone
        await newRoom.localParticipant.enableCameraAndMicrophone();

        console.log("Connected to LiveKit room:", newRoom.name);
        onCallStart?.();
      } catch (error) {
        console.error("Failed to connect to room:", error);
      }
    };

    const updateParticipants = (currentRoom: Room) => {
      const participantInfos: ParticipantInfo[] = [];

      console.log("🔄 Doctor: Updating participants...");

      // Add local participant
      if (currentRoom.localParticipant) {
        const localVideoTrack =
          currentRoom.localParticipant.getTrackPublication(
            Track.Source.Camera
          )?.track;
        const localAudioTrack =
          currentRoom.localParticipant.getTrackPublication(
            Track.Source.Microphone
          )?.track;

        console.log("🔄 Doctor local video track:", localVideoTrack);
        console.log("🔄 Doctor local audio track:", localAudioTrack);

        participantInfos.push({
          participant: currentRoom.localParticipant,
          videoTrack: localVideoTrack,
          audioTrack: localAudioTrack,
        });

        // Immediately attach local video track if available
        if (localVideoTrack && localVideoRef.current) {
          console.log(
            "🎥 Doctor: Attaching local video track in updateParticipants"
          );
          try {
            localVideoTrack.attach(localVideoRef.current);
          } catch (error) {
            console.error(
              "🎥 Doctor: Failed to attach local video track:",
              error
            );
          }
        }
      }

      // Add remote participants
      currentRoom.remoteParticipants.forEach((participant) => {
        const remoteVideoTrack = participant.getTrackPublication(
          Track.Source.Camera
        )?.track;
        const remoteAudioTrack = participant.getTrackPublication(
          Track.Source.Microphone
        )?.track;

        console.log(`🔄 Doctor remote participant ${participant.identity}:`, {
          videoTrack: remoteVideoTrack,
          audioTrack: remoteAudioTrack,
        });

        participantInfos.push({
          participant,
          videoTrack: remoteVideoTrack,
          audioTrack: remoteAudioTrack,
        });

        // Immediately attach remote video track if available
        if (remoteVideoTrack) {
          const videoElement = remoteVideoRefs.current.get(participant.sid);
          if (videoElement) {
            console.log(
              `🎥 Doctor: Attaching remote video track for ${participant.identity}`
            );
            try {
              remoteVideoTrack.attach(videoElement);
            } catch (error) {
              console.error(
                `🎥 Doctor: Failed to attach remote video track for ${participant.identity}:`,
                error
              );
            }
          }
        }
      });

      setParticipants(participantInfos);
    };

    // Update local track states based on actual LiveKit track status
    const updateLocalTrackStates = () => {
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
        "🎮 Doctor: Updating track states - Video:",
        videoEnabled,
        "Audio:",
        audioEnabled
      );

      setIsVideoEnabled(!!videoEnabled);
      setIsAudioEnabled(!!audioEnabled);
    };

    const attachTrack = (track: Track, participant: Participant) => {
      console.log(
        `🎥 Doctor: attachTrack called for ${participant.identity}, track kind: ${track.kind}`
      );

      if (track.kind === Track.Kind.Video) {
        const isLocal = participant === room?.localParticipant;

        if (isLocal && localVideoRef.current) {
          console.log("🎥 Doctor: Attaching local video track");
          try {
            track.attach(localVideoRef.current);
          } catch (error) {
            console.error(
              "🎥 Doctor: Failed to attach local video track:",
              error
            );
          }
        } else if (!isLocal) {
          const videoRef = remoteVideoRefs.current.get(participant.sid);
          if (videoRef) {
            console.log(
              `🎥 Doctor: Attaching remote video track for ${participant.identity}`
            );
            try {
              track.attach(videoRef);
            } catch (error) {
              console.error(
                `🎥 Doctor: Failed to attach remote video track for ${participant.identity}:`,
                error
              );
            }
          } else {
            console.warn(
              `🎥 Doctor: No video element found for participant ${participant.identity}`
            );
          }
        }
      } else if (track.kind === Track.Kind.Audio) {
        const isLocal = participant === room?.localParticipant;

        if (!isLocal) {
          console.log(
            `🔊 Doctor: Attaching remote audio track for ${participant.identity}`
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
              audioElement.setAttribute("playsinline", "true");
              document.body.appendChild(audioElement);
              console.log(
                `🔊 Doctor: Created audio element for ${participant.identity}`
              );
            }
            track.attach(audioElement);
          } catch (error) {
            console.error(
              `🔊 Doctor: Failed to attach remote audio track for ${participant.identity}:`,
              error
            );
          }
        }
      }
    };

    const detachTrack = (track: Track) => {
      console.log(
        `🎥 Doctor: detachTrack called for track kind: ${track.kind}`
      );
      try {
        track.detach();
      } catch (error) {
        console.error(`🎥 Doctor: Failed to detach track:`, error);
      }
    };

    // Cleanup audio elements when participant disconnects
    const cleanupParticipantAudio = (participantSid: string) => {
      const audioElement = document.getElementById(`audio-${participantSid}`);
      if (audioElement) {
        console.log(
          `🔊 Doctor: Removing audio element for participant ${participantSid}`
        );
        audioElement.remove();
      }
    };

    const attachLocalTrack = (track: LocalTrack) => {
      console.log(
        `🎥 Doctor: attachLocalTrack called, track kind: ${track.kind}`
      );

      if (track.kind === Track.Kind.Video && localVideoRef.current) {
        console.log("🎥 Doctor: Attaching local track to video element");
        try {
          track.attach(localVideoRef.current);
        } catch (error) {
          console.error("🎥 Doctor: Failed to attach local track:", error);
        }
      }
    };

    const startCall = async () => {
      const response = await initializeConnection();
      if (response.success) {
        await connectToRoom(response.token, response.wsUrl);
      }
    };

    const endCall = () => {
      if (room) {
        room.disconnect();
        setRoom(null);
        setConnectionState(ConnectionState.Disconnected);
        setParticipants([]);
        setLocalParticipant(null);
        onCallEnd?.();
      }
    };

    // Ensure video tracks are properly attached when participants change
    useEffect(() => {
      if (!room) return;

      participants.forEach((participantInfo) => {
        const isLocal = participantInfo.participant === localParticipant;

        if (participantInfo.videoTrack) {
          if (isLocal && localVideoRef.current) {
            // Re-attach local video if not already attached
            const videoElement = localVideoRef.current;
            if (!videoElement.srcObject) {
              console.log("🎥 Doctor: Re-attaching local video track");
              try {
                participantInfo.videoTrack.attach(videoElement);
              } catch (error) {
                console.error(
                  "🎥 Doctor: Failed to re-attach local video:",
                  error
                );
              }
            }
          } else if (!isLocal) {
            const videoElement = remoteVideoRefs.current.get(
              participantInfo.participant.sid
            );
            if (videoElement && !videoElement.srcObject) {
              console.log(
                `🎥 Doctor: Re-attaching remote video for ${participantInfo.participant.identity}`
              );
              try {
                participantInfo.videoTrack.attach(videoElement);
              } catch (error) {
                console.error(
                  `🎥 Doctor: Failed to re-attach remote video for ${participantInfo.participant.identity}:`,
                  error
                );
              }
            }
          }
        }
      });
    }, [participants, localParticipant, room]);

    const toggleVideo = async () => {
      if (localParticipant) {
        try {
          if (isVideoEnabled) {
            await localParticipant.setCameraEnabled(false);
          } else {
            await localParticipant.setCameraEnabled(true);
          }
          // State will be updated via event listeners
          console.log("🎮 Doctor: Video toggle completed");
        } catch (error) {
          console.error("🎮 Doctor: Failed to toggle video:", error);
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
          console.log("🎮 Doctor: Audio toggle completed");
        } catch (error) {
          console.error("🎮 Doctor: Failed to toggle audio:", error);
        }
      }
    };

    // Sync track states when local participant changes
    useEffect(() => {
      if (localParticipant) {
        updateLocalTrackStates();
      }
    }, [localParticipant]);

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
        console.log("🔍 Doctor: Track publications check:", {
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
    }, [localParticipant]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (room) {
          room.disconnect();
        }
        // Cleanup all audio elements created by this component
        const audioElements = document.querySelectorAll('audio[id^="audio-"]');
        audioElements.forEach((audioElement) => {
          console.log(`🔊 Doctor: Cleaning up audio element on unmount`);
          audioElement.remove();
        });
      };
    }, [room]);

    const isConnected = connectionState === ConnectionState.Connected;
    const isConnecting_state =
      connectionState === ConnectionState.Connecting || isConnecting;

    return (
      <motion.div
        layout
        className={`bg-white rounded-lg shadow-lg ${isExpanded ? "fixed inset-2 sm:inset-4 z-50" : "relative"}`}
      >
        <Card className="h-full">
          <CardHeader className="pb-2 md:pb-3">
            <CardTitle className="text-sm md:text-base lg:text-lg flex items-center gap-2 min-w-0 flex-1">
              <Video className="h-4 w-4 md:h-5 md:w-5 flex-shrink-0" />
              <span className="hidden md:inline truncate">
                Video Consultation
              </span>
              <span className="md:hidden truncate">Video</span>
            </CardTitle>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-1 flex-shrink-0">
                <Badge
                  variant={isConnected ? "default" : "secondary"}
                  className="text-xs px-1.5 py-0.5"
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full mr-1 ${
                      isConnected ? "bg-green-400" : "bg-gray-400"
                    }`}
                  ></div>
                  <span className="hidden md:inline text-xs">
                    {isConnected ? "Connected" : "Disconnected"}
                  </span>
                  <span className="md:hidden text-xs">
                    {isConnected ? "On" : "Off"}
                  </span>
                </Badge>
                {(isConnected || isExpanded) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="h-7 w-7 p-0 md:h-8 md:w-auto md:px-2"
                    title={isExpanded ? "Minimize" : "Expand"}
                  >
                    {isExpanded ? (
                      <Minimize2 className="h-3 w-3" />
                    ) : (
                      <Maximize2 className="h-3 w-3" />
                    )}
                    <span className="hidden lg:inline ml-1 text-xs">
                      {isExpanded ? "Min" : "Expand"}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 md:space-y-4 px-3 md:px-6">
            {!isConnected ? (
              // Not connected state
              <div className="text-center py-6 md:py-8 space-y-3 md:space-y-4">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <Video className="h-6 w-6 md:h-8 md:w-8 text-gray-400" />
                </div>
                <div className="px-4">
                  <h3 className="font-medium text-gray-900 mb-1 text-sm md:text-base">
                    {isConsultationCompleted
                      ? "Consultation Ended"
                      : "Ready to start consultation"}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-500">
                    {isConsultationCompleted
                      ? "This consultation has been completed"
                      : `Click to start video call with ${patientName}`}
                  </p>
                </div>
                <Button
                  onClick={startCall}
                  disabled={isConnecting_state || isConsultationCompleted}
                  className="flex items-center gap-2 h-9 text-sm"
                >
                  {isConnecting_state ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 md:h-4 md:w-4 border-2 border-white border-t-transparent" />
                      <span className="hidden md:inline">Connecting...</span>
                      <span className="md:hidden">Connecting</span>
                    </>
                  ) : (
                    <>
                      <Phone className="h-3 w-3 md:h-4 md:w-4" />
                      <span className="hidden md:inline">
                        {isConsultationCompleted
                          ? "Call Ended"
                          : "Start Video Call"}
                      </span>
                      <span className="md:hidden">
                        {isConsultationCompleted ? "Ended" : "Start Call"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            ) : (
              // Connected state
              <div className="space-y-3 md:space-y-4">
                {/* Video Participants */}
                <div
                  className={`grid gap-2 md:gap-3 ${isExpanded ? "grid-cols-1 md:grid-cols-2 h-[60vh] md:h-96" : "grid-cols-1"}`}
                >
                  {participants.map((participantInfo) => {
                    const isLocal =
                      participantInfo.participant === localParticipant;
                    return (
                      <motion.div
                        key={participantInfo.participant.sid}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`relative bg-gray-900 rounded-lg overflow-hidden ${
                          isExpanded ? "h-full" : "h-32 md:h-40 lg:h-48"
                        }`}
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

                        {/* Participant Info */}
                        <div className="absolute bottom-1 left-1 md:bottom-2 md:left-2 bg-black bg-opacity-50 text-white px-1 py-0.5 md:px-2 md:py-1 rounded text-xs">
                          {isLocal
                            ? `Dr. ${doctorName} (You)`
                            : participantInfo.participant.identity}
                        </div>

                        {/* Status Indicators */}
                        <div className="absolute top-1 right-1 md:top-2 md:right-2 flex gap-1">
                          {!participantInfo.videoTrack && (
                            <div className="bg-red-500 p-0.5 md:p-1 rounded">
                              <VideoOff className="h-2 w-2 md:h-3 md:w-3 text-white" />
                            </div>
                          )}
                          {!participantInfo.audioTrack && (
                            <div className="bg-red-500 p-0.5 md:p-1 rounded">
                              <MicOff className="h-2 w-2 md:h-3 md:w-3 text-white" />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t">
                  <Button
                    variant={isVideoEnabled ? "default" : "destructive"}
                    size="sm"
                    onClick={toggleVideo}
                    disabled={isConsultationCompleted}
                    className="h-8 md:h-9"
                  >
                    {isVideoEnabled ? (
                      <Video className="h-3 w-3 md:h-4 md:w-4 md:mr-2" />
                    ) : (
                      <VideoOff className="h-3 w-3 md:h-4 md:w-4 md:mr-2" />
                    )}
                    <span className="hidden md:inline">
                      {isVideoEnabled ? "Video On" : "Video Off"}
                    </span>
                  </Button>

                  <Button
                    variant={isAudioEnabled ? "default" : "destructive"}
                    size="sm"
                    onClick={toggleAudio}
                    disabled={isConsultationCompleted}
                    className="h-8 md:h-9"
                  >
                    {isAudioEnabled ? (
                      <Mic className="h-3 w-3 md:h-4 md:w-4 md:mr-2" />
                    ) : (
                      <MicOff className="h-3 w-3 md:h-4 md:w-4 md:mr-2" />
                    )}
                    <span className="hidden md:inline">
                      {isAudioEnabled ? "Mic On" : "Mic Off"}
                    </span>
                  </Button>

                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={endCall}
                    disabled={isConsultationCompleted}
                    className="h-8 md:h-9"
                  >
                    <PhoneOff className="h-3 w-3 md:h-4 md:w-4 md:mr-2" />
                    <span className="hidden md:inline">End Call</span>
                    <span className="md:hidden">End</span>
                  </Button>
                </div>

                {/* Participant List */}
                {participants.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-2 md:p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-3 w-3 md:h-4 md:w-4 text-gray-600" />
                      <span className="text-xs md:text-sm font-medium text-gray-700">
                        Participants ({participants.length})
                      </span>
                    </div>
                    <div className="space-y-1">
                      {participants.map((participantInfo) => {
                        const isLocal =
                          participantInfo.participant === localParticipant;
                        return (
                          <div
                            key={participantInfo.participant.sid}
                            className="flex items-center justify-between text-xs md:text-sm"
                          >
                            <span className="text-gray-700">
                              {isLocal
                                ? `Dr. ${doctorName} (You)`
                                : participantInfo.participant.identity}
                            </span>
                            <div className="flex gap-1">
                              {participantInfo.videoTrack && (
                                <Video className="h-3 w-3 text-green-600" />
                              )}
                              {participantInfo.audioTrack && (
                                <Mic className="h-3 w-3 text-green-600" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    );
  }
);

DoctorVideoTile.displayName = "DoctorVideoTile";

export default DoctorVideoTile;
