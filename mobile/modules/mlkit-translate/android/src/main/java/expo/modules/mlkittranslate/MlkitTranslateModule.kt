package expo.modules.mlkittranslate

import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MlkitTranslateModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MlkitTranslate")

    // source·target 은 'ko', 'es' 같은 두 글자 코드. 언어팩이 없으면 먼저 내려받는다.
    AsyncFunction("translate") { text: String, source: String, target: String, promise: Promise ->
      val from = TranslateLanguage.fromLanguageTag(source)
      val to = TranslateLanguage.fromLanguageTag(target)
      if (from == null || to == null) {
        promise.reject("ERR_LANGUAGE", "Unsupported language: $source -> $target", null)
      } else {
        val translator = Translation.getClient(
          TranslatorOptions.Builder().setSourceLanguage(from).setTargetLanguage(to).build()
        )
        translator.downloadModelIfNeeded(DownloadConditions.Builder().build())
          .onSuccessTask { translator.translate(text) }
          .addOnSuccessListener { promise.resolve(it) }
          .addOnFailureListener { promise.reject("ERR_TRANSLATE", it.message, it) }
          .addOnCompleteListener { translator.close() }
      }
      Unit
    }
  }
}
