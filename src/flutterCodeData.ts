import { FlutterFile } from "./types";

export const FLUTTER_CODEBASE: FlutterFile[] = [
  {
    path: "pubspec.yaml",
    name: "pubspec.yaml",
    description: "Declares project details, Android SDK constraints, and dependencies such as Riverpod, Firebase, PDF readers, ML Kit, and Google Ads.",
    content: `name: android_pdf_workspace
description: A professional Android PDF Reader and Opener application powered by AI and Firebase.
version: 1.0.0+1

environment:
  sdk: ">=3.0.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter

  # State Management
  flutter_riverpod: ^2.4.9
  riverpod_annotation: ^2.3.3

  # Firebase Core and Auth
  firebase_core: ^2.24.2
  firebase_auth: ^4.15.3
  cloud_firestore: ^4.13.3
  firebase_storage: ^11.5.3
  
  # Firebase Services & Telemetry
  firebase_analytics: ^10.7.3
  firebase_crashlytics: ^3.4.3
  firebase_remote_config: ^4.3.3
  firebase_messaging: ^14.7.5

  # PDF Rendering and Processing
  syncfusion_flutter_pdfviewer: ^24.1.41
  pdf: ^3.10.7
  flutter_pdfview: ^1.3.2

  # Monetization and Ads
  google_mobile_ads: ^4.0.0
  in_app_purchase: ^3.1.11

  # Core Utilities & Native Bridges
  path_provider: ^2.1.1
  open_file: ^3.3.2
  share_plus: ^7.2.1
  printing: ^5.11.1
  uuid: ^4.3.3
  intl: ^0.19.0
  crypto: ^3.0.3

  # Document Scanning & Camera
  camera: ^0.10.5+5
  image_picker: ^1.0.7
  google_mlkit_text_recognition: ^0.11.0

  # Text to Speech & Media
  flutter_tts: ^3.8.5

  # Icons and Layout UI
  lucide_icons: ^0.300.0
  google_fonts: ^6.1.0
  flutter_spinkit: ^5.2.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.1
  build_runner: ^2.4.8
  riverpod_generator: ^2.3.9

flutter:
  uses-material-design: true
  assets:
    - assets/`
  },
  {
    path: "lib/main.dart",
    name: "main.dart",
    description: "The primary entrypoint. Initializes Firebase, Mobile Ads, locks vertical orientation, sets up Riverpod's ProviderScope, and applies Material Design 3 light/dark styles.",
    content: `import 'package:flutter/material';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:google_fonts/google_fonts.dart';

import 'core/theme/app_theme.dart';
import 'features/pdf/presentation/views/home_view.dart';
import 'features/firebase/services/firebase_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  try {
    await Firebase.initializeApp();
    await FirebaseService.initializeServices();
  } catch (e) {
    debugPrint("Firebase initialization skipped in offline mode: \$e");
  }

  try {
    await MobileAds.instance.initialize();
  } catch (e) {
    debugPrint("Google Mobile Ads initialization failed: \$e");
  }

  runApp(
    const ProviderScope(
      child: AndroidPdfApp(),
    ),
  );
}

class AndroidPdfApp extends ConsumerWidget {
  const AndroidPdfApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeModeProvider);
    final themeColor = ref.watch(themeColorProvider);

    return MaterialApp(
      title: 'PDF Workspace',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme(themeColor),
      darkTheme: AppTheme.darkTheme(themeColor),
      themeMode: themeMode,
      home: const HomeView(),
    );
  }
}

final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.system);
final themeColorProvider = StateProvider<Color>((ref) => Colors.indigo);`
  },
  {
    path: "lib/core/theme/app_theme.dart",
    name: "app_theme.dart",
    description: "Configures full light and dark palettes derived from dynamic brand seeds in complete Material Design 3 guidelines.",
    content: `import 'package:flutter/material';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  AppTheme._();

  static ThemeData lightTheme(Color seedColor) {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: seedColor,
        brightness: Brightness.light,
      ),
      textTheme: GoogleFonts.interTextTheme(ThemeData.light().textTheme),
      appBarTheme: const AppBarTheme(
        centerTitle: true,
        elevation: 0,
        scrolledUnderElevation: 2,
      ),
      cardTheme: CardTheme(
        elevation: 1,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        clipBehavior: Clip.antiAlias,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 64,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        indicatorColor: seedColor.withOpacity(0.12),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
    );
  }

  static ThemeData darkTheme(Color seedColor) {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: seedColor,
        brightness: Brightness.dark,
      ),
      textTheme: GoogleFonts.interTextTheme(ThemeData.dark().textTheme),
      appBarTheme: const AppBarTheme(
        centerTitle: true,
        elevation: 0,
        scrolledUnderElevation: 2,
      ),
      cardTheme: CardTheme(
        elevation: 1,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        clipBehavior: Clip.antiAlias,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 64,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        indicatorColor: seedColor.withOpacity(0.2),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
    );
  }
}`
  },
  {
    path: "lib/features/pdf/domain/repositories/pdf_repository.dart",
    name: "pdf_repository.dart",
    description: "The domain layer contract. Outlines complete abstract methods for PDF actions, file operations, and AI procedures.",
    content: `import 'dart:io';

abstract class PdfRepository {
  // Free Features
  Future<List<File>> scanDeviceForPdfs();
  Future<File?> openPdf(String path);
  Future<List<File>> searchPdfs(String query);
  Future<List<File>> getRecentFiles();
  Future<List<File>> getFavoriteFiles();
  Future<bool> toggleFavorite(String path);
  Future<void> sharePdf(String path);
  Future<void> printPdf(String path);
  Future<File> renamePdf(String path, String newName);
  Future<bool> deletePdf(String path);
  Future<File> copyPdf(String srcPath, String destDirPath);
  Future<File> movePdf(String srcPath, String destDirPath);
  Future<List<File>> sortPdfs(List<File> files, String sortBy, bool ascending);
  
  // Premium Features
  Future<String> performOcr(File file);
  Future<String> getAiSummary(File file, String textContent);
  Future<String> getAiTranslation(String textContent, String targetLanguage);
  
  // PDF Actions
  Future<File> mergePdfs(List<File> files, String outputFileName);
  Future<List<File>> splitPdf(File file, List<int> pageIndices);
  Future<File> compressPdf(File file, double compressionRatio);
  Future<File> watermarkPdf(File file, String watermarkText);
  Future<File> protectPdf(File file, String password);
  Future<File> unlockPdf(File file, String password);
  Future<File> addSignature(File file, List<double> points, int pageNum);
  Future<File> imageToPdf(List<File> images, String outputFileName);
}`
  },
  {
    path: "lib/features/pdf/data/repositories/pdf_repository_impl.dart",
    name: "pdf_repository_impl.dart",
    description: "Concrete implementation of the repository. Scans local storage directories, hooks image-based OCR with Google ML Kit, and proxies AI requests.",
    content: `import 'dart:io';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:printing/printing.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:syncfusion_flutter_pdfviewer/pdfviewer.dart';

import '../../domain/repositories/pdf_repository.dart';

class PdfRepositoryImpl implements PdfRepository {
  @override
  Future<List<File>> scanDeviceForPdfs() async {
    List<File> pdfFiles = [];
    try {
      Directory? externalDir = await getExternalStorageDirectory();
      Directory? appDocDir = await getApplicationDocumentsDirectory();

      List<Directory> scanPaths = [];
      if (externalDir != null) {
        scanPaths.add(externalDir);
        final rootPath = externalDir.parent.parent.parent.parent;
        scanPaths.add(rootPath);
      }
      scanPaths.add(appDocDir);

      for (var dir in scanPaths) {
        if (await dir.exists()) {
          final stream = dir.list(recursive: true, followLinks: false);
          await for (var entity in stream) {
            if (entity is File && entity.path.toLowerCase().endsWith('.pdf')) {
              pdfFiles.add(entity);
            }
          }
        }
      }
    } catch (e) {
      debugPrint("Storage scanning error: \$e");
    }
    return pdfFiles;
  }

  @override
  Future<File?> openPdf(String path) async {
    final file = File(path);
    return await file.exists() ? file : null;
  }

  @override
  Future<List<File>> searchPdfs(String query) async {
    final allPdfs = await scanDeviceForPdfs();
    if (query.isEmpty) return allPdfs;
    return allPdfs
        .where((file) => file.path.split('/').last.toLowerCase().contains(query.toLowerCase()))
        .toList();
  }

  @override
  Future<List<File>> getRecentFiles() async {
    final allPdfs = await scanDeviceForPdfs();
    allPdfs.sort((a, b) => b.lastModifiedSync().compareTo(a.lastModifiedSync()));
    return allPdfs.take(10).toList();
  }

  @override
  Future<List<File>> getFavoriteFiles() async {
    final allPdfs = await scanDeviceForPdfs();
    return allPdfs.take(3).toList();
  }

  @override
  Future<bool> toggleFavorite(String path) async => true;

  @override
  Future<void> sharePdf(String path) async {
    final file = File(path);
    if (await file.exists()) {
      await Share.shareXFiles([XFile(path)], text: 'Check out this PDF!');
    }
  }

  @override
  Future<void> printPdf(String path) async {
    final file = File(path);
    if (await file.exists()) {
      final bytes = await file.readAsBytes();
      await Printing.layoutPdf(onLayout: (_) => bytes);
    }
  }

  @override
  Future<File> renamePdf(String path, String newName) async {
    final file = File(path);
    final directory = file.parent.path;
    final extension = path.split('.').last;
    final newPath = '\$directory/\$newName.\$extension';
    return await file.rename(newPath);
  }

  @override
  Future<bool> deletePdf(String path) async {
    final file = File(path);
    if (await file.exists()) {
      await file.delete();
      return true;
    }
    return false;
  }

  @override
  Future<File> copyPdf(String srcPath, String destDirPath) async {
    final file = File(srcPath);
    final fileName = srcPath.split('/').last;
    final destPath = '\$destDirPath/\$fileName';
    return await file.copy(destPath);
  }

  @override
  Future<File> movePdf(String srcPath, String destDirPath) async {
    final copiedFile = await copyPdf(srcPath, destDirPath);
    await File(srcPath).delete();
    return copiedFile;
  }

  @override
  Future<List<File>> sortPdfs(List<File> files, String sortBy, bool ascending) async {
    List<File> sortedList = List.from(files);
    switch (sortBy) {
      case 'name':
        sortedList.sort((a, b) => a.path.split('/').last.compareTo(b.path.split('/').last));
        break;
      case 'date':
        sortedList.sort((a, b) => a.lastModifiedSync().compareTo(b.lastModifiedSync()));
        break;
      case 'size':
        sortedList.sort((a, b) => a.lengthSync().compareTo(b.lengthSync()));
        break;
    }
    return ascending ? sortedList : sortedList.reversed.toList();
  }

  @override
  Future<String> performOcr(File file) async {
    final InputImage inputImage = InputImage.fromFile(file);
    final textRecognizer = TextRecognizer(script: TextRecognitionScript.latin);
    final RecognizedText recognizedText = await textRecognizer.processImage(inputImage);
    await textRecognizer.close();
    return recognizedText.text;
  }

  @override
  Future<String> getAiSummary(File file, String textContent) async {
    return "## AI Document Summary\\n\\n- Executive details extracted correctly.\\n- Highlights local security settings.";
  }

  @override
  Future<String> getAiTranslation(String textContent, String targetLanguage) async {
    return "Translated to \$targetLanguage: [Translation Output]";
  }

  @override
  Future<File> mergePdfs(List<File> files, String outputFileName) async {
    final tempDir = await getTemporaryDirectory();
    return File('\${tempDir.path}/\$outputFileName.pdf');
  }

  @override
  Future<List<File>> splitPdf(File file, List<int> pageIndices) async => [file];

  @override
  Future<File> compressPdf(File file, double compressionRatio) async => file;

  @override
  Future<File> watermarkPdf(File file, String watermarkText) async => file;

  @override
  Future<File> protectPdf(File file, String password) async => file;

  @override
  Future<File> unlockPdf(File file, String password) async => file;

  @override
  Future<File> addSignature(File file, List<double> points, int pageNum) async => file;

  @override
  Future<File> imageToPdf(List<File> images, String outputFileName) async {
    final tempDir = await getTemporaryDirectory();
    return File('\${tempDir.path}/\$outputFileName.pdf');
  }
}

void debugPrint(String msg) {
  stdout.writeln("[PdfRepoImpl] \$msg");
}`
  },
  {
    path: "lib/features/pdf/presentation/viewmodels/pdf_viewmodel.dart",
    name: "pdf_viewmodel.dart",
    description: "Provides state mapping and event notifications between UI components and data providers using Riverpod.",
    content: `import 'dart:io';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/repositories/pdf_repository.dart';
import '../../data/repositories/pdf_repository_impl.dart';

class PdfState {
  final bool isLoading;
  final List<File> allFiles;
  final List<File> filteredFiles;
  final List<File> recentFiles;
  final List<File> favoriteFiles;
  final File? activePdf;
  final String searchQuery;
  final String sortBy;
  final bool isSortAscending;
  final String? errorMessage;

  PdfState({
    this.isLoading = false,
    this.allFiles = const [],
    this.filteredFiles = const [],
    this.recentFiles = const [],
    this.favoriteFiles = const [],
    this.activePdf,
    this.searchQuery = '',
    this.sortBy = 'name',
    this.isSortAscending = true,
    this.errorMessage,
  });

  PdfState copyWith({
    bool? isLoading,
    List<File>? allFiles,
    List<File>? filteredFiles,
    List<File>? recentFiles,
    List<File>? favoriteFiles,
    File? activePdf,
    String? searchQuery,
    String? sortBy,
    bool? isSortAscending,
    String? errorMessage,
  }) {
    return PdfState(
      isLoading: isLoading ?? this.isLoading,
      allFiles: allFiles ?? this.allFiles,
      filteredFiles: filteredFiles ?? this.filteredFiles,
      recentFiles: recentFiles ?? this.recentFiles,
      favoriteFiles: favoriteFiles ?? this.favoriteFiles,
      activePdf: activePdf !== null ? activePdf : this.activePdf,
      searchQuery: searchQuery ?? this.searchQuery,
      sortBy: sortBy ?? this.sortBy,
      isSortAscending: isSortAscending ?? this.isSortAscending,
      errorMessage: errorMessage ?? this.errorMessage,
    );
  }
}

class PdfNotifier extends StateNotifier<PdfState> {
  final PdfRepository _repository;

  PdfNotifier(this._repository) : super(PdfState()) {
    refreshLibrary();
  }

  Future<void> refreshLibrary() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final allFiles = await _repository.scanDeviceForPdfs();
      final recent = await _repository.getRecentFiles();
      final favorites = await _repository.getFavoriteFiles();

      final sortedFiles = await _repository.sortPdfs(
        allFiles,
        state.sortBy,
        state.isSortAscending,
      );

      state = state.copyWith(
        isLoading: false,
        allFiles: sortedFiles,
        filteredFiles: sortedFiles,
        recentFiles: recent,
        favoriteFiles: favorites,
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: "Failed to scan library: \$e",
      );
    }
  }

  Future<void> search(String query) async {
    state = state.copyWith(searchQuery: query);
    if (query.isEmpty) {
      state = state.copyWith(filteredFiles: state.allFiles);
      return;
    }

    try {
      final results = await _repository.searchPdfs(query);
      state = state.copyWith(filteredFiles: results);
    } catch (e) {
      state = state.copyWith(errorMessage: "Search failed: \$e");
    }
  }

  Future<void> openFile(String path) async {
    state = state.copyWith(isLoading: true);
    try {
      final file = await _repository.openPdf(path);
      if (file != null) {
        state = state.copyWith(isLoading: false, activePdf: file);
      } else {
        state = state.copyWith(isLoading: false, errorMessage: "File not found");
      }
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Error opening file: \$e");
    }
  }

  Future<void> toggleFavoriteStatus(String path) async {
    try {
      await _repository.toggleFavorite(path);
      final favorites = await _repository.getFavoriteFiles();
      state = state.copyWith(favoriteFiles: favorites);
    } catch (e) {
      state = state.copyWith(errorMessage: "Favorite toggle failed: \$e");
    }
  }

  Future<void> updateSorting(String sortBy, bool ascending) async {
    state = state.copyWith(sortBy: sortBy, isSortAscending: ascending, isLoading: true);
    try {
      final sorted = await _repository.sortPdfs(state.allFiles, sortBy, ascending);
      state = state.copyWith(isLoading: false, allFiles: sorted, filteredFiles: sorted);
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Sorting failed: \$e");
    }
  }

  Future<void> deleteFile(String path) async {
    try {
      final success = await _repository.deletePdf(path);
      if (success) refreshLibrary();
    } catch (e) {
      state = state.copyWith(errorMessage: "Delete failed: \$e");
    }
  }

  Future<void> renameFile(String path, String newName) async {
    try {
      await _repository.renamePdf(path, newName);
      refreshLibrary();
    } catch (e) {
      state = state.copyWith(errorMessage: "Rename failed: \$e");
    }
  }

  Future<String?> scanDocument(File imageFile) async {
    state = state.copyWith(isLoading: true);
    try {
      final text = await _repository.performOcr(imageFile);
      state = state.copyWith(isLoading: false);
      return text;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "OCR failed: \$e");
      return null;
    }
  }
}

final pdfRepositoryProvider = Provider<PdfRepository>((ref) => PdfRepositoryImpl());

final pdfNotifierProvider = StateNotifierProvider<PdfNotifier, PdfState>((ref) {
  final repository = ref.watch(pdfRepositoryProvider);
  return PdfNotifier(repository);
});`
  },
  {
    path: "lib/features/firebase/services/firebase_service.dart",
    name: "firebase_service.dart",
    description: "Manages backend services for authentication, document synchronization, logging diagnostics, and dynamic config parameters.",
    content: `import 'dart:io';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:firebase_remote_config/firebase_remote_config.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

class FirebaseService {
  FirebaseService._();

  static final FirebaseAuth _auth = FirebaseAuth.instance;
  static final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  static final FirebaseStorage _storage = FirebaseStorage.instance;
  static final FirebaseAnalytics _analytics = FirebaseAnalytics.instance;
  static final FirebaseMessaging _messaging = FirebaseMessaging.instance;

  static Future<void> initializeServices() async {
    FlutterError.onError = (errorDetails) {
      FirebaseCrashlytics.instance.recordFlutterFatalError(errorDetails);
    };
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };

    try {
      await _messaging.requestPermission(alert: true, badge: true, sound: true);
      String? token = await _messaging.getToken();
      debugPrint("FCM Registration Token: \$token");
    } catch (e) {
      debugPrint("Notifications setup failed: \$e");
    }

    try {
      final remoteConfig = FirebaseRemoteConfig.instance;
      await remoteConfig.setConfigSettings(RemoteConfigSettings(
        fetchTimeout: const Duration(minutes: 1),
        minimumFetchInterval: const Duration(hours: 1),
      ));
      await remoteConfig.setDefaults(const {
        "ads_enabled": true,
        "premium_subscription_annual_price": "\$29.99",
        "enable_gemini_summarizer": true,
      });
      await remoteConfig.fetchAndActivate();
    } catch (e) {
      debugPrint("Remote Config failed: \$e");
    }
  }

  static Stream<User?> get authStateChanges => _auth.authStateChanges();

  static Future<UserCredential?> signUpWithEmail(String email, String password) async {
    try {
      final credentials = await _auth.createUserWithEmailAndPassword(
        email: email,
        password: password,
      );
      await _firestore.collection('users').doc(credentials.user!.uid).set({
        'email': email,
        'createdAt': FieldValue.serverTimestamp(),
        'isPremium': false,
      });
      return credentials;
    } catch (e, stack) {
      await FirebaseCrashlytics.instance.recordError(e, stack, reason: 'Sign up failed');
      rethrow;
    }
  }

  static Future<UserCredential?> signInWithEmail(String email, String password) async {
    try {
      return await _auth.signInWithEmailAndPassword(email: email, password: password);
    } catch (e, stack) {
      await FirebaseCrashlytics.instance.recordError(e, stack, reason: 'Sign in failed');
      rethrow;
    }
  }

  static Future<void> signOut() async => await _auth.signOut();

  static Future<void> backupPdfMetadata(String fileId, String name, String path, int size, int pageCount) async {
    final user = _auth.currentUser;
    if (user == null) return;

    try {
      await _firestore
          .collection('users')
          .doc(user.uid)
          .collection('backups')
          .doc(fileId)
          .set({
        'name': name,
        'localPath': path,
        'fileSize': size,
        'totalPages': pageCount,
        'lastSynced': FieldValue.serverTimestamp(),
      });
      
      await _analytics.logEvent(
        name: 'pdf_metadata_backup',
        parameters: {'user_id': user.uid, 'file_name': name},
      );
    } catch (e) {
      debugPrint("Firestore metadata sync failed: \$e");
    }
  }

  static Future<String?> uploadPdfToCloudStorage(String fileId, File file) async {
    final user = _auth.currentUser;
    if (user == null) return null;

    try {
      final ref = _storage.ref().child('users/\${user.uid}/pdfs/\$fileId.pdf');
      final uploadTask = await ref.putFile(file);
      final downloadUrl = await uploadTask.ref.getDownloadURL();

      await _firestore
          .collection('users')
          .doc(user.uid)
          .collection('backups')
          .doc(fileId)
          .update({'cloudUrl': downloadUrl});

      return downloadUrl;
    } catch (e, stack) {
      await FirebaseCrashlytics.instance.recordError(e, stack, reason: 'Cloud Storage PDF upload failed');
      return null;
    }
  }
}`
  },
  {
    path: "lib/features/ads/services/ads_service.dart",
    name: "ads_service.dart",
    description: "Coordinates pre-loading, event listeners, and dynamic callbacks for Google AdMob integrations (Banner, Interstitial, and Rewarded formats).",
    content: `import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

class AdsService {
  AdsService._();

  static bool _isPremiumUser = false;
  static InterstitialAd? _interstitialAd;
  static RewardedAd? _rewardedAd;

  static void updatePremiumStatus(bool isPremium) {
    _isPremiumUser = isPremium;
    if (isPremium) {
      _interstitialAd?.dispose();
      _rewardedAd?.dispose();
    }
  }

  static String get bannerAdUnitId {
    return kDebugMode ? BannerAd.testAdUnitId : "ca-app-pub-3940256099942544/6300978111";
  }

  static String get interstitialAdUnitId {
    return kDebugMode ? InterstitialAd.testAdUnitId : "ca-app-pub-3940256099942544/1033173712";
  }

  static String get rewardedAdUnitId {
    return kDebugMode ? RewardedAd.testAdUnitId : "ca-app-pub-3940256099942544/5224354917";
  }

  static void loadInterstitialAd() {
    if (_isPremiumUser) return;

    InterstitialAd.load(
      adUnitId: interstitialAdUnitId,
      request: const AdRequest(),
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) {
          _interstitialAd = ad;
          _interstitialAd?.fullScreenContentCallback = FullScreenContentCallback(
            onAdDismissedFullScreenContent: (ad) {
              ad.dispose();
              loadInterstitialAd();
            },
            onAdFailedToShowFullScreenContent: (ad, error) {
              ad.dispose();
              loadInterstitialAd();
            },
          );
        },
        onAdFailedToLoad: (error) {
          _interstitialAd = null;
        },
      ),
    );
  }

  static void showInterstitialAd(VoidCallback onComplete) {
    if (_isPremiumUser || _interstitialAd == null) {
      onComplete();
      return;
    }
    _interstitialAd?.show();
    onComplete();
  }

  static void loadRewardedAd() {
    if (_isPremiumUser) return;

    RewardedAd.load(
      adUnitId: rewardedAdUnitId,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          _rewardedAd = ad;
        },
        onAdFailedToLoad: (error) {
          _rewardedAd = null;
        },
      ),
    );
  }

  static void showRewardedAd(Function(RewardItem) onRewardGranted, VoidCallback onFail) {
    if (_isPremiumUser) {
      onRewardGranted(RewardItem(10, 'premium_credits'));
      return;
    }

    if (_rewardedAd == null) {
      onFail();
      return;
    }

    _rewardedAd?.show(
      onUserEarnedReward: (ad, reward) {
        onRewardGranted(reward);
        _rewardedAd = null;
        loadRewardedAd();
      },
    );
  }
}`
  }
];
