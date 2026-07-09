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
  SmartphoneNfc,
  ArrowLeft,
  RotateCw,
  Bookmark,
  Crop,
  StickyNote,
  ExternalLink,
  Send,
  Play,
  Pause,
  Square,
  Moon,
  Sun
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
  signInAnonymously,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Timestamp
} from "firebase/firestore";
import confetti from "canvas-confetti";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { cachePdf, getCachedPdf, getAllCachedPdfs, deleteCachedPdf } from "./lib/indexedDbCache";



// Firestore error handling types and helper
enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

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

const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes || bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
};

const getMimeType = (fileName: string): string => {
  const ext = fileName.toLowerCase().split('.').pop();
  switch (ext) {
    case "pdf": return "application/pdf";
    case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "doc": return "application/msword";
    case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "xls": return "application/vnd.ms-excel";
    case "pptx": return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    case "ppt": return "application/vnd.ms-powerpoint";
    case "rtf": return "application/rtf";
    case "epub": return "application/epub+zip";
    case "txt": return "text/plain";
    case "csv": return "text/csv";
    case "html": return "text/html";
    case "xml": return "application/xml";
    case "json": return "application/json";
    default: return "application/octet-stream";
  }
};

const getFileIconAndColor = (fileName: string) => {
  const ext = fileName.toLowerCase().split('.').pop() || "";
  switch (ext) {
    case "pdf":
      return {
        bg: "bg-rose-950/40 border border-rose-500/20",
        text: "text-rose-400",
        label: "PDF Document",
        icon: <FileText className="w-5 h-5 text-rose-400" />
      };
    case "docx":
    case "doc":
      return {
        bg: "bg-blue-950/40 border border-blue-500/20",
        text: "text-blue-400",
        label: "Word Document",
        icon: <FileText className="w-5 h-5 text-blue-400" />
      };
    case "xlsx":
    case "xls":
      return {
        bg: "bg-emerald-950/40 border border-emerald-500/20",
        text: "text-emerald-400",
        label: "Excel Spreadsheet",
        icon: <FileText className="w-5 h-5 text-emerald-400" />
      };
    case "pptx":
    case "ppt":
      return {
        bg: "bg-amber-950/40 border border-amber-500/20",
        text: "text-amber-500",
        label: "PowerPoint Presentation",
        icon: <FileText className="w-5 h-5 text-amber-500" />
      };
    case "epub":
      return {
        bg: "bg-violet-950/40 border border-violet-500/20",
        text: "text-violet-400",
        label: "eBook",
        icon: <BookOpen className="w-5 h-5 text-violet-400" />
      };
    case "rtf":
      return {
        bg: "bg-pink-950/40 border border-pink-500/20",
        text: "text-pink-400",
        label: "Rich Text",
        icon: <FileText className="w-5 h-5 text-pink-400" />
      };
    case "txt":
    case "text":
    case "log":
      return {
        bg: "bg-slate-900 border border-slate-800",
        text: "text-slate-400",
        label: "Text File",
        icon: <FileText className="w-5 h-5 text-slate-400" />
      };
    default:
      if (["md", "csv", "json", "xml", "html", "css", "js", "ts", "tsx", "py", "java", "cpp", "c", "h", "cs", "go", "rs", "swift", "kt", "sql", "sh", "bat", "yaml", "yml", "ini", "conf", "env"].includes(ext)) {
        return {
          bg: "bg-indigo-950/40 border border-indigo-500/20",
          text: "text-indigo-400",
          label: `${ext.toUpperCase()} File`,
          icon: <Code className="w-5 h-5 text-indigo-400" />
        };
      }
      return {
        bg: "bg-slate-900 border border-slate-800",
        text: "text-slate-400",
        label: "Document",
        icon: <FileText className="w-5 h-5 text-slate-400" />
      };
  }
};

const highlightTextAndNotes = (
  content: string,
  searchQuery: string,
  pageNotes: { id: string; selectedText?: string; color: string; text: string }[]
) => {
  if (!content) return "";
  
  interface Marker {
    start: number;
    end: number;
    type: 'search' | 'note';
    color?: string;
    text?: string;
    noteId?: string;
  }
  
  const markers: Marker[] = [];
  
  // Find search query matches
  if (searchQuery && searchQuery.trim()) {
    const query = searchQuery.trim().toLowerCase();
    let idx = content.toLowerCase().indexOf(query);
    while (idx !== -1) {
      markers.push({
        start: idx,
        end: idx + query.length,
        type: 'search'
      });
      idx = content.toLowerCase().indexOf(query, idx + 1);
    }
  }
  
  // Find note matches
  pageNotes.forEach((note) => {
    if (note.selectedText && note.selectedText.trim()) {
      const selectedText = note.selectedText.trim();
      let idx = content.indexOf(selectedText);
      if (idx === -1) {
        idx = content.toLowerCase().indexOf(selectedText.toLowerCase());
      }
      if (idx !== -1) {
        markers.push({
          start: idx,
          end: idx + selectedText.length,
          type: 'note',
          color: note.color,
          text: note.text,
          noteId: note.id
        });
      }
    }
  });
  
  if (markers.length === 0) return content;
  
  // Sort markers: start ascending, then end descending (longer first)
  markers.sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    return b.end - a.end;
  });
  
  // Filter overlaps
  const activeMarkers: Marker[] = [];
  let lastEnd = 0;
  for (const m of markers) {
    if (m.start >= lastEnd) {
      activeMarkers.push(m);
      lastEnd = m.end;
    }
  }
  
  if (activeMarkers.length === 0) return content;
  
  const nodes: React.ReactNode[] = [];
  let currentIndex = 0;
  
  activeMarkers.forEach((m, i) => {
    if (m.start > currentIndex) {
      nodes.push(content.substring(currentIndex, m.start));
    }
    
    const markedText = content.substring(m.start, m.end);
    if (m.type === 'search') {
      nodes.push(
        <mark key={`search-${i}`} className="bg-yellow-300 text-slate-900 font-bold px-0.5 rounded shadow-sm border border-yellow-400/30">
          {markedText}
        </mark>
      );
    } else {
      let bgStyle = "bg-amber-500/30 border-b-2 border-amber-500 text-amber-100";
      if (m.color === "green") bgStyle = "bg-emerald-500/30 border-b-2 border-emerald-500 text-emerald-100";
      if (m.color === "pink") bgStyle = "bg-rose-500/30 border-b-2 border-rose-500 text-rose-100";
      if (m.color === "blue") bgStyle = "bg-blue-500/30 border-b-2 border-blue-500 text-blue-100";
      if (m.color === "purple") bgStyle = "bg-purple-500/30 border-b-2 border-purple-500 text-purple-100";
      
      nodes.push(
        <span 
          key={`note-highlight-${m.noteId}-${i}`} 
          className={`px-0.5 py-0.5 rounded-sm transition-all cursor-pointer relative group ${bgStyle}`}
          title={`Note: "${m.text}"`}
        >
          {markedText}
          <span className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-900 text-slate-200 text-[10px] p-2.5 rounded-xl border border-slate-800 shadow-2xl z-50 whitespace-normal pointer-events-none text-left leading-normal font-sans">
            <span className="font-bold text-slate-400 block mb-1">Sticky Note Annotation:</span>
            {m.text}
          </span>
        </span>
      );
    }
    
    currentIndex = m.end;
  });
  
  if (currentIndex < content.length) {
    nodes.push(content.substring(currentIndex));
  }
  
  return nodes;
};

const getPageText = (content: string, pageNum: number) => {
  if (!content) return "";
  const lines = content.split("\n");
  const linesPerPage = 25;
  const startIdx = (pageNum - 1) * linesPerPage;
  const endIdx = startIdx + linesPerPage;
  return lines.slice(startIdx, endIdx).join("\n");
};

export default function App() {
  // App-level views
  const [viewMode, setViewMode] = useState<ViewMode>("interactive");

  // Offline Caching & Network Status States
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineCachedIds, setOfflineCachedIds] = useState<string[]>([]);


  // Interactive PDF Workspace States
  const [pdfs, setPdfs] = useState<PDFFile[]>([]);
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
  const [lastReadPdf, setLastReadPdf] = useState<PDFFile | null>(null);
  const [readerPage, setReaderPage] = useState(1);
  const [pageInputVal, setPageInputVal] = useState("1");

  useEffect(() => {
    setPageInputVal(readerPage.toString());
  }, [readerPage]);

  useEffect(() => {
    setRotationAngle(0);
  }, [selectedPdf?.id]);

  // Crop Tool States
  const [isCropMode, setIsCropMode] = useState(false);
  const [cropStart, setCropStart] = useState<{ x: number; y: number } | null>(null);
  const [cropEnd, setCropEnd] = useState<{ x: number; y: number } | null>(null);
  const [isDrawingCrop, setIsDrawingCrop] = useState(false);
  const cropContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCropStart(null);
    setCropEnd(null);
    setIsDrawingCrop(false);
  }, [readerPage, selectedPdf?.id, isCropMode]);

  const getCoordinatesFromEvent = (e: any) => {
    const rect = cropContainerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    
    let clientX = 0;
    let clientY = 0;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    // Clamp to bounds
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    
    return { x, y };
  };

  const handleCropMouseDown = (e: any) => {
    if (!isCropMode) return;
    const coords = getCoordinatesFromEvent(e);
    if (!coords) return;
    
    setCropStart(coords);
    setCropEnd(coords);
    setIsDrawingCrop(true);
  };

  const handleCropMouseMove = (e: any) => {
    if (!isCropMode || !isDrawingCrop) return;
    const coords = getCoordinatesFromEvent(e);
    if (!coords) return;
    
    setCropEnd(coords);
  };

  const handleCropMouseUp = () => {
    if (!isCropMode) return;
    setIsDrawingCrop(false);
  };

  const extractTextFromCrop = () => {
    if (!selectedPdf) return "";
    const pageText = getPageText(selectedPdf.contentText, readerPage);
    if (!pageText) return "";
    
    const lines = pageText.split("\n");
    if (lines.length === 0) return "";
    
    const container = cropContainerRef.current;
    if (!container) return pageText;
    
    const rect = container.getBoundingClientRect();
    const totalHeight = rect.height;
    
    // Padding top/bottom is p-4 = 16px
    const textStartY = 16;
    const textHeight = totalHeight - 32; // subtracting top & bottom padding
    
    const startX = cropStart ? cropStart.x : 0;
    const startY = cropStart ? cropStart.y : 0;
    const endX = cropEnd ? cropEnd.x : 0;
    const endY = cropEnd ? cropEnd.y : 0;
    
    const cropTop = Math.min(startY, endY);
    const cropBottom = Math.max(startY, endY);
    const cropLeft = Math.min(startX, endX);
    const cropRight = Math.max(startX, endX);
    
    // Calculate vertical overlap
    const selectedLines: string[] = [];
    
    lines.forEach((line, index) => {
      // Estimate Y position of this line
      const linePercentStart = index / lines.length;
      const linePercentEnd = (index + 1) / lines.length;
      
      const lineYStart = textStartY + linePercentStart * textHeight;
      const lineYEnd = textStartY + linePercentEnd * textHeight;
      
      // Check if line's Y range overlaps with crop's vertical range
      const overlapsVertically = (lineYStart < cropBottom && lineYEnd > cropTop);
      
      if (overlapsVertically) {
        // Estimate horizontal character crop
        const lineLen = line.length;
        if (lineLen > 0) {
          const textWidth = rect.width - 32; // subtracting left & right padding
          const textStartX = 16;
          
          // Estimate characters based on X crop
          const pctLeft = Math.max(0, (cropLeft - textStartX) / textWidth);
          const pctRight = Math.min(1, (cropRight - textStartX) / textWidth);
          
          const charStart = Math.floor(pctLeft * lineLen);
          const charEnd = Math.ceil(pctRight * lineLen);
          
          const croppedLine = line.slice(charStart, charEnd).trim();
          if (croppedLine) {
            selectedLines.push(croppedLine);
          }
        } else {
          selectedLines.push("");
        }
      }
    });
    
    return selectedLines.join("\n").trim();
  };

  const handleConfirmCrop = async () => {
    if (!selectedPdf) return;
    const croppedText = extractTextFromCrop();
    if (!croppedText) {
      alert("No text could be extracted from the selection. Please try drawing a larger area.");
      return;
    }
    
    const originalNameClean = selectedPdf.name.replace(/\.[^/.]+$/, "");
    const newSnippetName = `${originalNameClean}_cropped_snippet_${Date.now().toString().slice(-4)}.pdf`;
    
    const newSnippet: PDFFile = {
      id: `pdf-cropped-${Date.now()}`,
      name: newSnippetName,
      size: croppedText.length,
      pageCount: 1,
      isFavorite: false,
      dateAdded: new Date().toISOString(),
      contentText: croppedText,
    };
    
    // Update local state
    setPdfs(prev => [newSnippet, ...prev]);
    
    // Show notification/feedback
    logAnalytics("pdf_cropped_snippet_created", {
      originalFile: selectedPdf.name,
      snippetName: newSnippetName,
      characterCount: croppedText.length
    });
    
    // Sync to firestore if authenticated
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, newSnippet.id), newSnippet);
        logAnalytics("firestore_pdf_synced_on_crop", { name: newSnippetName });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${newSnippet.id}`);
      }
    }
    
    // Set the selected PDF to the newly cropped snippet so the user sees it immediately!
    setSelectedPdf(newSnippet);
    setReaderPage(1);
    setIsCropMode(false);
    setCropStart(null);
    setCropEnd(null);
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      setActiveSelection(selection.toString().trim());
    }
  };
  const [searchInPdfQuery, setSearchInPdfQuery] = useState("");
  const [horizontalReading, setHorizontalReading] = useState(false);
  const [readerTextToSpeech, setReaderTextToSpeech] = useState(false);
  const [isTtsPaused, setIsTtsPaused] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(() => {
    const saved = localStorage.getItem("tts_speed");
    return saved ? parseFloat(saved) : 1.0;
  });
  const [highlights, setHighlights] = useState<{ page: number; text: string; color: string }[]>([]);
  const [signatures, setSignatures] = useState<{ page: number; x: number; y: number; base64: string }[]>([]);

  // Reader Style & Annotations
  const [readerColorTheme, setReaderColorTheme] = useState<"light" | "sepia" | "night">(() => {
    const saved = localStorage.getItem("reader_color_theme");
    return (saved as "light" | "sepia" | "night") || "light";
  });
  const [zoomLevel, setZoomLevel] = useState(100);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [continuousScrolling, setContinuousScrolling] = useState(false);
  const [bookmarks, setBookmarks] = useState<Record<string, number[]>>({
    "pdf-1": [1, 3]
  });
  const [userNotes, setUserNotes] = useState<Record<string, { id: string; page: number; text: string; color: string; date: string; selectedText?: string }[]>>({
    "pdf-1": [
      { id: "note-1", page: 1, text: "Verify server running on port 3000.", color: "yellow", date: "2026-07-02" }
    ]
  });
  const [noteText, setNoteText] = useState("");
  const [noteColor, setNoteColor] = useState("yellow"); // yellow, green, pink
  const [activeSelection, setActiveSelection] = useState("");
  const [noteSearchQuery, setNoteSearchQuery] = useState("");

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

  // Simulated Google Play Billing States
  const [selectedPremiumFeature, setSelectedPremiumFeature] = useState<string>("");
  const [showGooglePlayOverlay, setShowGooglePlayOverlay] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<"monthly_premium" | "yearly_premium" | "lifetime_premium">("monthly_premium");
  const [isBillingProcessing, setIsBillingProcessing] = useState(false);
  const [subscriptionType, setSubscriptionType] = useState<"free" | "monthly" | "yearly" | "lifetime">("free");
  const [purchaseDate, setPurchaseDate] = useState<string>("");
  const [lastVerificationDate, setLastVerificationDate] = useState<string>("");

  // Interactive AI Chat States
  const [aiChatHistory, setAiChatHistory] = useState<{ role: "user" | "model"; content: string; attachedPage?: number; attachedSnippet?: string }[]>([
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

  // Immersive dynamic clock state for android preview
  const [currentTime, setCurrentTime] = useState("");

  // WPS document editing & sharing states
  const [isEditingText, setIsEditingText] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastAutoSavedTime, setLastAutoSavedTime] = useState<string>("");
  const [shareTargetPdf, setShareTargetPdf] = useState<PDFFile | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPropertiesModal, setShowPropertiesModal] = useState(false);
  const [showJumpModal, setShowJumpModal] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState("");
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [shareMessage, setShareMessage] = useState("");

  // Subtle toast notification states
  const [toast, setToast] = useState<{ visible: boolean; title: string; message: string; type: "success" | "info" | "error" }>({
    visible: false,
    title: "",
    message: "",
    type: "success"
  });

  const showToast = (title: string, message: string, type: "success" | "info" | "error" = "success") => {
    setToast({ visible: true, title, message, type });
  };

  useEffect(() => {
    if (toast.visible) {
      const timer = setTimeout(() => {
        setToast((prev) => ({ ...prev, visible: false }));
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.visible]);

  useEffect(() => {
    if (selectedPdf) {
      setEditedText(selectedPdf.contentText);
    } else {
      setEditedText("");
    }
    setIsEditingText(false);
  }, [selectedPdf]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, "0");
      const mins = String(now.getMinutes()).padStart(2, "0");
      setCurrentTime(`${hrs}:${mins}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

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

  // Initial load of simulated Premium state for offline/guest users
  useEffect(() => {
    const savedPremium = localStorage.getItem("simulated_is_premium") === "true";
    const savedType = localStorage.getItem("simulated_sub_type") as any || "free";
    const savedPurchaseDate = localStorage.getItem("simulated_purchase_date") || "";
    
    if (savedPremium) {
      setIsPremium(true);
      setSubscriptionType(savedType);
      setPurchaseDate(savedPurchaseDate);
      setLastVerificationDate(new Date().toISOString().split("T")[0]);
    }
  }, []);

  // OFFLINE CACHE AND NETWORK LISTENERS
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast("Back Online", "Network connection restored. Sync active.", "success");
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("Offline Mode", "Network connection lost. Using IndexedDB local cache.", "info");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const initOfflineCache = async () => {
      try {
        // Pre-cache standard sample PDFs on startup so they are always available
        for (const pdf of SAMPLE_PDFS) {
          await cachePdf(pdf);
        }

        const cachedList = await getAllCachedPdfs();
        const ids = cachedList.map(p => p.id);
        setOfflineCachedIds(ids);

        // If we are currently offline and have cached files, populate the UI list
        if (!navigator.onLine && cachedList.length > 0) {
          setPdfs(cachedList);
          showToast("Offline Mode", `Loaded ${cachedList.length} cached documents from IndexedDB.`, "info");
        }
      } catch (err) {
        console.error("Failed to initialize offline cache:", err);
      }
    };

    initOfflineCache();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);


  // REAL FIREBASE SYNC AND AUTH CORE HANDLERS
  useEffect(() => {
    setCloudStatus("connecting");
    let unsubscribeBilling: (() => void) | null = null;
    let unsubscribePdfs: (() => void) | null = null;
    let unsubscribeAnnotations: (() => void) | null = null;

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
          const parseFirestoreDate = (val: any): string => {
            if (!val) return "";
            if (typeof val.toDate === "function") {
              try {
                return val.toDate().toISOString().split("T")[0];
              } catch (e) {}
            }
            if (val.seconds) {
              try {
                return new Date(val.seconds * 1000).toISOString().split("T")[0];
              } catch (e) {}
            }
            if (typeof val === "string") return val;
            if (val instanceof Date) return val.toISOString().split("T")[0];
            return "";
          };

          // Subscribe in real-time to billing status in Firestore
          const billingDocRef = doc(db, "users", user.uid);
          unsubscribeBilling = onSnapshot(billingDocRef, (billingSnapshot) => {
            if (billingSnapshot.exists()) {
              const bData = billingSnapshot.data();
              const isPremiumCloud = bData.isPremium || false;
              setIsPremium(isPremiumCloud);
              setSubscriptionType(bData.subscriptionType || "free");
              
              const pDate = parseFirestoreDate(bData.purchaseDate);
              const vDate = parseFirestoreDate(bData.lastVerificationDate);
              
              setPurchaseDate(pDate);
              setLastVerificationDate(vDate);
              
              localStorage.setItem("simulated_is_premium", isPremiumCloud ? "true" : "false");
              localStorage.setItem("simulated_sub_type", bData.subscriptionType || "free");
              localStorage.setItem("simulated_purchase_date", pDate);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
          });

          // Subscribe in real-time to PDFs list in Firestore
          const pdfsColRef = collection(db, `users/${user.uid}/pdfs`);
          unsubscribePdfs = onSnapshot(pdfsColRef, (snapshot) => {
            const list: PDFFile[] = [];
            snapshot.forEach((docSnapshot) => {
              list.push({ id: docSnapshot.id, ...docSnapshot.data() } as PDFFile);
            });
            if (list.length > 0) {
              setPdfs(list);
            } else {
              // Prepopulate cloud database with defaults
              SAMPLE_PDFS.forEach(async (pdf) => {
                try {
                  await setDoc(doc(db, `users/${user.uid}/pdfs`, pdf.id), pdf);
                } catch (writeErr) {
                  handleFirestoreError(writeErr, OperationType.WRITE, `users/${user.uid}/pdfs/${pdf.id}`);
                }
              });
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}/pdfs`);
          });

          // Subscribe in real-time to annotations
          const workspaceDocRef = doc(db, `users/${user.uid}/settings/workspace`);
          unsubscribeAnnotations = onSnapshot(workspaceDocRef, (docSnapshot) => {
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
              }).catch((writeErr) => {
                handleFirestoreError(writeErr, OperationType.WRITE, `users/${user.uid}/settings/workspace`);
              });
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}/settings/workspace`);
          });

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
        setPdfs([]);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeBilling) unsubscribeBilling();
      if (unsubscribePdfs) unsubscribePdfs();
      if (unsubscribeAnnotations) unsubscribeAnnotations();
    };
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
          handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/settings/workspace`);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [bookmarks, userNotes, highlights, signatures]);

  // Cloud Sync Auto Save for document edits (WPS Editor)
  useEffect(() => {
    if (isEditingText && selectedPdf) {
      setIsAutoSaving(true);
      const timer = setTimeout(async () => {
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const nowIsoStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
        const updatedPdf: PDFFile = { ...selectedPdf, contentText: editedText, lastModified: nowIsoStr };
        
        // Update local state list
        setPdfs((prev) => prev.map((p) => p.id === selectedPdf.id ? updatedPdf : p));
        
        // Sync to Firestore if authenticated
        if (auth.currentUser) {
          try {
            await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, selectedPdf.id), updatedPdf);
            logAnalytics("firestore_autosave_success", { name: selectedPdf.name });
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${selectedPdf.id}`);
          }
        }
        
        setLastAutoSavedTime(nowStr);
        setIsAutoSaving(false);
      }, 1500); // 1.5 second debounce delay for premium cloud autosave performance
      return () => clearTimeout(timer);
    } else {
      setIsAutoSaving(false);
    }
  }, [editedText, isEditingText]);

  // Real-time Auth triggers
  const handleEmailSignIn = async () => {
    if (!authEmail || !authPassword) {
      alert("Please enter both email and password.");
      return;
    }
    checkPremiumGate("Cloud Backup & Sync", async () => {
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
    });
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
    checkPremiumGate("Cloud Backup & Sync", async () => {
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
    });
  };

  const handleAnonymousSignIn = async () => {
    checkPremiumGate("Cloud Backup & Sync", async () => {
      setIsAuthLoading(true);
      try {
        await signInAnonymously(auth);
      } catch (e: any) {
        alert("Guest login failed: " + e.message);
        logCrash(`Anonymous sign in failure: ${e.message}`, "low");
      } finally {
        setIsAuthLoading(false);
      }
    });
  };

  const handleGoogleSignIn = async () => {
    checkPremiumGate("Cloud Backup & Sync", async () => {
      setIsAuthLoading(true);
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        await signInWithPopup(auth, provider);
        logAnalytics("google_sign_in_success", {});
      } catch (e: any) {
        alert("Google Sign-In failed: " + e.message);
        logCrash(`Google sign in failure: ${e.message}`, "low");
      } finally {
        setIsAuthLoading(false);
      }
    });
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
      setIsTtsPaused(false);
      logAnalytics("text_to_speech_stopped", {});
    } else {
      if (!text) return;
      checkPremiumGate("Text-to-Speech", () => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = ttsSpeed;
        utterance.onend = () => {
          setReaderTextToSpeech(false);
          setIsTtsPaused(false);
        };
        utterance.onerror = () => {
          setReaderTextToSpeech(false);
          setIsTtsPaused(false);
        };
        speechUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
        setReaderTextToSpeech(true);
        setIsTtsPaused(false);
        logAnalytics("text_to_speech_triggered", { text_length: text.length, rate: ttsSpeed });
      });
    }
  };

  const pauseTTS = () => {
    if (readerTextToSpeech && !isTtsPaused) {
      window.speechSynthesis.pause();
      setIsTtsPaused(true);
      logAnalytics("text_to_speech_paused", {});
    }
  };

  const resumeTTS = () => {
    if (readerTextToSpeech && isTtsPaused) {
      window.speechSynthesis.resume();
      setIsTtsPaused(false);
      logAnalytics("text_to_speech_resumed", {});
    }
  };

  const handleTtsSpeedChange = (newSpeed: number) => {
    setTtsSpeed(newSpeed);
    localStorage.setItem("tts_speed", newSpeed.toString());
    logAnalytics("text_to_speech_speed_changed", { rate: newSpeed });
    
    // If speaking and not paused, dynamically restart with the new rate
    if (readerTextToSpeech && !isTtsPaused && selectedPdf) {
      window.speechSynthesis.cancel();
      const text = isEditingText ? editedText : getPageText(selectedPdf.contentText, readerPage);
      if (text) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = newSpeed;
        utterance.onend = () => {
          setReaderTextToSpeech(false);
          setIsTtsPaused(false);
        };
        utterance.onerror = () => {
          setReaderTextToSpeech(false);
          setIsTtsPaused(false);
        };
        speechUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  // Clean TTS on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Handle local file uploads (supports PDF, Office documents, text/markdown/code, or scans for OCR)
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesUploaded = e.target.files;
    if (!filesUploaded || filesUploaded.length === 0) return;

    for (let i = 0; i < filesUploaded.length; i++) {
      const file = filesUploaded[i];
      const isPdf = file.name.toLowerCase().endsWith(".pdf");
      const isImage = /\.(jpe?g|png|webp|gif)$/i.test(file.name);
      const isText = /\.(txt|md|csv|json|xml|html|js|ts|tsx|css|py|java|cpp|c|h|cs|go|rs|swift|kt|sql|sh|bat|log|yaml|yml|ini|conf|env)$/i.test(file.name);
      const isOfficeDoc = /\.(docx?|xlsx?|pptx?|epub|rtf)$/i.test(file.name);

      if (!isPdf && !isImage && !isText && !isOfficeDoc) {
        alert("Unsupported file format! Please upload a PDF, Word/Office document, eBook, or text-based document.");
        continue;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;
        setIsProcessingAI(true);
        const currentMimeType = getMimeType(file.name);
        logAnalytics("document_file_upload_started", { name: file.name, size: file.size, mimeType: currentMimeType });

        // If it is an image, update state to guide the user visually to the OCR view
        if (isImage) {
          setOcrUploadedImage(base64Data);
          setAiTab("ocr");
          setActiveTab("premium");
          setAiOcrResult("Starting automated OCR text extraction... Please wait.");
        }

        try {
          const res = await fetch("/api/pdf/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileData: base64Data,
              fileName: file.name,
              mimeType: currentMimeType
            }),
          });
          const data = await res.json();
          
          if (data.error) {
            throw new Error(data.error);
          }

          const extractedText = data.text || `This is the fallback text of ${file.name}. High-fidelity text extraction returned no content.`;
          const pdfBase64 = data.pdf;

          const newPdf: PDFFile = {
            id: "doc-" + Date.now() + i,
            name: file.name,
            size: file.size,
            pageCount: Math.max(1, Math.floor(extractedText.split("\n").length / 25) + 1),
            isFavorite: false,
            dateAdded: new Date().toISOString().split("T")[0],
            contentText: extractedText,
            base64Data: pdfBase64
          };

          setPdfs((prev) => [newPdf, ...prev]);
          logAnalytics("document_file_imported", { name: file.name, size: file.size, type: currentMimeType });

          if (isImage) {
            setAiOcrResult(extractedText);
            setSelectedPdf(newPdf);
            setReaderPage(1);
          }

          // IF SIGNED IN, WRITE DIRECTLY TO FIRESTORE CLOUD DATABASE
          if (auth.currentUser) {
            try {
              await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, newPdf.id), newPdf);
              logAnalytics("firestore_document_synced_on_upload", { name: file.name });
            } catch (err: any) {
              handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${newPdf.id}`);
            }
          }

          // Trigger dynamic confetti burst
          confetti({
            particleCount: 100,
            spread: 60,
            origin: { y: 0.7 },
            colors: ["#6366f1", "#10b981", "#ff007f", "#3b82f6"]
          });
        } catch (err: any) {
          console.error("Document import failed:", err);
          
          // Fallback if import API fails
          const fallbackPdf: PDFFile = {
            id: "doc-" + Date.now() + i,
            name: file.name,
            size: file.size,
            pageCount: 3,
            isFavorite: false,
            dateAdded: new Date().toISOString().split("T")[0],
            contentText: `This is a fallback placeholder for "${file.name}".\n\nWe could not connect to the document import service. Details: ${err.message}`,
            base64Data: isPdf ? base64Data : undefined
          };

          setPdfs((prev) => [fallbackPdf, ...prev]);
          if (isImage) {
            setAiOcrResult(`Auto-OCR failed: ${err.message}`);
          }

          if (auth.currentUser) {
            try {
              await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, fallbackPdf.id), fallbackPdf);
            } catch (writeErr) {
              handleFirestoreError(writeErr, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${fallbackPdf.id}`);
            }
          }
        } finally {
          setIsProcessingAI(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Premium Gate check to enforce Google Play Billing policy
  const checkPremiumGate = (featureName: string, action: () => void) => {
    if (isPremium) {
      action();
    } else {
      setSelectedPremiumFeature(featureName);
      setShowPremiumModal(true);
      logAnalytics("premium_gate_triggered", { feature: featureName });
    }
  };

  // Restores purchases from Google Play securely and updates state
  const restorePlayPurchases = async () => {
    setIsBillingProcessing(true);
    logAnalytics("restore_purchases_initiated", {});
    
    // Simulate query & verification network delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    // Check if there was a previous subscription in local storage or simulated state
    const savedPremium = localStorage.getItem("simulated_is_premium") === "true";
    const savedType = localStorage.getItem("simulated_sub_type") as any || "free";
    const savedPurchaseDate = localStorage.getItem("simulated_purchase_date") || "";
    
    if (savedPremium) {
      setIsPremium(true);
      setSubscriptionType(savedType);
      setPurchaseDate(savedPurchaseDate);
      setLastVerificationDate(new Date().toISOString().split("T")[0]);
      
      // Update Firestore if authenticated
      if (auth.currentUser) {
        try {
          const pTimestamp = savedPurchaseDate 
            ? Timestamp.fromDate(new Date(savedPurchaseDate)) 
            : Timestamp.now();
          const vTimestamp = Timestamp.now();

          await setDoc(doc(db, "users", auth.currentUser.uid), {
            isPremium: true,
            subscriptionType: savedType,
            purchaseDate: pTimestamp,
            lastVerificationDate: vTimestamp
          }, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}`);
        }
      }
      
      showToast("Purchases Restored", `Your Premium status (${savedType === 'lifetime' ? 'Lifetime' : savedType === 'monthly' ? 'Monthly' : 'Yearly'}) has been successfully restored.`, "success");
      logAnalytics("restore_purchases_success", { subscriptionType: savedType });
    } else {
      showToast("No Purchases Found", "No previous Google Play subscriptions or purchases were found for this account.", "info");
      logAnalytics("restore_purchases_none_found", {});
    }
    
    setIsBillingProcessing(false);
  };

  // Launches Simulated Google Play billing purchase flow. Never uses credit cards, Stripe, PayPal, etc.
  const executePlayPurchase = async () => {
    setIsBillingProcessing(true);
    logAnalytics("play_purchase_confirm_clicked", { product_id: selectedProductId });
    
    // Simulate secure signature and network verification delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    const nowStr = new Date().toISOString().split("T")[0];
    setIsPremium(true);
    const subTypeVal = selectedProductId === "monthly_premium" ? "monthly" : selectedProductId === "yearly_premium" ? "yearly" : "lifetime";
    setSubscriptionType(subTypeVal);
    setPurchaseDate(nowStr);
    setLastVerificationDate(nowStr);
    
    // Cache locally
    localStorage.setItem("simulated_is_premium", "true");
    localStorage.setItem("simulated_sub_type", subTypeVal);
    localStorage.setItem("simulated_purchase_date", nowStr);
    
    // Update Firestore if authenticated
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
          isPremium: true,
          subscriptionType: subTypeVal,
          purchaseDate: Timestamp.now(),
          lastVerificationDate: Timestamp.now()
        }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}`);
      }
    }
    
    setIsBillingProcessing(false);
    setShowGooglePlayOverlay(false);
    setShowPremiumModal(false);
    
    showToast("Purchase Successful", "Welcome to Premium! All features have been unlocked instantly.", "success");
    logAnalytics("play_purchase_success", { product_id: selectedProductId });
    
    confetti({
      particleCount: 150,
      spread: 80,
      colors: ["#a855f7", "#6366f1", "#10b981"]
    });
  };

  // Real AI Summarize API call
  const triggerSummarize = async (pdf: PDFFile) => {
    checkPremiumGate("AI Summary", async () => {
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
    });
  };

  // Real AI Translation API call
  const triggerTranslation = async (pdf: PDFFile) => {
    checkPremiumGate("AI Translation", async () => {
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
    });
  };

  // Real AI OCR Scan API call
  const triggerOCR = async () => {
    if (!ocrUploadedImage) return;
    checkPremiumGate("OCR Scan", async () => {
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
    });
  };

  // Real AI Interactive Chat with PDF Context
  const triggerAIChat = async () => {
    if (!aiChatQuery.trim()) return;
    checkPremiumGate("AI Chat with PDF", async () => {
      const userMsg = aiChatQuery.trim();
      setAiChatQuery("");
      
      // Page Reference Detection
      let attachedPageNum: number | undefined = undefined;
      let attachedSnippetStr: string | undefined = undefined;
      let apiMessage = userMsg;
      
      if (selectedPdf) {
        const q = userMsg.toLowerCase();
        // Detect explicit page reference: e.g., "page 3", "pg 2", "p. 5", "p4", "p.7"
        const pageRegexes = [
          /\b(?:page|pg\.?|p\.?)\s*(\d+)\b/i,
          /\b(?:page|pg\.?|p\.?)-(\d+)\b/i
        ];
        
        let detectedPage: number | null = null;
        for (const r of pageRegexes) {
          const match = q.match(r);
          if (match) {
            const val = parseInt(match[1], 10);
            if (!isNaN(val) && val > 0 && val <= selectedPdf.pageCount) {
              detectedPage = val;
              break;
            }
          }
        }
        
        // If no explicit page, detect contextual: "this page", "current page", "on this page"
        if (!detectedPage && (
          q.includes("this page") || 
          q.includes("current page") || 
          q.includes("current section") || 
          q.includes("on this page") ||
          q.includes("on the current page")
        )) {
          detectedPage = readerPage;
        }
        
        if (detectedPage) {
          attachedPageNum = detectedPage;
          attachedSnippetStr = getPageText(selectedPdf.contentText, detectedPage);
          
          if (attachedSnippetStr && attachedSnippetStr.trim().length > 0) {
            apiMessage = `[CONTEXT: User is asking about Page ${attachedPageNum}. Here is the exact text of Page ${attachedPageNum} for your direct reference:
  --- PAGE ${attachedPageNum} TEXT START ---
  ${attachedSnippetStr}
  --- PAGE ${attachedPageNum} TEXT END ---]
  
  User Question: ${userMsg}`;
          }
        }
      }
      
      // Append user message with attachment meta to chat history
      const userHistoryItem = { 
        role: "user" as const, 
        content: userMsg,
        attachedPage: attachedPageNum,
        attachedSnippet: attachedSnippetStr
      };
      const updatedHistory = [...aiChatHistory, userHistoryItem];
      setAiChatHistory(updatedHistory);
      setIsProcessingChat(true);
      logAnalytics("ai_chat_request", { 
        query_length: userMsg.length, 
        file: selectedPdf?.name || "none",
        attached_page: attachedPageNum || "none"
      });

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: apiMessage,
            chatHistory: updatedHistory.map(h => ({ role: h.role, content: h.content })),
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
    });
  };

  // Real PDF Splitting via Express and download
  const triggerSplit = async (pdf: PDFFile) => {
    checkPremiumGate("Split PDF", async () => {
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
    });
  };

  // Real PDF Compression via Express and download
  const triggerCompress = async (pdf: PDFFile) => {
    checkPremiumGate("Compress PDF", async () => {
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
    });
  };

  // Real Image to PDF Conversion via Express and insert into Local Device storage
  const triggerImageToPdf = async () => {
    if (!ocrUploadedImage) return;
    checkPremiumGate("Image to PDF", async () => {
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
              handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${newPdf.id}`);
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
    });
  };

  // Real PDF Password Protection via Express and download
  const triggerProtect = async (pdf: PDFFile) => {
    checkPremiumGate("Password Protection", async () => {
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
    });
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
    checkPremiumGate("Merge PDF", async () => {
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
    });
  };

  // Real PDF Watermark via Express and download
  const triggerWatermark = async (pdf: PDFFile) => {
    checkPremiumGate("Remove Ads & Watermark", async () => {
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
    });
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
    if (updatedPdf) {
      await cachePdf(updatedPdf).catch(err => console.error("Cache update failed in toggleFavorite:", err));
      setOfflineCachedIds(prev => prev.includes(id) ? prev : [...prev, id]);
    }
    if (auth.currentUser && updatedPdf) {
      try {
        await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id), updatedPdf);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${id}`);
      }
    }
  };

  const deletePdf = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      setPdfs((prev) => prev.filter((p) => p.id !== id));
      logAnalytics("pdf_deleted", { id, name });
      try {
        await deleteCachedPdf(id);
        setOfflineCachedIds(prev => prev.filter(cid => cid !== id));
      } catch (err) {
        console.error("Cache deletion failed:", err);
      }
      if (auth.currentUser) {
        try {
          await deleteDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id));
        } catch (e) {
          handleFirestoreError(e, OperationType.DELETE, `users/${auth.currentUser.uid}/pdfs/${id}`);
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
      if (updatedPdf) {
        await cachePdf(updatedPdf).catch(err => console.error("Cache update failed in renamePdf:", err));
        setOfflineCachedIds(prev => prev.includes(id) ? prev : [...prev, id]);
      }
      if (auth.currentUser && updatedPdf) {
        try {
          await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, id), updatedPdf);
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${id}`);
        }
      }
    }
  };

  const handleOpenPdf = async (pdf: PDFFile, targetPage: number = 1) => {
    try {
      const cached = await getCachedPdf(pdf.id);
      if (cached) {
        setSelectedPdf(cached);
      } else {
        setSelectedPdf(pdf);
        await cachePdf(pdf);
        setOfflineCachedIds(prev => prev.includes(pdf.id) ? prev : [...prev, pdf.id]);
      }
      setReaderPage(targetPage);
      logAnalytics("pdf_opened", { id: pdf.id, name: pdf.name, offline: !navigator.onLine });
    } catch (err) {
      console.error("Failed to load PDF from offline cache:", err);
      setSelectedPdf(pdf);
      setReaderPage(targetPage);
    }
  };


  const exportAsTxt = (pdfFile: PDFFile, textToSave: string) => {
    const blob = new Blob([textToSave], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = pdfFile.name.replace(/\.pdf$/i, "") + "_Edited.txt";
    link.click();
    logAnalytics("document_exported_txt", { name: pdfFile.name });
    showToast("Document Exported", `"${pdfFile.name}" has been successfully exported as TXT and saved to your device.`, "success");
  };

  const exportAsPdf = async (pdfFile: PDFFile, textToSave: string) => {
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const titleFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      
      const textLines = textToSave.split("\n");
      const wrappedLines: string[] = [];
      
      // Simple wrap helper to ensure text fits perfectly in standard A4 width page
      for (const rawLine of textLines) {
        if (rawLine.trim() === "") {
          wrappedLines.push("");
          continue;
        }
        let current = rawLine;
        while (current.length > 80) {
          let spaceIdx = current.lastIndexOf(" ", 80);
          if (spaceIdx === -1 || spaceIdx < 40) spaceIdx = 80;
          wrappedLines.push(current.substring(0, spaceIdx));
          current = current.substring(spaceIdx).trim();
        }
        wrappedLines.push(current);
      }
      
      let page = pdfDoc.addPage([595, 842]); // A4 Size
      const { width, height } = page.getSize();
      let y = height - 60;
      
      // Draw a neat header banner mimicking WPS Office Document
      page.drawText(pdfFile.name.replace(/\.pdf$/i, "").toUpperCase(), {
        x: 50,
        y,
        size: 14,
        font: titleFont,
        color: rgb(0.09, 0.38, 0.65)
      });
      
      // Draw thin underline decoration
      page.drawLine({
        start: { x: 50, y: y - 8 },
        end: { x: width - 50, y: y - 8 },
        thickness: 1.5,
        color: rgb(0.09, 0.38, 0.65)
      });
      
      y -= 40;
      
      for (const line of wrappedLines) {
        if (y < 60) {
          page = pdfDoc.addPage([595, 842]);
          y = height - 60;
        }
        
        page.drawText(line, {
          x: 50,
          y,
          size: 10,
          font,
          color: rgb(0.15, 0.15, 0.15)
        });
        y -= 16;
      }
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = pdfFile.name.replace(/\.pdf$/i, "") + "_WPS_Exported.pdf";
      link.click();
      logAnalytics("document_exported_pdf", { name: pdfFile.name });
      showToast("Document Exported", `"${pdfFile.name}" has been successfully exported as PDF and saved to your device.`, "success");
      
      confetti({
        particleCount: 80,
        spread: 50,
        colors: ["#10b981", "#6366f1", "#f59e0b"]
      });
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      alert("Encountered error generating PDF: " + err.message + ". Downloading as plain TXT document instead.");
      exportAsTxt(pdfFile, textToSave);
    }
  };

  const saveEditedDocument = async () => {
    if (!selectedPdf) return;
    
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedPdf: PDFFile = { ...selectedPdf, contentText: editedText, lastModified: nowStr };
    setPdfs((prev) => prev.map((p) => p.id === selectedPdf.id ? updatedPdf : p));
    setSelectedPdf(updatedPdf);
    setIsEditingText(false);
    
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, `users/${auth.currentUser.uid}/pdfs`, selectedPdf.id), updatedPdf);
        logAnalytics("firestore_pdf_edited_and_saved", { name: selectedPdf.name });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}/pdfs/${selectedPdf.id}`);
      }
    }
    
    confetti({
      particleCount: 60,
      spread: 40,
      colors: ["#10b981", "#6366f1"]
    });
    
    alert(`"${selectedPdf.name}" updated & saved in library documents successfully!`);
  };

  const showShareSheet = (pdfFile: PDFFile, text: string) => {
    setShareTargetPdf(pdfFile);
    setShareMessage(`Hey! Check out this document "${pdfFile.name}" from my Android PDF Reader:\n\n${text.substring(0, 150)}...`);
    setShowShareModal(true);
  };

  const shareDocument = async (pdfFile: PDFFile, currentText?: string) => {
    const textContent = currentText || pdfFile.contentText;
    const shareTitle = `Shared Document: ${pdfFile.name}`;
    const shareText = `${shareTitle}\n\n${textContent.slice(0, 300)}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: pdfFile.name,
          text: shareText,
          url: window.location.href
        });
        logAnalytics("document_shared_native", { name: pdfFile.name });
      } catch (err) {
        console.log("Web Share error or cancelled:", err);
        showShareSheet(pdfFile, textContent);
      }
    } else {
      showShareSheet(pdfFile, textContent);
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
    checkPremiumGate("Digital Signature", () => {
      setSignatures((prev) => [
        ...prev,
        { page: readerPage, x: 120, y: 350, base64: signatureDataUrl }
      ]);
      clearSignatureCanvas();
      logAnalytics("signature_applied", { file: selectedPdf.name, page: readerPage });
      alert("Signature placed onto page " + readerPage + " successfully!");
    });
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

  // Reader Style Theme Mapping helper (Light / Sepia / Night)
  const getReaderThemeClasses = () => {
    switch (readerColorTheme) {
      case "light":
        return {
          paper: "bg-slate-50 border-slate-200 shadow-md",
          text: "text-slate-900",
          meta: "text-slate-500",
          border: "border-slate-200",
          title: "text-slate-800",
          editorBg: "bg-white text-slate-900 border-slate-200 focus:border-indigo-500"
        };
      case "sepia":
        return {
          paper: "bg-[#f4ecd8] border-amber-200/50 shadow-md",
          text: "text-[#433422]",
          meta: "text-[#7a644c]",
          border: "border-[#eddab4]",
          title: "text-[#5c4a37]",
          editorBg: "bg-[#faf6eb] text-[#433422] border-amber-200/50 focus:border-amber-600"
        };
      case "night":
      default:
        return {
          paper: "bg-slate-900 border-slate-850 shadow-inner",
          text: "text-slate-300",
          meta: "text-slate-500",
          border: "border-slate-800/60",
          title: "text-slate-400",
          editorBg: "bg-slate-950 text-slate-300 border-slate-800 focus:border-indigo-500"
        };
    }
  };

  const rtc = getReaderThemeClasses();

  const cycleReaderTheme = () => {
    const themes: ("light" | "sepia" | "night")[] = ["light", "sepia", "night"];
    const nextIdx = (themes.indexOf(readerColorTheme) + 1) % themes.length;
    const nextTheme = themes[nextIdx];
    setReaderColorTheme(nextTheme);
    localStorage.setItem("reader_color_theme", nextTheme);
    logAnalytics("reader_theme_changed", { theme: nextTheme });
  };

  // Highlight helper for reading view
  const addTextHighlight = (text: string) => {
    if (!selectedPdf) return;
    setHighlights((prev) => [...prev, { page: readerPage, text }]);
    logAnalytics("text_highlighted", { file: selectedPdf.name, page: readerPage, text });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex justify-center items-center p-0 sm:p-4">
      {/* Immersive Mobile-only view container */}
      <div className="w-full h-screen sm:w-[410px] sm:h-[840px] sm:rounded-[40px] sm:border-[10px] sm:border-slate-800 bg-slate-900 shadow-2xl flex flex-col overflow-hidden relative sm:ring-4 sm:ring-slate-800/40">
        
        {/* Notch/Speaker bar (visible only on simulated desktop frames) */}
        <div className="hidden sm:flex absolute top-0 left-1/2 -translate-x-1/2 h-5 w-32 bg-slate-800 rounded-b-2xl z-40 items-center justify-center">
          <div className="w-10 h-0.5 bg-black rounded-full" />
        </div>

        {/* Android Status Bar */}
        <div className="h-9 bg-slate-900 flex items-center justify-between px-6 pt-1.5 z-30 select-none shrink-0">
          <span className="text-[11px] font-bold text-slate-200">{currentTime || "12:30"}</span>
          <div className="flex items-center gap-1.5 text-slate-300">
            <span className="text-[9px] bg-slate-800 text-indigo-300 font-bold px-1.5 py-0.5 rounded-full">5G</span>
            <WifiIcon className="w-3 h-3" />
            <BatteryIcon className="w-4.5 h-3 text-slate-200" />
          </div>
        </div>

        {/* INTERACTIVE APPLICATION ROOT */}
        <div className="flex-1 bg-slate-900 flex flex-col overflow-hidden relative text-slate-900 font-sans">
          
          {selectedPdf ? (
            /* ========================================================
               IMMERSIVE PDF READER VIEW (Directly inside Mobile App)
               ======================================================== */
            <div className="flex-1 bg-slate-950 text-slate-200 flex flex-col overflow-hidden relative">
              
              {/* Reader Header */}
              <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0 font-sans">
                <button
                  onClick={() => {
                    setSelectedPdf(null);
                    window.speechSynthesis.cancel();
                    setReaderTextToSpeech(false);
                  }}
                  className="text-indigo-400 hover:text-indigo-300 p-1.5 rounded-xl hover:bg-slate-800 transition flex items-center gap-1 text-[11px] font-bold"
                >
                  <ArrowLeft className="w-4.5 h-4.5" />
                  Close
                </button>
                <div className="flex items-center gap-1.5 min-w-0 max-w-[45%]">
                  <div className={`p-1 rounded-md shrink-0 ${getFileIconAndColor(selectedPdf.name).bg}`}>
                    {React.cloneElement(getFileIconAndColor(selectedPdf.name).icon, { className: "w-3.5 h-3.5" })}
                  </div>
                  <span className="text-xs font-bold text-slate-100 truncate" title={selectedPdf.name}>{selectedPdf.name}</span>
                </div>
                
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setShowThumbnails(!showThumbnails)}
                    className={`p-1.5 rounded-lg transition flex items-center justify-center border ${
                      showThumbnails
                        ? "bg-indigo-600/25 border-indigo-500/40 text-indigo-400"
                        : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    }`}
                    title="Toggle Page Thumbnails"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowPropertiesModal(true)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
                    title="Properties"
                  >
                    <Info className="w-4.5 h-4.5 text-indigo-400" />
                  </button>
                  <button
                    onClick={cycleReaderTheme}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition flex items-center justify-center border border-transparent"
                    title={`Change Reader Background Theme (Current: ${readerColorTheme})`}
                  >
                    {readerColorTheme === "light" && <Sun className="w-4 h-4 text-amber-500 animate-pulse" />}
                    {readerColorTheme === "sepia" && <Palette className="w-4 h-4 text-amber-600" />}
                    {readerColorTheme === "night" && <Moon className="w-4 h-4 text-indigo-400" />}
                  </button>
                  <button
                    onClick={() => shareDocument(selectedPdf, isEditingText ? editedText : undefined)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
                    title="Share File"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      logAnalytics("document_printed", { file: selectedPdf.name });
                      window.print();
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition flex items-center justify-center border border-transparent"
                    title="Print current page content"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  {/* TTS & Speed Slider Control */}
                  <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 px-2 py-0.5 rounded-xl">
                    {!readerTextToSpeech ? (
                      <button
                        onClick={() => toggleTTS(isEditingText ? editedText : getPageText(selectedPdf.contentText, readerPage))}
                        className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition"
                        title="Read Aloud Text-To-Speech (Play)"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <>
                        {isTtsPaused ? (
                          <button
                            onClick={resumeTTS}
                            className="p-1 text-amber-500 hover:text-amber-400 hover:bg-slate-800 rounded transition flex items-center justify-center"
                            title="Resume Reading"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                        ) : (
                          <button
                            onClick={pauseTTS}
                            className="p-1 text-amber-500 hover:text-amber-400 hover:bg-slate-800 rounded transition flex items-center justify-center"
                            title="Pause Reading"
                          >
                            <Pause className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => toggleTTS("")}
                          className="p-1 text-rose-500 hover:text-rose-400 hover:bg-slate-800 rounded transition flex items-center justify-center"
                          title="Stop Reading"
                        >
                          <Square className="w-3 h-3 fill-current" />
                        </button>
                      </>
                    )}
                    <div className="flex items-center gap-1">
                      <span className="text-[7.5px] font-mono font-bold text-slate-500 uppercase">Speed</span>
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={ttsSpeed}
                        onChange={(e) => handleTtsSpeedChange(parseFloat(e.target.value))}
                        className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition"
                        title={`TTS Speed: ${ttsSpeed.toFixed(1)}x`}
                      />
                      <span className="text-[8px] font-mono font-bold text-indigo-400 w-7 text-right">{ttsSpeed.toFixed(1)}x</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const currentList = bookmarks[selectedPdf.id] || [];
                      const isBookmarked = currentList.includes(readerPage);
                      let newList: number[];
                      if (isBookmarked) {
                        newList = currentList.filter(p => p !== readerPage);
                      } else {
                        newList = [...currentList, readerPage].sort((a, b) => a - b);
                      }
                      setBookmarks(prev => ({
                        ...prev,
                        [selectedPdf.id]: newList
                      }));
                      logAnalytics(isBookmarked ? "bookmark_removed" : "bookmark_added", {
                        file: selectedPdf.name,
                        page: readerPage
                      });
                    }}
                    className={`p-1.5 rounded-lg transition ${
                      (bookmarks[selectedPdf.id] || []).includes(readerPage)
                        ? "bg-amber-500/20 border border-amber-500/40 text-amber-400"
                        : "border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    }`}
                    title={
                      (bookmarks[selectedPdf.id] || []).includes(readerPage)
                        ? "Remove Bookmark from current page"
                        : "Bookmark current page"
                    }
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={(bookmarks[selectedPdf.id] || []).includes(readerPage) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              </div>

              {/* Reader Toolbar */}
              <div className="flex items-center justify-between gap-2 bg-slate-900 border-b border-slate-800/60 px-4 py-2 text-xs shrink-0 select-none">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setReaderPage(p => Math.max(1, p - 1))}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-lg text-[9px] font-bold"
                  >
                    Prev
                  </button>
                  <div className="flex items-center gap-1.5 text-slate-400 text-[9px] px-1 font-mono">
                    <span>Page</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={pageInputVal}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, "");
                        setPageInputVal(val);
                        if (val !== "") {
                          const parsed = parseInt(val, 10);
                          if (parsed >= 1 && parsed <= selectedPdf.pageCount) {
                            setReaderPage(parsed);
                          }
                        }
                      }}
                      onBlur={() => {
                        const parsed = parseInt(pageInputVal, 10);
                        if (isNaN(parsed) || parsed < 1 || parsed > selectedPdf.pageCount) {
                          setPageInputVal(readerPage.toString());
                        } else {
                          setReaderPage(parsed);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const parsed = parseInt(pageInputVal, 10);
                          if (!isNaN(parsed) && parsed >= 1 && parsed <= selectedPdf.pageCount) {
                            setReaderPage(parsed);
                          } else {
                            setPageInputVal(readerPage.toString());
                          }
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      className="w-9 bg-slate-950 text-indigo-400 font-extrabold border border-slate-850 rounded px-1 py-0.5 text-center focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 text-[9.5px] transition"
                    />
                    <span>/ {selectedPdf.pageCount}</span>
                  </div>
                  <button
                    onClick={() => setReaderPage(p => Math.min(selectedPdf.pageCount, p + 1))}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-lg text-[9px] font-bold"
                  >
                    Next
                  </button>
                  <button
                    onClick={() => {
                      const nextAngle = (rotationAngle + 90) % 360;
                      setRotationAngle(nextAngle);
                      logAnalytics("pdf_page_rotated", { file: selectedPdf.name, angle: nextAngle });
                    }}
                    className="p-1 px-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-indigo-400 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 transition-all"
                    title="Rotate view clockwise (90°)"
                  >
                    <RotateCw className="w-3 h-3 text-indigo-400 shrink-0" />
                    <span className="font-mono">{rotationAngle}°</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsCropMode(!isCropMode);
                      logAnalytics("pdf_crop_mode_toggled", { file: selectedPdf.name, enabled: !isCropMode });
                    }}
                    className={`p-1 px-1.5 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 transition-all border ${
                      isCropMode
                        ? "bg-rose-600 border-rose-500 text-white shadow shadow-rose-950/40"
                        : "bg-slate-800 hover:bg-slate-750 border-transparent text-slate-200 hover:text-indigo-400"
                    }`}
                    title="Crop selection of current page as snippet"
                  >
                    <Crop className="w-3 h-3 shrink-0 text-indigo-400" />
                    <span>Crop</span>
                  </button>
                  <button
                    onClick={() => {
                      setJumpPageInput(readerPage.toString());
                      setShowJumpModal(true);
                      logAnalytics("pdf_jump_modal_opened", { file: selectedPdf.name });
                    }}
                    className="p-1 px-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-indigo-400 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 transition-all"
                    title="Quick Jump to Page with keypad/slider"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-indigo-400 shrink-0" />
                    <span>Jump</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Cloud Autosave Status Indicator */}
                  {isEditingText && (
                    <div className="flex items-center gap-1 text-[8px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800/40 px-1.5 py-0.5 rounded-md transition-all duration-300 shrink-0">
                      <div className={`w-1 h-1 rounded-full ${isAutoSaving ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
                      <span>
                        {isAutoSaving 
                          ? "Syncing..." 
                          : lastAutoSavedTime 
                            ? `Saved ${lastAutoSavedTime}` 
                            : "Auto-Saved"
                        }
                      </span>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      if (isEditingText) {
                        saveEditedDocument();
                      } else {
                        setIsEditingText(true);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg transition text-[9px] font-bold flex items-center gap-1 ${
                      isEditingText ? "bg-emerald-600 text-white font-extrabold shadow" : "bg-slate-850 hover:bg-slate-850 text-slate-300"
                    }`}
                  >
                    {isEditingText ? <Check className="w-3 h-3" /> : <Edit2 className="w-3 h-3" />}
                    <span>{isEditingText ? "Save Edits" : "WPS Edit"}</span>
                  </button>

                  <button
                    onClick={() => {
                      exportAsPdf(selectedPdf, isEditingText ? editedText : selectedPdf.contentText);
                    }}
                    className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[9px] rounded-lg flex items-center gap-1 transition"
                    title="WPS Save to Documents as PDF"
                  >
                    <Download className="w-3 h-3" />
                    <span>Save PDF</span>
                  </button>
                </div>
              </div>

              {/* PDF Search & Find Toolbar */}
              <div className="bg-slate-900 border-b border-slate-800/80 px-4 py-2 flex items-center justify-between shrink-0 font-sans gap-2 select-none">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Search text in document..."
                    value={searchInPdfQuery}
                    onChange={(e) => setSearchInPdfQuery(e.target.value)}
                    className="w-full bg-slate-950 text-slate-100 pl-8 pr-7 py-1 rounded-lg border border-slate-800 text-[10px] focus:outline-none focus:border-indigo-500 transition font-sans placeholder:text-slate-500"
                  />
                  {searchInPdfQuery && (
                    <button
                      onClick={() => setSearchInPdfQuery("")}
                      className="absolute right-2 top-1.5 text-slate-500 hover:text-slate-300 transition"
                      title="Clear search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {searchInPdfQuery && (
                  <div className="text-[9px] text-indigo-400 font-mono shrink-0 bg-indigo-950/40 px-1.5 py-0.5 rounded border border-indigo-900/30">
                    {(() => {
                      try {
                        const textToSearch = isEditingText ? editedText : selectedPdf.contentText;
                        const escapedQuery = searchInPdfQuery.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                        const regex = new RegExp(escapedQuery, 'gi');
                        const matches = textToSearch.match(regex);
                        return matches ? `${matches.length} found` : '0 found';
                      } catch (e) {
                        return '0 found';
                      }
                    })()}
                  </div>
                )}
              </div>

              {/* Reading Content Layout (Sidebar + Stage Canvas) */}
              <div className="flex-1 flex overflow-hidden relative">
                {/* THUMBNAIL SIDEBAR */}
                {showThumbnails && (
                  <div className="w-[115px] shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col overflow-y-auto p-2 gap-3 scrollbar-none animate-in slide-in-from-left duration-200">
                    <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-800">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Pages ({selectedPdf.pageCount})</span>
                      <button onClick={() => setShowThumbnails(false)} className="text-slate-500 hover:text-slate-300">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      {Array.from({ length: selectedPdf.pageCount }).map((_, idx) => {
                        const pageNum = idx + 1;
                        const isCurrent = readerPage === pageNum;
                        
                        // Get some text preview lines for this page
                        const pageText = getPageText(selectedPdf.contentText, pageNum);
                        const pageTextLines = pageText.split("\n").filter(l => l.trim().length > 0);
                        const pageSnippet = pageTextLines[0] || "Empty page content";
                        
                        // Highlight count on this page
                        const highlightCount = highlights.filter(h => h.page === pageNum).length;
                        const signatureCount = signatures.filter(s => s.page === pageNum).length;
                        const isPageBookmarked = (bookmarks[selectedPdf.id] || []).includes(pageNum);
                        
                        // Check if matches search
                        let hasSearchMatch = false;
                        if (searchInPdfQuery && searchInPdfQuery.trim()) {
                          hasSearchMatch = pageText.toLowerCase().includes(searchInPdfQuery.toLowerCase());
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => {
                              setReaderPage(pageNum);
                              logAnalytics("page_selected_via_thumbnail", { file: selectedPdf.name, page: pageNum });
                            }}
                            className={`group text-left relative rounded-xl border p-1 transition flex flex-col gap-1 cursor-pointer select-none ${
                              isCurrent
                                ? "bg-indigo-600/10 border-indigo-500/80 shadow-sm"
                                : "bg-slate-950/40 border-slate-850 hover:border-slate-800 hover:bg-slate-950/80"
                            }`}
                          >
                            {/* Mini page mockup frame */}
                            <div className="aspect-[3/4.2] w-full rounded-lg bg-slate-950 border border-slate-800 p-1 flex flex-col justify-between overflow-hidden relative shadow-sm group-hover:shadow transition duration-200">
                              {/* Page header lines */}
                              <div className="flex justify-between items-center text-[5px] font-bold text-slate-500 border-b border-slate-800/60 pb-0.5">
                                <span>Page</span>
                                <span className={isCurrent ? "text-indigo-400" : "text-slate-500"}>{pageNum}</span>
                              </div>

                              {/* Lines miniature blocks */}
                              <div className="flex-1 py-1 flex flex-col gap-0.5 overflow-hidden">
                                <p className="text-[4.5px] text-slate-400 leading-tight line-clamp-3 select-none break-all font-mono opacity-80">
                                  {pageSnippet}
                                </p>
                                <div className="space-y-0.5 pt-0.5 opacity-40">
                                  <div className="h-[1.5px] bg-slate-700 rounded w-5/6" />
                                  <div className="h-[1.5px] bg-slate-700 rounded w-2/3" />
                                </div>
                              </div>

                              {/* Bottom indicators */}
                              <div className="flex gap-1 justify-end items-center pt-0.5 border-t border-slate-800/40">
                                {hasSearchMatch && (
                                  <span className="w-1 h-1 bg-amber-400 rounded-full animate-ping" title="Matches Search" />
                                )}
                                {isPageBookmarked && (
                                  <Bookmark className="w-1.5 h-1.5 text-amber-400 fill-amber-400 shrink-0" title="Bookmarked" />
                                )}
                                {signatureCount > 0 && (
                                  <PenTool className="w-1.5 h-1.5 text-indigo-400 shrink-0" />
                                )}
                                {highlightCount > 0 && (
                                  <div className="w-1 h-1 bg-yellow-300 rounded-full shrink-0" />
                                )}
                              </div>
                            </div>

                            {/* Human readable label */}
                            <div className="flex items-center justify-between px-0.5 mt-0.5">
                              <span className={`text-[8px] font-bold ${isCurrent ? "text-indigo-400 font-extrabold" : "text-slate-400"}`}>
                                P.{pageNum}
                              </span>
                              <div className="flex gap-0.5 items-center">
                                {isPageBookmarked && (
                                  <Bookmark className="w-1.5 h-1.5 text-amber-400 fill-amber-400" />
                                )}
                                {hasSearchMatch && (
                                  <span className="text-[5.5px] font-bold bg-amber-500/15 text-amber-300 px-0.5 rounded-sm border border-amber-500/20">
                                    Match
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reading Stage Canvas */}
                <div className="flex-1 overflow-y-auto p-4 flex flex-col bg-slate-950 scrollbar-none font-sans">
                
                {isEditingText ? (
                  /* WPS EDITOR TEXT AREA BLOCK */
                  <div className="bg-slate-900 border border-indigo-900/30 rounded-2xl p-4 flex flex-col gap-3 min-h-[300px]">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-1.5">
                        <Edit2 className="w-4 h-4 text-indigo-400" />
                        <span className="text-xs font-bold text-slate-200">WPS Office Mode</span>
                      </div>
                      <span className="text-[9px] text-slate-500 font-mono">Real-time Cloud Autosave</span>
                    </div>

                    <textarea
                      value={editedText}
                      onChange={(e) => setEditedText(e.target.value)}
                      className={`w-full min-h-[220px] p-3 rounded-xl border text-[11px] font-mono leading-relaxed focus:outline-none transition resize-none ${rtc.editorBg}`}
                      placeholder="Type or modify document content here..."
                    />

                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <button
                        onClick={saveEditedDocument}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-[10px] flex items-center justify-center gap-1 transition shadow shadow-emerald-950/20"
                      >
                        <Check className="w-3.5 h-3.5" /> Save Changes
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Discard edited content?")) {
                            setEditedText(selectedPdf.contentText);
                            setIsEditingText(false);
                          }
                        }}
                        className="w-full bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold py-2 rounded-xl text-[10px] flex items-center justify-center transition"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="border-t border-slate-800/60 my-1 pt-3">
                      <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider mb-2">Export to Local Storage</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => exportAsPdf(selectedPdf, editedText)}
                          className="bg-slate-850 hover:bg-slate-800 text-slate-200 text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 transition"
                        >
                          <Download className="w-3.5 h-3.5 text-indigo-400" /> Save as PDF
                        </button>
                        <button
                          onClick={() => exportAsTxt(selectedPdf, editedText)}
                          className="bg-slate-850 hover:bg-slate-800 text-slate-200 text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 transition"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-400" /> Save as TXT
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* STANDARD PASSIVE PDF VIEWER CANVAS */
                  <div 
                    ref={cropContainerRef}
                    className={`relative border rounded-2xl p-4 min-h-[300px] flex flex-col justify-between transition-all duration-300 origin-center printable-page-container ${rtc.paper}`}
                    style={{ transform: `rotate(${rotationAngle}deg)` }}
                  >
                    {isCropMode && (
                      <div 
                        onMouseDown={handleCropMouseDown}
                        onMouseMove={handleCropMouseMove}
                        onMouseUp={handleCropMouseUp}
                        onTouchStart={handleCropMouseDown}
                        onTouchMove={handleCropMouseMove}
                        onTouchEnd={handleCropMouseUp}
                        className="absolute inset-0 bg-slate-950/40 cursor-crosshair z-20 rounded-2xl overflow-hidden select-none touch-none"
                        title="Drag to select cropped snippet area"
                      >
                        {/* Status instruction banner */}
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-rose-600 text-white font-bold text-[9px] px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap z-30">
                          <Crop className="w-3 h-3 text-white shrink-0 animate-spin" style={{ animationDuration: "3s" }} />
                          <span>Draw selection rectangle to crop snippet</span>
                        </div>

                        {cropStart && cropEnd && (
                          <div 
                            className="absolute border-2 border-dashed border-rose-500 bg-rose-500/15 rounded flex flex-col justify-end pointer-events-none"
                            style={{
                              left: `${Math.min(cropStart.x, cropEnd.x)}px`,
                              top: `${Math.min(cropStart.y, cropEnd.y)}px`,
                              width: `${Math.abs(cropStart.x - cropEnd.x)}px`,
                              height: `${Math.abs(cropStart.y - cropEnd.y)}px`,
                            }}
                          >
                            {/* Confirmation tool bar */}
                            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-slate-100 p-1.5 rounded-lg flex items-center gap-1.5 shadow-2xl pointer-events-auto z-40 whitespace-nowrap">
                              <span className="font-bold text-rose-400 text-[8px]">Snippet Ready</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleConfirmCrop();
                                }}
                                className="bg-rose-600 hover:bg-rose-500 text-white px-2 py-0.5 rounded font-extrabold text-[8px] transition active:scale-95"
                              >
                                Create Snippet
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCropStart(null);
                                  setCropEnd(null);
                                }}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded text-[8px] transition"
                              >
                                Reset
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex-1">
                      <div className={`flex items-center justify-between border-b pb-2 mb-3 ${rtc.border}`}>
                        <span className={`text-[10px] font-mono ${rtc.meta}`}>Vector Render Mode</span>
                        <span className="text-[9px] bg-rose-500/10 text-rose-300 font-bold px-1.5 py-0.5 rounded-full">PDF 1.4</span>
                      </div>
                      
                      {/* Page Content */}
                      <div 
                        onMouseUp={handleTextSelection}
                        onKeyUp={handleTextSelection}
                        className={`text-[11px] leading-relaxed font-mono whitespace-pre-wrap select-all relative ${rtc.text}`}
                      >
                        {highlightTextAndNotes(getPageText(selectedPdf.contentText, readerPage), searchInPdfQuery, userNotes[selectedPdf.id] || [])}
                      </div>

                      {/* Sticky Note Creator Widget */}
                      {activeSelection && (
                        <div className="mt-4 p-3 bg-slate-900 border border-indigo-500/30 rounded-xl space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
                          <div className="flex items-center justify-between">
                            <span className="text-[9.5px] font-bold text-indigo-400 flex items-center gap-1 uppercase tracking-wide">
                              <StickyNote className="w-3.5 h-3.5" />
                              New Sticky Note Annotation
                            </span>
                            <button 
                              onClick={() => {
                                setActiveSelection("");
                                setNoteText("");
                                window.getSelection()?.removeAllRanges();
                              }}
                              className="text-[9px] text-slate-500 hover:text-slate-300 transition"
                            >
                              Dismiss
                            </button>
                          </div>
                          
                          {/* Selected Text range preview */}
                          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-[10px] text-slate-400 leading-normal max-h-16 overflow-y-auto italic font-mono relative">
                            <span className="absolute -left-1 top-0.5 text-lg text-indigo-500/20 leading-none font-serif">“</span>
                            <p className="pl-3 pr-2 select-none">{activeSelection}</p>
                          </div>
                          
                          <textarea
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value)}
                            className="w-full h-16 bg-slate-950 text-slate-200 p-2 rounded-lg border border-slate-800 text-[10px] focus:outline-none focus:border-indigo-500 transition resize-none font-sans"
                            placeholder="Write your persistent sticky note here..."
                          />
                          
                          <div className="flex items-center justify-between gap-2">
                            {/* Note Color selection bubbles */}
                            <div className="flex items-center gap-1.5">
                              {[
                                { key: "yellow", bg: "bg-amber-400 border-amber-500" },
                                { key: "green", bg: "bg-emerald-400 border-emerald-500" },
                                { key: "pink", bg: "bg-rose-400 border-rose-500" },
                                { key: "blue", bg: "bg-blue-400 border-blue-500" },
                                { key: "purple", bg: "bg-purple-400 border-purple-500" }
                              ].map((colorObj) => (
                                <button
                                  key={colorObj.key}
                                  onClick={() => setNoteColor(colorObj.key)}
                                  className={`w-4 h-4 rounded-full border transition-transform ${colorObj.bg} ${
                                    noteColor === colorObj.key ? "scale-125 ring-2 ring-indigo-500/40" : "opacity-75 hover:opacity-100 hover:scale-110"
                                  }`}
                                  title={`Use ${colorObj.key} sticky note`}
                                />
                              ))}
                            </div>
                            
                            <button
                              onClick={() => {
                                if (!noteText.trim()) {
                                  alert("Please type some text for your sticky note.");
                                  return;
                                }
                                
                                const newNote = {
                                  id: "note-" + Date.now(),
                                  page: readerPage,
                                  text: noteText.trim(),
                                  color: noteColor,
                                  date: new Date().toISOString().split("T")[0],
                                  selectedText: activeSelection
                                };
                                
                                const currentNotes = userNotes[selectedPdf.id] || [];
                                const updatedNotes = [newNote, ...currentNotes];
                                
                                setUserNotes((prev) => ({
                                  ...prev,
                                  [selectedPdf.id]: updatedNotes
                                }));
                                
                                // Clear active states
                                setNoteText("");
                                setActiveSelection("");
                                window.getSelection()?.removeAllRanges();
                                
                                logAnalytics("sticky_note_added", {
                                  file: selectedPdf.name,
                                  page: readerPage,
                                  text_preview: noteText.trim().substring(0, 30)
                                });
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition shadow shadow-indigo-950/20 flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Save Annotation
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sticky Notes on this Page List */}
                      {((userNotes[selectedPdf.id] || []).filter(note => note.page === readerPage).length > 0) && (
                        <div className="mt-4 border-t border-slate-850/60 pt-4 space-y-2">
                          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                            <StickyNote className="w-4 h-4 text-indigo-400" />
                            Sticky Notes on Page {readerPage}
                          </span>
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5 scrollbar-none">
                            {(userNotes[selectedPdf.id] || [])
                              .filter(note => note.page === readerPage)
                              .map((note) => {
                                let bgClass = "bg-yellow-500/10 border-yellow-500/20 text-yellow-300";
                                let borderClass = "border-l-4 border-l-yellow-500";
                                if (note.color === "green") {
                                  bgClass = "bg-emerald-500/10 border-emerald-500/20 text-emerald-300";
                                  borderClass = "border-l-4 border-l-emerald-500";
                                }
                                if (note.color === "pink") {
                                  bgClass = "bg-rose-500/10 border-rose-500/20 text-rose-300";
                                  borderClass = "border-l-4 border-l-rose-500";
                                }
                                if (note.color === "blue") {
                                  bgClass = "bg-blue-500/10 border-blue-500/20 text-blue-300";
                                  borderClass = "border-l-4 border-l-blue-500";
                                }
                                if (note.color === "purple") {
                                  bgClass = "bg-purple-500/10 border-purple-500/20 text-purple-300";
                                  borderClass = "border-l-4 border-l-purple-500";
                                }
                                
                                return (
                                  <div key={note.id} className={`p-2.5 rounded-xl border text-[10px] ${bgClass} ${borderClass} flex flex-col gap-1.5 shadow-sm`}>
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold opacity-80 font-mono text-[8px]">{note.date}</span>
                                      <button
                                        onClick={() => {
                                          if (confirm("Delete this sticky note annotation?")) {
                                            const updated = (userNotes[selectedPdf.id] || []).filter(n => n.id !== note.id);
                                            setUserNotes(prev => ({
                                              ...prev,
                                              [selectedPdf.id]: updated
                                            }));
                                            logAnalytics("sticky_note_deleted", { file: selectedPdf.name, noteId: note.id });
                                          }
                                        }}
                                        className="text-slate-500 hover:text-rose-450 transition"
                                        title="Delete Note"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    
                                    {note.selectedText && (
                                      <div className="bg-black/30 p-1.5 rounded text-[9px] border border-black/10 italic text-slate-400 leading-normal line-clamp-2 select-none">
                                        "{note.selectedText}"
                                      </div>
                                    )}
                                    
                                    <p className="text-slate-200 leading-relaxed font-sans">{note.text}</p>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      {/* Simulated Signatures applied */}
                      {signatures.filter(s => s.page === readerPage).map((sig, idx) => (
                        <div key={idx} className="absolute bottom-12 right-6 bg-white/10 backdrop-blur border border-white/20 p-1 rounded shadow-xl pointer-events-none rotate-[5deg] w-20">
                          <span className="text-[6px] text-indigo-300 block mb-0.5 font-bold uppercase">Signature</span>
                          <img src={sig.base64} alt="Sig" className="w-full h-6 object-contain" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PDF Signature pad drawer in Reader */}
                <div className="border-t border-slate-850 pt-4 mt-4 space-y-3 shrink-0">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <PenTool className="w-4 h-4 text-indigo-400" />
                    Sign This Page ({readerPage})
                  </span>
                  <div className="flex gap-3">
                    <div className="border border-slate-800 bg-white rounded-xl overflow-hidden w-40 h-20 shrink-0">
                      <canvas
                        ref={signatureCanvasRef}
                        width={160}
                        height={80}
                        onMouseDown={startDrawingSignature}
                        onMouseMove={drawSignature}
                        onMouseUp={stopDrawingSignature}
                        onMouseLeave={stopDrawingSignature}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          const touch = e.touches[0];
                          const rect = e.currentTarget.getBoundingClientRect();
                          const x = touch.clientX - rect.left;
                          const y = touch.clientY - rect.top;
                          setIsDrawing(true);
                          const canvas = signatureCanvasRef.current;
                          if (canvas) {
                            const ctx = canvas.getContext("2d");
                            if (ctx) {
                              ctx.beginPath();
                              ctx.moveTo(x, y);
                              ctx.lineWidth = 2.5;
                              ctx.lineCap = "round";
                              ctx.strokeStyle = "#000000";
                            }
                          }
                        }}
                        onTouchMove={(e) => {
                          e.preventDefault();
                          if (!isDrawing) return;
                          const touch = e.touches[0];
                          const rect = e.currentTarget.getBoundingClientRect();
                          const x = touch.clientX - rect.left;
                          const y = touch.clientY - rect.top;
                          const canvas = signatureCanvasRef.current;
                          if (canvas) {
                            const ctx = canvas.getContext("2d");
                            if (ctx) {
                              ctx.lineTo(x, y);
                              ctx.stroke();
                            }
                          }
                        }}
                        onTouchEnd={stopDrawingSignature}
                        className="cursor-crosshair bg-white w-full h-full"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-between gap-1">
                      <button
                        onClick={clearSignatureCanvas}
                        className="w-full text-[10px] bg-slate-800 hover:bg-slate-750 font-bold py-1.5 rounded-lg text-slate-300 transition"
                      >
                        Clear Canvas
                      </button>
                      <button
                        onClick={saveSignatureToPdf}
                        disabled={!signatureDataUrl}
                        className="w-full text-[10px] bg-indigo-600 disabled:opacity-50 hover:bg-indigo-700 text-white font-bold py-2 rounded-lg transition shadow"
                      >
                        Apply Sign
                      </button>
                    </div>
                  </div>
                </div>

              </div>

              </div>

            </div>
          ) : (
            /* ========================================================
               MAIN TABS INTERFACE (Library, Premium, Cloud Sync)
               ======================================================== */
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
              
              {/* M3 APP HEADER BAR */}
              <div className="bg-slate-900 text-slate-100 border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-sm shrink-0">
                <div className="flex items-center gap-2">
                  <div className={`${tc.primary} p-1.5 rounded-xl text-white shadow`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold tracking-tight text-white leading-tight">Android PDF Reader</h2>
                    <p className="text-[10px] text-slate-400">Material Design 3</p>
                  </div>
                </div>

                {/* Elegant Palette Picker & Fast Upload Action */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-lg">
                    {["indigo", "emerald", "rose", "amber"].map((col) => (
                      <button
                        key={col}
                        onClick={() => {
                          setThemeColor(col);
                          logAnalytics("theme_color_changed", { color: col });
                        }}
                        className={`w-3 h-3 rounded-full transition-all duration-150 ${
                          col === "indigo" ? "bg-indigo-500" : col === "emerald" ? "bg-emerald-500" : col === "rose" ? "bg-rose-500" : "bg-amber-500"
                        } ${themeColor === col ? "ring-2 ring-white ring-offset-1 ring-offset-slate-900 scale-110" : "opacity-65 hover:opacity-100"}`}
                      />
                    ))}
                  </div>

                  <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-lg transition flex items-center justify-center shadow" title="Upload Files">
                    <Plus className="w-4 h-4" />
                    <input type="file" multiple accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.rtf,.epub,.txt,.md,.csv,.json,.xml,.html,.css,.js,.ts,.tsx,.py,.java,.cpp,.c,.h,.cs,.go,.rs,.swift,.kt,.sql,.sh,.bat,.log,.yaml,.yml,.ini,.conf,.env,image/*" onChange={handlePdfUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* MAIN CONTENT WORKSPACE VIEWPORT */}
              <div className="flex-grow overflow-y-auto flex flex-col p-4 scrollbar-none">
                
                {/* TAB CONTENT: LIBRARY / FILE EXPLORER */}
                {(activeTab === "library" || activeTab === "recent" || activeTab === "favorites") && (
                  <div className="flex-1 flex flex-col gap-3.5">
                    
                    {/* Search & Upload Header Bar */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          placeholder="Search files..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-slate-900 text-slate-200 pl-9 pr-4 py-2 rounded-xl border border-slate-800 text-xs focus:outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                    </div>

                    {/* Highly Prominent "Upload Document" M3 Card */}
                    <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-600/10 rounded-xl text-indigo-400">
                          <UploadIcon className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-slate-100">Upload Documents & Scans</h3>
                          <p className="text-[10px] text-slate-400">Supports PDF, Word, Excel, PowerPoint, EPUB, Text & Code</p>
                        </div>
                      </div>
                      
                      <label className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-2 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition shadow shadow-indigo-900/35">
                        <Plus className="w-4 h-4" />
                        Upload Files
                        <input type="file" multiple accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.rtf,.epub,.txt,.md,.csv,.json,.xml,.html,.css,.js,.ts,.tsx,.py,.java,.cpp,.c,.h,.cs,.go,.rs,.swift,.kt,.sql,.sh,.bat,.log,.yaml,.yml,.ini,.conf,.env,image/*" onChange={handlePdfUpload} className="hidden" />
                      </label>
                    </div>

                    {/* Sorting triggers */}
                    <div className="flex items-center justify-between text-[10px] text-slate-400 bg-slate-900/40 px-3 py-1.5 rounded-xl border border-slate-900/60 select-none">
                      <span className="flex items-center gap-1 font-mono">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                        Sort: {sortBy}
                      </span>
                      <div className="flex gap-2">
                        {["name", "date", "size"].map((option) => (
                          <button
                            key={option}
                            onClick={() => {
                              setSortBy(option as any);
                              setSortAscending(!sortAscending);
                            }}
                            className={`capitalize px-2 py-0.5 rounded-md font-semibold ${
                              sortBy === option ? "bg-slate-800 text-slate-200" : "hover:text-slate-200"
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
                        <div className="text-center py-10 px-4 bg-slate-900/20 rounded-2xl border border-dashed border-slate-800 flex flex-col items-center justify-center">
                          <div className="p-3 bg-slate-900/60 rounded-full border border-slate-800/80 mb-3 animate-bounce" style={{ animationDuration: "3s" }}>
                            <FolderOpen className="w-8 h-8 text-indigo-400" />
                          </div>
                          <p className="text-xs font-bold text-slate-200">Your Document Library is Empty</p>
                          <p className="text-[10px] text-slate-400 text-center max-w-[200px] mt-1 mb-4">
                            Upload your files (PDFs, Word, Excel, Images) or load our high-quality sample documents to try out advanced features.
                          </p>
                          <div className="flex flex-col gap-2 w-full max-w-[180px]">
                            <label className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition shadow shadow-indigo-900/35">
                              <Plus className="w-3.5 h-3.5" />
                              Upload Documents
                              <input type="file" multiple accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.rtf,.epub,.txt,.md,.csv,.json,.xml,.html,.css,.js,.ts,.tsx,.py,.java,.cpp,.c,.h,.cs,.go,.rs,.swift,.kt,.sql,.sh,.bat,.log,.yaml,.yml,.ini,.conf,.env,image/*" onChange={handlePdfUpload} className="hidden" />
                            </label>
                            <button
                              onClick={() => {
                                setPdfs(SAMPLE_PDFS);
                                logAnalytics("demo_samples_loaded", {});
                                alert("Demo document library loaded successfully!");
                              }}
                              className="w-full bg-slate-800 hover:bg-slate-750 text-indigo-300 border border-slate-700/60 font-extrabold text-[10px] py-1.5 rounded-xl flex items-center justify-center gap-1.5 transition"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                              Load Demo Samples
                            </button>
                          </div>
                        </div>
                      ) : (
                        getSortedPdfs()
                          .filter((pdf) => {
                            if (activeTab === "recent") return true;
                            if (activeTab === "favorites") return pdf.isFavorite;
                            return true;
                          })
                          .map((pdf) => (
                            <div
                              key={pdf.id}
                              className="bg-slate-900 hover:bg-slate-850/80 border border-slate-800/80 p-3 rounded-xl transition duration-150"
                            >
                              <div className="flex items-start gap-2.5">
                                <div
                                  onClick={() => handleOpenPdf(pdf, 1)}
                                  className={`p-2 rounded-xl cursor-pointer hover:scale-105 transition shrink-0 ${getFileIconAndColor(pdf.name).bg}`}
                                >
                                  {getFileIconAndColor(pdf.name).icon}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <h4
                                    onClick={() => handleOpenPdf(pdf, 1)}
                                    className="text-xs font-bold text-slate-100 truncate cursor-pointer hover:text-indigo-400 transition"
                                  >
                                    {pdf.name}
                                  </h4>
                                  <p className="text-[9px] text-slate-500 mt-0.5 flex items-center gap-1.5 font-mono flex-wrap">
                                    <span className={`font-semibold ${getFileIconAndColor(pdf.name).text}`}>{getFileIconAndColor(pdf.name).label}</span>
                                    <span>•</span>
                                    <span>{(pdf.size / (1024 * 1024)).toFixed(2)} MB</span>
                                    <span>•</span>
                                    <span>{pdf.pageCount} {pdf.pageCount === 1 ? "page" : "pages"}</span>
                                    {offlineCachedIds.includes(pdf.id) && (
                                      <>
                                        <span>•</span>
                                        <span className="text-emerald-400 font-extrabold flex items-center gap-0.5">
                                          <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                                          Offline
                                        </span>
                                      </>
                                    )}
                                  </p>
                                </div>


                                {/* Action row icons */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={() => toggleFavorite(pdf.id)}
                                    className={`p-1 rounded-lg hover:bg-slate-800 transition ${
                                      pdf.isFavorite ? "text-amber-400" : "text-slate-600"
                                    }`}
                                  >
                                    <Star className="w-3.5 h-3.5 fill-current" />
                                  </button>
                                  
                                  <button
                                    onClick={() => renamePdf(pdf.id, pdf.name)}
                                    className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={() => deletePdf(pdf.id, pdf.name)}
                                    className="p-1 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-slate-800 transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Quick actions row */}
                              <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-slate-850 text-[9px] text-slate-400 overflow-x-auto whitespace-nowrap scrollbar-none">
                                <button
                                  onClick={() => triggerWatermark(pdf)}
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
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
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
                                >
                                  <Plus className="w-3 h-3 text-emerald-400" />
                                  Add Merge
                                </button>
                                <button
                                  onClick={() => toggleTTS(pdf.contentText)}
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
                                >
                                  <Volume2 className="w-3 h-3 text-amber-400" />
                                  TTS
                                </button>
                                <button
                                  onClick={() => shareDocument(pdf)}
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
                                >
                                  <Share2 className="w-3 h-3 text-sky-400" />
                                  Share
                                </button>
                                <button
                                  onClick={() => exportAsPdf(pdf, pdf.contentText)}
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
                                >
                                  <Download className="w-3 h-3 text-emerald-400" />
                                  Save As
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedPdf(pdf);
                                    setAiTab("summary");
                                    setActiveTab("premium");
                                    triggerSummarize(pdf);
                                  }}
                                  className="hover:text-white flex items-center gap-1 shrink-0 transition"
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

                {/* TAB CONTENT: STICKY NOTES ANNOTATIONS LIBRARY */}
                {activeTab === "notes" && (
                  <div className="flex-1 flex flex-col gap-3.5">
                    <div className="bg-gradient-to-r from-slate-900 to-slate-850 border border-slate-800 p-4 rounded-2xl shadow-lg">
                      <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider mb-1">
                        <StickyNote className="w-4 h-4 text-indigo-400" />
                        Sticky Note Annotations
                      </h3>
                      <p className="text-[10px] text-slate-400">
                        View, manage, and jump to persistent annotations across all your documents.
                      </p>
                    </div>

                    {/* Statistics or Quick Summary */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex flex-col">
                        <span className="text-[8px] text-slate-500 font-bold uppercase font-mono">Total Annotations</span>
                        <span className="text-lg font-black text-indigo-400">
                          {Object.values(userNotes).reduce((sum, list) => (sum as number) + (list as any[]).length, 0)}
                        </span>
                      </div>
                      <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex flex-col">
                        <span className="text-[8px] text-slate-500 font-bold uppercase font-mono">Annotated Files</span>
                        <span className="text-lg font-black text-emerald-400">
                          {Object.keys(userNotes).filter(id => (userNotes[id] || []).length > 0).length}
                        </span>
                      </div>
                    </div>

                    {/* Filter or Search within notes */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search through notes & selections..."
                        value={noteSearchQuery}
                        onChange={(e) => setNoteSearchQuery(e.target.value)}
                        className="w-full bg-slate-900 text-slate-100 placeholder-slate-500 pl-8 pr-3 py-1.5 rounded-xl border border-slate-800 text-[10px] focus:outline-none focus:border-indigo-500/50 transition font-sans"
                      />
                    </div>

                    {/* Notes List */}
                    <div className="flex-grow flex flex-col gap-3 min-h-0 overflow-y-auto pr-0.5 scrollbar-none max-h-[380px]">
                      {Object.keys(userNotes).every(id => (userNotes[id] || []).length === 0) ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                          <div className="p-3 bg-slate-900/40 rounded-full text-slate-600 mb-2 border border-slate-850">
                            <StickyNote className="w-6 h-6" />
                          </div>
                          <p className="text-[10px] text-slate-500 max-w-[200px]">No annotations found. Highlight text in any file to add a sticky note.</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {Object.keys(userNotes).map((pdfId) => {
                            const pdf = pdfs.find(p => p.id === pdfId);
                            const notes = userNotes[pdfId] || [];
                            
                            // Filter notes by search query if applicable
                            const filteredNotes = notes.filter(n => {
                              if (!noteSearchQuery.trim()) return true;
                              const q = noteSearchQuery.toLowerCase();
                              return n.text.toLowerCase().includes(q) || (n.selectedText && n.selectedText.toLowerCase().includes(q));
                            });

                            if (filteredNotes.length === 0) return null;

                            return (
                              <div key={pdfId} className="space-y-2 bg-slate-900/30 p-2.5 rounded-2xl border border-slate-900">
                                <div className="flex items-center gap-1.5 border-b border-slate-800 pb-1.5 mb-1 px-1">
                                  <div className={`p-1.5 rounded-md ${pdf ? getFileIconAndColor(pdf.name).bg : "bg-indigo-950/40"}`}>
                                    {pdf ? getFileIconAndColor(pdf.name).icon : <FileText className="w-4 h-4 text-indigo-400" />}
                                  </div>
                                  <span className="text-[9.5px] font-bold text-slate-300 truncate max-w-[180px]">
                                    {pdf ? pdf.name : "Unknown File"}
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {filteredNotes.map((note) => {
                                    let bgClass = "bg-yellow-500/10 border-yellow-500/20 text-yellow-300";
                                    let borderClass = "border-l-4 border-l-yellow-500";
                                    if (note.color === "green") {
                                      bgClass = "bg-emerald-500/10 border-emerald-500/20 text-emerald-300";
                                      borderClass = "border-l-4 border-l-emerald-500";
                                    }
                                    if (note.color === "pink") {
                                      bgClass = "bg-rose-500/10 border-rose-500/20 text-rose-300";
                                      borderClass = "border-l-4 border-l-rose-500";
                                    }
                                    if (note.color === "blue") {
                                      bgClass = "bg-blue-500/10 border-blue-500/20 text-blue-300";
                                      borderClass = "border-l-4 border-l-blue-500";
                                    }
                                    if (note.color === "purple") {
                                      bgClass = "bg-purple-500/10 border-purple-500/20 text-purple-300";
                                      borderClass = "border-l-4 border-l-purple-500";
                                    }

                                    return (
                                      <div key={note.id} className={`p-2.5 rounded-xl border text-[10px] ${bgClass} ${borderClass} shadow-sm space-y-1.5 relative group text-left`}>
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-1">
                                            <span className="font-extrabold text-[8px] bg-black/40 px-1 py-0.5 rounded text-slate-400 font-mono">Page {note.page}</span>
                                            <span className="text-[7.5px] font-mono text-slate-500">{note.date}</span>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            {pdf && (
                                              <button
                                                onClick={() => {
                                                  setSelectedPdf(pdf);
                                                  setReaderPage(note.page);
                                                  logAnalytics("note_jump_to_document", { file: pdf.name, page: note.page });
                                                }}
                                                className="text-indigo-400 hover:text-indigo-300 transition text-[8.5px] font-bold flex items-center gap-0.5 bg-indigo-500/10 px-1.5 py-0.5 rounded"
                                                title="Jump to this location in document"
                                              >
                                                <ExternalLink className="w-2.5 h-2.5" />
                                                Go to location
                                              </button>
                                            )}
                                            <button
                                              onClick={() => {
                                                if (confirm("Delete this sticky note annotation?")) {
                                                  const updated = (userNotes[pdfId] || []).filter(n => n.id !== note.id);
                                                  setUserNotes(prev => ({
                                                    ...prev,
                                                    [pdfId]: updated
                                                  }));
                                                  logAnalytics("sticky_note_deleted", { noteId: note.id });
                                                }
                                              }}
                                              className="text-slate-500 hover:text-rose-450 transition"
                                              title="Delete Note"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </div>

                                        {note.selectedText && (
                                          <div className="bg-black/30 p-1.5 rounded text-[9px] border border-black/10 italic text-slate-400 leading-normal line-clamp-2 select-all">
                                            "{note.selectedText}"
                                          </div>
                                        )}

                                        <p className="text-slate-200 leading-relaxed font-sans font-medium">{note.text}</p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB CONTENT: PREMIUM WORKSPACE (AI, SPLIT, MERGE, OCR) */}
                {activeTab === "premium" && (
                  <div className="flex-1 flex flex-col gap-3.5">
                    <div className="bg-gradient-to-r from-purple-950/60 to-indigo-950/60 border border-purple-900/40 p-4 rounded-2xl shadow-lg">
                      <h3 className="text-xs font-bold text-purple-300 flex items-center gap-1.5 uppercase tracking-wider mb-1">
                        <Sparkles className="w-4 h-4" />
                        AI PDF Assistant
                      </h3>
                      <p className="text-[10px] text-slate-300">
                        Activate AI Summarizer, translation services, and image-to-text OCR scans.
                      </p>
                    </div>

                    {/* Workspace Tab Selector */}
                    <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold select-none">
                      <button
                        onClick={() => setAiTab("summary")}
                        className={`flex-1 py-1.5 rounded-lg text-center transition ${
                          aiTab === "summary" ? "bg-indigo-600 text-white shadow" : "text-slate-400"
                        }`}
                      >
                        AI Summary
                      </button>
                      <button
                        onClick={() => setAiTab("translate")}
                        className={`flex-1 py-1.5 rounded-lg text-center transition ${
                          aiTab === "translate" ? "bg-indigo-600 text-white shadow" : "text-slate-400"
                        }`}
                      >
                        Translate
                      </button>
                      <button
                        onClick={() => setAiTab("ocr")}
                        className={`flex-1 py-1.5 rounded-lg text-center transition ${
                          aiTab === "ocr" ? "bg-indigo-600 text-white shadow" : "text-slate-400"
                        }`}
                      >
                        OCR Scan
                      </button>
                      <button
                        onClick={() => setAiTab("chat")}
                        className={`flex-1 py-1.5 rounded-lg text-center transition ${
                          aiTab === "chat" ? "bg-indigo-600 text-white shadow" : "text-slate-400"
                        }`}
                      >
                        AI Chat
                      </button>
                    </div>

                    {/* AI Summary View */}
                    {aiTab === "summary" && (
                      <div className="space-y-3">
                        <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 block mb-1">Active document:</span>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-200 truncate max-w-[150px]">
                              {pdfs.length > 0 ? pdfs[0].name : "No PDF available"}
                            </span>
                            <button
                              onClick={() => pdfs.length > 0 && triggerSummarize(pdfs[0])}
                              disabled={isProcessingAI || pdfs.length === 0}
                              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg flex items-center gap-1 transition"
                            >
                              {isProcessingAI ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                              Summarize
                            </button>
                          </div>
                        </div>

                        {/* Merger section */}
                        <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                          <span className="text-[10px] font-bold text-slate-400 block mb-1.5 flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-emerald-400" />
                            PDF Merger Queue
                          </span>
                          {mergeList.length === 0 ? (
                            <p className="text-[10px] text-slate-500">Queue is empty. Select "Add Merge" on PDFs in the library tab.</p>
                          ) : (
                            <div className="space-y-1.5 mt-2">
                              {mergeList.map((p, idx) => (
                                <div key={idx} className="flex items-center justify-between text-[10px] bg-slate-950 p-1.5 rounded-lg border border-slate-900">
                                  <span className="truncate max-w-[200px]">{p.name}</span>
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
                                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] py-2 rounded-xl flex items-center justify-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Merge ({mergeList.length}) Documents
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Summary response scroll window */}
                        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 h-44 overflow-y-auto text-[11px] leading-relaxed scrollbar-none">
                          {aiSummaryResult ? (
                            <div className="prose prose-invert prose-xs text-slate-300">
                              {aiSummaryResult}
                            </div>
                          ) : (
                            <p className="text-slate-500 italic text-center pt-14">Extracting insights with Gemini AI summaries...</p>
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
                              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-[11px] py-2 rounded-lg flex items-center justify-center gap-1 transition"
                            >
                              {isProcessingAI ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                              Translate PDF
                            </button>
                          </div>
                        </div>

                        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 h-52 overflow-y-auto text-[11px] leading-relaxed scrollbar-none">
                          {aiTranslateResult ? (
                            <p className="text-slate-300">{aiTranslateResult}</p>
                          ) : (
                            <p className="text-slate-500 italic text-center pt-16">Language synthesis will generate translation output...</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* AI OCR View */}
                    {aiTab === "ocr" && (
                      <div className="space-y-3">
                        <p className="text-[10px] text-slate-400">
                          Extract editable text blocks from uploaded image scans and receipts.
                        </p>

                        {ocrUploadedImage ? (
                          <div className="space-y-3">
                            <div className="relative border border-slate-800 rounded-xl overflow-hidden h-28 bg-black flex items-center justify-center">
                              <img src={ocrUploadedImage} alt="OCR upload" className="max-h-full object-contain" />
                              <button
                                onClick={() => setOcrUploadedImage(null)}
                                className="absolute top-1.5 right-1.5 bg-slate-900/85 hover:bg-slate-900 p-1 rounded-full text-slate-300 shadow"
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
                          <div className="border border-dashed border-slate-800 p-6 text-center rounded-2xl bg-slate-900/30">
                            <Image className="w-8 h-8 text-slate-700 mx-auto mb-2 animate-pulse" />
                            <p className="text-[10px] text-slate-500 mb-2">No image selected for scanning</p>
                            <label className="inline-block bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition">
                              Select Image
                              <input type="file" accept="image/*" onChange={handlePdfUpload} className="hidden" />
                            </label>
                          </div>
                        )}

                        {aiOcrResult && (
                          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 max-h-32 overflow-y-auto scrollbar-none">
                            <span className="text-[9px] font-bold text-indigo-400 block mb-1 font-mono">OCR RESULT:</span>
                            <p className="text-[10px] text-slate-300 leading-normal">{aiOcrResult}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* AI Chat View with Smart Context Injection */}
                    {aiTab === "chat" && (
                      <div className="space-y-3 flex flex-col min-h-0">
                        {/* Header status info */}
                        <div className="bg-gradient-to-r from-slate-900 to-slate-850 p-2.5 rounded-xl border border-slate-800/80 flex items-center justify-between">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="p-1.5 bg-indigo-950/60 border border-indigo-500/20 rounded-lg">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[9.5px] font-bold text-slate-200 block leading-tight">Gemini Copilot</span>
                              <span className="text-[8px] text-slate-400 block truncate max-w-[190px]">
                                {selectedPdf ? `Reading: ${selectedPdf.name}` : "General assistant mode"}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              if (confirm("Clear interactive chat history?")) {
                                setAiChatHistory([
                                  { role: "model", content: "Hello! I am your Gemini PDF copilot. Open a document and ask me anything about its contents!" }
                                ]);
                                logAnalytics("ai_chat_reset", {});
                              }
                            }}
                            className="text-[8.5px] text-slate-500 hover:text-rose-400 transition font-bold uppercase tracking-wider"
                          >
                            Reset
                          </button>
                        </div>

                        {/* Scrolling Message Log */}
                        <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-3 h-56 overflow-y-auto space-y-2.5 scrollbar-none flex flex-col">
                          {aiChatHistory.map((msg, idx) => {
                            const isUser = msg.role === "user";
                            return (
                              <div
                                key={idx}
                                className={`flex flex-col max-w-[85%] ${isUser ? "self-end items-end" : "self-start items-start"}`}
                              >
                                {/* Message bubble */}
                                <div
                                  className={`p-2.5 rounded-2xl text-[10px] leading-relaxed font-sans ${
                                    isUser
                                      ? "bg-indigo-600 text-white rounded-tr-none"
                                      : "bg-slate-900/90 text-slate-200 rounded-tl-none border border-slate-800/50"
                                  }`}
                                >
                                  <div className="whitespace-pre-wrap">{msg.content}</div>
                                </div>

                                {/* Smart contextual visual badge */}
                                {isUser && msg.attachedPage && (
                                  <div className="mt-1 flex items-center gap-1 bg-indigo-950/40 border border-indigo-500/20 px-1.5 py-0.5 rounded text-[7.5px] text-indigo-300 font-mono">
                                    <StickyNote className="w-2.5 h-2.5 text-indigo-400" />
                                    <span>Attached: Page {msg.attachedPage} Context</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {/* Bouncing Dots Processing State */}
                          {isProcessingChat && (
                            <div className="self-start flex flex-col items-start max-w-[85%]">
                              <div className="bg-slate-900/90 border border-slate-800/50 p-2 rounded-2xl rounded-tl-none flex items-center gap-1.5 px-3 py-2.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.3s]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:-0.15s]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Bottom Input Section */}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder={
                              selectedPdf 
                                ? `Ask about p. ${readerPage}, "page 3", or generally...`
                                : "Type a message..."
                            }
                            value={aiChatQuery}
                            onChange={(e) => setAiChatQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !isProcessingChat) {
                                triggerAIChat();
                              }
                            }}
                            className="flex-1 bg-slate-900/95 text-slate-100 placeholder-slate-500 px-3 py-2 rounded-xl border border-slate-800 text-[10px] focus:outline-none focus:border-indigo-500 transition font-sans"
                          />
                          <button
                            onClick={triggerAIChat}
                            disabled={isProcessingChat || !aiChatQuery.trim()}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs p-2.5 rounded-xl transition shadow flex items-center justify-center"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Interactive tips */}
                        {selectedPdf && (
                          <div className="text-[8px] text-slate-500 text-center italic flex items-center justify-center gap-1 select-none">
                            <Sparkles className="w-3 h-3 text-indigo-400/50" />
                            Tip: mention "page {readerPage}" or "this page" to auto-contextualize your question
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB CONTENT: FIREBASE SYNC & LIVE STATUS */}
                {activeTab === "firebase" && (
                  <div className="flex-1 flex flex-col gap-3.5">
                    <div className="bg-gradient-to-tr from-slate-950 to-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
                      <div className="flex items-center justify-between mb-3 border-b border-slate-800/60 pb-2">
                        <h4 className="text-[10px] font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                          <Database className="w-4 h-4 text-indigo-400" />
                          Cloud Synchronization
                        </h4>
                        <div className="flex items-center gap-1 text-[9px] font-mono">
                          {cloudStatus === "synced" ? (
                            <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
                              <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                              LIVE
                            </span>
                          ) : cloudStatus === "connecting" ? (
                            <span className="flex items-center gap-1 text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full font-bold animate-pulse">
                              WAIT
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-slate-400 bg-slate-500/10 px-2 py-0.5 rounded-full font-bold">
                              LOCAL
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
                            Sign Out Account
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Sign up or sign in to synchronize your reading list, page bookmarks, active highlights, and custom notes automatically in real-time.
                          </p>
                          
                          <div className="space-y-2">
                            {/* Material Design 3 Google Sign-In button */}
                            <button
                              onClick={handleGoogleSignIn}
                              disabled={isAuthLoading}
                              className="w-full bg-white hover:bg-slate-100 text-slate-900 font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2 border border-slate-200 shadow shadow-slate-950/20 active:scale-[0.98] cursor-pointer"
                            >
                              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                <path
                                  fill="#4285F4"
                                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61a5.66 5.66 0 0 1-2.45 3.71v3.08h3.95c2.31-2.13 3.63-5.27 3.63-8.64z"
                                />
                                <path
                                  fill="#34A853"
                                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.95-3.08c-1.1.74-2.5 1.18-3.98 1.18-3.07 0-5.67-2.08-6.6-4.88H1.42v3.18A12 12 0 0 0 12 24z"
                                />
                                <path
                                  fill="#FBBC05"
                                  d="M5.4 14.31A7.16 7.16 0 0 1 5 12c0-.81.14-1.6.4-2.31V6.51H1.42A12 12 0 0 0 0 12c0 2.22.61 4.3 1.68 6.12l3.72-2.81z"
                                />
                                <path
                                  fill="#EA4335"
                                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.42 6.51l3.98 3.01c.93-2.8 3.53-4.77 6.6-4.77z"
                                />
                              </svg>
                              <span>Sign in with Google</span>
                            </button>

                            <div className="flex items-center gap-2 my-2">
                              <div className="h-[1px] bg-slate-800 flex-1" />
                              <span className="text-[8px] text-slate-500 uppercase font-mono tracking-wider">or email credentials</span>
                              <div className="h-[1px] bg-slate-800 flex-1" />
                            </div>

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
                                Launch Guest Account
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* BOTTOM REWARDED BANNER AD DISPLAY */}
              {remoteConfig.ads_enabled && !isPremium && adsShown.includes("banner_ad") && (
                <div className="bg-indigo-950/90 border-t border-indigo-900 px-4 py-2 flex items-center justify-between shrink-0 z-20">
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] bg-amber-500 text-black font-bold px-1.5 py-0.5 rounded uppercase font-mono shrink-0">AD</span>
                    <p className="text-[10px] text-slate-300 font-medium truncate max-w-[170px]">
                      Watch a rewarded ad to earn premium credits!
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
                      alert("Watch complete! You earned 10 premium credits!");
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
                  onClick={() => setActiveTab("notes")}
                  className={`flex flex-col items-center gap-1 transition ${
                    activeTab === "notes" ? "text-indigo-400 font-bold" : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  <StickyNote className="w-4.5 h-4.5" />
                  <span className="text-[8px] tracking-wide">Notes</span>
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
                  <span className="text-[8px] tracking-wide">Cloud Sync</span>
                </button>
              </div>

            </div>
          )}

        </div>

        {/* Android Material Design 3 Share Sheet */}
        {showShareModal && shareTargetPdf && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex flex-col justify-end">
            {/* Tap outside to close */}
            <div className="flex-1" onClick={() => setShowShareModal(false)} />
            
            <div className="bg-slate-900 border-t border-slate-800 rounded-t-[28px] p-5 space-y-4 animate-in slide-in-from-bottom duration-250 font-sans text-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-600/10 text-indigo-400 rounded-xl">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-100">Share Document</h3>
                    <p className="text-[9px] text-slate-400 truncate max-w-[180px]">"{shareTargetPdf.name}"</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowShareModal(false)}
                  className="p-1 text-slate-400 hover:bg-slate-800 rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Share Preview */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                <p className="text-[9px] font-mono text-slate-400 leading-relaxed select-all max-h-[80px] overflow-y-auto whitespace-pre-wrap">
                  {shareMessage}
                </p>
              </div>

              {/* Action grid (WPS style sharing) */}
              <div className="grid grid-cols-4 gap-2 text-center text-[9px] text-slate-300 select-none">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(shareMessage);
                    alert("Document text and link copied to clipboard!");
                    logAnalytics("share_action_copied", { name: shareTargetPdf.name });
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 bg-slate-850 hover:bg-slate-800 rounded-xl transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-indigo-400">
                    <Copy className="w-4 h-4" />
                  </div>
                  <span className="truncate w-full font-bold">Copy text</span>
                </button>

                <a
                  href={`mailto:?subject=${encodeURIComponent(shareTargetPdf.name)}&body=${encodeURIComponent(shareMessage)}`}
                  onClick={() => logAnalytics("share_action_email", { name: shareTargetPdf.name })}
                  className="flex flex-col items-center gap-1.5 p-2 bg-slate-850 hover:bg-slate-800 rounded-xl transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-rose-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="truncate w-full font-bold">Email</span>
                </a>

                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => logAnalytics("share_action_whatsapp", { name: shareTargetPdf.name })}
                  className="flex flex-col items-center gap-1.5 p-2 bg-slate-850 hover:bg-slate-800 rounded-xl transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-emerald-400">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <span className="truncate w-full font-bold">WhatsApp</span>
                </a>

                <button
                  onClick={() => {
                    exportAsPdf(shareTargetPdf, shareTargetPdf.contentText);
                    setShowShareModal(false);
                  }}
                  className="flex flex-col items-center gap-1.5 p-2 bg-slate-850 hover:bg-slate-800 rounded-xl transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-amber-400">
                    <Download className="w-4 h-4" />
                  </div>
                  <span className="truncate w-full font-bold">Save Doc</span>
                </button>
              </div>

              <div className="text-center pt-1">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="w-full bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-bold py-2 rounded-xl transition cursor-pointer"
                >
                  Close Share Panel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Android Material Design 3 PDF Properties Modal */}
        {showPropertiesModal && selectedPdf && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[28px] w-full max-w-[280px] p-5 space-y-4 animate-in fade-in zoom-in-95 duration-200 font-sans text-slate-100 shadow-2xl">
              {/* Header Icon & Title */}
              <div className="flex flex-col items-center text-center space-y-1">
                <div className="p-2.5 bg-indigo-600/10 text-indigo-400 rounded-full">
                  <Info className="w-5.5 h-5.5" />
                </div>
                <h3 className="text-xs font-bold text-slate-100">Document Properties</h3>
                <p className="text-[8px] text-indigo-300 font-medium px-2 py-0.5 bg-indigo-950/40 rounded-full border border-indigo-900/30">
                  Material Design 3
                </p>
              </div>

              {/* Metadata Details */}
              <div className="space-y-2 pt-1 text-xs">
                {/* File Name */}
                <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-850/60 flex items-start gap-2.5">
                  <div className="mt-0.5 text-slate-400 shrink-0">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider">File Name</div>
                    <div className="text-[9.5px] font-bold text-slate-200 break-all">{selectedPdf.name}</div>
                  </div>
                </div>

                {/* File Size */}
                <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-850/60 flex items-center gap-2.5">
                  <div className="text-slate-400 shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider">File Size</div>
                    <div className="text-[9.5px] font-bold text-slate-200 truncate">
                      {formatBytes(selectedPdf.size)}
                    </div>
                  </div>
                </div>

                {/* Page Count */}
                <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-850/60 flex items-center gap-2.5">
                  <div className="text-slate-400 shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider">Page Count</div>
                    <div className="text-[9.5px] font-bold text-slate-200">{selectedPdf.pageCount} Pages</div>
                  </div>
                </div>

                {/* Creation Date */}
                <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-850/60 flex items-center gap-2.5">
                  <div className="text-slate-400 shrink-0">
                    <History className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider">Creation Date</div>
                    <div className="text-[9.5px] font-bold text-slate-200 truncate">
                      {selectedPdf.dateAdded ? new Date(selectedPdf.dateAdded).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      }) : "N/A"}
                    </div>
                  </div>
                </div>

                {/* Last Modified Date */}
                <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-850/60 flex items-center gap-2.5">
                  <div className="text-slate-400 shrink-0">
                    <Edit2 className="w-3.5 h-3.5 text-rose-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider">Last Modified</div>
                    <div className="text-[9.5px] font-bold text-slate-200 truncate">
                      {selectedPdf.lastModified ? selectedPdf.lastModified : (selectedPdf.dateAdded || "N/A")}
                    </div>
                  </div>
                </div>
              </div>

              {/* MD3 Dismiss Action Button */}
              <div className="pt-1">
                <button
                  onClick={() => setShowPropertiesModal(false)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-[10px] font-bold py-2 rounded-full transition cursor-pointer shadow shadow-indigo-950/20"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Jump Modal */}
        {showJumpModal && selectedPdf && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[28px] w-full max-w-[280px] p-5 space-y-4 animate-in fade-in zoom-in-95 duration-200 font-sans text-slate-100 shadow-2xl">
              {/* Header Icon & Title */}
              <div className="flex flex-col items-center text-center space-y-1">
                <div className="p-2.5 bg-indigo-600/10 text-indigo-400 rounded-full">
                  <SlidersHorizontal className="w-5.5 h-5.5 animate-pulse" />
                </div>
                <h3 className="text-xs font-bold text-slate-100 font-sans">Quick Jump to Page</h3>
                <p className="text-[8px] text-indigo-300 font-medium px-2 py-0.5 bg-indigo-950/40 rounded-full border border-indigo-900/30 font-mono">
                  Total Pages: {selectedPdf.pageCount}
                </p>
              </div>

              {/* Display current typed / selected page */}
              <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-850 flex flex-col items-center justify-center space-y-1">
                <span className="text-[7.5px] font-semibold text-slate-500 uppercase tracking-wider font-mono">Target Page</span>
                <div className="text-2xl font-black text-indigo-400 font-mono">
                  {jumpPageInput || <span className="text-slate-750">_</span>}
                </div>
                <div className="text-[8px]">
                  {parseInt(jumpPageInput) && parseInt(jumpPageInput) <= selectedPdf.pageCount ? (
                    <span className="text-emerald-400 font-bold font-mono">✓ Valid Destination</span>
                  ) : (
                    <span className="text-rose-400 font-bold font-mono">Enter 1 to {selectedPdf.pageCount}</span>
                  )}
                </div>
              </div>

              {/* Slider Input */}
              <div className="space-y-1">
                <div className="flex justify-between text-[8px] text-slate-400 font-mono px-1">
                  <span>Page 1</span>
                  <span>Page {selectedPdf.pageCount}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={selectedPdf.pageCount}
                  value={parseInt(jumpPageInput) || 1}
                  onChange={(e) => {
                    setJumpPageInput(e.target.value);
                  }}
                  className="w-full accent-indigo-500 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Numeric Keypad Grid */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => {
                      let nextStr = jumpPageInput + num;
                      if (nextStr.startsWith("0")) nextStr = nextStr.substring(1);
                      const parsed = parseInt(nextStr, 10);
                      if (!isNaN(parsed) && parsed <= selectedPdf.pageCount) {
                        setJumpPageInput(nextStr);
                      }
                    }}
                    className="py-1.5 bg-slate-950 hover:bg-slate-850 active:bg-slate-800 text-slate-200 font-mono font-bold text-[11px] rounded-xl border border-slate-850 transition duration-100 flex items-center justify-center cursor-pointer"
                  >
                    {num}
                  </button>
                ))}
                
                {/* Clear (C) */}
                <button
                  onClick={() => setJumpPageInput("")}
                  className="py-1.5 bg-slate-950 hover:bg-slate-850 text-rose-400 font-mono font-extrabold text-[10px] rounded-xl border border-slate-850 transition duration-100 flex items-center justify-center cursor-pointer"
                  title="Clear"
                >
                  Clear
                </button>

                {/* 0 */}
                <button
                  onClick={() => {
                    let nextStr = jumpPageInput + "0";
                    if (nextStr === "0") return; // Avoid single leading zero
                    const parsed = parseInt(nextStr, 10);
                    if (!isNaN(parsed) && parsed <= selectedPdf.pageCount) {
                      setJumpPageInput(nextStr);
                    }
                  }}
                  className="py-1.5 bg-slate-950 hover:bg-slate-850 active:bg-slate-800 text-slate-200 font-mono font-bold text-[11px] rounded-xl border border-slate-850 transition duration-100 flex items-center justify-center cursor-pointer"
                >
                  0
                </button>

                {/* Backspace / Delete */}
                <button
                  onClick={() => setJumpPageInput((prev) => prev.slice(0, -1))}
                  className="py-1.5 bg-slate-950 hover:bg-slate-850 text-amber-500 font-mono font-bold text-[11px] rounded-xl border border-slate-850 transition duration-100 flex items-center justify-center cursor-pointer"
                  title="Backspace"
                >
                  ⌫
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    setShowJumpModal(false);
                    logAnalytics("pdf_jump_modal_cancelled", { file: selectedPdf.name });
                  }}
                  className="flex-1 bg-slate-850 hover:bg-slate-800 active:scale-95 text-slate-300 text-[10px] font-bold py-2 rounded-full transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const pageNum = parseInt(jumpPageInput, 10);
                    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= selectedPdf.pageCount) {
                      setReaderPage(pageNum);
                      setShowJumpModal(false);
                      logAnalytics("pdf_jump_modal_confirmed", { file: selectedPdf.name, page: pageNum });
                    } else {
                      alert(`Please enter a valid page number between 1 and ${selectedPdf.pageCount}.`);
                    }
                  }}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-[10px] font-black py-2 rounded-full transition cursor-pointer shadow shadow-indigo-950/20"
                >
                  Jump Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Premium Screen Modal (Explaining benefits & offering Play Billing packages) */}
        {showPremiumModal && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[28px] w-full max-w-[310px] p-5 space-y-4 animate-in fade-in zoom-in-95 duration-200 font-sans shadow-2xl overflow-y-auto max-h-[92%] scrollbar-none">
              
              {/* Header Icon & Title */}
              <div className="flex flex-col items-center text-center space-y-1">
                <div className="p-2 bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-900 rounded-full shadow-lg shadow-amber-500/20">
                  <svg className="w-5.5 h-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z" fill="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3 className="text-sm font-black bg-gradient-to-r from-amber-400 via-indigo-200 to-purple-400 bg-clip-text text-transparent tracking-tight">
                  {selectedPremiumFeature ? `${selectedPremiumFeature} is Premium` : "Unlock Workspace Premium"}
                </h3>
                <p className="text-[8.5px] text-slate-400 leading-normal max-w-[220px]">
                  Take control of your PDF workflow with ultimate cloud access and high-speed AI tools.
                </p>
              </div>

              {/* Benefits Checklist Grid */}
              <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-850/60 space-y-2 text-[9px] font-medium text-slate-300">
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">👑</span>
                  <div>
                    <span className="font-bold text-slate-100">Unlimited AI Assistant: </span>
                    Summarize, translate, and chat with PDFs with no daily limits.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">⚡</span>
                  <div>
                    <span className="font-bold text-slate-100">OCR Text Extraction: </span>
                    Turn paper scans and images into copyable digital text in seconds.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">📂</span>
                  <div>
                    <span className="font-bold text-slate-100">Advanced PDF Tools: </span>
                    Split, Merge, Compress, and Watermark document files easily.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">☁️</span>
                  <div>
                    <span className="font-bold text-slate-100">Cloud Sync & Backups: </span>
                    Sync notes, highlights, and documents to Firestore automatically.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">🚫</span>
                  <div>
                    <span className="font-bold text-slate-100">100% Ad-Free: </span>
                    Banish banner, interstitial, and rewarded ad units forever.
                  </div>
                </div>
              </div>

              {/* Product Option Selector (Dynamic prices direct from simulated Play) */}
              <div className="space-y-1.5">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block pl-1">Select Subscription Package</span>
                
                {/* Monthly Sub */}
                <div 
                  onClick={() => setSelectedProductId("monthly_premium")}
                  className={`p-2.5 rounded-xl border transition duration-150 cursor-pointer flex items-center justify-between ${
                    selectedProductId === "monthly_premium" 
                      ? "bg-indigo-950/30 border-indigo-500 shadow-md shadow-indigo-500/5 text-slate-100" 
                      : "bg-slate-950/40 border-slate-850 hover:border-slate-800 text-slate-400"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      selectedProductId === "monthly_premium" ? "border-indigo-500" : "border-slate-700"
                    }`}>
                      {selectedProductId === "monthly_premium" && <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />}
                    </div>
                    <div className="text-left">
                      <div className="text-[10px] font-bold">Monthly Premium</div>
                      <div className="text-[7.5px] text-slate-500">Auto-renews, cancel anytime</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10.5px] font-mono font-bold">$1.99 <span className="text-[8px] text-slate-500">/ mo</span></div>
                    <div className="text-[7.5px] text-indigo-400 font-mono font-medium">~KSh 260</div>
                  </div>
                </div>

                {/* Yearly Sub */}
                <div 
                  onClick={() => setSelectedProductId("yearly_premium")}
                  className={`p-2.5 rounded-xl border transition duration-150 cursor-pointer flex items-center justify-between relative overflow-hidden ${
                    selectedProductId === "yearly_premium" 
                      ? "bg-indigo-950/30 border-indigo-500 shadow-md shadow-indigo-500/5 text-slate-100" 
                      : "bg-slate-950/40 border-slate-850 hover:border-slate-800 text-slate-400"
                  }`}
                >
                  <div className="absolute top-0 right-0 bg-emerald-600 text-white font-black text-[6.5px] px-2 py-0.5 rounded-bl uppercase tracking-wider font-sans">
                    Save 37%
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      selectedProductId === "yearly_premium" ? "border-indigo-500" : "border-slate-700"
                    }`}>
                      {selectedProductId === "yearly_premium" && <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />}
                    </div>
                    <div className="text-left">
                      <div className="text-[10px] font-bold">Yearly Saver</div>
                      <div className="text-[7.5px] text-slate-500">Best value subscription</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10.5px] font-mono font-bold">$14.99 <span className="text-[8px] text-slate-500">/ yr</span></div>
                    <div className="text-[7.5px] text-indigo-400 font-mono font-medium">~KSh 1,950</div>
                  </div>
                </div>

                {/* Lifetime One-time Purchase */}
                <div 
                  onClick={() => setSelectedProductId("lifetime_premium")}
                  className={`p-2.5 rounded-xl border transition duration-150 cursor-pointer flex items-center justify-between ${
                    selectedProductId === "lifetime_premium" 
                      ? "bg-indigo-950/30 border-indigo-500 shadow-md shadow-indigo-500/5 text-slate-100" 
                      : "bg-slate-950/40 border-slate-850 hover:border-slate-800 text-slate-400"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      selectedProductId === "lifetime_premium" ? "border-indigo-500" : "border-slate-700"
                    }`}>
                      {selectedProductId === "lifetime_premium" && <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />}
                    </div>
                    <div className="text-left">
                      <div className="text-[10px] font-bold">Lifetime Premium</div>
                      <div className="text-[7.5px] text-slate-500">One-time payment, forever ours</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10.5px] font-mono font-bold">$29.99</div>
                    <div className="text-[7.5px] text-indigo-400 font-mono font-medium">~KSh 3,900</div>
                  </div>
                </div>
              </div>

              {/* Restore and Actions */}
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => setShowGooglePlayOverlay(true)}
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-extrabold text-[10px] rounded-full hover:scale-[1.01] active:scale-[0.99] transition cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  Continue with Google Play
                </button>
                <button
                  onClick={() => {
                    setShowPremiumModal(false);
                    setSelectedPremiumFeature("");
                  }}
                  className="w-full py-2 bg-slate-800/80 text-slate-400 font-bold text-[9.5px] rounded-full hover:bg-slate-800 active:scale-[0.99] transition text-center cursor-pointer"
                >
                  Not Now
                </button>
                
                <button 
                  onClick={restorePlayPurchases}
                  className="text-[8.5px] text-indigo-400 hover:text-indigo-300 font-semibold transition text-center block mx-auto pt-1 cursor-pointer"
                >
                  Already subscribed? Restore Purchases
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Google Play Billing System Bottom Sheet (Slide-Up Interface) */}
        {showGooglePlayOverlay && (
          <div className="absolute inset-0 bg-black/50 z-50 flex items-end justify-center font-sans">
            <div className="bg-white dark:bg-slate-900 rounded-t-[28px] border-t border-slate-200 dark:border-slate-800 w-full p-5 space-y-4 animate-in slide-in-from-bottom duration-250 font-sans shadow-2xl relative select-none">
              
              {/* Google Play Brand Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/50 pb-2.5">
                <div className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#00c6ff" d="M3 3.5v17c0 .4.3.7.7.7h.1l9.5-9.5L3.8 2.8H3.7c-.4.1-.7.4-.7.7z" />
                    <path fill="#00e676" d="M17.1 12.5l-3.8-3.8-9.5 9.5 8.1 4.7c.4.2 1 .2 1.4-.2l3.8-3.8c.4-.4.4-1 0-1.4z" />
                    <path fill="#ffeb3b" d="M17.1 11.5c.4-.4.4-1 0-1.4L13.3 6.3 3.8 15.8l3.8 3.8 9.5-9.5c.4.4.4 1 0 1.4z" />
                    <path fill="#ff1744" d="M13.3 6.3L9.5 2.5C9.1 2.1 8.5 2.1 8.1 2.3L3 5.3v10.5l10.3-10.3c.4-.4.4-1 0-1.4z" />
                  </svg>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-tight">Google Play</span>
                </div>
                <button 
                  onClick={() => setShowGooglePlayOverlay(false)}
                  className="p-1 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Product Info Description */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-[11.5px] font-black text-slate-900 dark:text-slate-100">
                    {selectedProductId === "monthly_premium" 
                      ? "Monthly Premium Access (PDF Reader)" 
                      : selectedProductId === "yearly_premium" 
                        ? "Yearly Saver Access (PDF Reader)" 
                        : "Lifetime Premium Entitlement (PDF Reader)"}
                  </h4>
                  <p className="text-[8.5px] text-slate-500 dark:text-slate-400 leading-normal">
                    Delivered instantly. Ad-free workspace, offline OCR, PDF editing features, and secure cloud synchronization backups.
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono block">
                    {selectedProductId === "monthly_premium" ? "$1.99" : selectedProductId === "yearly_premium" ? "$14.99" : "$29.99"}
                  </span>
                  <span className="text-[7.5px] text-indigo-600 dark:text-indigo-400 font-mono block font-semibold">
                    {selectedProductId === "monthly_premium" ? "~KSh 260" : selectedProductId === "yearly_premium" ? "~KSh 1,950" : "~KSh 3,900"}
                  </span>
                  <span className="text-[7.5px] text-slate-500 block">
                    {selectedProductId === "lifetime_premium" ? "one-time" : selectedProductId === "monthly_premium" ? "/ month" : "/ year"}
                  </span>
                </div>
              </div>

              {/* User Payment Account Detail (Secure Google play profile container) */}
              <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-150 dark:border-slate-850 flex items-center justify-between text-[8.5px]">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-gradient-to-tr from-[#01875f] to-emerald-400 text-white font-black rounded-full flex items-center justify-center text-[9px]">
                    {auth.currentUser?.email ? auth.currentUser.email[0].toUpperCase() : "G"}
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Google Account</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold truncate max-w-[150px] block">
                      {auth.currentUser?.email || "play-guest-billing@gmail.com"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 font-bold text-[#01875f]">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Google Protected</span>
                </div>
              </div>

              {/* Terms of Service & Renewals */}
              <p className="text-[7.5px] text-slate-400 dark:text-slate-500 leading-relaxed font-sans">
                {selectedProductId === "lifetime_premium" ? (
                  "Non-consumable one-time charge. Product unlocks instantly and has infinite lifetime validity. Non-refundable."
                ) : (
                  `Subscription automatically renews at standard pricing (${selectedProductId === "monthly_premium" ? "$1.99/mo" : "$14.99/yr"}) unless cancelled. Manage subscriptions in Play Store settings at least 24 hours prior to billing dates.`
                )}
              </p>

              {/* Green Play Payment action CTA */}
              <button
                onClick={executePlayPurchase}
                disabled={isBillingProcessing}
                className="w-full py-3 bg-[#01875f] hover:bg-[#00704e] active:scale-[0.98] transition-all text-white font-black text-[11px] rounded-full flex items-center justify-center gap-1.5 cursor-pointer shadow shadow-[#01875f]/15"
              >
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                <span>1-tap buy</span>
              </button>

              {/* Processing Spinner Overlay */}
              {isBillingProcessing && (
                <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 z-50 flex flex-col items-center justify-center space-y-3.5 rounded-t-[28px] animate-in fade-in duration-200">
                  <RefreshCw className="w-7 h-7 text-[#01875f] animate-spin" />
                  <div className="text-center space-y-0.5">
                    <h5 className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest animate-pulse font-mono">
                      Processing Play Transaction
                    </h5>
                    <p className="text-[8px] text-slate-400 font-mono">
                      Establishing cryptographically verified SSL handshake...
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* Subtle Custom Toast Notification Overlay */}
        {toast.visible && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none max-w-sm w-full px-4 animate-fade-in">
            <div className="bg-slate-900/95 backdrop-blur border border-slate-800/80 p-3.5 rounded-2xl shadow-2xl flex items-start gap-3 pointer-events-auto">
              <div className="p-1.5 bg-emerald-500/10 rounded-xl text-emerald-400 shrink-0">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-[10.5px] font-bold text-slate-100">{toast.title}</h4>
                <p className="text-[9.5px] text-slate-400 mt-0.5 leading-normal">{toast.message}</p>
              </div>
              <button 
                onClick={() => setToast((prev) => ({ ...prev, visible: false }))}
                className="p-1 text-slate-500 hover:text-slate-300 transition shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      </div>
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
