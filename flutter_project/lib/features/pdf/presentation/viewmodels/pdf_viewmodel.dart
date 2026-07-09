import 'dart:io';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/repositories/pdf_repository.dart';
import '../../data/repositories/pdf_repository_impl.dart';
import '../../../billing/services/billing_service.dart';

// 1. Immutable State Class representing UI state
class PdfState {
  final bool isLoading;
  final List<File> allFiles;
  final List<File> filteredFiles;
  final List<File> recentFiles;
  final List<File> favoriteFiles;
  final File? activePdf;
  final String searchQuery;
  final String sortBy; // 'name', 'date', 'size'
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

// 2. Riverpod StateNotifier implementing MVVM ViewModel layer
class PdfNotifier extends StateNotifier<PdfState> {
  final PdfRepository _repository;

  PdfNotifier(this._repository) : super(PdfState()) {
    refreshLibrary();
  }

  // Refresh entire file library
  Future<void> refreshLibrary() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final allFiles = await _repository.scanDeviceForPdfs();
      final recent = await _repository.getRecentFiles();
      final favorites = await _repository.getFavoriteFiles();

      // Apply initial sorting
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
        errorMessage: "Failed to scan library: $e",
      );
    }
  }

  // Search local PDFs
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
      state = state.copyWith(errorMessage: "Search failed: $e");
    }
  }

  // Open active PDF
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
      state = state.copyWith(isLoading: false, errorMessage: "Error opening file: $e");
    }
  }

  // Favorite toggle
  Future<void> toggleFavoriteStatus(String path) async {
    try {
      await _repository.toggleFavorite(path);
      // Re-read favorite list
      final favorites = await _repository.getFavoriteFiles();
      state = state.copyWith(favoriteFiles: favorites);
    } catch (e) {
      state = state.copyWith(errorMessage: "Favorite toggle failed: $e");
    }
  }

  // File sorting
  Future<void> updateSorting(String sortBy, bool ascending) async {
    state = state.copyWith(
      sortBy: sortBy,
      isSortAscending: ascending,
      isLoading: true,
    );
    try {
      final sorted = await _repository.sortPdfs(
        state.allFiles,
        sortBy,
        ascending,
      );
      state = state.copyWith(
        isLoading: false,
        allFiles: sorted,
        filteredFiles: sorted,
      );
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Sorting failed: $e");
    }
  }

  // File management
  Future<void> deleteFile(String path) async {
    try {
      final success = await _repository.deletePdf(path);
      if (success) {
        refreshLibrary();
      }
    } catch (e) {
      state = state.copyWith(errorMessage: "Delete failed: $e");
    }
  }

  Future<void> renameFile(String path, String newName) async {
    try {
      await _repository.renamePdf(path, newName);
      refreshLibrary();
    } catch (e) {
      state = state.copyWith(errorMessage: "Rename failed: $e");
    }
  }

  // Document scan triggering (premium feature)
  Future<String?> scanDocument(File imageFile) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to use OCR.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final text = await _repository.performOcr(imageFile);
      state = state.copyWith(isLoading: false);
      return text;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "OCR failed: $e");
      return null;
    }
  }

  // AI Summary triggering (premium feature)
  Future<String?> summarizeDocument(File pdfFile, String textContent) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required for AI Summary.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final summary = await _repository.getAiSummary(pdfFile, textContent);
      state = state.copyWith(isLoading: false);
      return summary;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "AI Summary failed: $e");
      return null;
    }
  }

  // AI Translation triggering (premium feature)
  Future<String?> translateDocument(String textContent, String targetLanguage) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required for AI Translation.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final translation = await _repository.getAiTranslation(textContent, targetLanguage);
      state = state.copyWith(isLoading: false);
      return translation;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "AI Translation failed: $e");
      return null;
    }
  }

  // Merge PDFs (premium feature)
  Future<File?> mergeDocuments(List<File> files, String outputFileName) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to Merge PDFs.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final merged = await _repository.mergePdfs(files, outputFileName);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return merged;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "PDF Merge failed: $e");
      return null;
    }
  }

  // Split PDF (premium feature)
  Future<List<File>?> splitDocument(File file, List<int> pageIndices) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to Split PDFs.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final splitFiles = await _repository.splitPdf(file, pageIndices);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return splitFiles;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "PDF Split failed: $e");
      return null;
    }
  }

  // Compress PDF (premium feature)
  Future<File?> compressDocument(File file, double compressionRatio) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to Compress PDFs.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final compressed = await _repository.compressPdf(file, compressionRatio);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return compressed;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Compression failed: $e");
      return null;
    }
  }

  // Watermark PDF (premium feature)
  Future<File?> watermarkDocument(File file, String watermarkText) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to apply Watermarks.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final watermarked = await _repository.watermarkPdf(file, watermarkText);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return watermarked;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Watermark failed: $e");
      return null;
    }
  }

  // Password Protect PDF (premium feature)
  Future<File?> protectDocument(File file, String password) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to password protect PDFs.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final protected = await _repository.protectPdf(file, password);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return protected;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Password protection failed: $e");
      return null;
    }
  }

  // Digital Signature PDF (premium feature)
  Future<File?> addSignatureToDocument(File file, List<double> points, int pageNum) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required to digitally sign PDFs.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final signed = await _repository.addSignature(file, points, pageNum);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return signed;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Digital signature placement failed: $e");
      return null;
    }
  }

  // Image to PDF Conversion (premium feature)
  Future<File?> imageToPdfDocument(List<File> images, String outputFileName) async {
    if (!BillingService.instance.isPremiumUser) {
      state = state.copyWith(errorMessage: "Premium upgrade required for Image to PDF conversion.");
      return null;
    }
    state = state.copyWith(isLoading: true);
    try {
      final pdf = await _repository.imageToPdf(images, outputFileName);
      state = state.copyWith(isLoading: false);
      refreshLibrary();
      return pdf;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: "Image-to-PDF conversion failed: $e");
      return null;
    }
  }
}

// 3. Providers definitions
final pdfRepositoryProvider = Provider<PdfRepository>((ref) => PdfRepositoryImpl());

final pdfNotifierProvider = StateNotifierProvider<PdfNotifier, PdfState>((ref) {
  final repository = ref.watch(pdfRepositoryProvider);
  return PdfNotifier(repository);
});
