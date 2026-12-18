import 'dart:math';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/network/api_client.dart';
import '../core/services/camera_permission_service.dart';
import '../features/exam/screens/exam_screen.dart';
import '../features/exam/services/exam_content_service.dart';
import '../features/learning/models/learning_models.dart';
import '../features/learning/screens/materi_screen.dart';
import '../features/learning/screens/materi_search_screen.dart';
import '../features/learning/screens/subject_curriculum_screen.dart';
import '../features/membership/screens/membership_screen.dart';
import '../features/tryout/screens/tryout_screen.dart';
import '../features/extras/screens/feature_pages_screen.dart';
import '../features/extras/screens/prediction_history_screen.dart';
import '../features/mentor/screens/mentor_screen.dart';

abstract final class AppNav {
  static void _push(BuildContext context, Widget page) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));
  }

  static void materials(BuildContext context) =>
      _push(context, const MateriScreen());

  static Future<void> subjectCurriculum(
    BuildContext context, {
    required String subject,
  }) => Navigator.of(context).push<void>(
    MaterialPageRoute<void>(
      builder: (_) => SubjectCurriculumScreen(subject: subject),
    ),
  );

  static void searchMaterials(
    BuildContext context, {
    String query = '',
    LearningType? type,
  }) => _push(
    context,
    MateriSearchScreen(initialQuery: query, initialType: type),
  );

  static void tryouts(BuildContext context) =>
      _push(context, const TryoutScreen());

  static void mentor(BuildContext context) =>
      _push(context, const MentorScreen());

  static Future<void> startTryout(
    BuildContext context, {
    required String title,
    int? backendTryoutId,
    int? durationMinutes,
  }) async {
    final cameraAllowed = await CameraPermissionService.requestForTryout(
      context,
    );
    if (!cameraAllowed || !context.mounted) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Siap melaksanakan tryout?'),
        content: Text(
          'Timer akan langsung berjalan saat $title dimulai. Pastikan kamera aktif, wajah terlihat jelas, ruangan cukup terang, dan kamu siap mengerjakan dengan jujur sampai selesai.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Belum, kembali'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Ya, mulai tryout'),
          ),
        ],
      ),
    );
    if (confirmed == true && context.mounted) {
      try {
        if (backendTryoutId == null) {
          _push(
            context,
            ExamScreen(session: ExamContentService.tryoutSession(title: title)),
          );
          return;
        }
        final detail = _map(
          await ApiClient.getData('/tryouts/$backendTryoutId'),
        );
        final questions = _mapList(
          await ApiClient.getData('/tryouts/$backendTryoutId/questions'),
        );
        if (questions.isEmpty) {
          throw const ApiException('Soal untuk tryout ini belum tersedia.');
        }
        if (!context.mounted) return;
        _push(
          context,
          ExamScreen(
            session: ExamContentService.tryoutFromBackend(
              title: title,
              tryoutId: backendTryoutId,
              durationMinutes:
                  durationMinutes ??
                  (detail['total_duration_minutes'] as num?)?.toInt() ??
                  90,
              rows: questions,
              subtestInfo: {
                for (final raw
                    in (detail['subtests'] is List
                        ? detail['subtests'] as List
                        : const []))
                  if (raw is Map && raw['id'] != null)
                    int.tryParse('${raw['id']}')!: raw.map(
                      (k, v) => MapEntry('$k', v),
                    ),
              },
            ),
          ),
        );
      } catch (error) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Tryout belum dapat dimulai: $error')),
          );
        }
      }
    }
  }

  static const _seenPracticeKey = 'practice_seen_question_ids';

  static Future<void> markPracticeQuestionsSeen(Iterable<String> ids) async {
    final cleaned = ids.map((e) => e.trim()).where((e) => e.isNotEmpty).toSet();
    if (cleaned.isEmpty) return;
    final prefs = await SharedPreferences.getInstance();
    final existing = (prefs.getStringList(_seenPracticeKey) ?? const []).toSet();
    existing.addAll(cleaned);
    await prefs.setStringList(_seenPracticeKey, existing.toList());
  }

  static Future<List<Map<String, dynamic>>> _pickRandomUnseenQuestions(
    List<Map<String, dynamic>> pool, {
    int count = 10,
  }) async {
    if (pool.isEmpty) return const [];
    final rng = Random();
    final prefs = await SharedPreferences.getInstance();
    final seen = (prefs.getStringList(_seenPracticeKey) ?? const []).toSet();

    final unseen = <Map<String, dynamic>>[];
    final alreadySeen = <Map<String, dynamic>>[];
    for (final q in pool) {
      final id = '${q['id'] ?? q['question_id'] ?? ''}'.trim();
      if (id.isNotEmpty && seen.contains(id)) {
        alreadySeen.add(q);
      } else {
        unseen.add(q);
      }
    }

    unseen.shuffle(rng);
    alreadySeen.shuffle(rng);

    final selected = <Map<String, dynamic>>[...unseen.take(count)];
    if (selected.length < count) {
      // Semua soal pada pool sudah pernah dikerjakan: reset siklus agar soal berikutnya tetap acak.
      if (unseen.isEmpty && seen.isNotEmpty) {
        final poolIds = pool
            .map((q) => '${q['id'] ?? q['question_id'] ?? ''}'.trim())
            .where((id) => id.isNotEmpty)
            .toSet();
        final remainingSeen = seen.difference(poolIds);
        await prefs.setStringList(_seenPracticeKey, remainingSeen.toList());
      }
      selected.addAll(alreadySeen.take(count - selected.length));
    }
    return selected;
  }

  static Future<void> practice(
    BuildContext context, {
    required String topic,
    bool randomizeAllSubjects = false,
  }) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Mulai latihan soal?'),
        content: Text(
          randomizeAllSubjects
              ? 'Kamu akan mengerjakan 10 soal latihan acak untuk Misi Harian tanpa batas waktu. Siap memulai?'
              : 'Kamu akan mengerjakan latihan soal $topic tanpa batas waktu. Siap memulai?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Mulai latihan'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    try {
      var pool = <Map<String, dynamic>>[];
      if (randomizeAllSubjects) {
        pool = _mapList(await ApiClient.getData('/practice/questions?limit=50'));
      } else {
        final encoded = Uri.encodeQueryComponent(topic);
        pool = _mapList(
          await ApiClient.getData(
            '/practice/questions?subject=$encoded&limit=50',
          ),
        );
        if (pool.isEmpty) {
          pool = _mapList(
            await ApiClient.getData('/practice/questions?limit=50'),
          );
        }
      }
      if (pool.isEmpty) {
        throw const ApiException('Soal latihan belum tersedia di server.');
      }
      final questions = await _pickRandomUnseenQuestions(pool, count: 10);
      if (!context.mounted) return;
      _push(
        context,
        ExamScreen(
          session: ExamContentService.practiceFromBackend(
            topic: topic,
            rows: questions,
          ),
        ),
      );
    } catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Latihan belum dapat dimulai: $error')),
        );
      }
    }
  }

  static Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, item) => MapEntry('$key', item))
      : <String, dynamic>{};

  static List<Map<String, dynamic>> _mapList(dynamic value) => value is List
      ? value
            .whereType<Map>()
            .map((row) => row.map((key, item) => MapEntry('$key', item)))
            .toList()
      : <Map<String, dynamic>>[];

  static void membership(BuildContext context) =>
      _push(context, const MembershipScreen());

  static void prediction(BuildContext context) =>
      _push(context, const PredictionHistoryScreen());

  static void videos(
    BuildContext context, {
    String? title,
    int? backendVideoId,
    String? videoUrl,
    String? playerUrl,
  }) => _push(
    context,
    FeaturePagesScreen(
      kind: FeaturePageKind.videos,
      itemTitle: title,
      backendVideoId: backendVideoId,
      videoUrl: videoUrl,
      playerUrl: playerUrl,
    ),
  );

  static void module(
    BuildContext context, {
    required String title,
    String? description,
  }) => _push(
    context,
    FeaturePagesScreen(
      kind: FeaturePageKind.module,
      itemTitle: title,
      description: description,
    ),
  );

  static void flashcards(BuildContext context) => _push(
    context,
    const FeaturePagesScreen(kind: FeaturePageKind.flashcards),
  );

  static void liveClasses(BuildContext context) => _push(
    context,
    const FeaturePagesScreen(kind: FeaturePageKind.liveClasses),
  );

  static void mentorProfile(
    BuildContext context, {
    required String name,
    required String specialty,
    String? imagePath,
    int? backendMentorId,
  }) => _push(
    context,
    FeaturePagesScreen(
      kind: FeaturePageKind.mentorProfile,
      itemTitle: name,
      description: specialty,
      imagePath: imagePath,
      backendMentorId: backendMentorId,
    ),
  );

  static void studyNotes(BuildContext context) => _push(
    context,
    const FeaturePagesScreen(kind: FeaturePageKind.studyNotes),
  );

  static void progressStats(BuildContext context) => _push(
    context,
    const FeaturePagesScreen(kind: FeaturePageKind.progressStats),
  );

  static void tryoutReview(
    BuildContext context, {
    required String title,
    int? attemptId,
  }) => _push(
    context,
    FeaturePagesScreen(
      kind: FeaturePageKind.tryoutReview,
      itemTitle: title,
      attemptId: attemptId,
    ),
  );

  static void comingSoon(BuildContext context, String feature) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text('$feature segera hadir')));
  }
}
