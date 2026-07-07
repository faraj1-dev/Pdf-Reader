import 'dart:io';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/repositories/pdf_repository.dart';
import '../../data/repositories/pdf_repository_impl.dart';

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
}

// 3. Providers definitions
final pdfRepositoryProvider = Provider<PdfRepository>((ref) => PdfRepositoryImpl());

final pdfNotifierProvider = StateNotifierProvider<PdfNotifier, PdfState>((ref) {
  final repository = ref.watch(pdfRepositoryProvider);
  return PdfNotifier(repository);
});
