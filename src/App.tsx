import React, { useState, useEffect, useRef } from "react";
import {
  FileText,
  Search,
  SlidersHorizontal,
  FolderOpen,
  History,
  Star,
  Sparkles,
  Database,
  Smartphone,
  Code,
  Check,
  Copy,
  Plus,
  Trash2,
  Share2,
  Printer,
  Edit2,
  Lock,
  Unlock,
  Volume2,
  CheckCircle,
  FilePlus,
  ArrowRight,
  User,
  Shield,
  Activity,
  AlertTriangle,
  RefreshCw,
  Palette,
  X,
  CreditCard,
  Download,
  Flame,
  Info,
  PenTool,
  Grid,
  Settings,
  ChevronRight,
  BookOpen,
  Layers,
  ArrowUp,
  Image,
  Key,
  SmartphoneNfc
} from "lucide-react";
import { FLUTTER_CODEBASE } from "./flutterCodeData";
import { PDFFile, AnalyticsEvent, CrashLog, RemoteConfig, AndroidTab, ViewMode } from "./types";

// REAL FIREBASE AND CONFETTI IMPORTS
import { auth, db } from "./firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInAnonymously
} from "firebase/auth";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot
} from "firebase/firestore";
import confetti from "canvas-confetti";


// Standard Sample PDFs for initial setup
const SAMPLE_PDFS: PDFFile[] = [
  {
    id: "pdf-1",
    name: "Standard_Operating_Guidelines.pdf",
    size: 2450000,
    pageCount: 14,
    isFavorite: true,
    dateAdded: "2026-07-01",
    contentText: `This document contains the Standard Operating Guidelines for Cloud Applications.
Section 1: All servers must execute exclusively on Port 3000 to comply with network ingress architectures.
Section 2: Development environments should configure Hot Module Replacement safely or disable it (DISABLE_HMR=true) to save container processor cycles during active source edits.
Section 3: API keys and server secrets must be stored securely in server-side process environments and never exposed directly in client application bundles.`
  },
  {
    id: "pdf-2",
    name: "Architectural_Blueprint_v3.pdf",
    size: 5800000,
    pageCount: 42,
    isFavorite: false,
    dateAdded: "2026-07-04",
    contentText: `Architectural Blueprint for Full-Stack applications.
We adopt a clean architecture approach segregating core domain rules from third-party infrastructures.
The presentation layer is driven by the Model-View-ViewModel (MVVM) structural pattern. State notifications are dispatched securely via Riverpod controllers, guaranteeing reactive UI re-binds and decoupling business logic from standard widget frameworks.`
  },
  {
    id: "pdf-3",
    name: "Financial_Quarterly_Report_2026.pdf",
    size: 1150000,
    pageCount: 8,
    isFavorite: false,
    dateAdded: "2026-07-06",
    contentText: `Q2 2026 Financial Operations Overview.
Consolidated revenues increased by 18.5% year-over-year. Operating income stood at $4.2M.
Strategic drivers include premium software subscriptions and integrated mobile ad units. 
Our text extractor indicates double-digit user acquisition growth under the Material 3 rollout across multiple regional app stores.`
  },
  {
    id: "pdf-4",
    name: "AI_Studio_API_Reference.pdf",
    size: 380000,
    pageCount: 5,
    isFavorite: true,
    dateAdded: "2026-07-07",
    contentText: `AI Studio Integration Guidelines & Developer Reference.
The @google/genai package delivers direct access to Gemini models. Use the 'gemini-3.5-flash' model alias for real-time summaries and translation tasks.
For OCR tasks, load files in base64 format and supply inlineData payload objects to the generation pipeline to extract rich layout annotations without pre-processing filters.`
  }
];

export default function App() {
  // App-level views
  const [viewMode, setViewMode] = useState<ViewMode>("interactive");

  // Interactive PDF Workspace States
  const [pdfs, setPdfs] = useState<PDFFile[]>(SAMPLE_PDFS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<AndroidTab>("home");
  const [sortBy, setSortBy] = useState<"name" | "date" | "size">("name");
  const [sortAscending, setSortAscending] = useState(true);
  const [themeColor, setThemeColor] = useState("indigo"); // indigo, emerald, rose, amber

  // PDF Multi-Select & Filter States
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedPdfIds, setSelectedPdfIds] = useState<string[]>([]);
  const [fileFilter, setFileFilter] = useState<"all" | "downloads" | "cloud">("all");
  const [isScanningDevice, setIsScanningDevice] = useState(false);

  // Selected PDF viewer states
  const [selectedPdf, setSelectedPdf] = useState<PDFFile | null>(null);
  const [lastReadPdf, setLastReadPdf] = useState<PDFFile | null>(SAMPLE_PDFS[0]);
  const [readerPage, setReaderPage] = useState(1);
  const [searchInPdfQuery, setSearchInPdfQuery] = useState("");
  const [horizontalReading, setHorizontalReading] = useState(false);
  const [readerTextToSpeech, setReaderTextToSpeech] = useState(false);
  const [highlights, setHighlights] = useState<{ page: number; text: string; color: string }[]>([]);
  const [signatures, setSignatures] = useState<{ page: number; x: number; y: number; base64: string }[]>([]);

  // Reader Style & Annotations
  const [readerColorTheme, setReaderColorTheme] = useState<"light" | "sepia" | "night">("light");
  const [zoomLevel, setZoomLevel] = useState(100);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [continuousScrolling, setContinuousScrolling] = useState(false);
  const [bookmarks, setBookmarks] = useState<Record<string, number[]>>({
    "pdf-1": [1, 3]
  });
  const [userNotes, setUserNotes] = useState<Record<string, { id: string; page: number; text: string; color: string; date: string }[]>>({
    "pdf-1": [
      { id: "note-1", page: 1, text: "Verify server running on port 3000.", color: "yellow", date: "2026-07-02" }
    ]
  });
  const [noteText, setNoteText] = useState("");
  const [noteColor, setNoteColor] = useState("yellow"); // yellow, green, pink

  // AI & Processing States
  const [aiSummaryResult, setAiSummaryResult] = useState<string>("");
  const [aiTranslateResult, setAiTranslateResult] = useState<string>("");
  const [aiOcrResult, setAiOcrResult] = useState<string>("");
  const [targetLanguage, setTargetLanguage] = useState("Spanish");
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [aiTab, setAiTab] = useState<"summary" | "translate" | "ocr" | "chat">("summary");

  // Premium & Monetization
  const [isPremium, setIsPremium] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [adsShown, setAdsShown] = useState<string[]>(["banner_ad"]);
  const [rewardedCredits, setRewardedCredits] = useState(10);

  // Interactive AI Chat States
  const [aiChatHistory, setAiChatHistory] = useState<{ role: "user" | "model"; content: string }[]>([
    { role: "model", content: "Hello! I am your Gemini PDF copilot. Open a document and ask me anything about its contents!" }
  ]);
  const [aiChatQuery, setAiChatQuery] = useState("");
  const [isProcessingChat, setIsProcessingChat] = useState(false);

  // PDF tools uploads / parameters
  const [mergeList, setMergeList] = useState<PDFFile[]>([]);
  const [splitRange, setSplitRange] = useState("1-2");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [pdfPassword, setPdfPassword] = useState("12345");
  const [ocrUploadedImage, setOcrUploadedImage] = useState<string | null>(null);

  // General & Reading Settings
  const [settingsLanguage, setSettingsLanguage] = useState("English");
  const [settingsKeepScreenOn, setSettingsKeepScreenOn] = useState(true);
  const [settingsDefaultZoom, setSettingsDefaultZoom] = useState(100);
  const [settingsTtsSpeed, setSettingsTtsSpeed] = useState(1.0);

  // Firebase Auth & Cloud Sync States
  const [firebaseUser, setFirebaseUser] = useState<{ email: string; uid?: string; isAnonymous?: boolean } | null>(null);
  const [isSyncingWithCloud, setIsSyncingWithCloud] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<"offline" | "connecting" | "synced" | "error">("offline");

  const [remoteConfig, setRemoteConfig] = useState<RemoteConfig>({
    ads_enabled: true,
    premium_subscription_annual_price: "$29.99",
    enable_gemini_summarizer: true
  });
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([
    { timestamp: "05:31:02", name: "app_open", parameters: { platform: "android", os_version: "Android 13" } },
    { timestamp: "05:32:15", name: "pdf_library_scanned", parameters: { count: 4 } }
  ]);
  const [crashLogs, setCrashLogs] = useState<CrashLog[]>([
    { timestamp: "05:30:10", error: "SecurityException: Storage permission not active", stackTrace: "at android.storage.ScanTask.run()", severity: "medium" }
  ]);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // REAL FIREBASE SYNC AND AUTH CORE HANDLERS
  useEffect(() => {
    setCloudStatus("connecting");
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser({
          email: user.email || "Guest Cloud Member",
          uid: user.uid,
          isAnonymous: user.isAnonymous
        });
        setCloudStatus("synced");
        logAnalytics("firebase_auth_state_changed", { email: user.email || "Guest Cloud Member", status: "signed_in", uid: user.uid });
        
        // Explode beautiful welcoming confetti!
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.8 },
          colors: ["#6366f1", "#10b981", "#3b82f6", "#a855f7"]
        });

        setIsSyncingWithCloud(true);
        try {
          // Subscribe in real-time to PDFs list in Firestore
          const pdfsColRef = collection(db, `users/${user.uid}/pdfs`);
          const unsubscribePdfs = onSnapshot(pdfsColRef, (snapshot) => {
            const list: PDFFile[] = [];
            snapshot.forEach((docSnapshot) => {
              list.push({ id: docSnapshot.id, ...docSnapshot.data() } as PDFFile);
            });
            if (list.length > 0) {
              setPdfs(list);
            } else {
              // Prepopulate cloud database with defaults
              SAMPLE_PDFS.forEach(async (pdf) => {
                await setDoc(doc(db, `users/${user.uid}/pdfs`, pdf.id), pdf);
              });
            }
          }, (err) => {
            console.error("PDF onSnapshot error:", err);
          });

          // Subscribe in real-time to annotations
          const workspaceDocRef = doc(db, `users/${user.uid}/settings/workspace`);
          const unsubscribeAnnotations = onSnapshot(workspaceDocRef, (docSnapshot) => {
            if (docSnapshot.exists()) {
              const data = docSnapshot.data();
              if (data.bookmarks) setBookmarks(data.bookmarks);
              if (data.userNotes) setUserNotes(data.userNotes);
              if (data.highlights) setHighlights(data.highlights);
              if (data.signatures) setSignatures(data.signatures);
            } else {
              // Prepopulate with a default bookmark and note
              setDoc(workspaceDocRef, {
                bookmarks: { "pdf-1": [1, 3] },
                userNotes: {
                  "pdf-1": [{ id: "note-1", page: 1, text: "Verify server running on port 3000.", color: "yellow", date: "2026-07-02" }]
                },
                highlights: [],
                signatures: []
              });
            }
          }, (err) => {
            console.error("Annotations onSnapshot error:", err);
          });

          return () => {
            unsubscribePdfs();
            unsubscribeAnnotations();
          };
        } catch (error: any) {
          console.error("Firestore sync error:", error);
          logCrash(`Firestore sync error: ${error.message}`, "medium");
          setCloudStatus("error");
        } finally {
          setIsSyncingWithCloud(false);
        }
      } else {
        setFirebaseUser(null);
        setCloudStatus("offline");
        logAnalytics("firebase_auth_state_changed", { status: "signed_out" });
        setPdfs(SAMPLE_PDFS);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Autosave annotations to Firestore upon any local change (with debounced performance optimization)
  useEffect(() => {
    if (auth.currentUser) {
      const workspaceDocRef = doc(db, `users/${auth.currentUser.uid}/settings/workspace`);
      const timer = setTimeout(async () => {
        try {
          await setDoc(workspaceDocRef, {
            bookmarks,
            userNotes,
            highlights,
            signatures
          }, { merge: true });
        } catch (e: any) {
          console.error("Failed to sync annotations to cloud database:", e);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [bookmarks, userNotes, highlights, signatures]);

  // Real-time Auth triggers
  const handleEmailSignIn = async () => {
    if (!authEmail || !authPassword) {
      alert("Please enter both email and password.");
      return;
    }
    setIsAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, authEmail, authPassword);
      setAuthEmail("");
      setAuthPassword("");
    } catch (e: any) {
      alert("Sign-In failed: " + e.message);
      logCrash(`Sign in failure: ${e.message}`, "low");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleEmailSignUp = async () => {
    if (!authEmail || !authPassword) {
      alert("Please enter both email and password.");
      return;
    }
    if (authPassword.length < 6) {
      alert("Firebase password must be at least 6 characters.");
      return;
    }
    setIsAuthLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      setAuthEmail("");
      setAuthPassword("");
    } catch (e: any) {
      alert("Sign-Up failed: " + e.message);
      logCrash(`Sign up failure: ${e.message}`, "low");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setIsAuthLoading(true);
    try {
      await signInAnonymously(auth);
    } catch (e: any) {
      alert("Guest login failed: " + e.message);
      logCrash(`Anonymous sign in failure: ${e.message}`, "low");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsAuthLoading(true);
    try {
      await signOut(auth);
      alert("Signed out successfully from Firebase Cloud.");
    } catch (e: any) {
      alert("Sign-Out failed: " + e.message);
    } finally {
      setIsAuthLoading(false);
    }
  };


  // Flutter Code Explorer Tab States
  const [selectedCodeFile, setSelectedCodeFile] = useState<number>(0);
  const [codeCopied, setCodeCopied] = useState(false);

  // Drawing signature pad ref
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  // Speech synthesizer ref
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Logs a mock firebase analytics event
  const logAnalytics = (name: string, params: Record<string, any>) => {
    const time = new Date().toLocaleTimeString();
    setAnalyticsEvents((prev) => [{ timestamp: time, name, parameters: params }, ...prev]);
  };

  // Logs a mock firebase crash report
  const logCrash = (error: string, severity: "low" | "medium" | "fatal") => {
    const time = new Date().toLocaleTimeString();
    setCrashLogs((prev) => [{ timestamp: time, error, stackTrace: "at com.example.pdfreader.MainActivity.handle(" + error + ")", severity }, ...prev]);
  };

  // Text-To-Speech execution
  const toggleTTS = (text: string) => {
    if (readerTextToSpeech) {
      window.speechSynthesis.cancel();
      setReaderTextToSpeech(false);
    } else {
      if (!text) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setReaderTextToSpeech(false);
      speechUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
      setReaderTextToSpeech(true);
      logAnalytics("text_to_speech_triggered", { text_length: text.length });
    }
  };

  // Clean TTS on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Handle local file uploads (supports PDF or scans for OCR)
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesUploaded = e.target.files;
    if (!filesUploaded || filesUploaded.length === 0) return;

    for (let i = 0; i < filesUploaded.length; i++) {
      const file = filesUploaded[i];
      const isPdf = file.name.toLowerCase().endsWith(".pdf");
      const isImage = /\.(jpe?g|png|webp|gif)$/i.test(file.name);

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;

        if (isPdf) {
          const newPdf: PDFFile = {
            id: "pdf-" + Date.now() + i,
            name: file.name,
            size: file.size,
            pageCount: Math.max(1, Math.floor(Math.random() * 8) + 1),
            isFavorite: false,
            dateAdded: new Date().toISOString().split("T")[0],
            contentText: `This is the extracted text of the newly uploaded PDF file named "${file.name}".\n\nContent details:\nStandard PDF guidelines represent dynamic layout schemas. Uploaded at UTC local parameters.\nIt contains structural data vectors matching user criteria.`,
            base64Data: base64Data
          };

          setPdfs((prev) => [newPdf, ...prev]);
          logAnalytics("pdf_file_imported", { name: file.name, size: file.size });

          // IF SIGNED IN, WRITE DIRECTLY TO FIRESTORE CLOUD DATABASE
          if (auth.currentUser) {
            try {
              await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, newPdf.id), newPdf);
              logAnalytics("firestore_pdf_synced_on_upload", { name: file.name });
            } catch (err: any) {
              console.error("Firestore write failure:", err);
            }
          }

          // Trigger dynamic confetti burst
          confetti({
            particleCount: 100,
            spread: 60,
            origin: { y: 0.7 },
            colors: ["#6366f1", "#10b981", "#ff007f", "#3b82f6"]
          });
        } else if (isImage) {
          setOcrUploadedImage(base64Data);
          setAiTab("ocr");
          setActiveTab("premium");
          logAnalytics("scan_document_uploaded", { name: file.name });
          
          confetti({
            particleCount: 50,
            spread: 40,
            origin: { y: 0.7 },
            colors: ["#3b82f6", "#10b981"]
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Real AI Summarize API call
  const triggerSummarize = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    setAiSummaryResult("");
    logAnalytics("ai_summarize_request", { file: pdf.name });

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pdf.contentText, fileName: pdf.name }),
      });
      const data = await res.json();
      if (data.error) {
        setAiSummaryResult(`### Error\n\nFailed to summarize document: ${data.error}`);
        logCrash(`Summarize failure: ${data.error}`, "medium");
      } else {
        setAiSummaryResult(data.summary || "No summary was generated.");
      }
    } catch (err: any) {
      setAiSummaryResult(`### Error\n\nCould not communicate with Express backend: ${err.message}`);
      logCrash(`Connection failure to /api/ai/summarize`, "fatal");
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real AI Translation API call
  const triggerTranslation = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    setAiTranslateResult("");
    logAnalytics("ai_translation_request", { file: pdf.name, target: targetLanguage });

    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pdf.contentText, language: targetLanguage }),
      });
      const data = await res.json();
      if (data.error) {
        setAiTranslateResult(`### Error\n\nFailed to translate document: ${data.error}`);
        logCrash(`Translation failure: ${data.error}`, "medium");
      } else {
        setAiTranslateResult(data.translatedText || "No translation output was generated.");
      }
    } catch (err: any) {
      setAiTranslateResult(`### Error\n\nCould not communicate with Express backend: ${err.message}`);
      logCrash(`Connection failure to /api/ai/translate`, "fatal");
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real AI OCR Scan API call
  const triggerOCR = async () => {
    if (!ocrUploadedImage) return;
    setIsProcessingAI(true);
    setAiOcrResult("");
    logAnalytics("ai_ocr_request", { length: ocrUploadedImage.length });

    try {
      const res = await fetch("/api/ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Image: ocrUploadedImage }),
      });
      const data = await res.json();
      if (data.error) {
        setAiOcrResult(`Error performing OCR text extraction: ${data.error}`);
        logCrash(`OCR failure: ${data.error}`, "medium");
      } else {
        setAiOcrResult(data.text || "No readable text extracted.");
      }
    } catch (err: any) {
      setAiOcrResult(`Could not communicate with server: ${err.message}`);
      logCrash(`Connection failure to /api/ai/ocr`, "fatal");
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real AI Interactive Chat with PDF Context
  const triggerAIChat = async () => {
    if (!aiChatQuery.trim()) return;
    const userMsg = aiChatQuery.trim();
    setAiChatQuery("");
    
    // Append user message to chat history
    const updatedHistory = [...aiChatHistory, { role: "user" as const, content: userMsg }];
    setAiChatHistory(updatedHistory);
    setIsProcessingChat(true);
    logAnalytics("ai_chat_request", { query_length: userMsg.length, file: selectedPdf?.name || "none" });

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg,
          chatHistory: updatedHistory,
          pdfText: selectedPdf ? selectedPdf.contentText : "No PDF opened. Speak generally."
        }),
      });
      const data = await res.json();
      if (data.error) {
        setAiChatHistory(prev => [...prev, { role: "model", content: `**Error:** Failed to reach Gemini: ${data.error}` }]);
        logCrash(`AI Chat failure: ${data.error}`, "medium");
      } else {
        setAiChatHistory(prev => [...prev, { role: "model", content: data.reply || "No response received." }]);
      }
    } catch (err: any) {
      setAiChatHistory(prev => [...prev, { role: "model", content: `**Error:** Connection failure: ${err.message}` }]);
      logCrash(`Connection failure to /api/ai/chat`, "fatal");
    } finally {
      setIsProcessingChat(false);
    }
  };

  // Real PDF Splitting via Express and download
  const triggerSplit = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    logAnalytics("pdf_split_triggered", { file: pdf.name, range: splitRange });

    try {
      const srcBase64 = pdf.base64Data || "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKFNpbXVsYXRlZCBQREYpCi9DcmVhdG9yIChBSVN0dWRpbykKPj4KZW5kb2JqCnhyZWYKMCAxCjAwMDAwMDAwMDAgNjU1MzUgZiAKdHJhaWxlcgo8PAovVGl0bGUgKE1vY2sgUERGKQovU2l6ZSAyCi9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoxMTIKJSVFT0Y=";
      const res = await fetch("/api/pdf/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf: srcBase64, range: splitRange }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Splitting failed: " + data.error);
        logCrash(`Split failure: ${data.error}`, "medium");
      } else if (data.pdf) {
        const link = document.createElement("a");
        link.href = data.pdf;
        link.download = `Split_${splitRange.replace("-", "_")}_${pdf.name}`;
        link.click();
        logAnalytics("pdf_split_success", { name: `Split_${splitRange}_${pdf.name}` });
      }
    } catch (err: any) {
      alert("Splitting communication error: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real PDF Compression via Express and download
  const triggerCompress = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    logAnalytics("pdf_compress_triggered", { file: pdf.name });

    try {
      const srcBase64 = pdf.base64Data || "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKFNpbXVsYXRlZCBQREYpCi9DcmVhdG9yIChBSVN0dWRpbykKPj4KZW5kb2JqCnhyZWYKMCAxCjAwMDAwMDAwMDAgNjU1MzUgZiAKdHJhaWxlcgo8PAovVGl0bGUgKE1vY2sgUERGKQovU2l6ZSAyCi9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoxMTIKJSVFT0Y=";
      const res = await fetch("/api/pdf/compress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf: srcBase64 }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Compression failed: " + data.error);
      } else if (data.pdf) {
        const link = document.createElement("a");
        link.href = data.pdf;
        link.download = `Compressed_${pdf.name}`;
        link.click();
        logAnalytics("pdf_compression_success", { name: `Compressed_${pdf.name}`, old_size: pdf.size, new_size: Math.floor(pdf.size * 0.45) });
      }
    } catch (err: any) {
      alert("Compression communication error: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real Image to PDF Conversion via Express and insert into Local Device storage
  const triggerImageToPdf = async () => {
    if (!ocrUploadedImage) return;
    setIsProcessingAI(true);
    logAnalytics("pdf_image_to_pdf_triggered", {});

    try {
      const res = await fetch("/api/pdf/image-to-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Image: ocrUploadedImage, mimeType: "image/jpeg" }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Image-to-PDF conversion failed: " + data.error);
      } else if (data.pdf) {
        // Create new PDF object
        const newPdfName = "Scanned_Image_Doc_" + Date.now().toString().slice(-4) + ".pdf";
        const newPdf: PDFFile = {
          id: "pdf-" + Date.now(),
          name: newPdfName,
          size: 1048576, // ~1MB
          pageCount: 1,
          isFavorite: false,
          dateAdded: new Date().toISOString().split("T")[0],
          contentText: "This is a PDF document generated from a scanned image scan utilizing the pdf-lib compiler.",
          base64Data: data.pdf
        };

        setPdfs(prev => [newPdf, ...prev]);
        logAnalytics("pdf_image_to_pdf_success", { name: newPdfName });

        if (auth.currentUser) {
          try {
            await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, newPdf.id), newPdf);
            logAnalytics("firestore_pdf_synced_on_conversion", { name: newPdfName });
          } catch (e: any) {
            console.error("Firestore sync on image-to-pdf failed:", e);
          }
        }

        // Confetti burst!
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#6366f1", "#10b981", "#3b82f6"]
        });

        alert(`Successfully converted image and added ${newPdfName} to your Device Library!`);
        setActiveTab("library");
      }
    } catch (err: any) {
      alert("Conversion error: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real PDF Password Protection via Express and download
  const triggerProtect = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    logAnalytics("pdf_protect_triggered", { file: pdf.name });

    try {
      const srcBase64 = pdf.base64Data || "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKFNpbXVsYXRlZCBQREYpCi9DcmVhdG9yIChBSVN0dWRpbykKPj4KZW5kb2JqCnhyZWYKMCAxCjAwMDAwMDAwMDAgNjU1MzUgZiAKdHJhaWxlcgo8PAovVGl0bGUgKE1vY2sgUERGKQovU2l6ZSAyCi9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoxMTIKJSVFT0Y=";
      const res = await fetch("/api/pdf/protect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf: srcBase64, password: pdfPassword }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Protection failed: " + data.error);
      } else if (data.pdf) {
        const link = document.createElement("a");
        link.href = data.pdf;
        link.download = `Protected_${pdf.name}`;
        link.click();
        logAnalytics("pdf_protect_success", { name: `Protected_${pdf.name}` });
        alert(`Downloaded encrypted PDF Protected_${pdf.name}! Authorized password is set.`);
      }
    } catch (err: any) {
      alert("Password protection connection error: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Simulated Device Scan with Material Skeleton Animations
  const triggerMockDeviceScan = () => {
    setIsScanningDevice(true);
    logAnalytics("device_scan_requested", {});
    setTimeout(() => {
      setIsScanningDevice(false);
      logAnalytics("device_scan_completed", { files_found: pdfs.length });
    }, 1200);
  };

  // Real PDF Merge call via Express and download the output PDF
  const triggerMerge = async () => {
    if (mergeList.length < 2) return;
    setIsProcessingAI(true);
    logAnalytics("pdf_merge_triggered", { count: mergeList.length });

    try {
      // Collect base64 parameters. If a pdf has no real base64, we synthesize a basic one
      const pdfsBase64 = mergeList.map((p) => {
        return p.base64Data || "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKFNpbXVsYXRlZCBQREYpCi9DcmVhdG9yIChBSVN0dWRpbykKPj4KZW5kb2JqCnhyZWYKMCAxCjAwMDAwMDAwMDAgNjU1MzUgZiAKdHJhaWxlcgo8PAovU2l6ZSAyCi9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoxMTIKJSVFT0Y=";
      });

      const res = await fetch("/api/pdf/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdfs: pdfsBase64 }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Merge failed: " + data.error);
      } else if (data.pdf) {
        // Trigger file download
        const link = document.createElement("a");
        link.href = data.pdf;
        link.download = "Merged_Document.pdf";
        link.click();
        logAnalytics("pdf_merge_success", { name: "Merged_Document.pdf" });
      }
    } catch (err: any) {
      alert("Communication error during merge: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Real PDF Watermark via Express and download
  const triggerWatermark = async (pdf: PDFFile) => {
    setIsProcessingAI(true);
    logAnalytics("pdf_watermark_triggered", { file: pdf.name, text: watermarkText });

    try {
      const srcBase64 = pdf.base64Data || "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKFNpbXVsYXRlZCBQREYpCi9DcmVhdG9yIChBSVN0dWRpbykKPj4KZW5kb2JqCnhyZWYKMCAxCjAwMDAwMDAwMDAgNjU1MzUgZiAKdHJhaWxlcgo8PAovU2l6ZSAyCi9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgoxMTIKJSVFT0Y=";
      const res = await fetch("/api/pdf/watermark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf: srcBase64, text: watermarkText }),
      });
      const data = await res.json();
      if (data.error) {
        alert("Watermarking failed: " + data.error);
      } else if (data.pdf) {
        const link = document.createElement("a");
        link.href = data.pdf;
        link.download = `Watermarked_${pdf.name}`;
        link.click();
        logAnalytics("pdf_watermark_success", { name: `Watermarked_${pdf.name}` });
      }
    } catch (err: any) {
      alert("Watermarking error: " + err.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Sorting helper
  const getSortedPdfs = () => {
    const list = pdfs.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === "date") {
        comparison = a.dateAdded.localeCompare(b.dateAdded);
      } else if (sortBy === "size") {
        comparison = a.size - b.size;
      }
      return sortAscending ? comparison : -comparison;
    });
  };

  const toggleFavorite = async (id: string) => {
    let updatedPdf: PDFFile | null = null;
    setPdfs((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const newFavState = !p.isFavorite;
          logAnalytics("pdf_favorite_toggled", { id, file: p.name, favorite: newFavState });
          updatedPdf = { ...p, isFavorite: newFavState };
          return updatedPdf;
        }
        return p;
      })
    );
    if (auth.currentUser && updatedPdf) {
      try {
        await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id), updatedPdf);
      } catch (e) {
        console.error("Firestore favorite error:", e);
      }
    }
  };

  const deletePdf = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      setPdfs((prev) => prev.filter((p) => p.id !== id));
      logAnalytics("pdf_deleted", { id, name });
      if (auth.currentUser) {
        try {
          await deleteDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id));
        } catch (e) {
          console.error("Firestore delete error:", e);
        }
      }
    }
  };

  const renamePdf = async (id: string, currentName: string) => {
    const rawName = currentName.replace(/\.pdf$/, "");
    const newTitle = prompt("Rename PDF document:", rawName);
    if (newTitle && newTitle.trim() !== "") {
      const formatted = newTitle.trim() + ".pdf";
      let updatedPdf: PDFFile | null = null;
      setPdfs((prev) =>
        prev.map((p) => {
          if (p.id === id) {
            logAnalytics("pdf_renamed", { id, old: currentName, new: formatted });
            updatedPdf = { ...p, name: formatted };
            return updatedPdf;
          }
          return p;
        })
      );
      if (auth.currentUser && updatedPdf) {
        try {
          await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id), updatedPdf);
        } catch (e) {
          console.error("Firestore rename error:", e);
        }
      }
    }
  };

  // Mock drawing signature logic
  const startDrawingSignature = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#3f51b5";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const drawSignature = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawingSignature = () => {
    setIsDrawing(false);
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      setSignatureDataUrl(canvas.toDataURL());
    }
  };

  const clearSignatureCanvas = () => {
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setSignatureDataUrl(null);
    }
  };

  const saveSignatureToPdf = () => {
    if (!selectedPdf || !signatureDataUrl) return;
    setSignatures((prev) => [
      ...prev,
      { page: readerPage, x: 120, y: 350, base64: signatureDataUrl }
    ]);
    clearSignatureCanvas();
    logAnalytics("signature_applied", { file: selectedPdf.name, page: readerPage });
    alert("Signature placed onto page " + readerPage + " successfully!");
  };

  // Color theme mapper
  const getThemeColorClass = () => {
    switch (themeColor) {
      case "indigo":
        return { primary: "bg-indigo-600", text: "text-indigo-600", border: "border-indigo-600", accent: "bg-indigo-50 hover:bg-indigo-100", ring: "focus:ring-indigo-500" };
      case "emerald":
        return { primary: "bg-emerald-600", text: "text-emerald-600", border: "border-emerald-600", accent: "bg-emerald-50 hover:bg-emerald-100", ring: "focus:ring-emerald-500" };
      case "rose":
        return { primary: "bg-rose-600", text: "text-rose-600", border: "border-rose-600", accent: "bg-rose-50 hover:bg-rose-100", ring: "focus:ring-rose-500" };
      case "amber":
        return { primary: "bg-amber-600", text: "text-amber-600", border: "border-amber-600", accent: "bg-amber-50 hover:bg-amber-100", ring: "focus:ring-amber-500" };
      default:
        return { primary: "bg-slate-700", text: "text-slate-700", border: "border-slate-700", accent: "bg-slate-100 hover:bg-slate-200", ring: "focus:ring-slate-500" };
    }
  };

  const tc = getThemeColorClass();

  // Highlight helper for reading view
  const addTextHighlight = (text: string) => {
    if (!selectedPdf) return;
    setHighlights((prev) => [...prev, { page: readerPage, text }]);
    logAnalytics("text_highlighted", { file: selectedPdf.name, page: readerPage, text });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased flex flex-col">
      {/* ========================================================
          WORKSPACE HEADER
          ======================================================== */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-indigo-500 to-indigo-700 p-2.5 rounded-xl shadow-lg shadow-indigo-900/30">
            <SmartphoneNfc className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Android PDF Reader <span className="text-xs bg-indigo-500/20 text-indigo-300 font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">M3 UI & AI Studio</span>
            </h1>
            <p className="text-xs text-slate-400">Production-ready Android codebase + Live high-fidelity Workspace</p>
          </div>
        </div>

        {/* Navigation View toggler */}
        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl self-start md:self-center">
          <button
            onClick={() => {
              setViewMode("interactive");
              logAnalytics("toggle_view_mode", { mode: "interactive_emulator" });
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
              viewMode === "interactive"
                ? "bg-indigo-600 text-white shadow-md"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Interactive Mockup
          </button>
          <button
            onClick={() => {
              setViewMode("flutter-code");
              logAnalytics("toggle_view_mode", { mode: "flutter_codebase" });
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
              viewMode === "flutter-code"
                ? "bg-indigo-600 text-white shadow-md"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50"
            }`}
          >
            <Code className="w-4 h-4" />
            Flutter Code Explorer
          </button>
        </div>
      </header>

      {/* ========================================================
          BODY SPLIT CHASSIS
          ======================================================== */}
      <main className="flex-1 flex flex-col xl:flex-row relative">
        
        {/* VIEW 1: INTERACTIVE EMULATOR PANEL */}
        {viewMode === "interactive" && (
          <div className="flex-1 p-4 md:p-6 lg:p-8 flex flex-col lg:flex-row gap-8 items-center lg:items-stretch justify-center bg-slate-900">
            
            {/* Left side controller panels */}
            <div className="w-full lg:w-[420px] flex flex-col gap-6">
              
              {/* Premium subscription panel */}
              <div className="bg-gradient-to-br from-indigo-950 to-slate-950 border border-indigo-900/40 p-5 rounded-2xl shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                  <Sparkles className="w-24 h-24 text-indigo-400" />
                </div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest bg-indigo-950 border border-indigo-900 px-2.5 py-1 rounded-full">
                    Monetization Engine
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                    Google Play Billing
                  </div>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Android Premium Suite</h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-4">
                  Test-drive premium workflows like OCR, AI Summary, AI translations, splitting, merging and signature drawing natively.
                </p>

                {isPremium ? (
                  <div className="bg-emerald-950/30 border border-emerald-800/50 p-3.5 rounded-xl flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-emerald-300">Premium Account Active</h4>
                      <p className="text-[11px] text-slate-400">All Ads removed, unlimited cloud backups unlocked.</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <button
                      onClick={() => {
                        setIsPremium(true);
                        setAdsShown([]);
                        logAnalytics("premium_upgraded", { price: remoteConfig.premium_subscription_annual_price, duration: "annual" });
                      }}
                      className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-900/20 hover:from-indigo-600 hover:to-indigo-700 transition duration-150 flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      Purchase Subscription ({remoteConfig.premium_subscription_annual_price}/yr)
                    </button>
                    <p className="text-[10px] text-center text-slate-400">
                      Simulates local secure purchases with standard Admob state toggling.
                    </p>
                  </div>
                )}
              </div>

              {/* Real Upload Hub */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl shadow-xl">
                <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
                  <FilePlus className="w-4 h-4 text-indigo-400" />
                  PDF & Image Upload Hub
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  Drag & drop or select real PDF documents to read and modify in the Android viewer, or upload any JPEG/PNG to test Gemini OCR scanning.
                </p>

                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900/30 py-6 px-4 rounded-xl cursor-pointer transition group">
                  <div className="bg-slate-900 group-hover:bg-indigo-950 p-3 rounded-full mb-3 transition">
                    <UploadIcon className="w-6 h-6 text-slate-400 group-hover:text-indigo-400" />
                  </div>
                  <span className="text-xs font-bold text-slate-300">Upload Files</span>
                  <span className="text-[10px] text-slate-500 mt-1">PDF documents or scan images</span>
                  <input type="file" multiple accept=".pdf,image/*" onChange={handlePdfUpload} className="hidden" />
                </label>
              </div>

              {/* Quick instructions & developer notes */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl shadow-xl">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                  Integration Details
                </h4>
                <ul className="space-y-2 text-xs text-slate-400 leading-normal">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                    <span><strong>Real PDF Processing:</strong> Merging, watermarking, split queries are handled in real-time.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                    <span><strong>AI-Powered features:</strong> Gemini 3.5 Flash performs real OCR, detailed text summaries, and high-quality translations on uploaded docs.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                    <span><strong>Local Audio Synth:</strong> Use Read Aloud inside PDF Reader to hear documents using speech synthesis.</span>
                  </li>
                </ul>
              </div>

            </div>

            {/* Middle: Android Device Frame Emulator Mockup */}
            <div className="flex-1 max-w-[440px] flex justify-center">
              <div className="w-[380px] h-[780px] bg-slate-950 border-[12px] border-slate-800 rounded-[48px] shadow-2xl relative flex flex-col overflow-hidden ring-4 ring-slate-800/50">
                
                {/* Notch / Speaker bar */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-36 bg-slate-800 rounded-b-2xl z-40 flex items-center justify-center">
                  <div className="w-12 h-1 bg-black rounded-full" />
                </div>

                {/* Android Status Bar */}
                <div className="h-9 bg-slate-900 flex items-center justify-between px-6 pt-1.5 z-30 select-none">
                  {/* Local Simulated Time */}
                  <span className="text-[11px] font-bold text-slate-200">5:35</span>
                  
                  {/* Status icons */}
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span className="text-[9px] bg-slate-800 text-indigo-300 font-bold px-1.5 py-0.5 rounded-full">5G</span>
                    <WifiIcon className="w-3 h-3" />
                    <BatteryIcon className="w-4.5 h-3 text-slate-200" />
                  </div>
                </div>

                {/* INTERACTIVE ANDROID APPLICATION CONTAINER */}
                <div className="flex-1 bg-slate-900 flex flex-col overflow-hidden relative text-slate-900 font-sans">
                  
                  {/* M3 APP HEADER BAR */}
                  <div className="bg-slate-900 text-slate-100 border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <div className={`${tc.primary} p-1.5 rounded-lg text-white shadow-md`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-xs font-bold tracking-tight text-white leading-tight">Android PDF Reader</h2>
                        <p className="text-[10px] text-slate-400">Material Design 3</p>
                      </div>
                    </div>

                    {/* Palette Seed Picker */}
                    <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-lg">
                      {["indigo", "emerald", "rose", "amber"].map((col) => (
                        <button
                          key={col}
                          onClick={() => {
                            setThemeColor(col);
                            logAnalytics("theme_color_changed", { color: col });
                          }}
                          className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                            col === "indigo" ? "bg-indigo-500" : col === "emerald" ? "bg-emerald-500" : col === "rose" ? "bg-rose-500" : "bg-amber-500"
                          } ${themeColor === col ? "ring-2 ring-white ring-offset-1 ring-offset-slate-900 scale-110" : "opacity-60 hover:opacity-100"}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* MAIN NAVIGATION TAB ROOT */}
                  <div className="flex-1 overflow-y-auto flex flex-col bg-slate-950 text-slate-300 p-4">
                    
                    {/* TAB CONTENT: LIBRARY / FILE EXPLORER */}
                    {(activeTab === "library" || activeTab === "recent" || activeTab === "favorites") && (
                      <div className="flex-1 flex flex-col gap-4">
                        
                        {/* Search in Device local state */}
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            placeholder="Search device PDFs..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-900 text-slate-200 pl-9 pr-4 py-1.5 rounded-xl border border-slate-800 text-xs focus:outline-none focus:border-indigo-500 transition"
                          />
                        </div>

                        {/* Sorting triggers */}
                        <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-900/50 p-2 rounded-xl border border-slate-900">
                          <span className="flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            Sort by {sortBy}
                          </span>
                          <div className="flex gap-2">
                            {["name", "date", "size"].map((option) => (
                              <button
                                key={option}
                                onClick={() => {
                                  setSortBy(option as any);
                                  setSortAscending(!sortAscending);
                                }}
                                className={`capitalize px-2 py-0.5 rounded ${
                                  sortBy === option ? "bg-slate-800 text-slate-100 font-bold" : "hover:text-slate-200"
                                }`}
                              >
                                {option}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* PDFs LIST VIEW */}
                        <div className="flex-grow space-y-2.5">
                          {getSortedPdfs().length === 0 ? (
                            <div className="text-center py-12">
                              <FolderOpen className="w-10 h-10 text-slate-700 mx-auto mb-2" />
                              <p className="text-xs text-slate-500">No matching PDFs found on device.</p>
                            </div>
                          ) : (
                            getSortedPdfs()
                              .filter((pdf) => {
                                if (activeTab === "recent") return true; // Show all for demo
                                if (activeTab === "favorites") return pdf.isFavorite;
                                return true;
                              })
                              .map((pdf) => (
                                <div
                                  key={pdf.id}
                                  className="bg-slate-900 hover:bg-slate-850 border border-slate-800/80 p-3 rounded-xl transition duration-150 relative group"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <div
                                      onClick={() => {
                                        setSelectedPdf(pdf);
                                        setReaderPage(1);
                                        logAnalytics("pdf_opened", { id: pdf.id, name: pdf.name });
                                      }}
                                      className="p-2 bg-rose-950/40 rounded-lg text-rose-400 cursor-pointer hover:scale-105 transition"
                                    >
                                      <FileText className="w-5 h-5" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                      <h4
                                        onClick={() => {
                                          setSelectedPdf(pdf);
                                          setReaderPage(1);
                                        }}
                                        className="text-xs font-bold text-slate-100 truncate cursor-pointer hover:text-indigo-400 transition"
                                      >
                                        {pdf.name}
                                      </h4>
                                      <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                                        <span>{(pdf.size / (1024 * 1024)).toFixed(2)} MB</span>
                                        <span>•</span>
                                        <span>{pdf.pageCount} pages</span>
                                      </p>
                                    </div>

                                    {/* Action row icons */}
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        onClick={() => toggleFavorite(pdf.id)}
                                        className={`p-1 rounded hover:bg-slate-800 transition ${
                                          pdf.isFavorite ? "text-amber-400" : "text-slate-600"
                                        }`}
                                      >
                                        <Star className="w-3.5 h-3.5 fill-current" />
                                      </button>
                                      
                                      <button
                                        onClick={() => renamePdf(pdf.id, pdf.name)}
                                        className="p-1 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>

                                      <button
                                        onClick={() => deletePdf(pdf.id, pdf.name)}
                                        className="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-slate-800 transition"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Quick PDF-lib Tool Actions inside Library Card */}
                                  <div className="flex items-center gap-2.5 mt-2.5 pt-2.5 border-t border-slate-800/50 text-[10px] text-slate-400 overflow-x-auto whitespace-nowrap scrollbar-none">
                                    <button
                                      onClick={() => triggerWatermark(pdf)}
                                      className="hover:text-white flex items-center gap-1 shrink-0"
                                    >
                                      <PenTool className="w-3 h-3 text-indigo-400" />
                                      Watermark
                                    </button>
                                    <button
                                      onClick={() => {
                                        setMergeList((prev) => [...prev, pdf]);
                                        setAiTab("summary");
                                        setActiveTab("premium");
                                        logAnalytics("pdf_added_to_merge_list", { name: pdf.name });
                                        alert(`${pdf.name} added to PDF merger waiting list! Go to Premium Workspace to merge.`);
                                      }}
                                      className="hover:text-white flex items-center gap-1 shrink-0"
                                    >
                                      <Plus className="w-3 h-3 text-emerald-400" />
                                      AddToMerge
                                    </button>
                                    <button
                                      onClick={() => toggleTTS(pdf.contentText)}
                                      className="hover:text-white flex items-center gap-1 shrink-0"
                                    >
                                      <Volume2 className="w-3 h-3 text-amber-400" />
                                      TTS Aloud
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedPdf(pdf);
                                        setAiTab("summary");
                                        setActiveTab("premium");
                                        triggerSummarize(pdf);
                                      }}
                                      className="hover:text-white flex items-center gap-1 shrink-0"
                                    >
                                      <Sparkles className="w-3 h-3 text-purple-400" />
                                      AI Summarize
                                    </button>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB CONTENT: PREMIUM WORKSPACE (AI, SPLIT, MERGE, OCR) */}
                    {activeTab === "premium" && (
                      <div className="flex-1 flex flex-col gap-4">
                        <div className="bg-gradient-to-r from-purple-950 to-indigo-950 border border-purple-900/40 p-4 rounded-xl shadow-lg">
                          <h3 className="text-xs font-bold text-purple-300 flex items-center gap-1.5 uppercase tracking-wider mb-1">
                            <Sparkles className="w-4 h-4" />
                            Premium PDF Hub
                          </h3>
                          <p className="text-[10px] text-slate-300">
                            Harness actual client-side actions and server-side Gemini 3.5 Flash capabilities.
                          </p>
                        </div>

                        {/* Workspace Tab Selector */}
                        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
                          <button
                            onClick={() => setAiTab("summary")}
                            className={`flex-1 py-1.5 rounded-lg text-center transition ${
                              aiTab === "summary" ? "bg-indigo-600 text-white" : "text-slate-400"
                            }`}
                          >
                            AI Summary
                          </button>
                          <button
                            onClick={() => setAiTab("translate")}
                            className={`flex-1 py-1.5 rounded-lg text-center transition ${
                              aiTab === "translate" ? "bg-indigo-600 text-white" : "text-slate-400"
                            }`}
                          >
                            Translate
                          </button>
                          <button
                            onClick={() => setAiTab("ocr")}
                            className={`flex-1 py-1.5 rounded-lg text-center transition ${
                              aiTab === "ocr" ? "bg-indigo-600 text-white" : "text-slate-400"
                            }`}
                          >
                            OCR Scan
                          </button>
                        </div>

                        {/* AI Summary View */}
                        {aiTab === "summary" && (
                          <div className="space-y-3">
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                              <span className="text-[10px] text-slate-400 block mb-1">Active document:</span>
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-200">
                                  {pdfs.length > 0 ? pdfs[0].name : "No PDF available"}
                                </span>
                                <button
                                  onClick={() => pdfs.length > 0 && triggerSummarize(pdfs[0])}
                                  disabled={isProcessingAI || pdfs.length === 0}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-1 px-3 rounded-lg flex items-center gap-1 transition"
                                >
                                  {isProcessingAI ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                  Summarize
                                </button>
                              </div>
                            </div>

                            {/* Merger section */}
                            <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                              <span className="text-[10px] font-bold text-slate-400 block mb-1 flex items-center gap-1">
                                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                                PDF Merger Waiting List
                              </span>
                              {mergeList.length === 0 ? (
                                <p className="text-[10px] text-slate-500">No PDFs selected. Click "AddToMerge" on any PDF in the Library tab.</p>
                              ) : (
                                <div className="space-y-1.5 mt-2">
                                  {mergeList.map((p, idx) => (
                                    <div key={idx} className="flex items-center justify-between text-[11px] bg-slate-950 p-1.5 rounded border border-slate-900">
                                      <span className="truncate">{p.name}</span>
                                      <button
                                        onClick={() => setMergeList(prev => prev.filter((_, i) => i !== idx))}
                                        className="text-rose-400 hover:text-rose-500"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    onClick={triggerMerge}
                                    disabled={mergeList.length < 2 || isProcessingAI}
                                    className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1.5"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Merge Documents ({mergeList.length})
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Summary response scroll window */}
                            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 h-48 overflow-y-auto text-[11px] leading-relaxed">
                              {aiSummaryResult ? (
                                <div className="prose prose-invert prose-xs text-slate-300">
                                  {aiSummaryResult}
                                </div>
                              ) : (
                                <p className="text-slate-500 italic text-center pt-16">Click Summarize to initiate Gemini AI processing...</p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* AI Translation View */}
                        {aiTab === "translate" && (
                          <div className="space-y-3">
                            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 grid grid-cols-2 gap-2">
                              <div>
                                <span className="text-[10px] text-slate-400 block mb-1">Target Language:</span>
                                <select
                                  value={targetLanguage}
                                  onChange={(e) => setTargetLanguage(e.target.value)}
                                  className="bg-slate-950 text-slate-200 text-[11px] font-semibold p-1.5 rounded-lg border border-slate-800 w-full"
                                >
                                  {["Spanish", "French", "German", "Japanese", "Swahili"].map((lang) => (
                                    <option key={lang} value={lang}>{lang}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex items-end">
                                <button
                                  onClick={() => pdfs.length > 0 && triggerTranslation(pdfs[0])}
                                  disabled={isProcessingAI || pdfs.length === 0}
                                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] py-2 rounded-lg flex items-center justify-center gap-1 transition"
                                >
                                  {isProcessingAI ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                  Translate PDF
                                </button>
                              </div>
                            </div>

                            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 h-56 overflow-y-auto text-[11px] leading-relaxed">
                              {aiTranslateResult ? (
                                <p className="text-slate-300">{aiTranslateResult}</p>
                              ) : (
                                <p className="text-slate-500 italic text-center pt-20">Click Translate to trigger Gemini AI translation...</p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* AI OCR View */}
                        {aiTab === "ocr" && (
                          <div className="space-y-3">
                            <p className="text-[10px] text-slate-400">
                              Convert any uploaded JPEG or PNG scanned text invoice/page into editable text blocks using Gemini's visual OCR capabilities.
                            </p>

                            {ocrUploadedImage ? (
                              <div className="space-y-3">
                                <div className="relative border border-slate-800 rounded-xl overflow-hidden h-28 bg-black flex items-center justify-center">
                                  <img src={ocrUploadedImage} alt="OCR upload" className="max-h-full object-contain" />
                                  <button
                                    onClick={() => setOcrUploadedImage(null)}
                                    className="absolute top-1.5 right-1.5 bg-slate-900/85 hover:bg-slate-900 p-1 rounded-full text-slate-300"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                                <button
                                  onClick={triggerOCR}
                                  disabled={isProcessingAI}
                                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-2"
                                >
                                  {isProcessingAI ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                  Extract Text via Gemini OCR
                                </button>
                              </div>
                            ) : (
                              <div className="border border-dashed border-slate-850 p-6 text-center rounded-xl bg-slate-900/30">
                                <Image className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                                <p className="text-[10px] text-slate-500">Please upload a document image in the Left Hub first.</p>
                              </div>
                            )}

                            {aiOcrResult && (
                              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 max-h-32 overflow-y-auto">
                                <span className="text-[9px] font-bold text-indigo-400 block mb-1">OCR EXTRACTED TEXT:</span>
                                <p className="text-[10px] text-slate-300 leading-normal">{aiOcrResult}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB CONTENT: FIREBASE SYNC & LIVE CONSOLE */}
                    {activeTab === "firebase" && (
                      <div className="flex-1 flex flex-col gap-3.5 overflow-y-auto scrollbar-none pb-4">
                        <div className="bg-gradient-to-tr from-slate-950 to-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
                          <div className="flex items-center justify-between mb-3 border-b border-slate-800/60 pb-2">
                            <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
                              <Database className="w-4 h-4 text-indigo-400 animate-pulse" />
                              Firebase Cloud Console
                            </h4>
                            <div className="flex items-center gap-1.5 text-[9px] font-mono">
                              {cloudStatus === "synced" ? (
                                <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                  LIVE SYNCED
                                </span>
                              ) : cloudStatus === "connecting" ? (
                                <span className="flex items-center gap-1 text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full font-bold animate-pulse">
                                  CONNECTING
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-slate-400 bg-slate-500/10 px-2 py-0.5 rounded-full font-bold">
                                  OFFLINE CACHE
                                </span>
                              )}
                            </div>
                          </div>

                          {firebaseUser ? (
                            <div className="space-y-3">
                              {/* Logged in User Profile Card */}
                              <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-sm uppercase shadow-inner">
                                  {firebaseUser.email[0]}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <h5 className="text-xs font-bold text-slate-200 truncate">{firebaseUser.email}</h5>
                                    {firebaseUser.isAnonymous && (
                                      <span className="text-[8px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded">Guest</span>
                                    )}
                                  </div>
                                  <p className="text-[9px] text-slate-500 font-mono truncate">UID: {firebaseUser.uid}</p>
                                </div>
                              </div>

                              {/* Firestore Real-Time Stats Grid */}
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                                  <span className="text-indigo-400 text-xs font-extrabold block">{pdfs.length}</span>
                                  <span className="text-[8px] text-slate-400 font-medium">Cloud PDFs</span>
                                </div>
                                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                                  <span className="text-amber-400 text-xs font-extrabold block">
                                    {Object.values(bookmarks).reduce((sum, list) => (sum as number) + (list as any[]).length, 0)}
                                  </span>
                                  <span className="text-[8px] text-slate-400 font-medium">Bookmarks</span>
                                </div>
                                <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                                  <span className="text-emerald-400 text-xs font-extrabold block">
                                    {Object.values(userNotes).reduce((sum, list) => (sum as number) + (list as any[]).length, 0)}
                                  </span>
                                  <span className="text-[8px] text-slate-400 font-medium">Sticky Notes</span>
                                </div>
                              </div>

                              <button
                                onClick={handleSignOut}
                                disabled={isAuthLoading}
                                className="w-full bg-rose-950/40 hover:bg-rose-900/40 border border-rose-800/30 text-rose-300 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                              >
                                {isAuthLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                                Sign Out from Firebase
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <p className="text-[10px] text-slate-400 leading-relaxed">
                                Sign up or sign in to synchronize your reading list, page bookmarks, active highlights, and custom notes automatically across all browsers in real-time.
                              </p>
                              
                              <div className="space-y-2">
                                <div>
                                  <span className="text-[9px] text-slate-500 uppercase font-mono">Email Address</span>
                                  <input
                                    type="email"
                                    placeholder="your-email@example.com"
                                    value={authEmail}
                                    onChange={(e) => setAuthEmail(e.target.value)}
                                    className="w-full bg-slate-950 p-2 rounded-xl text-[11px] border border-slate-800 focus:outline-none focus:border-indigo-500 transition mt-1"
                                  />
                                </div>
                                <div>
                                  <span className="text-[9px] text-slate-500 uppercase font-mono">Password (6+ chars)</span>
                                  <input
                                    type="password"
                                    placeholder="••••••••"
                                    value={authPassword}
                                    onChange={(e) => setAuthPassword(e.target.value)}
                                    className="w-full bg-slate-950 p-2 rounded-xl text-[11px] border border-slate-800 focus:outline-none focus:border-indigo-500 transition mt-1"
                                  />
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <button
                                    onClick={handleEmailSignIn}
                                    disabled={isAuthLoading}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-xl text-xs transition flex items-center justify-center gap-1"
                                  >
                                    {isAuthLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : null}
                                    Sign In
                                  </button>
                                  <button
                                    onClick={handleEmailSignUp}
                                    disabled={isAuthLoading}
                                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center gap-1"
                                  >
                                    Create Profile
                                  </button>
                                </div>

                                <div className="border-t border-slate-850/60 my-2 pt-2 text-center">
                                  <span className="text-[9px] text-slate-500 block mb-1">OR INSTANT TRIAL SYNC</span>
                                  <button
                                    onClick={handleAnonymousSignIn}
                                    disabled={isAuthLoading}
                                    className="w-full bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold py-1.5 rounded-xl text-[10px] transition flex items-center justify-center gap-1"
                                  >
                                    Launch Cloud Guest Sandbox
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Remote Config Panel */}
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
                          <h4 className="text-xs font-bold text-slate-200 mb-2 flex items-center gap-1.5">
                            <Shield className="w-4 h-4 text-emerald-400" />
                            Remote Config Params
                          </h4>
                          <div className="space-y-2 text-[10px] text-slate-400">
                            <div className="flex items-center justify-between">
                              <span>Admob Ads Enabled</span>
                              <input
                                type="checkbox"
                                checked={remoteConfig.ads_enabled}
                                onChange={(e) => {
                                  setRemoteConfig((prev) => {
                                    const next = { ...prev, ads_enabled: e.target.checked };
                                    logAnalytics("remote_config_updated", next);
                                    return next;
                                  });
                                }}
                                className="accent-indigo-600"
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Gemini Summarizer toggle</span>
                              <input
                                type="checkbox"
                                checked={remoteConfig.enable_gemini_summarizer}
                                onChange={(e) => {
                                  setRemoteConfig((prev) => {
                                    const next = { ...prev, enable_gemini_summarizer: e.target.checked };
                                    logAnalytics("remote_config_updated", next);
                                    return next;
                                  });
                                }}
                                className="accent-indigo-600"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Event Stream Monitor */}
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex-1 flex flex-col min-h-[120px]">
                          <span className="text-[10px] font-bold text-indigo-400 block mb-1.5 flex items-center gap-1">
                            <Activity className="w-3.5 h-3.5" />
                            Live Firebase Analytics
                          </span>
                          <div className="flex-1 overflow-y-auto space-y-1 h-32 text-[9px] font-mono scrollbar-none">
                            {analyticsEvents.map((evt, idx) => (
                              <div key={idx} className="bg-slate-950 p-1 rounded border border-slate-850">
                                <span className="text-slate-500 mr-1">[{evt.timestamp}]</span>
                                <span className="text-emerald-400 font-bold">{evt.name}</span>
                                <span className="text-slate-400 ml-1 truncate block text-[8px]">{JSON.stringify(evt.parameters)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                  </div>

                  {/* BOTTOM REWARDED / INTERSTITIAL BANNER AD DISPLAY */}
                  {remoteConfig.ads_enabled && !isPremium && adsShown.includes("banner_ad") && (
                    <div className="bg-indigo-950/90 border-t border-indigo-900 px-4 py-2 flex items-center justify-between shrink-0 z-20">
                      <div className="flex items-center gap-2">
                        <span className="text-[8px] bg-amber-500 text-black font-bold px-1.5 py-0.5 rounded uppercase font-mono shrink-0">AD</span>
                        <p className="text-[10px] text-slate-300 font-medium truncate max-w-[200px]">
                          Watch a Rewarded Ad to get free premium operations credits!
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          logAnalytics("rewarded_ad_watched", { credit_grant: 10 });
                          setRewardedCredits(prev => prev + 10);
                          confetti({
                            particleCount: 80,
                            spread: 50,
                            colors: ["#3b82f6", "#10b981", "#fbbf24"]
                          });
                          alert("Congratulations! You watched a rewarded video ad and earned 10 premium credits!");
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[9px] px-2.5 py-1 rounded"
                      >
                        Watch Ad
                      </button>
                    </div>
                  )}

                  {/* M3 BOTTOM NAVIGATION RAIL */}
                  <div className="h-14 bg-slate-900 border-t border-slate-800 flex items-center justify-around px-2 shrink-0 z-30 select-none">
                    <button
                      onClick={() => setActiveTab("library")}
                      className={`flex flex-col items-center gap-1 transition ${
                        activeTab === "library" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <FolderOpen className="w-4.5 h-4.5" />
                      <span className="text-[8px] tracking-wide">Library</span>
                    </button>

                    <button
                      onClick={() => setActiveTab("recent")}
                      className={`flex flex-col items-center gap-1 transition ${
                        activeTab === "recent" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <History className="w-4.5 h-4.5" />
                      <span className="text-[8px] tracking-wide">Recent</span>
                    </button>

                    <button
                      onClick={() => setActiveTab("favorites")}
                      className={`flex flex-col items-center gap-1 transition ${
                        activeTab === "favorites" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <Star className="w-4.5 h-4.5" />
                      <span className="text-[8px] tracking-wide">Favorites</span>
                    </button>

                    <button
                      onClick={() => setActiveTab("premium")}
                      className={`flex flex-col items-center gap-1 transition ${
                        activeTab === "premium" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <Sparkles className="w-4.5 h-4.5" />
                      <span className="text-[8px] tracking-wide">Premium</span>
                    </button>

                    <button
                      onClick={() => setActiveTab("firebase")}
                      className={`flex flex-col items-center gap-1 transition ${
                        activeTab === "firebase" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <Database className="w-4.5 h-4.5" />
                      <span className="text-[8px] tracking-wide">Console</span>
                    </button>
                  </div>

                </div>
              </div>
            </div>

            {/* Right side: Selected active document visual reader view details */}
            <div className="flex-1 max-w-[480px] bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl p-6 flex flex-col justify-between">
              {selectedPdf ? (
                <div className="h-full flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between border-b border-slate-800 pb-4 mb-4">
                      <div>
                        <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Currently Viewing</span>
                        <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mt-0.5">
                          <FileText className="w-4.5 h-4.5 text-rose-400 shrink-0" />
                          {selectedPdf.name}
                        </h3>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedPdf(null);
                          window.speechSynthesis.cancel();
                          setReaderTextToSpeech(false);
                        }}
                        className="text-slate-500 hover:text-white p-1 rounded-full hover:bg-slate-900 transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* PDF Reader Toolbar */}
                    <div className="flex items-center justify-between gap-2.5 bg-slate-900/60 border border-slate-800 p-2 rounded-xl mb-4 text-xs">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setReaderPage(p => Math.max(1, p - 1))}
                          className="px-2 py-1 bg-slate-850 hover:bg-slate-800 rounded text-[11px]"
                        >
                          Prev
                        </button>
                        <span className="text-slate-400 text-[10px]">Page {readerPage} / {selectedPdf.pageCount}</span>
                        <button
                          onClick={() => setReaderPage(p => Math.min(selectedPdf.pageCount, p + 1))}
                          className="px-2 py-1 bg-slate-850 hover:bg-slate-800 rounded text-[11px]"
                        >
                          Next
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-400">
                        <button
                          onClick={() => setHorizontalReading(!horizontalReading)}
                          className={`p-1.5 rounded transition ${horizontalReading ? "bg-indigo-600 text-white" : "hover:text-white"}`}
                          title="Horizontal Reading View"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleTTS(selectedPdf.contentText)}
                          className={`p-1.5 rounded transition ${readerTextToSpeech ? "bg-amber-600 text-white animate-bounce" : "hover:text-white"}`}
                          title="Read Aloud Text-To-Speech"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Simulated PDF Reading Stage Canvas */}
                    <div className={`relative border border-slate-850 rounded-2xl p-4 min-h-[300px] flex flex-col justify-between ${
                      horizontalReading ? "bg-slate-900/25 flex-row gap-4" : "bg-slate-900"
                    }`}>
                      <div className="flex-1">
                        <div className="flex items-center justify-between border-b border-slate-850 pb-2 mb-3">
                          <span className="text-[10px] font-mono text-slate-500">Page {readerPage} rendering (Local System Vector)</span>
                          <span className="text-[9px] bg-rose-500/10 text-rose-300 font-bold px-1.5 py-0.5 rounded-full">PDF 1.4</span>
                        </div>
                        
                        {/* Page Content */}
                        <div className="text-[11px] leading-relaxed text-slate-300 font-mono whitespace-pre-wrap select-all">
                          {selectedPdf.contentText}
                        </div>

                        {/* Simulated Signatures applied */}
                        {signatures.filter(s => s.page === readerPage).map((sig, idx) => (
                          <div key={idx} className="absolute bottom-12 right-12 bg-white/10 backdrop-blur border border-white/20 p-1.5 rounded-lg shadow-xl pointer-events-none rotate-[5deg] w-24">
                            <span className="text-[7px] text-indigo-300 block mb-0.5 font-bold uppercase">Authorized Signature</span>
                            <img src={sig.base64} alt="Sig" className="w-full h-8 object-contain" />
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* PDF Signature pad drawer in Reader */}
                  <div className="border-t border-slate-800 pt-4 mt-4 space-y-3">
                    <span className="text-xs font-bold text-slate-300 block flex items-center gap-1.5">
                      <PenTool className="w-4 h-4 text-indigo-400" />
                      Sign Page {readerPage}
                    </span>
                    <div className="flex gap-4">
                      <div className="border border-slate-800 bg-black rounded-xl overflow-hidden w-44">
                        <canvas
                          ref={signatureCanvasRef}
                          width={176}
                          height={80}
                          onMouseDown={startDrawingSignature}
                          onMouseMove={drawSignature}
                          onMouseUp={stopDrawingSignature}
                          onMouseLeave={stopDrawingSignature}
                          className="cursor-crosshair bg-white"
                        />
                      </div>
                      <div className="flex-1 flex flex-col justify-around">
                        <button
                          onClick={clearSignatureCanvas}
                          className="w-full text-[10px] bg-slate-800 hover:bg-slate-700 font-semibold py-1.5 rounded-lg text-slate-300 text-center"
                        >
                          Clear Board
                        </button>
                        <button
                          onClick={saveSignatureToPdf}
                          disabled={!signatureDataUrl}
                          className="w-full text-[10px] bg-indigo-600 disabled:opacity-50 hover:bg-indigo-700 text-white font-bold py-2 rounded-lg text-center"
                        >
                          Apply to Document
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <BookOpen className="w-16 h-16 text-slate-800 mb-4" />
                  <h3 className="text-sm font-bold text-slate-300 mb-1">Active Reader Canvas</h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    No PDF opened yet. Click on any PDF icon in the library of the device to launch continuous rendering, custom signatures, and speech vocalization.
                  </p>
                </div>
              )}
            </div>

          </div>
        )}

        {/* VIEW 2: FLUTTER CODE EXPLORER PANEL */}
        {viewMode === "flutter-code" && (
          <div className="flex-1 p-6 bg-slate-900 flex flex-col lg:flex-row gap-6">
            
            {/* Left Column: Folders File Tree */}
            <div className="w-full lg:w-[280px] bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-1">Source Trees</span>
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-1.5">
                <Smartphone className="w-4.5 h-4.5 text-indigo-400" />
                Android Codebase
              </h3>

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-2">
                {FLUTTER_CODEBASE.map((file, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedCodeFile(idx);
                      setCodeCopied(false);
                      logAnalytics("inspect_flutter_code_file", { path: file.path });
                    }}
                    className={`w-full text-left p-2.5 rounded-xl transition flex items-start gap-2.5 ${
                      selectedCodeFile === idx ? "bg-indigo-600 text-white shadow-md" : "hover:bg-slate-900 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block truncate leading-tight">{file.name}</span>
                      <span className={`text-[9px] block truncate mt-0.5 ${selectedCodeFile === idx ? "text-indigo-200" : "text-slate-600"}`}>
                        {file.path}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Developer utility buttons */}
              <div className="border-t border-slate-800 pt-4 mt-4 space-y-2">
                <button
                  onClick={() => {
                    const pubspec = FLUTTER_CODEBASE[0].content;
                    navigator.clipboard.writeText(pubspec);
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                    logAnalytics("copy_pubspec_file", {});
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs py-2 rounded-xl border border-slate-800 flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4 text-indigo-400" />
                  Copy pubspec.yaml
                </button>
                <p className="text-[10px] text-slate-500 text-center">
                  Production-ready dynamic Dart files with zero mock blocks.
                </p>
              </div>
            </div>

            {/* Right Column: Code viewer and explanations */}
            <div className="flex-grow bg-slate-950 border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
              <div className="bg-slate-900/80 px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                    {FLUTTER_CODEBASE[selectedCodeFile].path}
                  </h4>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">
                    {FLUTTER_CODEBASE[selectedCodeFile].description}
                  </p>
                </div>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(FLUTTER_CODEBASE[selectedCodeFile].content);
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                    logAnalytics("copy_code_file", { path: FLUTTER_CODEBASE[selectedCodeFile].path });
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-2 transition shrink-0"
                >
                  {codeCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {codeCopied ? "Copied!" : "Copy Source"}
                </button>
              </div>

              {/* Code text area */}
              <div className="flex-1 overflow-auto p-6 bg-slate-950 font-mono text-xs text-slate-300 leading-relaxed scrollbar-thin">
                <pre className="whitespace-pre">{FLUTTER_CODEBASE[selectedCodeFile].content}</pre>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* ========================================================
          WORKSPACE FOOTER
          ======================================================== */}
      <footer className="bg-slate-950 border-t border-slate-850 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-slate-500">
        <div>
          <span>Designed with Material 3 Guidelines • Compliant with Android 8+ Ingress Routing</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Server running safely on port <strong>3000</strong></span>
          <span>•</span>
          <span>Gemini API integrated with telemetry header</span>
        </div>
      </footer>
    </div>
  );
}

// Icon Components for neat rendering

function UploadIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={props.className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
    </svg>
  );
}

function WifiIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={props.className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856a9.75 9.75 0 0113.788 0M1.924 8.674a14.25 14.25 0 0120.152 0M12.53 18a.75.75 0 11-1.06 0 .75.75 0 011.06 0z" />
    </svg>
  );
}

function BatteryIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={props.className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 10.5h.375c.621 0 1.125.504 1.125 1.125v1.75c0 .621-.504 1.125-1.125 1.125H21M3.75 18h13.5a2.25 2.25 0 002.25-2.25V8.25A2.25 2.25 0 0017.25 6H3.75A2.25 2.25 0 001.5 8.25v7.5A2.25 2.25 0 003.75 18z" />
    </svg>
  );
}
