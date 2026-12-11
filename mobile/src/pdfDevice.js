/** 폰에서 PDF 고르기·열기·공유하기 (웹 미리보기는 pdfDevice.web.js) */
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { storage } from './storage';
import { createVoucherFiles } from './voucherFiles';

export const supported = true;

export const voucherFiles = createVoucherFiles({
  fs: FileSystem,
  dir: `${FileSystem.documentDirectory}vouchers/`,
  load: storage.getVoucherFiles,
  persist: storage.setVoucherFiles,
  newId: () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
});

export async function pickPdfs() {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: true });
  return result.canceled ? [] : result.assets;
}

export async function sharePdf(file) {
  await Sharing.shareAsync(voucherFiles.uri(file), { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: file.name });
}

/** 폰에 있는 PDF 보기 앱으로 연다. flags 1 = 그 앱에 이 파일 읽기만 잠깐 허용 */
export async function openPdf(file) {
  if (Platform.OS !== 'android') return sharePdf(file);
  const data = await FileSystem.getContentUriAsync(voucherFiles.uri(file));
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', { data, flags: 1, type: 'application/pdf' });
}
