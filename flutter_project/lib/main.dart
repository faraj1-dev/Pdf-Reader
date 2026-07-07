import 'package:flutter/material';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:google_fonts/google_fonts.dart';

// Import features (Standard Clean/MVVM directories)
import 'core/theme/app_theme.dart';
import 'features/pdf/presentation/views/home_view.dart';
import 'features/firebase/services/firebase_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Set preferred orientations
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  // Initialize Firebase (safely wrapped for testing or production deployment)
  try {
    await Firebase.initializeApp();
    // Initialize crashlytics & remote config through our dedicated manager
    await FirebaseService.initializeServices();
  } catch (e) {
    debugPrint("Firebase initialization skipped or failed in offline mode: $e");
  }

  // Initialize Admob Ads
  try {
    await MobileAds.instance.initialize();
  } catch (e) {
    debugPrint("Google Mobile Ads initialization failed: $e");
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
    // Read the current theme mode (Light/Dark/System) from our settings provider
    final themeMode = ref.watch(themeModeProvider);
    final themeColor = ref.watch(themeColorProvider);

    return MaterialApp(
      title: 'PDF Workspace',
      debugShowCheckedModeBanner: false,
      
      // Dynamic Theme Configuration (Material Design 3)
      theme: AppTheme.lightTheme(themeColor),
      darkTheme: AppTheme.darkTheme(themeColor),
      themeMode: themeMode,

      home: const HomeView(),
    );
  }
}

// Simple state providers for configuration (Normally stored in core/providers.dart)
final themeModeProvider = StateProvider<ThemeMode>((ref) => ThemeMode.system);
final themeColorProvider = StateProvider<Color>((ref) => Colors.indigo);
