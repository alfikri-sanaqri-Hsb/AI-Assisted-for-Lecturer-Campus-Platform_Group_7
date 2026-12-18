# Keep Flutter plugins (shared_preferences, flutter_secure_storage, webview, camera, etc.)
-keep class io.flutter.plugins.** { *; }
-keepclassmembers class io.flutter.plugins.** { *; }

# Keep Pigeon / JNI / Kotlin stdlib & coroutine signatures used by Flutter Android plugins
-keep class io.flutter.plugins.sharedpreferences.** { *; }
-keep class kotlin.** { *; }
-keep class kotlinx.coroutines.** { *; }
-keep class androidx.datastore.** { *; }

# Keep ML Kit face detection & Firebase classes used in release builds
-keep class com.google.mlkit.** { *; }
-keep class com.google.firebase.** { *; }
