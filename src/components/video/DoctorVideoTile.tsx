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
  VideoPresets,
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
  Volume2,
  VolumeX,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface DoctorVideoTileProps {
  appointmentId: string;
  patientName: string;
  doctorName: string;
  onCallStart?: () => void;
  onCallEnd?: () => void;
}

interface ParticipantInfo {
  participant: Participant;
  videoTrack?: Track;
  audioTrack?: Track;
}

export default function DoctorVideoTile({
  appointmentId,
  patientName,
  doctorName,
  onCallStart,
  onCallEnd,
}: DoctorVideoTileProps) {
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
  const [token, setToken] = useState<string>("");
  const [wsUrl, setWsUrl] = useState<string>("");
  const [isConnecting, setIsConnecting] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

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
      setToken(tokenData.token);
      setWsUrl(tokenData.wsUrl);

      return true;
    } catch (error) {
      console.error("Failed to initialize connection:", error);
      return false;
    } finally {
      setIsConnecting(false);
    }
  };

  // Connect to room
  const connectToRoom = async () => {
    if (!token || !wsUrl) return;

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
      newRoom.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
        console.log("Connection state changed:", state);
        setConnectionState(state);
      });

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
          console.log("Track subscribed:", track.kind, participant.identity);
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
          console.log("Track unsubscribed:", track.kind, participant.identity);
          updateParticipants(newRoom);
          detachTrack(track, participant);
        }
      );

      newRoom.on(
        RoomEvent.LocalTrackPublished,
        (publication: LocalTrackPublication, participant: LocalParticipant) => {
          console.log("Local track published:", publication.kind);
          updateParticipants(newRoom);
          if (publication.track) {
            attachLocalTrack(publication.track);
          }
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

    // Add local participant
    if (currentRoom.localParticipant) {
      participantInfos.push({
        participant: currentRoom.localParticipant,
        videoTrack: currentRoom.localParticipant.getTrackPublication(
          Track.Source.Camera
        )?.track,
        audioTrack: currentRoom.localParticipant.getTrackPublication(
          Track.Source.Microphone
        )?.track,
      });
    }

    // Add remote participants
    currentRoom.remoteParticipants.forEach((participant) => {
      participantInfos.push({
        participant,
        videoTrack: participant.getTrackPublication(Track.Source.Camera)?.track,
        audioTrack: participant.getTrackPublication(Track.Source.Microphone)
          ?.track,
      });
    });

    setParticipants(participantInfos);
  };

  const attachTrack = (track: Track, participant: Participant) => {
    if (track.kind === Track.Kind.Video) {
      const videoRef = remoteVideoRefs.current.get(participant.sid);
      if (videoRef) {
        track.attach(videoRef);
      }
    }
  };

  const detachTrack = (track: Track, participant: Participant) => {
    track.detach();
  };

  const attachLocalTrack = (track: LocalTrack) => {
    if (track.kind === Track.Kind.Video && localVideoRef.current) {
      track.attach(localVideoRef.current);
    }
  };

  const startCall = async () => {
    const success = await initializeConnection();
    if (success) {
      await connectToRoom();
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

  const toggleVideo = async () => {
    if (localParticipant) {
      if (isVideoEnabled) {
        await localParticipant.setCameraEnabled(false);
      } else {
        await localParticipant.setCameraEnabled(true);
      }
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const toggleAudio = async () => {
    if (localParticipant) {
      if (isAudioEnabled) {
        await localParticipant.setMicrophoneEnabled(false);
      } else {
        await localParticipant.setMicrophoneEnabled(true);
      }
      setIsAudioEnabled(!isAudioEnabled);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (room) {
        room.disconnect();
      }
    };
  }, [room]);

  const isConnected = connectionState === ConnectionState.Connected;
  const isConnecting_state =
    connectionState === ConnectionState.Connecting || isConnecting;

  return (
    <motion.div
      layout
      className={`bg-white rounded-lg shadow-lg border ${isExpanded ? "fixed inset-4 z-50" : "relative"}`}
    >
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Video className="h-5 w-5" />
              Video Consultation
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={isConnected ? "default" : "secondary"}>
                <div
                  className={`w-2 h-2 rounded-full mr-2 ${
                    isConnected ? "bg-green-400" : "bg-gray-400"
                  }`}
                ></div>
                {isConnected ? "Connected" : "Disconnected"}
              </Badge>
              {isConnected && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsExpanded(!isExpanded)}
                >
                  {isExpanded ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {!isConnected ? (
            // Not connected state
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <Video className="h-8 w-8 text-gray-400" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900 mb-1">
                  Ready to start consultation
                </h3>
                <p className="text-sm text-gray-500">
                  Click to start video call with {patientName}
                </p>
              </div>
              <Button
                onClick={startCall}
                disabled={isConnecting_state}
                className="flex items-center gap-2"
              >
                {isConnecting_state ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Phone className="h-4 w-4" />
                    Start Video Call
                  </>
                )}
              </Button>
            </div>
          ) : (
            // Connected state
            <div className="space-y-4">
              {/* Video Participants */}
              <div
                className={`grid gap-3 ${isExpanded ? "grid-cols-1 md:grid-cols-2 h-96" : "grid-cols-1"}`}
              >
                {participants.map((participantInfo, index) => {
                  const isLocal =
                    participantInfo.participant === localParticipant;
                  return (
                    <motion.div
                      key={participantInfo.participant.sid}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`relative bg-gray-900 rounded-lg overflow-hidden ${
                        isExpanded ? "h-full" : "h-48"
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
                      <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                        {isLocal
                          ? `Dr. ${doctorName} (You)`
                          : participantInfo.participant.identity}
                      </div>

                      {/* Status Indicators */}
                      <div className="absolute top-2 right-2 flex gap-1">
                        {!participantInfo.videoTrack && (
                          <div className="bg-red-500 p-1 rounded">
                            <VideoOff className="h-3 w-3 text-white" />
                          </div>
                        )}
                        {!participantInfo.audioTrack && (
                          <div className="bg-red-500 p-1 rounded">
                            <MicOff className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant={isVideoEnabled ? "default" : "destructive"}
                  size="sm"
                  onClick={toggleVideo}
                  className="rounded-full"
                >
                  {isVideoEnabled ? (
                    <Video className="h-4 w-4" />
                  ) : (
                    <VideoOff className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  variant={isAudioEnabled ? "default" : "destructive"}
                  size="sm"
                  onClick={toggleAudio}
                  className="rounded-full"
                >
                  {isAudioEnabled ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={endCall}
                  className="rounded-full"
                >
                  <PhoneOff className="h-4 w-4" />
                </Button>
              </div>

              {/* Participant Count */}
              <div className="text-center">
                <Badge variant="outline">
                  <Users className="h-3 w-3 mr-1" />
                  {participants.length} participant
                  {participants.length !== 1 ? "s" : ""}
                </Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
