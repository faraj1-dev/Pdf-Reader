import { PDFFile } from "../types";

const DB_NAME = "PDFReaderOfflineCache";
const DB_VERSION = 1;
const STORE_NAME = "cachedPdfs";

export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error("IndexedDB open error:", event);
      reject(new Error("Failed to open IndexedDB offline cache."));
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
  });
}

export async function cachePdf(pdf: PDFFile): Promise<void> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      
      // Save entire PDF model including contentText and base64Data
      const request = store.put(pdf);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = (event) => {
        console.error("Failed to cache PDF:", event);
        reject(new Error("Failed to save document to IndexedDB cache."));
      };
    });
  } catch (error) {
    console.error("cachePdf failed:", error);
  }
}

export async function getCachedPdf(id: string): Promise<PDFFile | null> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = (event) => {
        resolve((event.target as IDBRequest).result || null);
      };

      request.onerror = (event) => {
        console.error("Failed to retrieve cached PDF:", event);
        reject(new Error("Failed to retrieve document from IndexedDB cache."));
      };
    });
  } catch (error) {
    console.error("getCachedPdf failed:", error);
    return null;
  }
}

export async function getAllCachedPdfs(): Promise<PDFFile[]> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = (event) => {
        resolve((event.target as IDBRequest).result || []);
      };

      request.onerror = (event) => {
        console.error("Failed to list cached PDFs:", event);
        reject(new Error("Failed to list cached documents from IndexedDB."));
      };
    });
  } catch (error) {
    console.error("getAllCachedPdfs failed:", error);
    return [];
  }
}

export async function deleteCachedPdf(id: string): Promise<void> {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = (event) => {
        console.error("Failed to delete cached PDF:", event);
        reject(new Error("Failed to delete document from IndexedDB cache."));
      };
    });
  } catch (error) {
    console.error("deleteCachedPdf failed:", error);
  }
}
