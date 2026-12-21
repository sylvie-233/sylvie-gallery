import { NativeModule, requireNativeModule } from 'expo';

/**
 * 原生文件助手（Android）：把应用缓存中的文件保存到系统公共目录。
 * - saveToDownloads：通过 MediaStore.Downloads 保存到「下载」目录；
 * - saveImageToGallery：通过 MediaStore.Images 保存到相册 Pictures/SylvieGallery。
 * 返回值是保存后的 content:// 或 file:// URI。
 */
declare class SylvieFileKitModule extends NativeModule<Record<string, never>> {
  saveToDownloads(fileUri: string, fileName: string, mimeType: string): Promise<string>;
  saveImageToGallery(fileUri: string, fileName: string, mimeType: string): Promise<string>;
}

export default requireNativeModule<SylvieFileKitModule>('SylvieFileKit');
