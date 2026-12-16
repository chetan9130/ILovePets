import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { io, Socket } from "socket.io-client";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import { API_URL } from "../../lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Send,
  MessageSquare,
  FileText,
  Activity,
  Heart,
  User,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle,
  HelpCircle,
  X,
  ScreenShare
} from "lucide-react";

interface ChatMessage {
  text: string;
  senderName: string;
  senderRole: string;
  timestamp: string;
}

const STUN_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const VideoConsultation: React.FC = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");

  // User details
  const [role, setRole] = useState<"vet" | "user" | "">("");
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  
  // Appointment details
  const [appointment, setAppointment] = useState<any>(null);
  
  // UI states
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [isPeerConnected, setIsPeerConnected] = useState(false);
  const [isSimulated, setIsSimulated] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [callDuration, setCallDuration] = useState(0);
  const [activeTab, setActiveTab] = useState<"chat" | "prescription">("chat");
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const [isLocalStreamReady, setIsLocalStreamReady] = useState(false);
  const [showEndCallModal, setShowEndCallModal] = useState(false);

  // Prescription states (Vet writes, User views in real-time)
  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState("");
  const [advice, setAdvice] = useState("");

  // Refs for WebRTC & Sockets
  const socketRef = useRef<Socket | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // Load Auth Roles and User Data
  useEffect(() => {
    try {
      const vetStored = localStorage.getItem("vet");
      const userStored = localStorage.getItem("user");
      const oscUserStored = localStorage.getItem("osc_user");
      const oscRoleStored = localStorage.getItem("osc_role");

      let resolvedRole: "vet" | "user" | "" = "";
      let resolvedUserId = "";
      let resolvedName = "";

      if (roleParam === "vet") {
        resolvedRole = "vet";
        if (vetStored) {
          const obj = JSON.parse(vetStored);
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = obj.name || "Dr. Veterinarian";
        } else if (oscUserStored) {
          const obj = JSON.parse(oscUserStored);
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = obj.name || `${obj.firstName || ""} ${obj.lastName || ""}`.trim() || "Dr. Veterinarian";
        }
      } else if (roleParam === "user") {
        resolvedRole = "user";
        if (userStored) {
          const obj = JSON.parse(userStored);
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = `${obj.firstName || ""} ${obj.lastName || ""}`.trim() || obj.name || "Pet Owner";
        } else if (oscUserStored) {
          const obj = JSON.parse(oscUserStored);
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = `${obj.firstName || ""} ${obj.lastName || ""}`.trim() || obj.name || "Pet Owner";
        }
      } else {
        // Infer from localStorage
        if (vetStored || oscRoleStored === "vet") {
          resolvedRole = "vet";
          const obj = JSON.parse(vetStored || oscUserStored || "{}");
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = obj.name || "Dr. Veterinarian";
        } else if (userStored || oscUserStored) {
          resolvedRole = "user";
          const obj = JSON.parse(userStored || oscUserStored || "{}");
          resolvedUserId = obj._id || obj.id || "";
          resolvedName = `${obj.firstName || ""} ${obj.lastName || ""}`.trim() || obj.name || "Pet Owner";
        }
      }

      if (resolvedRole && resolvedUserId) {
        setRole(resolvedRole);
        setUserId(resolvedUserId);
        setUserName(resolvedName);
      } else {
        toast({ title: "Please login to access video consultation", variant: "destructive" });
        navigate("/login");
      }
    } catch (e) {
      console.error("Auth parsing error in VideoConsultation:", e);
    }
  }, [roleParam, navigate]);

  // Fetch Appointment Details
  useEffect(() => {
    if (!appointmentId) return;
    
    const fetchAppt = async () => {
      try {
        const res = await axios.get("/appointments");
        const appts = Array.isArray(res.data) ? res.data : res.data.appointments || [];
        const found = appts.find((a: any) => a._id === appointmentId);
        if (found) {
          setAppointment(found);
          setDiagnosis(found.notes || "");
          setMedicines(found.prescription || "");
        }
      } catch (err) {
        console.error("Failed to load appointment details:", err);
      }
    };

    fetchAppt();
  }, [appointmentId]);

  // Call Duration Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Socket Connection and WebRTC Setup
  useEffect(() => {
    if (!isLocalStreamReady || !appointmentId || !role || !userId) return;

    // Connect socket to base URL
    const socket = io(API_URL, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    console.log(`🔌 Joining consultation room: ${appointmentId} as ${role} (${userId})`);
    socket.emit("join-room", { appointmentId, role, userId });

    socket.on("peer-joined", async ({ socketId, role: peerRole }) => {
      console.log(`👤 Peer joined room: ${socketId} (${peerRole})`);
      setIsPeerConnected(true);
      toast({ title: `${peerRole === "vet" ? "Dr. Veterinarian" : "Pet Owner"} has connected to the room!` });
      
      // Setup connection and initiate WebRTC offer
      setupPeerConnection();
      await initiateCall();
    });

    socket.on("webrtc-signal", async ({ signalData }) => {
      try {
        if (signalData.sdp) {
          if (!peerConnectionRef.current || signalData.sdp.type === "offer") {
            setupPeerConnection();
          }
          const pc = peerConnectionRef.current!;
          
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
          console.log(`📡 Remote SDP applied (${signalData.sdp.type})`);

          if (signalData.sdp.type === "offer") {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("webrtc-signal", { appointmentId, signalData: { sdp: pc.localDescription } });
            console.log("📡 Local answer created & dispatched");
          }

          // Drain queued ICE candidates
          if (pendingCandidatesRef.current.length > 0) {
            for (const candidate of pendingCandidatesRef.current) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } catch (candidateErr) {
                console.error("Error adding queued ICE candidate:", candidateErr);
              }
            }
            pendingCandidatesRef.current = [];
          }
        } else if (signalData.candidate) {
          const pc = peerConnectionRef.current;
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
          } else {
            pendingCandidatesRef.current.push(signalData.candidate);
          }
        }
      } catch (err) {
        console.error("Error handling WebRTC signal:", err);
      }
    });

    socket.on("chat-message", (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message]);
    });

    socket.on("prescription-draft", ({ prescription }) => {
      if (role === "user") {
        setDiagnosis(prescription.diagnosis || "");
        setMedicines(prescription.medicines || "");
        setAdvice(prescription.advice || "");
      }
    });

    socket.on("meeting-ended", () => {
      toast({
        title: "Meeting Ended",
        description: "The host has concluded this video consultation.",
        variant: "destructive"
      });
      cleanupStreams();
      if (role === "vet") {
        navigate("/vet/dashboard");
      } else {
        navigate("/my-appointments");
      }
    });

    return () => {
      cleanupStreams();
      socket.disconnect();
    };
  }, [appointmentId, role, userId, isLocalStreamReady]);

  // Mount-only camera stream acquisition
  useEffect(() => {
    startLocalVideo();
  }, []);

  // Sync Prescription Draft to Client
  useEffect(() => {
    if (role === "vet" && socketRef.current && appointmentId) {
      socketRef.current.emit("prescription-draft", {
        appointmentId,
        prescription: { diagnosis, medicines, advice }
      });
    }
  }, [diagnosis, medicines, advice, role, appointmentId]);

  const startLocalVideo = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setupPeerConnection();
      setIsLocalStreamReady(true);
    } catch (err) {
      console.warn("Could not access media devices. Entering simulation mode.", err);
      setIsSimulated(true);
      setIsPeerConnected(true);
      setIsLocalStreamReady(true);
      toast({
        title: "Simulation Mode Active",
        description: "No camera found or permission denied. Interactive dummy call active.",
      });
    }
  };

  const setupPeerConnection = () => {
    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.close();
      } catch (e) {
        console.error("Error closing old peer connection:", e);
      }
    }

    const pc = new RTCPeerConnection(STUN_SERVERS);
    peerConnectionRef.current = pc;

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("webrtc-signal", {
          appointmentId,
          signalData: { candidate: event.candidate },
        });
      }
    };

    pc.ontrack = (event) => {
      setIsPeerConnected(true);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };
  };

  const initiateCall = async () => {
    if (!peerConnectionRef.current) {
      setupPeerConnection();
    }
    const pc = peerConnectionRef.current!;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (socketRef.current) {
        socketRef.current.emit("webrtc-signal", {
          appointmentId,
          signalData: { sdp: pc.localDescription },
        });
      }
    } catch (err) {
      console.error("Failed to create offer:", err);
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    } else {
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    } else {
      setIsVideoOff(!isVideoOff);
    }
  };

  const sendMessage = () => {
    if (!messageText.trim() || !socketRef.current || !appointmentId) return;

    const message: ChatMessage = {
      text: messageText,
      senderName: userName,
      senderRole: role,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    socketRef.current.emit("chat-message", { appointmentId, message });
    setChatMessages((prev) => [...prev, message]);
    setMessageText("");
  };

  const submitPrescription = async () => {
    try {
      // Save to MongoDB
      await axios.put(`/appointments/${appointmentId}`, {
        status: "completed",
        prescription: medicines,
        notes: diagnosis,
      });

      toast({ title: "✅ Consultation completed & prescription saved!" });
      
      // Update status on peer
      if (socketRef.current) {
        socketRef.current.emit("end-meeting", { appointmentId });
        socketRef.current.emit("chat-message", {
          appointmentId,
          message: {
            text: "--- Consultation has been marked as Completed ---",
            senderName: "System",
            senderRole: "system",
            timestamp: new Date().toLocaleTimeString(),
          }
        });
      }

      cleanupStreams();
      navigate("/vet/dashboard");
    } catch (err) {
      toast({ title: "Failed to submit prescription", variant: "destructive" });
    }
  };

  const toggleScreenShare = async () => {
    if (isSimulated) {
      setIsScreenSharing(!isScreenSharing);
      toast({
        title: !isScreenSharing ? "Screen Sharing Active" : "Screen Sharing Stopped",
        description: !isScreenSharing ? "You are now sharing your screen (Simulated)." : "Screen sharing ended."
      });
      return;
    }

    if (!isScreenSharing) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = stream;
        const screenTrack = stream.getVideoTracks()[0];

        // Replace track in RTCPeerConnection
        if (peerConnectionRef.current) {
          const senders = peerConnectionRef.current.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === "video");
          if (videoSender) {
            await videoSender.replaceTrack(screenTrack);
          }
        }

        // Show locally in the local stream PiP
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        // Handle browser's "Stop Sharing" click
        screenTrack.onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);
        toast({ title: "Screen sharing started" });
      } catch (err) {
        console.error("Screen Share Error:", err);
        toast({ title: "Could not share screen", variant: "destructive" });
      }
    } else {
      await stopScreenShare();
    }
  };

  const stopScreenShare = async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }

    // Restore camera video track
    if (localStreamRef.current && peerConnectionRef.current) {
      const cameraTrack = localStreamRef.current.getVideoTracks()[0];
      const senders = peerConnectionRef.current.getSenders();
      const videoSender = senders.find((s) => s.track && s.track.kind === "video");
      if (videoSender && cameraTrack) {
        await videoSender.replaceTrack(cameraTrack);
      }
    }

    // Restore local video element back to local stream
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }

    setIsScreenSharing(false);
    toast({ title: "Screen sharing stopped" });
  };

  const exitCall = () => {
    cleanupStreams();
    if (role === "vet") {
      navigate("/vet/dashboard");
    } else {
      navigate("/my-appointments");
    }
  };

  const endCallForEveryone = async () => {
    try {
      await axios.put(`/appointments/${appointmentId}`, {
        status: "completed",
        prescription: medicines,
        notes: diagnosis,
      });

      toast({ title: "✅ Consultation completed & ended for all!" });

      if (socketRef.current) {
        socketRef.current.emit("end-meeting", { appointmentId });
      }

      cleanupStreams();
      navigate("/vet/dashboard");
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to end session", variant: "destructive" });
    }
  };

  const cleanupStreams = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="h-screen w-screen bg-gradient-to-tr from-sky-50 via-white to-blue-50/50 text-slate-800 flex flex-col font-sans overflow-hidden select-none relative">
      <Helmet>
        <title>Live Video Consultation | ILovePets</title>
      </Helmet>

      {/* SaaS Ambient Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50rem] h-[50rem] rounded-full bg-sky-200/20 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50rem] h-[50rem] rounded-full bg-blue-200/25 blur-3xl pointer-events-none -z-10" />

      {/* Main Workspace Area (Video and Side Panel) */}
      <div className="flex-grow flex relative overflow-hidden h-[calc(100vh-80px)]">
        
        {/* Left Section: Camera Feeds Area */}
        <div className="flex-grow relative flex items-center justify-center p-4 bg-transparent">
          
          {/* Large Video Display (Remote Feed / Sim) */}
          <div className="w-full h-full rounded-2xl overflow-hidden bg-white/80 backdrop-blur-md border border-sky-100/80 relative flex items-center justify-center shadow-xl shadow-sky-100/30 transition-all duration-300">
            
            {isSimulated ? (
              // SIMULATED REMOTE FEED (Vet sees User, User sees Vet)
              <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-sky-50/60 via-white to-blue-50/50 relative">
                
                {/* Encrypted stream label */}
                <div className="absolute top-6 left-6 flex items-center gap-2 bg-sky-50/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-sky-100/60 shadow-sm">
                  <Activity className="text-sky-600 animate-pulse" size={14} />
                  <span className="text-[10px] font-mono text-sky-600 font-bold tracking-widest uppercase">Stream: Active (Encrypted)</span>
                </div>

                {/* Simulated Profile Avatar */}
                <div className="w-32 h-32 md:w-36 md:h-36 rounded-full bg-gradient-to-tr from-sky-100/80 to-blue-50/80 border border-sky-200/60 flex items-center justify-center shadow-md relative">
                  <div className="absolute inset-0 rounded-full bg-sky-400/10 animate-ping duration-[2000ms]" />
                  <User size={54} className="text-sky-500" />
                </div>

                {/* Participant Details */}
                <h3 className="text-lg md:text-xl font-extrabold mt-5 font-sora text-sky-900">
                  {role === "vet" 
                    ? `Pet Client: ${appointment?.ownerName || "Pet Parent"}` 
                    : `Consulting: Dr. ${appointment?.vetId?.name || "Veterinarian"}`}
                </h3>
                <p className="text-slate-500 text-xs mt-1 font-semibold">
                  Connecting live telemetry & pet status...
                </p>

                {/* Animated soundwaves */}
                <div className="flex gap-1 mt-5 items-end h-6">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1].map((h, i) => (
                    <span 
                      key={i} 
                      style={{ 
                        height: `${h * 3.5}px`,
                        animationDelay: `${i * 0.05}s`
                      }} 
                      className="w-1 bg-gradient-to-t from-sky-400 to-blue-500 rounded-full animate-bounce" 
                    />
                  ))}
                </div>

                {/* Live Pet Vitals Panel (Floating Stream Deck) */}
                <div className="mt-8 bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-sky-100 w-full max-w-sm grid grid-cols-3 gap-4 text-center shadow-lg shadow-sky-100/20">
                  <div className="space-y-1">
                    <Heart className="mx-auto text-rose-500 animate-pulse" size={16} />
                    <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Heartbeat</div>
                    <div className="text-xs font-bold text-slate-800 font-mono">82 BPM</div>
                  </div>
                  <div className="space-y-1 border-x border-slate-100">
                    <Activity className="mx-auto text-sky-500" size={16} />
                    <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Breathing</div>
                    <div className="text-xs font-bold text-slate-800 font-mono">Stable</div>
                  </div>
                  <div className="space-y-1">
                    <FileSpreadsheet className="mx-auto text-amber-500" size={16} />
                    <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Pet Temp</div>
                    <div className="text-xs font-bold text-slate-800 font-mono">101.4°F</div>
                  </div>
                </div>
              </div>
            ) : (
              // REAL WEBRTC REMOTE STREAM
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                {!isPeerConnected && (
                  <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="w-10 h-10 rounded-full border-4 border-t-transparent border-sky-500 animate-spin" />
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Waiting for partner to connect...</h4>
                      <p className="text-[10px] text-slate-500 max-w-xs mt-1">
                        The session will automatically start when they join the link.
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Custom Participant Name Overlay (Bottom Left) */}
            <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 bg-white/90 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-sky-100/80 flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-slate-800 shadow-md shadow-sky-100/10">
              <User size={12} className="text-sky-500" />
              <span className="truncate max-w-[120px] sm:max-w-[200px]">
                {role === "vet" 
                  ? `${appointment?.ownerName || "Pet Parent"}` 
                  : `Dr. ${appointment?.vetId?.name || "Veterinarian"}`}
              </span>
            </div>

            {/* Local Stream (PiP Corner Window) */}
            <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 w-28 sm:w-36 md:w-44 aspect-video rounded-xl overflow-hidden bg-slate-100 border border-sky-200 shadow-xl shadow-sky-100/20 z-10 transition-all duration-300 hover:scale-[1.02]">
              {isSimulated || isVideoOff ? (
                <div className="w-full h-full flex items-center justify-center bg-sky-50">
                  <User size={20} className="text-sky-400" />
                </div>
              ) : (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover transform -scale-x-100"
                />
              )}
              <div className="absolute bottom-1.5 left-1.5 bg-sky-600/90 px-1.5 py-0.2 rounded text-[8px] sm:text-[9px] font-bold text-white shadow-sm">
                You
              </div>
            </div>

          </div>
        </div>

        {/* Right Section: Chat & Prescription Panel (Collapsible Google Meet Sidebar) */}
        {showChat && (
          <aside className="absolute lg:relative top-0 right-0 bottom-0 z-30 w-full sm:w-96 lg:w-[400px] h-full bg-white/95 backdrop-blur-xl border-l border-sky-100/80 flex flex-col shrink-0 shadow-2xl lg:shadow-none animate-fade-in-right">
            <div className="flex-grow flex flex-col overflow-hidden">
              
              {/* Tab Header Selector */}
              <div className="flex border-b border-sky-100 bg-sky-50/30 px-2 pt-2">
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`flex-1 py-3 text-xs font-bold font-sora tracking-wider uppercase border-b-2 flex items-center justify-center gap-1.5 transition-all ${
                    activeTab === "chat"
                      ? "border-sky-500 text-sky-600 font-extrabold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <MessageSquare size={13} />
                  Chat
                </button>
                <button
                  onClick={() => setActiveTab("prescription")}
                  className={`flex-1 py-3 text-xs font-bold font-sora tracking-wider uppercase border-b-2 flex items-center justify-center gap-1.5 transition-all ${
                    activeTab === "prescription"
                      ? "border-sky-500 text-sky-600 font-extrabold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <FileText size={13} />
                  Prescription
                </button>
                <button
                  onClick={() => setShowChat(false)}
                  className="px-3 text-slate-400 hover:text-slate-700 border-l border-sky-100 flex items-center justify-center transition-all"
                  title="Close Sidebar"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Tab Contents */}
              <div className="flex-grow flex flex-col overflow-hidden bg-transparent">
                
                {/* CHAT TAB */}
                {activeTab === "chat" && (
                  <div className="flex-grow flex flex-col overflow-hidden">
                    {/* Chat Message List */}
                    <div className="flex-grow overflow-y-auto p-4 space-y-3.5 bg-sky-50/10 no-scrollbar">
                      {chatMessages.map((m, idx) => (
                        <div
                          key={idx}
                          className={`flex flex-col max-w-[85%] ${
                            m.senderRole === role 
                              ? "ml-auto items-end" 
                              : m.senderRole === "system"
                              ? "mx-auto items-center text-center w-full max-w-full"
                              : "items-start"
                          }`}
                        >
                          {m.senderRole !== "system" && (
                            <span className="text-[9px] text-slate-500 font-bold mb-0.5 px-1">
                              {m.senderName} ({m.senderRole === "vet" ? "Doctor" : "Client"})
                            </span>
                          )}
                          <div
                            className={`px-3.5 py-2.5 text-xs rounded-lg shadow-sm leading-relaxed ${
                              m.senderRole === "system"
                                ? "bg-transparent text-slate-400 italic font-semibold text-center"
                                : m.senderRole === role
                                ? "bg-gradient-to-r from-sky-500 to-blue-500 text-white rounded-tr-none shadow-md shadow-sky-500/10"
                                : "bg-slate-100 text-slate-700 border border-slate-200/60 rounded-tl-none"
                            }`}
                          >
                            {m.text}
                          </div>
                          {m.senderRole !== "system" && (
                            <span className="text-[8px] text-slate-400 mt-0.5 px-1">{m.timestamp}</span>
                          )}
                        </div>
                      ))}
                      {chatMessages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                          <HelpCircle size={28} className="mb-2 text-sky-400" />
                          <p className="text-xs font-bold font-sora text-slate-600">No messages yet</p>
                          <p className="text-[10px] mt-0.5 text-slate-400">Chat with the call participants here.</p>
                        </div>
                      )}
                    </div>

                    {/* Chat Input */}
                    <div className="p-3 bg-sky-50/30 border-t border-sky-100 flex gap-2">
                      <input
                        type="text"
                        placeholder="Type advice or message..."
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                        className="flex-grow px-4 py-2.5 rounded-full bg-white border border-sky-200/80 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200 transition"
                      />
                      <button
                        onClick={sendMessage}
                        className="p-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-full transition shadow-md shadow-sky-500/10 flex items-center justify-center"
                      >
                        <Send size={13} />
                      </button>
                    </div>
                  </div>
                )}

                {/* PRESCRIPTION TAB */}
                {activeTab === "prescription" && (
                  <div className="flex-grow flex flex-col overflow-hidden bg-sky-50/10">
                    <div className="p-3.5 border-b border-sky-100 flex items-center justify-between bg-sky-50/30">
                      <div className="flex items-center gap-2">
                        <FileText size={15} className="text-sky-500" />
                        <span className="font-extrabold text-[11px] sm:text-xs font-sora tracking-wide text-slate-650">
                          {role === "vet" ? "PRESCRIPTION WORKSPACE" : "LIVE PRESCRIPTION BOARD"}
                        </span>
                      </div>
                      {role === "user" && (
                        <span className="text-[9px] bg-sky-50 border border-sky-200 text-sky-600 font-bold px-2 py-0.5 rounded-full animate-pulse shadow-sm">
                          Live Syncing
                        </span>
                      )}
                    </div>

                    {role === "vet" ? (
                      // VET: Writable inputs
                      <div className="flex-grow overflow-y-auto p-4 space-y-4 flex flex-col justify-between">
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Clinical Notes / Diagnosis</label>
                            <textarea
                              value={diagnosis}
                              onChange={(e) => setDiagnosis(e.target.value)}
                              placeholder="e.g. Mild ear infection with swelling..."
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 focus:border-sky-300 transition-all shadow-inner resize-none"
                              rows={3}
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Prescribed Medicines & Dosage</label>
                            <textarea
                              value={medicines}
                              onChange={(e) => setMedicines(e.target.value)}
                              placeholder="e.g. Otomax Ear Drops - 2 drops daily for 7 days"
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-100 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200/50 focus:border-sky-300 transition-all shadow-inner resize-none"
                              rows={5}
                            />
                          </div>
                        </div>

                        <button
                          onClick={submitPrescription}
                          className="w-full py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-sky-500/10 transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-1.5 mt-3"
                        >
                          <CheckCircle size={14} /> Submit & Complete Consultation
                        </button>
                      </div>
                    ) : (
                      // USER: Read-only live display
                      <div className="flex-grow overflow-y-auto p-4 space-y-4">
                        <div className="bg-white border border-sky-100 rounded-2xl p-4 space-y-4 shadow-sm">
                          <div>
                            <span className="block text-[10px] text-sky-600 font-bold uppercase tracking-wider mb-1">Diagnosis Notes</span>
                            <p className="text-xs text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">
                              {diagnosis || <span className="text-slate-400 italic">Doctor is diagnosing...</span>}
                            </p>
                          </div>

                          <div className="border-t border-sky-100 pt-4">
                            <span className="block text-[10px] text-sky-600 font-bold uppercase tracking-wider mb-1">Medication Details</span>
                            <p className="text-xs text-slate-800 font-semibold whitespace-pre-wrap leading-relaxed">
                              {medicines || <span className="text-slate-400 italic">No medication added yet...</span>}
                            </p>
                          </div>
                        </div>
                        
                        <p className="text-[10px] text-slate-400 italic text-center px-4 leading-normal">
                          * This prescription updates dynamically as the doctor types. It will be saved permanently to your dashboard when complete.
                        </p>
                      </div>
                    )}
                  </div>
                )}

              </div>

            </div>
          </aside>
        )}
      </div>

      {/* Google Meet Bottom Controls Bar */}
      <footer className="h-16 sm:h-20 bg-white/90 backdrop-blur-xl border-t border-sky-100 px-3 sm:px-6 flex items-center justify-between z-20 shrink-0 select-none shadow-[0_-4px_20px_0_rgba(14,165,233,0.04)]">
        
        {/* Left Side: Call Info & Timer */}
        <div className="hidden md:flex items-center gap-3 text-xs md:text-sm text-slate-650 font-semibold">
          <span className="font-sora tracking-wide text-slate-800">ILovePets Telehealth</span>
          <span className="text-sky-200">|</span>
          <span className="font-mono bg-sky-50 border border-sky-100 px-2.5 py-1 rounded text-xs text-sky-600 shadow-sm">
            {formatTime(callDuration)}
          </span>
          {appointment && (
            <>
              <span className="text-sky-200">|</span>
              <span className="text-slate-500 truncate max-w-[140px] md:max-w-[200px]">
                {appointment.petName} ({appointment.ownerName})
              </span>
            </>
          )}
        </div>

        {/* Center Side: Active Action Toggles */}
        <div className="flex items-center gap-2 sm:gap-3.5 mx-auto md:mx-0">
          
          {/* Mute Button */}
          <button
            onClick={toggleMute}
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm border ${
              isMuted 
                ? "bg-red-50 border-red-200 text-red-500 hover:bg-red-100 shadow-sm" 
                : "bg-sky-50 border border-sky-100 text-sky-600 hover:bg-sky-100 hover:text-sky-700 hover:border-sky-200"
            }`}
            title={isMuted ? "Unmute Mic" : "Mute Mic"}
          >
            {isMuted ? <MicOff size={16} className="sm:size-[18px]" /> : <Mic size={16} className="sm:size-[18px]" />}
          </button>

          {/* Camera Button */}
          <button
            onClick={toggleVideo}
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm border ${
              isVideoOff 
                ? "bg-red-50 border-red-200 text-red-500 hover:bg-red-100 shadow-sm" 
                : "bg-sky-50 border border-sky-100 text-sky-600 hover:bg-sky-100 hover:text-sky-700 hover:border-sky-200"
            }`}
            title={isVideoOff ? "Turn Video On" : "Turn Video Off"}
          >
            {isVideoOff ? <VideoOff size={16} className="sm:size-[18px]" /> : <VideoIcon size={16} className="sm:size-[18px]" />}
          </button>

          {/* Screen Share Button */}
          <button
            onClick={toggleScreenShare}
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm border ${
              isScreenSharing 
                ? "bg-gradient-to-r from-sky-400 to-blue-500 border-transparent text-white shadow-lg shadow-sky-500/20" 
                : "bg-sky-50 border border-sky-100 text-sky-600 hover:bg-sky-100 hover:text-sky-700 hover:border-sky-200"
            }`}
            title={isScreenSharing ? "Stop Sharing Screen" : "Share Screen"}
          >
            <ScreenShare size={16} className="sm:size-[18px]" />
          </button>

          {/* Leave Button */}
          <button
            onClick={() => {
              if (role === "vet") {
                setShowEndCallModal(true);
              } else {
                exitCall();
              }
            }}
            className="w-12 h-10 sm:w-14 sm:h-12 bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white rounded-xl sm:rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20 hover:scale-[1.05] active:scale-[0.98] transition-all border border-red-500/20"
            title="Leave Session"
          >
            <PhoneOff size={18} className="sm:size-5" />
          </button>
        </div>

        {/* Right Side: Toggle Sidebar & Status */}
        <div className="flex items-center gap-2">
          {isSimulated && (
            <span className="hidden lg:flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-600 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider shadow-sm animate-pulse">
              <AlertTriangle size={11} /> Sim Mode
            </span>
          )}
          
          {/* Chat / Sidebar toggle */}
          <button
            onClick={() => setShowChat(!showChat)}
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 border ${
              showChat 
                ? "bg-gradient-to-r from-sky-400 to-blue-500 border-transparent text-white shadow-lg shadow-sky-500/20" 
                : "bg-sky-50 border border-sky-100 text-sky-600 hover:bg-sky-100 hover:text-sky-700 hover:border-sky-200"
            }`}
            title="Toggle Sidebar Workspace"
          >
            <MessageSquare size={16} className="sm:size-[18px]" />
          </button>
        </div>

      </footer>


      {/* End Call Choice Modal (Google Meet style) */}
      {showEndCallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md animate-fade-in animate-duration-200 animate-fill-both">
          <div className="bg-white border border-sky-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-5 mx-4 shadow-sky-200/35">
            <div className="space-y-1.5 text-center">
              <h3 className="text-base font-bold font-sora text-slate-800">Leave Consultation</h3>
              <p className="text-xs text-slate-500">
                Would you like to just leave the call, or end it completely for everyone?
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={endCallForEveryone}
                className="w-full py-3.5 bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-500/10 transition-all active:scale-[0.99] flex items-center justify-center gap-1.5"
              >
                <PhoneOff size={14} /> End Call for Everyone
              </button>
              
              <button
                onClick={() => {
                  setShowEndCallModal(false);
                  exitCall();
                }}
                className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-850 rounded-xl border border-slate-200/50 transition-all active:scale-[0.99]"
              >
                Just Leave Call
              </button>

              <button
                onClick={() => setShowEndCallModal(false)}
                className="w-full py-2.5 text-xs font-semibold text-slate-400 hover:text-slate-650 transition-all mt-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoConsultation;
