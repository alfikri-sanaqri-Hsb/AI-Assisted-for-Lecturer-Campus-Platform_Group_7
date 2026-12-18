import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../../app/app_nav.dart';
import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../../core/widgets/app_pill.dart';
import '../../profile/providers/current_user_provider.dart';
import 'ptn_prediction_screen.dart';
import 'prediction_history_screen.dart' show ReviewQuestionsScreen;

enum FeaturePageKind {
  prediction,
  videos,
  module,
  flashcards,
  liveClasses,
  mentorProfile,
  mentorBooking,
  studyNotes,
  progressStats,
  tryoutReview,
}

class FeaturePagesScreen extends StatefulWidget {
  const FeaturePagesScreen({
    super.key,
    required this.kind,
    this.itemTitle,
    this.description,
    this.imagePath,
    this.attemptId,
    this.backendVideoId,
    this.videoUrl,
    this.playerUrl,
    this.backendMentorId,
  });

  final FeaturePageKind kind;
  final String? itemTitle;
  final String? description;
  final String? imagePath;
  final int? attemptId;
  final int? backendVideoId;
  final String? videoUrl;
  final String? playerUrl;
  final int? backendMentorId;

  @override
  State<FeaturePagesScreen> createState() => _FeaturePagesScreenState();
}

class _FeaturePagesScreenState extends State<FeaturePagesScreen> {
  int _index = 0;
  bool _revealed = false;
  bool _joined = false;
  final _noteController = TextEditingController();
  int? _flashcardSubtestId;
  List<Map<String, dynamic>> _flashcardSubtests = [];
  int _flashcardRequest = 0;
  Map<String, dynamic>? _attempt;
  List<Map<String, dynamic>> _videos = [];
  bool _loadingVideos = true;
  String? _videoError;
  Map<String, dynamic>? _mentor;
  dynamic _studyInsight;
  bool _loadingInsight = false;
  Map<String, dynamic>? _studyStats;
  bool _loadingStudyStats = false;
  String? _studyStatsError;
  List<Map<String, dynamic>> _notes = [];
  bool _loadingNotes = false;
  bool _savingNote = false;
  String? _notesError;
  bool _loadingFlashcards = false;
  List<Map<String, dynamic>> _flashcardRows = [];
  String? _flashcardError;
  bool _watching = false;

  @override
  void initState() {
    super.initState();
    if (widget.kind == FeaturePageKind.tryoutReview &&
        widget.attemptId != null) {
      _loadAttempt();
    }
    if (widget.kind == FeaturePageKind.videos) {
      _loadVideos();
    }
    if (widget.kind == FeaturePageKind.flashcards) {
      _loadFlashcardSubtests();
    }
    if (widget.kind == FeaturePageKind.studyNotes) {
      _loadNotes();
    }
    if (widget.kind == FeaturePageKind.mentorProfile &&
        widget.backendMentorId != null) {
      _loadMentor();
    }
    if (widget.kind == FeaturePageKind.progressStats) {
      _loadingStudyStats = true;
      _loadStudyStats();
    }
  }

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry('$key', value))
      : <String, dynamic>{};

  Future<void> _loadStudyStats() async {
    if (mounted && !_loadingStudyStats) {
      setState(() {
        _loadingStudyStats = true;
        _studyStatsError = null;
      });
    }
    try {
      final response = _map(await ApiClient.getData('/progress/statistics'));
      final stats = response['data'] is Map ? _map(response['data']) : response;
      if (stats.isEmpty) {
        throw const ApiException('Statistik belajar belum tersedia.');
      }
      if (mounted) {
        setState(() {
          _studyStats = stats;
          _studyStatsError = null;
          if (stats['ai_insight'] != null) {
            _studyInsight = stats['ai_insight'];
          }
        });
      }
    } catch (error) {
      if (mounted) setState(() => _studyStatsError = error.toString());
    } finally {
      if (mounted) setState(() => _loadingStudyStats = false);
    }
  }

  Map<String, dynamic> _payloadMap(dynamic value) {
    final response = _map(value);
    return response['data'] is Map ? _map(response['data']) : response;
  }

  String _noteContent(Map<String, dynamic> note) =>
      (note['content'] ?? note['note'] ?? note['text'] ?? '').toString().trim();

  List<Map<String, dynamic>> _noteRows(dynamic value) {
    final payload = _payloadMap(value);
    final rawNotes = payload['notes'];
    if (rawNotes is List) {
      final rows = rawNotes
          .map(
            (note) => note is Map
                ? _map(note)
                : <String, dynamic>{'content': '$note'},
          )
          .where((note) => _noteContent(note).isNotEmpty)
          .toList();
      if (rows.isNotEmpty) return rows;
    }
    return _noteContent(payload).isEmpty ? [] : [payload];
  }

  Future<void> _loadNotes() async {
    if (mounted && !_loadingNotes) {
      setState(() {
        _loadingNotes = true;
        _notesError = null;
      });
    }
    try {
      final value = await ApiClient.getData('/notes');
      if (mounted) {
        setState(() {
          _notes = _noteRows(value);
          _notesError = null;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _notesError = error.toString());
    } finally {
      if (mounted) setState(() => _loadingNotes = false);
    }
  }

  Future<void> _generateStudyInsight() async {
    setState(() => _loadingInsight = true);
    try {
      final value = await ApiClient.postData('/ai/insights/study');
      if (mounted) setState(() => _studyInsight = value);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Analisis belum dapat dibuat: $error')),
        );
      }
    } finally {
      if (mounted) setState(() => _loadingInsight = false);
    }
  }

  List<Map<String, dynamic>> _flashcardList(dynamic data) => data is List
      ? data
            .whereType<Map>()
            .map((row) => Map<String, dynamic>.from(row))
            .toList()
      : <Map<String, dynamic>>[];

  Future<void> _loadFlashcardSubtests() async {
    setState(() {
      _loadingFlashcards = true;
      _flashcardError = null;
    });
    try {
      final subtests = _flashcardList(
        await ApiClient.getData('/flashcards/subtests'),
      );
      if (!mounted) return;
      final firstId = subtests.isEmpty
          ? null
          : (subtests.first['subtest_id'] as num?)?.toInt();
      setState(() {
        _flashcardSubtests = subtests;
        _flashcardSubtestId = firstId;
        _loadingFlashcards = false;
      });
      if (firstId != null) await _loadFlashcards(firstId);
    } catch (error) {
      if (mounted) {
        setState(() {
          _flashcardError = 'Daftar subtes gagal dimuat: $error';
          _loadingFlashcards = false;
        });
      }
    }
  }

  Future<void> _loadFlashcards(int subtestId) async {
    final request = ++_flashcardRequest;
    setState(() {
      _loadingFlashcards = true;
      _flashcardError = null;
      _flashcardRows = [];
      _index = 0;
      _revealed = false;
    });
    try {
      final cards =
          _flashcardList(
            await ApiClient.getData('/flashcards?subtest_id=$subtestId'),
          )..sort(
            (a, b) => ((a['sort_order'] as num?)?.toInt() ?? 0).compareTo(
              (b['sort_order'] as num?)?.toInt() ?? 0,
            ),
          );
      if (mounted && request == _flashcardRequest) {
        setState(
          () => _flashcardRows = cards
              .where((row) => (row['subtest_id'] as num?)?.toInt() == subtestId)
              .toList(),
        );
      }
    } catch (error) {
      if (mounted && request == _flashcardRequest) {
        setState(() => _flashcardError = 'Flashcard gagal dimuat: $error');
      }
    } finally {
      if (mounted && request == _flashcardRequest) {
        setState(() => _loadingFlashcards = false);
      }
    }
  }

  Future<void> _loadMentor() async {
    try {
      final value = await ApiClient.getData(
        '/mentors/${widget.backendMentorId}',
      );
      if (mounted && value is Map) {
        setState(() => _mentor = value.map((k, v) => MapEntry('$k', v)));
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Profil mentor gagal dimuat: $error')),
        );
      }
    }
  }

  Future<void> _loadVideos() async {
    try {
      final value = await ApiClient.getData('/videos');
      if (mounted && value is List) {
        setState(() {
          _videos = value
              .whereType<Map>()
              .map((row) => row.map((k, v) => MapEntry('$k', v)))
              .toList();
          _videoError = null;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _videoError = error.toString());
    } finally {
      if (mounted) setState(() => _loadingVideos = false);
    }
  }

  Future<void> _recordVideoWatch() async {
    final id = widget.backendVideoId;
    if (id == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Video ini belum memiliki data backend.')),
      );
      return;
    }
    setState(() => _watching = true);
    try {
      await ApiClient.postData('/videos/$id/watch');
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Aktivitas menonton berhasil dicatat.')),
      );
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Video belum dapat dicatat: $error')),
        );
      }
    } finally {
      if (mounted) setState(() => _watching = false);
    }
  }

  Future<void> _loadAttempt() async {
    try {
      final value = await ApiClient.getData(
        '/tryouts/attempts/${widget.attemptId}',
      );
      if (mounted && value is Map) {
        setState(
          () => _attempt = value.map((key, value) => MapEntry('$key', value)),
        );
      }
    } catch (error) {
      if (mounted) setState(() => _attempt = {'error': error.toString()});
    }
  }

  @override
  void dispose() {
    _noteController.dispose();
    super.dispose();
  }

  String get _title =>
      widget.itemTitle ??
      switch (widget.kind) {
        FeaturePageKind.prediction => 'Prediksi Peluang',
        FeaturePageKind.videos => 'Video Materi',
        FeaturePageKind.module => 'Modul Belajar',
        FeaturePageKind.flashcards => 'Flashcard',
        FeaturePageKind.liveClasses => 'Live Class',
        FeaturePageKind.mentorProfile => 'Profil Mentor',
        FeaturePageKind.mentorBooking => 'Pesan Sesi Mentor',
        FeaturePageKind.studyNotes => 'Catatan Belajar',
        FeaturePageKind.progressStats => 'Statistik Belajar',
        FeaturePageKind.tryoutReview => 'Hasil Tryout',
      };

  String get _subtitle => switch (widget.kind) {
    FeaturePageKind.prediction =>
      'Buat strategi target kampus berdasarkan progres belajarmu.',
    FeaturePageKind.videos =>
      'Belajar lewat video singkat yang disusun untuk persiapan ujian.',
    FeaturePageKind.module =>
      'Ringkasan materi, tujuan belajar, dan latihan terarah.',
    FeaturePageKind.flashcards =>
      'Ulang konsep penting dengan sesi kartu singkat.',
    FeaturePageKind.liveClasses =>
      'Jadwal kelas interaktif dan pembahasan bersama mentor.',
    FeaturePageKind.mentorProfile =>
      widget.description ?? 'Mentor pendamping persiapan ujian.',
    FeaturePageKind.mentorBooking =>
      widget.description ?? 'Pilih mentor dan rencanakan sesi belajarmu.',
    FeaturePageKind.studyNotes =>
      'Simpan evaluasi singkat agar langkah belajar berikutnya lebih jelas.',
    FeaturePageKind.progressStats =>
      'Lihat ringkasan kemampuan dan area yang perlu diperkuat.',
    FeaturePageKind.tryoutReview => 'Ringkasan hasil dan rekomendasi evaluasi.',
  };

  @override
  Widget build(BuildContext context) {
    if (widget.kind == FeaturePageKind.videos && _loadingVideos) {
      return const Scaffold(
        backgroundColor: DS.pageBackground,
        body: SafeArea(
          child: AppLoadingIndicator(message: 'Memuat video belajar...'),
        ),
      );
    }

    return AppHeaderScaffold(
      title: _title,
      subtitle: _subtitle,
      children: [
        switch (widget.kind) {
          FeaturePageKind.prediction => const PtnPredictionScreen(),
          FeaturePageKind.videos => _videoList(),
          FeaturePageKind.module => _module(),
          FeaturePageKind.flashcards => _flashcards(),
          FeaturePageKind.liveClasses => _liveClasses(),
          FeaturePageKind.mentorProfile => _mentorProfile(),
          FeaturePageKind.mentorBooking => _mentorBooking(),
          FeaturePageKind.studyNotes => _studyNotes(),
          FeaturePageKind.progressStats => _progressStats(),
          FeaturePageKind.tryoutReview => _tryoutReview(),
        },
      ],
    );
  }

  Widget _surface({
    required Widget child,
    EdgeInsets padding = const EdgeInsets.all(16),
  }) => Container(
    padding: padding,
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: DS.borderSoft),
      boxShadow: DS.cardShadow,
    ),
    child: child,
  );

  Widget _eyebrow(String text) =>
      Text(text.toUpperCase(), style: DS.label.copyWith(letterSpacing: 1.1));

  Widget _metric(String label, String value) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: DS.primarySoft,
      borderRadius: BorderRadius.circular(13),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: DS.caption),
        Text(value, style: DS.heading.copyWith(color: DS.primary)),
      ],
    ),
  );

  String? _youtubeId(Map<String, dynamic> row) {
    final direct = row['video_id']?.toString().trim();
    final pattern = RegExp(r'^[a-zA-Z0-9_-]{11}$');
    if (direct != null && pattern.hasMatch(direct)) return direct;
    for (final value in [
      row['embed_url'],
      row['youtube_url'],
      row['youtube_link'],
      row['url'],
    ]) {
      final uri = Uri.tryParse(value?.toString() ?? '');
      if (uri == null || !{'https', 'http'}.contains(uri.scheme)) continue;
      final host = uri.host.toLowerCase();
      String? id;
      if (host == 'youtu.be' || host == 'www.youtu.be') {
        id = uri.pathSegments.isEmpty ? null : uri.pathSegments.first;
      } else if ({
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'youtube-nocookie.com',
        'www.youtube-nocookie.com',
      }.contains(host)) {
        if (uri.path == '/watch') {
          id = uri.queryParameters['v'];
        } else if (uri.pathSegments.length >= 2 &&
            {'embed', 'shorts', 'live'}.contains(uri.pathSegments.first)) {
          id = uri.pathSegments[1];
        }
      }
      if (id != null && pattern.hasMatch(id)) return id;
    }
    return null;
  }

  Widget _videoThumbnail(Map<String, dynamic>? row, IconData fallbackIcon) {
    final id = row == null ? null : _youtubeId(row);
    return ClipRRect(
      borderRadius: BorderRadius.circular(13),
      child: SizedBox(
        width: 82,
        height: 70,
        child: id == null
            ? _thumbnailFallback(fallbackIcon)
            : Image.network(
                'https://i.ytimg.com/vi/$id/hqdefault.jpg',
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) =>
                    _thumbnailFallback(fallbackIcon),
              ),
      ),
    );
  }

  Widget _thumbnailFallback(IconData icon) => ColoredBox(
    color: DS.primarySoft,
    child: Center(child: Icon(icon, color: DS.primary, size: 30)),
  );

  bool _isVideoPremium(Map<String, dynamic>? row) =>
      row != null &&
      (row['access_level']?.toString().toLowerCase() == 'premium' ||
          row['is_premium'] == true ||
          row['is_premium'] == 1);

  bool _isVideoLocked(Map<String, dynamic>? row, bool isUserPremium) =>
      (row?['is_locked'] == true) || (_isVideoPremium(row) && !isUserPremium);

  void _openMembershipForLockedVideo() {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        const SnackBar(
          content: Text(
            'Video ini khusus akun Premium. Upgrade untuk menonton.',
          ),
        ),
      );
    AppNav.membership(context);
  }

  Widget _lockedVideoCard() => _surface(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: const BoxDecoration(
                color: DS.premiumSoft,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.lock_outline_rounded,
                color: DS.premiumText,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.itemTitle ?? 'Video Premium',
                    style: DS.cardTitle,
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Video ini khusus untuk pengguna Premium. Berlangganan untuk membuka seluruh video pembahasan.',
                    style: DS.caption,
                  ),
                ],
              ),
            ),
          ],
        ),
        AppActionButton(
          label: 'Upgrade ke Premium',
          onPressed: () => AppNav.membership(context),
        ),
      ],
    ),
  );

  Widget _videoList() {
    final isUserPremium = context.watch<CurrentUserProvider>().isPremium;
    final fallback = [
      (
        'Strategi Cepat Penalaran Matematika',
        '12 menit · Dasar',
        Icons.functions,
      ),
      (
        'Membaca Grafik dan Tabel',
        '18 menit · Menengah',
        Icons.bar_chart_rounded,
      ),
      (
        'Pola Bilangan untuk UTBK',
        '15 menit · Menengah',
        Icons.grid_4x4_rounded,
      ),
    ];
    final apiItems = _videos
        .where(
          (row) => widget.itemTitle == null || row['title'] == widget.itemTitle,
        )
        .toList();
    final activeVideoRow = widget.itemTitle == null
        ? null
        : _videos.cast<Map<String, dynamic>?>().firstWhere(
            (row) =>
                row != null &&
                ((widget.backendVideoId != null &&
                        (row['id'] as num?)?.toInt() ==
                            widget.backendVideoId) ||
                    row['title']?.toString() == widget.itemTitle),
            orElse: () => null,
          );
    final activeVideoLocked = _isVideoLocked(activeVideoRow, isUserPremium);
    final items = apiItems.isEmpty
        ? fallback
        : apiItems
              .map(
                (row) => (
                  row['title']?.toString() ?? 'Video',
                  '${row['duration_minutes'] ?? 0} menit · ${row['subject'] ?? 'Materi'}',
                  Icons.play_circle_outline,
                ),
              )
              .toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (_videoError != null)
          _surface(
            child: Row(
              children: [
                const Icon(Icons.info_outline_rounded, color: DS.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Video server belum dapat dimuat. Rekomendasi lokal ditampilkan.',
                    style: DS.caption,
                  ),
                ),
                IconButton(
                  tooltip: 'Coba muat ulang',
                  onPressed: () {
                    setState(() {
                      _loadingVideos = true;
                      _videoError = null;
                    });
                    _loadVideos();
                  },
                  icon: const Icon(Icons.refresh_rounded, color: DS.primary),
                ),
              ],
            ),
          ),
        if (widget.itemTitle != null)
          activeVideoLocked ? _lockedVideoCard() : _videoPlayerCard(),
        _surface(
          child: Row(
            children: [
              const Icon(Icons.auto_awesome, color: DS.primary),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  widget.itemTitle == null
                      ? 'Lanjutkan belajar dalam sesi singkat.'
                      : 'Rangkaian video untuk ${widget.itemTitle}.',
                  style: DS.body,
                ),
              ),
            ],
          ),
        ),
        for (final (index, item) in items.indexed)
          Builder(
            builder: (context) {
              final row = apiItems.isEmpty ? null : apiItems[index];
              final isPremium = _isVideoPremium(row);
              final isLocked = _isVideoLocked(row, isUserPremium);
              void openVideo() {
                if (isLocked) {
                  _openMembershipForLockedVideo();
                  return;
                }
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => FeaturePagesScreen(
                      kind: FeaturePageKind.videos,
                      itemTitle: item.$1,
                      backendVideoId: row == null
                          ? null
                          : (row['id'] as num?)?.toInt(),
                      videoUrl: row == null
                          ? null
                          : (row['embed_url'] ??
                                    row['youtube_url'] ??
                                    row['youtube_link'] ??
                                    row['url'])
                                ?.toString(),
                      playerUrl: row?['player_url']?.toString(),
                    ),
                  ),
                );
              }

              return InkWell(
                borderRadius: BorderRadius.circular(18),
                onTap: openVideo,
                child: _surface(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      _videoThumbnail(row, item.$3),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                AppPill(
                                  label: isPremium ? 'Premium' : 'Gratis',
                                  tone: isPremium
                                      ? AppPillTone.premium
                                      : AppPillTone.info,
                                  fontWeight: FontWeight.w500,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 3,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  'Video',
                                  style: DS.caption.copyWith(
                                    fontSize: 11,
                                    height: 1.2,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(item.$1, style: DS.cardTitle),
                            const SizedBox(height: 5),
                            Text(item.$2, style: DS.caption),
                          ],
                        ),
                      ),
                      IconButton(
                        tooltip: isLocked ? 'Khusus Premium' : 'Buka video',
                        onPressed: openVideo,
                        icon: Icon(
                          isLocked
                              ? Icons.lock_outline_rounded
                              : Icons.play_circle_outline,
                          color: isLocked ? DS.premiumText : DS.primary,
                          size: isLocked ? 26 : 30,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
      ],
    );
  }

  Widget _videoPlayerCard() => _surface(
    child: _InlineYoutubePlayer(
      title: _title,
      videoUrl: widget.videoUrl,
      playerUrl: widget.playerUrl,
      onWatch: _recordVideoWatch,
      watching: _watching,
    ),
  );
  Widget _module() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 14,
    children: [
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: DS.primarySoft,
                borderRadius: BorderRadius.circular(15),
              ),
              child: const Icon(
                Icons.menu_book_rounded,
                color: DS.primary,
                size: 28,
              ),
            ),
            _eyebrow('Modul belajar'),
            Text(_title, style: DS.heading),
            Text(
              widget.description ?? 'Pahami konsep inti, lihat contoh, lalu kerjakan soal untuk menguji pemahaman.',
              style: DS.body,
            ),
            const Wrap(
              spacing: 8,
              children: [
                _Tag(text: '4 bab'),
                _Tag(text: '25 menit'),
                _Tag(text: 'Dasar–Menengah'),
              ],
            ),
          ],
        ),
      ),
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 4,
          children: [
            Text('Isi modul', style: DS.sectionTitle),
            for (final (i, item) in [
              'Konsep dasar dan istilah penting',
              'Contoh soal bertahap',
              'Strategi menjawab cepat',
              'Latihan pemahaman',
            ].indexed)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  radius: 16,
                  backgroundColor: DS.primarySoft,
                  child: Text('${i + 1}', style: DS.label),
                ),
                title: Text(item, style: DS.cardTitle),
                trailing: const Icon(
                  Icons.chevron_right,
                  color: DS.textSecondary,
                ),
                onTap: () => setState(() => _index = i),
              ),
          ],
        ),
      ),
      AppActionButton(
        label: _joined ? 'Modul ditambahkan' : 'Mulai modul',
        onPressed: () => setState(() => _joined = true),
      ),
    ],
  );

  Widget _flashcards() {
    final current = _flashcardSubtests.where(
      (row) => (row['subtest_id'] as num?)?.toInt() == _flashcardSubtestId,
    );
    final topic = current.isEmpty
        ? 'Pilih subtes'
        : '${current.first['subtest_name']}';
    final count = _flashcardRows.length;
    final card = count == 0 ? null : _flashcardRows[_index % count];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 14,
      children: [
        if (_loadingFlashcards)
          const AppLoadingIndicator(size: 26, message: 'Memuat flashcard...'),
        if (_flashcardError != null)
          Text(_flashcardError!, style: DS.caption.copyWith(color: DS.danger)),
        _surface(
          child: DropdownButtonFormField<int>(
            isExpanded: true,
            initialValue: _flashcardSubtestId,
            decoration: const InputDecoration(
              labelText: 'Pilih subtes flashcard',
            ),
            items: [
              for (final row in _flashcardSubtests)
                if (row['subtest_id'] is num)
                  DropdownMenuItem(
                    value: (row['subtest_id'] as num).toInt(),
                    child: Text(
                      '${row['subtest_name']} (${row['card_count'] ?? 0})',
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
            ],
            onChanged: (id) {
              if (id == null || id == _flashcardSubtestId) return;
              setState(() => _flashcardSubtestId = id);
              _loadFlashcards(id);
            },
          ),
        ),
        if (!_loadingFlashcards &&
            _flashcardError == null &&
            _flashcardSubtests.isEmpty)
          const Text(
            'Belum ada subtes flashcard yang tersedia.',
            style: DS.body,
          ),
        if (!_loadingFlashcards &&
            _flashcardSubtestId != null &&
            count == 0 &&
            _flashcardError == null)
          const Text('Belum ada flashcard untuk subtes ini.', style: DS.body),
        if (card != null) ...[
          _surface(
            child: Text(
              '$topic - Kartu ${_index + 1} dari $count',
              style: DS.cardTitle,
            ),
          ),
          GestureDetector(
            onTap: () => setState(() => _revealed = !_revealed),
            child: Container(
              height: 270,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFF0A6FAF), Color(0xFF148A82)],
                ),
                borderRadius: BorderRadius.circular(24),
                boxShadow: DS.cardShadow,
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    _revealed ? Icons.lightbulb_outline : Icons.quiz_outlined,
                    color: Colors.white,
                    size: 36,
                  ),
                  const SizedBox(height: 18),
                  Text(
                    '${_revealed ? card['answer'] : card['question']}',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 20,
                      height: 1.45,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    _revealed
                        ? 'KETUK UNTUK MELIHAT PERTANYAAN'
                        : 'KETUK KARTU UNTUK MELIHAT JAWABAN',
                    style: const TextStyle(
                      color: Color(0xCCFFFFFF),
                      fontSize: 10,
                      letterSpacing: 1.1,
                    ),
                  ),
                ],
              ),
            ),
          ),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => setState(() {
                    _index = (_index + 1) % count;
                    _revealed = false;
                  }),
                  icon: const Icon(Icons.replay),
                  label: const Text('Ulangi'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  onPressed: () => setState(() {
                    _index = (_index + 1) % count;
                    _revealed = false;
                  }),
                  icon: const Icon(Icons.check),
                  label: const Text('Sudah paham'),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _liveClasses() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 12,
    children: [
      _surface(
        child: Row(
          children: [
            const Icon(
              Icons.calendar_month_outlined,
              color: DS.primary,
              size: 28,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text('Kelas pilihan minggu ini', style: DS.sectionTitle),
            ),
          ],
        ),
      ),
      for (final item in [
        (
          'Pembahasan Penalaran Matematika',
          'Hari ini · 19.00 WIB',
          'Mister Ryan',
        ),
        ('Strategi SNBT: Literasi Indonesia', 'Besok · 16.00 WIB', 'Kak Alfi'),
        ('Bedah Tryout Kuantitatif', 'Jumat · 19.30 WIB', 'Prof. Ojan'),
      ])
        _surface(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 10,
            children: [
              Row(
                children: [
                  const Icon(Icons.videocam_outlined, color: DS.primary),
                  const SizedBox(width: 8),
                  Expanded(child: Text(item.$1, style: DS.cardTitle)),
                ],
              ),
              Text('${item.$2}  ·  ${item.$3}', style: DS.caption),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton(
                  onPressed: () => setState(() => _joined = !_joined),
                  child: Text(_joined ? 'Terdaftar · batal' : 'Daftar kelas'),
                ),
              ),
            ],
          ),
        ),
      if (_joined)
        _surface(
          child: const Row(
            children: [
              Icon(Icons.check_circle, color: DS.success),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Pendaftaran tersimpan di perangkat ini.',
                  style: DS.body,
                ),
              ),
            ],
          ),
        ),
    ],
  );

  Widget _mentorProfile() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 14,
    children: [
      _surface(
        child: Column(
          children: [
            CircleAvatar(
              radius: 42,
              backgroundColor: DS.primarySoft,
              backgroundImage:
                  _mentor?['photo_url'] is String &&
                      '${_mentor!['photo_url']}'.startsWith('http')
                  ? NetworkImage('${_mentor!['photo_url']}')
                  : widget.imagePath == null
                  ? null
                  : AssetImage(widget.imagePath!),
              child: widget.imagePath == null && _mentor?['photo_url'] == null
                  ? const Icon(Icons.person, color: DS.primary, size: 42)
                  : null,
            ),
            const SizedBox(height: 12),
            Text(_title, textAlign: TextAlign.center, style: DS.heading),
            Text(
              '${_mentor?['university'] ?? 'Mentor akademik'}${_mentor?['major'] == null ? '' : ' • ${_mentor!['major']}'}',
              style: DS.body,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              _mentor?['bio']?.toString() ?? widget.description ?? 'Pendamping belajar dengan fokus pada strategi ujian dan penguatan konsep.',
              textAlign: TextAlign.center,
              style: DS.body,
            ),
          ],
        ),
      ),
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            Text('Keahlian', style: DS.sectionTitle),
            Text(
              (_mentor?['subjects'] is List
                      ? (_mentor!['subjects'] as List).join(' • ')
                      : null) ??
                  widget.description ??
                  'Belum ada keahlian yang dicantumkan.',
              style: DS.body,
            ),
          ],
        ),
      ),
      if (_mentor?['upcoming_sessions'] is List)
        for (final session
            in (_mentor!['upcoming_sessions'] as List).whereType<Map>())
          _surface(
            child: Text(
              '${session['title'] ?? 'Sesi'} • ${session['label'] ?? ''}\n${session['meeting_url'] ?? 'Tautan sesi belum tersedia'}',
              style: DS.body,
            ),
          ),
    ],
  );

  Widget _mentorBooking() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 14,
    children: [
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 10,
          children: [
            _eyebrow('Mentor pilihan'),
            Text(_title, style: DS.heading),
            const Text(
              'Pilih waktu yang tersedia untuk sesi konsultasi belajar.',
              style: DS.body,
            ),
          ],
        ),
      ),
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Pilih jadwal', style: DS.sectionTitle),
            for (final (i, time) in [
              'Hari ini · 19.00–19.30',
              'Besok · 16.00–16.30',
              'Jumat · 19.30–20.00',
            ].indexed)
              InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => setState(() => _index = i),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Row(
                    children: [
                      Icon(
                        _index == i
                            ? Icons.radio_button_checked
                            : Icons.radio_button_unchecked,
                        color: _index == i ? DS.primary : DS.textSecondary,
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(time, style: DS.body)),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
      AppActionButton(
        label: _joined ? 'Permintaan terkirim' : 'Konfirmasi permintaan',
        onPressed: () => setState(() => _joined = true),
      ),
      if (_joined)
        _surface(
          child: const Text(
            'Permintaan sesi tercatat. Mentor akan menghubungi kamu untuk konfirmasi.',
            style: DS.body,
          ),
        ),
    ],
  );

  Future<void> _saveNote() async {
    final note = _noteController.text.trim();
    if (note.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Tulis catatan terlebih dahulu.')),
      );
      return;
    }
    if (_savingNote) return;
    setState(() {
      _savingNote = true;
      _notesError = null;
    });
    try {
      final response = await ApiClient.postData(
        '/notes',
        body: {'content': note},
      );
      final notes = _noteRows(response);
      if (notes.isEmpty) {
        throw const ApiException('Backend tidak mengembalikan catatan.');
      }
      if (!mounted) return;
      setState(() {
        _notes = notes;
        _notesError = null;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Catatan berhasil disimpan.')),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _notesError = error.toString());
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Catatan gagal disimpan: $error')));
    } finally {
      if (mounted) setState(() => _savingNote = false);
    }
  }

  Widget _studyNotes() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 14,
    children: [
      if (_loadingNotes)
        const AppLoadingIndicator(size: 26, message: 'Memuat catatan...'),
      if (_notesError != null)
        _surface(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text(
                'Catatan belum dapat dimuat: $_notesError',
                style: DS.caption.copyWith(color: DS.danger),
              ),
              TextButton.icon(
                onPressed: _loadingNotes ? null : _loadNotes,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Coba lagi'),
              ),
            ],
          ),
        ),
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            const Text('Apa yang ingin kamu ingat?', style: DS.sectionTitle),
            TextField(
              controller: _noteController,
              maxLines: 5,
              decoration: InputDecoration(
                hintText: 'Contoh: Ulangi konsep peluang dan latihan 10 soal sebelum tryout berikutnya.',
                filled: true,
                fillColor: DS.pageBackground,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: DS.borderSoft),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: DS.borderSoft),
                ),
              ),
            ),
            AppActionButton(
              label: _savingNote ? 'Menyimpan...' : 'Simpan catatan',
              leading: _savingNote
                  ? const SizedBox.square(
                      dimension: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : null,
              onPressed: _savingNote ? null : _saveNote,
            ),
          ],
        ),
      ),
      if (!_loadingNotes && _notes.isEmpty && _notesError == null)
        _surface(
          child: const Text(
            'Belum ada catatan belajar tersimpan.',
            style: DS.body,
          ),
        ),
      for (final note in _notes)
        _surface(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 6,
            children: [
              const Text('Catatan tersimpan', style: DS.label),
              Text(_noteContent(note), style: DS.body),
              if (note['updated_at'] != null)
                Text('${note['updated_at']}', style: DS.caption),
            ],
          ),
        ),
    ],
  );

  String _insightText(dynamic value) {
    if (value is String) return value;
    if (value is Map) {
      for (final key in ['formatted_text', 'text']) {
        final text = value[key];
        if (text is String && text.trim().isNotEmpty) return text;
      }
      final sections = <String>[];
      final summary = value['summary'] ?? value['overview'];
      if (summary is String && summary.trim().isNotEmpty) {
        sections.add(summary.trim());
      }
      for (final entry in {
        'strengths': 'Kekuatan',
        'weaknesses': 'Perlu ditingkatkan',
        'recommendations': 'Rekomendasi',
        'next_steps': 'Langkah berikutnya',
      }.entries) {
        final items = value[entry.key];
        if (items is List && items.isNotEmpty) {
          sections.add(
            '${entry.value}:\n${items.map((item) => '• $item').join('\n')}',
          );
        }
      }
      if (sections.isNotEmpty) return sections.join('\n\n');
    }
    return 'Belum ada narasi analisis belajar.';
  }

  String _formatStatistic(dynamic value) {
    final number = value is num ? value : num.tryParse('$value');
    if (number == null) return '—';
    return number == number.roundToDouble()
        ? number.toInt().toString()
        : number.toStringAsFixed(1);
  }

  List<Map<String, dynamic>> get _masteryRows {
    final raw = _studyStats?['subtest_mastery'];
    return raw is List
        ? raw.whereType<Map>().map(_map).toList()
        : <Map<String, dynamic>>[];
  }

  Widget _masteryRow(Map<String, dynamic> item) {
    final percent =
        num.tryParse(
          '${item['mastery_percent'] ?? item['accuracy_percent'] ?? 0}',
        ) ??
        0;
    final progress = (percent / 100).clamp(0, 1).toDouble();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                item['subtest_name']?.toString() ?? 'Subtes',
                style: DS.body,
              ),
            ),
            Text('${percent.round()}%', style: DS.label),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(7),
          child: LinearProgressIndicator(
            value: progress,
            minHeight: 8,
            color: percent >= 70 ? const Color(0xFF138A72) : DS.primary,
            backgroundColor: DS.primarySoft,
          ),
        ),
      ],
    );
  }

  Widget _progressStats() => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 14,
    children: [
      AppActionButton(
        label: _loadingInsight
            ? 'Menyusun analisis...'
            : 'Buat analisis belajar AI',
        onPressed: _loadingInsight ? null : _generateStudyInsight,
      ),
      if (_studyInsight != null)
        _surface(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text('Rekomendasi belajarmu', style: DS.sectionTitle),
              Text(_insightText(_studyInsight), style: DS.body),
            ],
          ),
        ),
      if (_loadingStudyStats)
        const AppLoadingIndicator(size: 26, message: 'Memuat statistik...'),
      if (_studyStatsError != null)
        _surface(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Text(
                'Statistik belajar belum dapat dimuat: $_studyStatsError',
                style: DS.caption.copyWith(color: DS.danger),
              ),
              TextButton.icon(
                onPressed: _loadingStudyStats ? null : _loadStudyStats,
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Coba lagi'),
              ),
            ],
          ),
        ),
      _surface(
        child: Row(
          children: [
            Expanded(
              child: _metric(
                'Skor tryout',
                _formatStatistic(_studyStats?['average_tryout_score']),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _metric(
                'Konsistensi',
                _studyStats == null
                    ? '—'
                    : '${_formatStatistic(_studyStats?['consistency_days'])} hari',
              ),
            ),
          ],
        ),
      ),
      _surface(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 16,
          children: [
            Text('Penguasaan subtes', style: DS.sectionTitle),
            if (!_loadingStudyStats &&
                _studyStatsError == null &&
                _masteryRows.isEmpty)
              const Text('Belum ada data penguasaan subtes.', style: DS.body),
            for (final item in _masteryRows) _masteryRow(item),
          ],
        ),
      ),
    ],
  );

  Map<String, List<Map<String, dynamic>>> _groupReviewBySubtest(
    List<Map<String, dynamic>> review,
  ) {
    const fallback = [
      'Penalaran Umum',
      'Pengetahuan dan Pemahaman Umum',
      'Pemahaman Bacaan dan Menulis',
      'Pengetahuan Kuantitatif',
      'Literasi Bahasa Indonesia',
      'Literasi Bahasa Inggris',
      'Penalaran Matematika',
    ];
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final question in review) {
      final id = int.tryParse('${question['subtest_id']}');
      final name = question['subtest_name']?.toString().trim();
      final label = name != null && name.isNotEmpty
          ? name
          : id != null && id >= 1 && id <= fallback.length
          ? fallback[id - 1]
          : question['subject']?.toString() ?? 'Subtes';
      grouped.putIfAbsent(label, () => []).add(question);
    }
    return grouped;
  }

  Widget _tryoutReview() {
    final review = _attempt?['review'] is List
        ? (_attempt!['review'] as List)
              .whereType<Map>()
              .map((row) => row.map((k, v) => MapEntry('$k', v)))
              .toList()
        : <Map<String, dynamic>>[];
    final score = _attempt?['score']?.toString() ?? '-';
    final correct = (_attempt?['correct_count'] as num?)?.toInt() ?? 0;
    final total = (_attempt?['total_questions'] as num?)?.toInt() ?? 0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 14,
      children: [
        if (widget.attemptId != null && _attempt == null)
          const AppLoadingIndicator(
            size: 26,
            message: 'Memuat hasil tryout...',
          ),
        if (_attempt?['error'] case final String error)
          _surface(
            child: Text('Hasil belum dapat dimuat: $error', style: DS.body),
          ),
        if (_attempt != null && _attempt!['error'] == null) ...[
          _surface(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 10,
              children: [
                _eyebrow('Hasil tryout'),
                Text(_title, style: DS.heading),
                Row(
                  children: [
                    Expanded(child: _metric('Skor', score)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _metric('Jawaban benar', '$correct/$total'),
                    ),
                  ],
                ),
                Text(
                  'Dikirim: ${_attempt!['submitted_at'] ?? '-'}',
                  style: DS.caption,
                ),
              ],
            ),
          ),
          _surface(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                const Text('Cek soal per subtes', style: DS.sectionTitle),
                if (review.isEmpty)
                  const Text(
                    'Rincian jawaban tidak tersedia.',
                    style: DS.caption,
                  ),
                for (final entry in _groupReviewBySubtest(review).entries)
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DS.pageBackground,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: DS.borderSoft),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 8,
                      children: [
                        Text(entry.key, style: DS.cardTitle),
                        Text(
                          '${entry.value.where((q) => q['is_correct'] == true).length} benar dari ${entry.value.length} soal',
                          style: DS.caption,
                        ),
                        OutlinedButton.icon(
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => ReviewQuestionsScreen(
                                title: entry.key,
                                questions: entry.value,
                              ),
                            ),
                          ),
                          icon: const Icon(Icons.quiz_outlined),
                          label: const Text('Lihat soal'),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
        if (_attempt == null && widget.attemptId == null)
          _surface(
            child: Text(
              'Hasil untuk $_title belum memiliki tautan riwayat dari backend.',
              style: DS.body,
            ),
          ),
      ],
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag({required this.text});
  final String text;
  @override
  Widget build(BuildContext context) => Chip(
    label: Text(text, style: DS.caption),
    visualDensity: VisualDensity.compact,
    backgroundColor: DS.primarySoft,
    side: BorderSide.none,
  );
}

class _InlineYoutubePlayer extends StatefulWidget {
  const _InlineYoutubePlayer({
    required this.title,
    required this.videoUrl,
    required this.playerUrl,
    required this.onWatch,
    required this.watching,
  });
  final String title;
  final String? videoUrl;
  final String? playerUrl;
  final VoidCallback onWatch;
  final bool watching;
  @override
  State<_InlineYoutubePlayer> createState() => _InlineYoutubePlayerState();
}

class _InlineYoutubePlayerState extends State<_InlineYoutubePlayer> {
  WebViewController? _controller;

  @override
  void initState() {
    super.initState();
    final playerUri = Uri.tryParse(widget.playerUrl ?? '');
    if (playerUri == null || !playerUri.hasScheme) return;
    final playerPath = playerUri.path;
    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(Colors.black)
      ..setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) {
            final uri = Uri.tryParse(request.url);
            final allowed =
                !request.isMainFrame ||
                (uri != null &&
                    uri.scheme == 'https' &&
                    uri.host == playerUri.host &&
                    uri.path == playerPath);
            return allowed
                ? NavigationDecision.navigate
                : NavigationDecision.prevent;
          },
        ),
      );
    _controller = controller;
    final platform = controller.platform;
    if (platform is AndroidWebViewController) {
      platform.setMediaPlaybackRequiresUserGesture(false);
    }
    controller.loadRequest(playerUri);
  }

  @override
  void dispose() {
    _controller?.clearCache();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: 12,
    children: [
      if (_controller != null)
        AspectRatio(
          aspectRatio: 16 / 9,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: WebViewWidget(controller: _controller!),
          ),
        )
      else
        Container(
          height: 190,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: const Color(0xFFEAF7FF),
            borderRadius: BorderRadius.circular(16),
          ),
          child: const Text('Player video belum tersedia.'),
        ),
      Text(widget.title, style: DS.heading),
      AppActionButton(
        label: widget.watching ? 'Mencatat...' : 'Tandai sudah ditonton',
        onPressed: widget.watching ? null : widget.onWatch,
      ),
    ],
  );
}
