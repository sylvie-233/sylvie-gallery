package expo.modules.sylviefilekit

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * SylvieFileKit：把应用缓存目录中的文件写入 Android 媒体库。
 *
 * - Android 10+（API 29+）通过 MediaStore 写入公共 Downloads / Pictures 目录，
 *   不需要申请存储权限；
 * - Android 9 及以下退化为应用专属外部目录（无需运行时权限）。
 *
 * 原生能力集中在本地 Expo Module 中实现，TypeScript 侧通过
 * `requireNativeModule('SylvieFileKit')` 调用，不直接修改生成的 android/ 工程。
 */
class SylvieFileKit : Module() {
  override fun definition() = ModuleDefinition {
    Name("SylvieFileKit")

    AsyncFunction("saveToDownloads") { fileUri: String, fileName: String, mimeType: String ->
      saveToPublicCollection(fileUri, sanitizeFileName(fileName), mimeType, TargetKind.DOWNLOADS)
    }

    AsyncFunction("saveImageToGallery") { fileUri: String, fileName: String, mimeType: String ->
      saveToPublicCollection(fileUri, sanitizeFileName(fileName), mimeType, TargetKind.IMAGES)
    }
  }

  private enum class TargetKind {
    DOWNLOADS,
    IMAGES,
  }

  private fun context(): Context {
    return appContext.reactContext ?: appContext.applicationContext
  }

  private fun sanitizeFileName(name: String): String {
    val cleaned = name.trim().replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001F]"), "_")
    return cleaned.ifEmpty { "sylvie_${System.currentTimeMillis()}" }
  }

  private fun saveToPublicCollection(
    fileUri: String,
    fileName: String,
    mimeType: String,
    kind: TargetKind,
  ): String {
    val ctx = context()
    val resolver = ctx.contentResolver
    val sourceUri = Uri.parse(fileUri)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val isImage = kind == TargetKind.IMAGES
      val collection = if (isImage) {
        MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      } else {
        MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      }
      val relativePath = if (isImage) {
        "${Environment.DIRECTORY_PICTURES}/SylvieGallery"
      } else {
        Environment.DIRECTORY_DOWNLOADS
      }
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
        put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
        put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val targetUri = resolver.insert(collection, values)
        ?: throw CodedException("无法在媒体库中创建目标文件")
      try {
        val input = resolver.openInputStream(sourceUri)
          ?: throw CodedException("无法读取源文件：$fileUri")
        input.use { source ->
          val output = resolver.openOutputStream(targetUri)
            ?: throw CodedException("无法写入目标文件")
          output.use { target -> source.copyTo(target) }
        }
        val done = ContentValues().apply {
          put(MediaStore.MediaColumns.IS_PENDING, 0)
        }
        resolver.update(targetUri, done, null, null)
        return targetUri.toString()
      } catch (error: Exception) {
        runCatching { resolver.delete(targetUri, null, null) }
        throw if (error is CodedException) {
          error
        } else {
          CodedException(error.message ?: "保存文件失败", error)
        }
      }
    }

    // API < 29：写入应用专属外部目录，避免申请 WRITE_EXTERNAL_STORAGE。
    val baseDir = ctx.getExternalFilesDir(
      if (kind == TargetKind.IMAGES) Environment.DIRECTORY_PICTURES else Environment.DIRECTORY_DOWNLOADS,
    ) ?: ctx.filesDir
    val outFile = File(baseDir, fileName)
    try {
      val input = resolver.openInputStream(sourceUri)
        ?: throw CodedException("无法读取源文件：$fileUri")
      input.use { source ->
        outFile.outputStream().use { target -> source.copyTo(target) }
      }
      return Uri.fromFile(outFile).toString()
    } catch (error: Exception) {
      runCatching { outFile.delete() }
      throw if (error is CodedException) {
        error
      } else {
        CodedException(error.message ?: "保存文件失败", error)
      }
    }
  }
}
