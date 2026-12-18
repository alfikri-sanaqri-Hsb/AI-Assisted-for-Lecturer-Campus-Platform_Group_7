import 'dart:async';

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:provider/provider.dart';

import '../../../app/app_nav.dart';
import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../../core/widgets/app_pill.dart';
import '../../learning/models/learning_models.dart';
import '../../learning/screens/material_detail_screen.dart';
import '../../learning/utils/subject_name_matcher.dart';
import '../../profile/providers/current_user_provider.dart';
import '../models/study_models.dart';
import '../providers/study_provider.dart';
import '../services/study_content_service.dart';
import '../widgets/continue_learning_section.dart';
import '../widgets/quick_access_section.dart';
import '../widgets/study_header.dart'; // header: AppGreetingHeader + popup profil
import '../widgets/topic_recommendations_section.dart';

class StudyScreen extends StatefulWidget {
  const StudyScreen({super.key});

  @override
  State<StudyScreen> createState() => _StudyScreenState();
}

class _StudyScreenState extends State<StudyScreen> {
  /// Tinggi area header berlatar header_bg.jpeg. Sesuaikan jika perlu.
  static const double _headerHeight = 160;

  /// Ruang kosong di bawah agar konten tidak tertutup bottom nav.
  static const double _bottomNavSpace = 80;

  static const _basicSubjects = [
    'Penalaran Umum',
    'Pengetahuan Kuantitatif',
    'Pemahaman Bacaan dan Menulis',
    'Pengetahuan dan Pemahaman Umum',
    'Literasi Bahasa Indonesia',
    'Penalaran Matematika',
  ];

  List<TopicRecommendation> _backendTopics = const [];
  bool _loadingTopics = true;

  @override
  void initState() {
    super.initState();
    unawaited(_loadRecommendations());
  }

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry('$key', value))
      : <String, dynamic>{};

  List<Map<String, dynamic>> _mapList(dynamic value) => value is List
      ? value.whereType<Map>().map(_map).toList()
      : <Map<String, dynamic>>[];

  Future<dynamic> _safeGet(String path) async {
    try {
      return await ApiClient.getData(path);
    } catch (_) {
      return null;
    }
  }

  Future<void> _loadRecommendations() async {
    if (mounted) setState(() => _loadingTopics = true);
    try {
      // 1. Coba endpoint rekomendasi topik khusus dari backend jika tersedia.
      final dedicated = await _fetchDedicatedRecommendations();
      if (dedicated.isNotEmpty) {
        if (mounted) {
          setState(() {
            _backendTopics = dedicated;
            _loadingTopics = false;
          });
        }
        return;
      }

      // 2. Bangun rekomendasi dari data progres, materi, dan video backend:
      //    - Pengguna baru -> rekomendasi topik dasar.
      //    - Sudah latihan/tryout -> rekomendasi topik terlemah / paling banyak salah.
      final results = await Future.wait([
        _safeGet('/progress/overview'),
        _safeGet('/materials'),
        _safeGet('/videos'),
      ]);
      final overview = _map(results[0]);
      final materials = _mapList(results[1]);
      final videos = _mapList(results[2]);

      final built = _buildFromOverview(
        overview: overview,
        materials: materials,
        videos: videos,
      );
      if (mounted) {
        setState(() {
          _backendTopics = built;
          _loadingTopics = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingTopics = false);
    }
  }

  Future<List<TopicRecommendation>> _fetchDedicatedRecommendations() async {
    for (final endpoint in const [
      '/study/recommendations',
      '/progress/recommendations',
      '/recommendations/topics',
    ]) {
      final response = await _safeGet(endpoint);
      if (response == null) continue;
      dynamic raw = response;
      if (raw is Map) {
        raw =
            raw['recommendations'] ??
            raw['topics'] ??
            raw['items'] ??
            raw['data'];
      }
      final rows = _mapList(raw);
      if (rows.isEmpty) continue;
      return rows.take(4).map(_topicFromBackendRow).toList();
    }
    return const [];
  }

  TopicRecommendation _topicFromBackendRow(Map<String, dynamic> row) {
    final type =
        '${row['target_type'] ?? row['content_type'] ?? row['resource_type'] ?? row['type'] ?? ''}'
            .toLowerCase();
    final isVideo =
        type == 'video' ||
        row['video_id'] != null ||
        row['youtube_url'] != null ||
        row['embed_url'] != null;
    final materialId = (row['material_id'] ?? row['module_id']) is num
        ? ((row['material_id'] ?? row['module_id']) as num).toInt()
        : (type == 'material' || type == 'module' || type == 'modul')
        ? (row['content_id'] ?? row['id']) is num
              ? ((row['content_id'] ?? row['id']) as num).toInt()
              : null
        : null;
    final videoId = row['video_id'] is num
        ? (row['video_id'] as num).toInt()
        : isVideo && (row['content_id'] ?? row['id']) is num
        ? ((row['content_id'] ?? row['id']) as num).toInt()
        : null;
    final subject =
        (row['subject'] ?? row['subtest_name'] ?? row['topic'] ?? '')
            .toString()
            .trim();
    final title = (row['title'] ?? row['material_title'] ?? subject)
        .toString()
        .trim();
    final reason = (row['reason'] ?? row['description'] ?? row['subtitle'] ?? '')
        .toString()
        .trim();
    final isWeak =
        row['is_weak'] == true ||
        '${row['category'] ?? row['recommendation_type'] ?? ''}'
            .toLowerCase()
            .contains('weak') ||
        '${row['badge'] ?? row['badge_label'] ?? ''}'
            .toLowerCase()
            .contains('kuatkan');
    final badgeLabel =
        (row['badge_label'] ?? row['badge'] ?? row['label'])
            ?.toString()
            .trim();

    return TopicRecommendation(
      icon: isVideo
          ? LucideIcons.play
          : materialId != null
          ? LucideIcons.bookOpen
          : LucideIcons.calculator,
      title: title.isNotEmpty ? title : (subject.isNotEmpty ? subject : 'Topik'),
      topic: subject.isNotEmpty ? subject : title,
      description: reason.isNotEmpty
          ? reason
          : (subject.isNotEmpty
                ? '$subject • ${isVideo ? 'Video pembelajaran' : 'Materi & modul'}'
                : 'Pelajari materi pilihan ini'),
      badgeLabel: (badgeLabel != null && badgeLabel.isNotEmpty)
          ? badgeLabel
          : (isWeak ? 'Perlu dikuatkan' : 'Topik dasar'),
      badgeTone: isWeak ? AppPillTone.warning : AppPillTone.info,
      targetType: isVideo
          ? 'video'
          : materialId != null
          ? 'material'
          : 'subject',
      materialId: materialId,
      videoId: videoId,
      videoUrl:
          (row['embed_url'] ??
                  row['youtube_url'] ??
                  row['youtube_link'] ??
                  row['video_url'] ??
                  row['url'])
              ?.toString(),
      playerUrl: row['player_url']?.toString(),
      targetTitle: title.isNotEmpty ? title : subject,
    );
  }

  List<TopicRecommendation> _buildFromOverview({
    required Map<String, dynamic> overview,
    required List<Map<String, dynamic>> materials,
    required List<Map<String, dynamic>> videos,
  }) {
    final subjects = _mapList(overview['subjects']);
    final improvements = overview['improvements'] is List
        ? (overview['improvements'] as List)
              .map((e) => '$e'.trim())
              .where((e) => e.isNotEmpty)
              .toList()
        : <String>[];
    final tryouts = _mapList(overview['tryouts']);

    final answeredSubjects = subjects
        .where((s) => ((s['questions_answered'] as num?)?.toInt() ?? 0) > 0)
        .toList();
    final hasPracticed =
        answeredSubjects.isNotEmpty ||
        improvements.isNotEmpty ||
        tryouts.isNotEmpty;

    if (hasPracticed) {
      // Urutkan dari akurasi paling rendah & jumlah salah terbanyak.
      answeredSubjects.sort((a, b) {
        final accA = (a['accuracy_percent'] as num?)?.toDouble() ?? 100;
        final accB = (b['accuracy_percent'] as num?)?.toDouble() ?? 100;
        if (accA != accB) return accA.compareTo(accB);
        final wrongA =
            ((a['questions_answered'] as num?)?.toInt() ?? 0) -
            ((a['questions_correct'] as num?)?.toInt() ?? 0);
        final wrongB =
            ((b['questions_answered'] as num?)?.toInt() ?? 0) -
            ((b['questions_correct'] as num?)?.toInt() ?? 0);
        return wrongB.compareTo(wrongA);
      });

      final orderedWeak = <Map<String, dynamic>>[];
      final seen = <String>{};
      for (final name in improvements) {
        final found = answeredSubjects.firstWhere(
          (s) => SubjectNameMatcher.matches('${s['subject'] ?? ''}', name),
          orElse: () => {'subject': name},
        );
        final key = '${found['subject'] ?? name}'.trim().toLowerCase();
        if (seen.add(key)) orderedWeak.add(found);
      }
      for (final s in answeredSubjects) {
        final key = '${s['subject'] ?? ''}'.trim().toLowerCase();
        if (key.isNotEmpty && seen.add(key)) orderedWeak.add(s);
      }

      final weakTopics = orderedWeak.take(3).map((s) {
        final subject = '${s['subject'] ?? 'Materi'}'.trim();
        final answered = (s['questions_answered'] as num?)?.toInt() ?? 0;
        final correct = (s['questions_correct'] as num?)?.toInt() ?? 0;
        final wrong = (answered - correct).clamp(0, answered);
        final acc = (s['accuracy_percent'] as num?)?.round();
        final statHint = acc != null
            ? 'Akurasi $acc%${wrong > 0 ? ' ($wrong salah)' : ''}'
            : 'Perlu penguatan';
        return _topicForSubject(
          subject: subject,
          materials: materials,
          videos: videos,
          badgeLabel: 'Perlu dikuatkan',
          badgeTone: AppPillTone.warning,
          detailSuffix: statHint,
        );
      }).toList();

      if (weakTopics.isNotEmpty) return weakTopics;
    }

    // Pengguna baru: rekomendasikan topik dasar dari materi/video backend.
    final basicList = <TopicRecommendation>[];
    final usedSubjects = <String>{};
    for (final subject in _basicSubjects) {
      if (basicList.length >= 3) break;
      final hasMatch =
          materials.any(
            (m) => SubjectNameMatcher.matches('${m['subject'] ?? ''}', subject),
          ) ||
          videos.any(
            (v) => SubjectNameMatcher.matches('${v['subject'] ?? ''}', subject),
          );
      if (hasMatch && usedSubjects.add(subject.toLowerCase())) {
        basicList.add(
          _topicForSubject(
            subject: subject,
            materials: materials,
            videos: videos,
            badgeLabel: 'Topik dasar',
            badgeTone: AppPillTone.info,
            detailSuffix: 'Mulai dari dasar',
          ),
        );
      }
    }

    // Jika nama subject di backend berbeda, ambil 3 materi/video pertama sebagai topik dasar.
    if (basicList.isEmpty && (materials.isNotEmpty || videos.isNotEmpty)) {
      for (final m in materials) {
        if (basicList.length >= 3) break;
        final subject = '${m['subject'] ?? 'Materi Dasar'}'.trim();
        if (usedSubjects.add(subject.toLowerCase())) {
          basicList.add(
            _topicFromMaterial(
              m,
              badgeLabel: 'Topik dasar',
              badgeTone: AppPillTone.info,
              detailSuffix: 'Materi dasar',
            ),
          );
        }
      }
      for (final v in videos) {
        if (basicList.length >= 3) break;
        final subject = '${v['subject'] ?? 'Video Dasar'}'.trim();
        if (usedSubjects.add(subject.toLowerCase())) {
          basicList.add(
            _topicFromVideo(
              v,
              badgeLabel: 'Topik dasar',
              badgeTone: AppPillTone.info,
              detailSuffix: 'Video dasar',
            ),
          );
        }
      }
    }

    if (basicList.isEmpty) {
      return [
        for (final subject in _basicSubjects.take(3))
          TopicRecommendation(
            icon: LucideIcons.bookOpen,
            title: subject,
            topic: subject,
            description: 'Pelajari konsep dasar $subject untuk persiapan UTBK.',
            badgeLabel: 'Topik dasar',
            badgeTone: AppPillTone.info,
            targetType: 'subject',
          ),
      ];
    }

    return basicList;
  }

  TopicRecommendation _topicForSubject({
    required String subject,
    required List<Map<String, dynamic>> materials,
    required List<Map<String, dynamic>> videos,
    required String badgeLabel,
    required AppPillTone badgeTone,
    required String detailSuffix,
  }) {
    final matchedMaterials = materials
        .where(
          (m) => SubjectNameMatcher.matches('${m['subject'] ?? ''}', subject),
        )
        .toList();
    if (matchedMaterials.isNotEmpty) {
      // Utamakan materi gratis/tidak terkunci agar langsung bisa dipelajari.
      final chosen = matchedMaterials.firstWhere(
        (m) => m['is_locked'] != true && m['access_level'] != 'premium',
        orElse: () => matchedMaterials.first,
      );
      return _topicFromMaterial(
        chosen,
        badgeLabel: badgeLabel,
        badgeTone: badgeTone,
        detailSuffix: detailSuffix,
      );
    }

    final matchedVideos = videos
        .where(
          (v) => SubjectNameMatcher.matches('${v['subject'] ?? ''}', subject),
        )
        .toList();
    if (matchedVideos.isNotEmpty) {
      final chosen = matchedVideos.firstWhere(
        (v) => v['is_locked'] != true && v['access_level'] != 'premium',
        orElse: () => matchedVideos.first,
      );
      return _topicFromVideo(
        chosen,
        badgeLabel: badgeLabel,
        badgeTone: badgeTone,
        detailSuffix: detailSuffix,
      );
    }

    return TopicRecommendation(
      icon: LucideIcons.bookOpen,
      title: subject,
      topic: subject,
      description: '$subject • $detailSuffix',
      badgeLabel: badgeLabel,
      badgeTone: badgeTone,
      targetType: 'subject',
    );
  }

  TopicRecommendation _topicFromMaterial(
    Map<String, dynamic> m, {
    required String badgeLabel,
    required AppPillTone badgeTone,
    required String detailSuffix,
  }) {
    final subject = '${m['subject'] ?? 'Materi'}'.trim();
    final title = '${m['title'] ?? subject}'.trim();
    final id = (m['id'] as num?)?.toInt();
    return TopicRecommendation(
      icon: LucideIcons.bookOpen,
      title: title,
      topic: subject,
      description: '$subject • $detailSuffix',
      badgeLabel: badgeLabel,
      badgeTone: badgeTone,
      targetType: id != null ? 'material' : 'subject',
      materialId: id,
      targetTitle: title,
    );
  }

  TopicRecommendation _topicFromVideo(
    Map<String, dynamic> v, {
    required String badgeLabel,
    required AppPillTone badgeTone,
    required String detailSuffix,
  }) {
    final subject = '${v['subject'] ?? 'Video'}'.trim();
    final title = '${v['title'] ?? subject}'.trim();
    final id = (v['id'] as num?)?.toInt();
    return TopicRecommendation(
      icon: LucideIcons.play,
      title: title,
      topic: subject,
      description: '$subject • $detailSuffix',
      badgeLabel: badgeLabel,
      badgeTone: badgeTone,
      targetType: 'video',
      videoId: id,
      videoUrl:
          (v['embed_url'] ??
                  v['youtube_url'] ??
                  v['youtube_link'] ??
                  v['url'])
              ?.toString(),
      playerUrl: v['player_url']?.toString(),
      targetTitle: title,
    );
  }

  void _onQuickAccess(BuildContext context, QuickAccessItem item) {
    switch (item.id) {
      case 'materi':
        AppNav.materials(context);
      case 'tryout':
        AppNav.tryouts(context);
      case 'bank-soal':
        AppNav.searchMaterials(context, type: LearningType.latihan);
      case 'flashcard':
        AppNav.flashcards(context);
    }
  }

  void _onTopicTap(BuildContext context, TopicRecommendation topic) {
    if (topic.targetType == 'video' ||
        topic.videoId != null ||
        (topic.videoUrl != null && topic.videoUrl!.isNotEmpty)) {
      AppNav.videos(
        context,
        title: topic.targetTitle ?? topic.title,
        backendVideoId: topic.videoId,
        videoUrl: topic.videoUrl,
        playerUrl: topic.playerUrl,
      );
      return;
    }
    if (topic.materialId != null) {
      Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => MaterialDetailScreen(
            materialId: topic.materialId!,
            title: topic.targetTitle ?? topic.title,
          ),
        ),
      );
      return;
    }
    AppNav.subjectCurriculum(
      context,
      subject: topic.topic ?? topic.title,
    );
  }

  Future<void> _refresh() async {
    await Future.wait([
      _loadRecommendations(),
      context.read<CurrentUserProvider>().refreshProgress(),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<StudyProvider>();

    final topics = _backendTopics.isNotEmpty
        ? _backendTopics
        : provider.studyItems.isEmpty
        ? StudyContentService.topics
        : StudyContentService.topicsFromDb(provider.studyItems);

    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: RefreshIndicator(
        onRefresh: _refresh,
        color: DS.primary,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(
            parent: BouncingScrollPhysics(),
          ),
          slivers: [
            SliverAppBar(
              pinned: true,
              stretch: true,
              elevation: 0,
              backgroundColor: const Color(0xFF48B5FF),
              toolbarHeight: 95,
              expandedHeight: _headerHeight,
              shape: const RoundedRectangleBorder(
                borderRadius: BorderRadius.only(
                  bottomLeft: Radius.circular(30),
                  bottomRight: Radius.circular(30),
                ),
              ),
              title: const Padding(
                padding: EdgeInsets.only(top: 8.0),
                child: StudyHeader(),
              ),
              centerTitle: false,
              flexibleSpace: const FlexibleSpaceBar(
                stretchModes: [StretchMode.zoomBackground],
                background: ClipRRect(
                  borderRadius: BorderRadius.only(
                    bottomLeft: Radius.circular(30),
                    bottomRight: Radius.circular(30),
                  ),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      image: DecorationImage(
                        image: AssetImage('assets/images/header_bg.jpeg'),
                        fit: BoxFit.cover,
                        alignment: Alignment.topCenter,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(
                  DS.screenPadding,
                  20,
                  DS.screenPadding,
                  24 + _bottomNavSpace,
                ),
                child: Column(
                  spacing: 16,
                  children: [
                    QuickAccessSection(
                      items: StudyContentService.quickAccess,
                      onItemTap: (item) => _onQuickAccess(context, item),
                    ),
                    ContinueLearningSection(
                      data: StudyContentService.continueLearning,
                      onContinue: () => AppNav.materials(context),
                      onDetail: () => AppNav.materials(context),
                    ),
                    if (_loadingTopics && _backendTopics.isEmpty)
                      const AppLoadingIndicator(
                        size: 24,
                        message: 'Menyiapkan rekomendasi topik...',
                      )
                    else
                      TopicRecommendationsSection(
                        topics: topics,
                        onTopicTap: (topic) => _onTopicTap(context, topic),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
