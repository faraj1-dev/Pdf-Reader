export interface PDFFile {
  id: string;
  name: string;
  size: number; // in bytes
  pageCount: number;
  isFavorite: boolean;
  dateAdded: string;
  lastModified?: string; // Optional last modified date
  contentText: string; // Extracted text for AI processing
  localUrl?: string; // For rendering
  base64Data?: string; // For server-side modifications
}

export interface AnalyticsEvent {
  timestamp: string;
  name: string;
  parameters: Record<string, any>;
}

export interface CrashLog {
  timestamp: string;
  error: string;
  stackTrace: string;
  severity: "low" | "medium" | "fatal";
}

export interface RemoteConfig {
  ads_enabled: boolean;
  premium_subscription_annual_price: string;
  enable_gemini_summarizer: boolean;
}

export type ViewMode = "interactive" | "flutter-code";

export type AndroidTab = "home" | "library" | "recent" | "favorites" | "premium" | "firebase" | "settings" | "notes";

export interface FlutterFile {
  path: string;
  name: string;
  description: string;
  content: string;
}
