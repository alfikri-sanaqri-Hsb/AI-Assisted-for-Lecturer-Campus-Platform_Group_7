import 'package:flutter/foundation.dart';

abstract final class ApiConfig {
  /// Override for local development or a physical device:
  /// `flutter run --dart-define=API_BASE_URL=http://192.168.x.x:5000/api`.
  static const _override = String.fromEnvironment('API_BASE_URL');
  static const webEmbedBaseUrl = String.fromEnvironment(
    'WEB_EMBED_BASE_URL',
    defaultValue:
        'https://ai-assisted-for-lecturer-campus-platform-group-7.vercel.app',
  );
  static const productionBaseUrl =
      'https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api';

  static String get baseUrl {
    if (_override.isNotEmpty) return _normalize(_override);
    if (kReleaseMode) return productionBaseUrl;
    if (kIsWeb) return 'http://localhost:5000/api';
    return switch (defaultTargetPlatform) {
      TargetPlatform.android => 'http://10.0.2.2:5000/api',
      _ => 'http://localhost:5000/api',
    };
  }

  static String _normalize(String value) =>
      value.trim().replaceFirst(RegExp(r'/+$'), '');
}
