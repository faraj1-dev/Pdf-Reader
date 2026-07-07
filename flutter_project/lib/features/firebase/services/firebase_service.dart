import 'dart:io';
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

  // Initialize background and telemetry services
  static Future<void> initializeServices() async {
    // 1. Crashlytics setup
    FlutterError.onError = (errorDetails) {
      FirebaseCrashlytics.instance.recordFlutterFatalError(errorDetails);
    };
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };

    // 2. Cloud Messaging / Push Notifications
    try {
      await _messaging.requestPermission(
        alert: true,
        badge: true,
        provisional: false,
        sound: true,
      );
      
      // Get device push token
      String? token = await _messaging.getToken();
      debugPrint("FCM Registration Token: $token");

      FirebaseMessaging.onMessage.listen((RemoteMessage message) {
        debugPrint("Received a foreground notification message: ${message.notification?.title}");
      });
    } catch (e) {
      debugPrint("Notification permissions setup skipped or failed: $e");
    }

    // 3. Remote Config Setup
    try {
      final remoteConfig = FirebaseRemoteConfig.instance;
      await remoteConfig.setConfigSettings(RemoteConfigSettings(
        fetchTimeout: const Duration(minutes: 1),
        minimumFetchInterval: const Duration(hours: 1),
      ));
      // Set defaults for ads and monetization configurations
      await remoteConfig.setDefaults(const {
        "ads_enabled": true,
        "premium_subscription_annual_price": "$29.99",
        "enable_gemini_summarizer": true,
      });
      await remoteConfig.fetchAndActivate();
    } catch (e) {
      debugPrint("Remote Config refresh skipped: $e");
    }
  }

  // Authentication Flow Handlers
  static Stream<User?> get authStateChanges => _auth.authStateChanges();

  static Future<UserCredential?> signUpWithEmail(String email, String password) async {
    try {
      final credentials = await _auth.createUserWithEmailAndPassword(
        email: email,
        password: password,
      );
      // Create user profile in Firestore database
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

  static Future<void> signOut() async {
    await _auth.signOut();
  }

  // Cloud Backup and Sync Features (Firestore + Storage)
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
      
      // Track Analytics Event
      await _analytics.logEvent(
        name: 'pdf_metadata_backup',
        parameters: {
          'user_id': user.uid,
          'file_name': name,
        },
      );
    } catch (e) {
      debugPrint("Firestore metadata sync failed: $e");
    }
  }

  static Future<String?> uploadPdfToCloudStorage(String fileId, File file) async {
    final user = _auth.currentUser;
    if (user == null) return null;

    try {
      final ref = _storage.ref().child('users/${user.uid}/pdfs/$fileId.pdf');
      final uploadTask = await ref.putFile(file);
      final downloadUrl = await uploadTask.ref.getDownloadURL();

      // Update URL in Firestore metadata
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

  static Future<List<Map<String, dynamic>>> fetchCloudBackups() async {
    final user = _auth.currentUser;
    if (user == null) return [];

    try {
      final query = await _firestore
          .collection('users')
          .doc(user.uid)
          .collection('backups')
          .get();

      return query.docs.map((doc) => {...doc.data(), 'id': doc.id}).toList();
    } catch (e) {
      debugPrint("Fetching Cloud backups from Firestore failed: $e");
      return [];
    }
  }
}
