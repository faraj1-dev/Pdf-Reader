import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

class AdsService {
  AdsService._();

  static bool _isPremiumUser = false;
  static InterstitialAd? _interstitialAd;
  static RewardedAd? _rewardedAd;

  // Toggle state when user subscribes
  static void updatePremiumStatus(bool isPremium) {
    _isPremiumUser = isPremium;
    if (isPremium) {
      _interstitialAd?.dispose();
      _rewardedAd?.dispose();
    }
  }

  // Get dynamic Banner Ad unit ID for Android 8+
  static String get bannerAdUnitId {
    if (kDebugMode) {
      return BannerAd.testAdUnitId; // Standard Admob test ID
    }
    return "ca-app-pub-3940256099942544/6300978111"; // Replacement real Ad Unit
  }

  static String get interstitialAdUnitId {
    if (kDebugMode) {
      return InterstitialAd.testAdUnitId;
    }
    return "ca-app-pub-3940256099942544/1033173712";
  }

  static String get rewardedAdUnitId {
    if (kDebugMode) {
      return RewardedAd.testAdUnitId;
    }
    return "ca-app-pub-3940256099942544/5224354917";
  }

  // Pre-load Interstitial Ad (called before transitioning screens)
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
              loadInterstitialAd(); // Pre-load next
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

  // Show Interstitial Ad if loaded
  static void showInterstitialAd(VoidCallback onComplete) {
    if (_isPremiumUser || _interstitialAd == null) {
      onComplete();
      return;
    }
    _interstitialAd?.show();
    onComplete();
  }

  // Pre-load Rewarded Ad (to unlock a single AI summary/OCR action)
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

  // Show Rewarded Ad and issue reward trigger
  static void showRewardedAd(Function(RewardItem) onRewardGranted, VoidCallback onFail) {
    if (_isPremiumUser) {
      // Premium users get the action instantly without watching ads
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
        loadRewardedAd(); // Reload next
      },
    );
  }
}
