import 'dart:io';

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
  
  // PDF Actions (pdf-lib & native wrappers)
  Future<File> mergePdfs(List<File> files, String outputFileName);
  Future<List<File>> splitPdf(File file, List<int> pageIndices);
  Future<File> compressPdf(File file, double compressionRatio);
  Future<File> watermarkPdf(File file, String watermarkText);
  Future<File> protectPdf(File file, String password);
  Future<File> unlockPdf(File file, String password);
  Future<File> addSignature(File file, List<double> points, int pageNum);
  Future<File> imageToPdf(List<File> images, String outputFileName);
}
