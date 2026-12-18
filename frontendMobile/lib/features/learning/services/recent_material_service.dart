import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

class RecentMaterialReference {
  const RecentMaterialReference({
    required this.materialId,
    required this.title,
    required this.subject,
  });

  final int materialId;
  final String title;
  final String subject;
}

abstract final class RecentMaterialService {
  static String? _preferenceKey(String email) {
    final normalizedEmail = email.trim().toLowerCase();
    return normalizedEmail.isEmpty ? null : 'recent_material_$normalizedEmail';
  }

  static Future<RecentMaterialReference?> load(String email) async {
    final key = _preferenceKey(email);
    if (key == null) return null;

    final preferences = await SharedPreferences.getInstance();
    final saved = preferences.getString(key);
    if (saved == null) return null;

    final decoded = jsonDecode(saved);
    if (decoded is! Map<String, dynamic>) {
      throw const FormatException('Riwayat materi tersimpan tidak valid.');
    }

    final materialId = (decoded['materialId'] as num?)?.toInt();
    final title = decoded['title']?.toString().trim() ?? '';
    final subject = decoded['subject']?.toString().trim() ?? '';
    if (materialId == null || title.isEmpty) {
      throw const FormatException('Riwayat materi tersimpan tidak lengkap.');
    }

    return RecentMaterialReference(
      materialId: materialId,
      title: title,
      subject: subject,
    );
  }

  static Future<void> save({
    required String email,
    required int materialId,
    required String title,
    required String subject,
  }) async {
    final key = _preferenceKey(email);
    if (key == null) return;

    final preferences = await SharedPreferences.getInstance();
    await preferences.setString(
      key,
      jsonEncode({
        'materialId': materialId,
        'title': title,
        'subject': subject,
      }),
    );
  }
}
