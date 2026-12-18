import 'package:flutter/material.dart';

import '../../../app/app_nav.dart';
import '../../../core/constants/design_tokens.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../profile/widgets/profile_popup.dart';
import '../models/progress_models.dart';
import '../widgets/progress_hero.dart';
import '../widgets/progress_trend_card.dart';
import '../widgets/tryout_history_card.dart';
import '../widgets/tryout_stats_card.dart';

class ProgressScreen extends StatefulWidget {
  const ProgressScreen({super.key});

  @override
  State<ProgressScreen> createState() => _ProgressScreenState();
}

class _ProgressScreenState extends State<ProgressScreen> {
  Map<String, dynamic>? _overview;
  bool _loading = true;
  String? _loadError;
  int? _selectedAttemptId;
  List<Map<String, dynamic>> _selectedStatsRows = [];
  bool _statsLoading = false;
  String? _statsError;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry(key.toString(), value))
      : <String, dynamic>{};

  num _number(dynamic value) =>
      value is num ? value : num.tryParse('$value') ?? 0;

  String? _formatDateLabel(String? value) {
    if (value == null || value.trim().isEmpty) return null;
    final parsed = DateTime.tryParse(value);
    if (parsed == null) return value;
    final date = parsed.toLocal();
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    final hour = date.hour.toString().padLeft(2, '0');
    final minute = date.minute.toString().padLeft(2, '0');
    return '$day/$month/${date.year} · $hour:$minute';
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final result = _map(await ApiClient.getData('/progress/overview'));
      if (mounted) {
        setState(() {
          _overview = result;
          _loading = false;
          _loadError = null;
          final first = _selectableAttempts.isEmpty
              ? null
              : (_selectableAttempts.first['attempt_id'] as num).toInt();
          _selectedAttemptId = first;
        });
        if (_selectedAttemptId != null) _loadSelectedStats(_selectedAttemptId!);
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _overview = {};
          _loading = false;
          _loadError = 'Progres belum dapat dimuat: $error';
        });
      }
    }
  }

  List<Map<String, dynamic>> get _attemptRows => _overview?['tryouts'] is List
      ? (_overview!['tryouts'] as List)
            .map(_map)
            .where((x) => x.isNotEmpty)
            .toList()
      : <Map<String, dynamic>>[];

  List<Map<String, dynamic>> get _selectableAttempts {
    final seen = <int>{};
    return _attemptRows.where((row) {
      final id = row['attempt_id'];
      return id is num && seen.add(id.toInt());
    }).toList();
  }

  Future<void> _loadSelectedStats(int attemptId) async {
    setState(() {
      _statsLoading = true;
      _statsError = null;
      _selectedStatsRows = [];
    });
    try {
      final raw = _map(await ApiClient.getData('/tryouts/attempts/$attemptId'));
      final payload = raw['data'] is Map ? _map(raw['data']) : raw;
      final rows = payload['subtests'] ?? payload['stats'] ?? payload['data'];
      if (!mounted) return;
      setState(() {
        _selectedStatsRows = rows is List
            ? rows.whereType<Map>().map(_map).toList()
            : [];
        _statsLoading = false;
        if (_selectedStatsRows.isEmpty) {
          _statsError = 'Belum ada statistik subtes untuk tryout ini.';
        }
      });
    } catch (error) {
      if (mounted) {
        setState(() {
          _statsLoading = false;
          _statsError = 'Statistik belum dapat dimuat: $error';
        });
      }
    }
  }

  List<SubjectStat> get _selectedStats => _selectedStatsRows.map((row) {
    final total = _number(row['total'] ?? row['total_questions']);
    final correct = _number(
      row['correct'] ?? row['questions_correct'] ?? row['correct_count'],
    );
    final accuracy = row['accuracy_percent'] == null
        ? (total > 0 ? correct / total * 100 : 0)
        : _number(row['accuracy_percent']);
    return SubjectStat(
      code:
          '${row['subtest_name'] ?? row['subject'] ?? row['name'] ?? 'Subtes'}',
      topic: '${correct.round()} benar dari ${total.round()} soal',
      value: (accuracy / 100).clamp(0, 1).toDouble(),
      isStrong: accuracy >= 70,
    );
  }).toList();

  String get _selectedTryoutLabel {
    for (final row in _selectableAttempts) {
      if ((row['attempt_id'] as num).toInt() == _selectedAttemptId) {
        return row['title']?.toString() ?? 'Tryout';
      }
    }
    return _progressData.statsLabel;
  }

  ProgressData get _progressData {
    const fallback = ProgressData(
      userName: '',
      university: '',
      score: '0',
      streak: 0,
      latest: TryoutResult(label: '', score: 0, status: ''),
      history: [],
      statsLabel: '',
      stats: [],
      subtests: [],
    );
    final overview = _overview;
    if (overview == null) return fallback;
    final summary = _map(overview['summary']);
    final attempts = overview['tryouts'] is List
        ? (overview['tryouts'] as List)
              .map(_map)
              .where((x) => x.isNotEmpty)
              .toList()
        : <Map<String, dynamic>>[];
    final results = attempts.map((row) {
      final submitted = row['submitted_at']?.toString();
      final correct = (row['correct_count'] as num?)?.toInt() ?? 0;
      final total = (row['total_questions'] as num?)?.toInt() ?? 0;
      return TryoutResult(
        label: row['title']?.toString() ?? 'Tryout',
        score: (row['score'] as num?)?.round() ?? 0,
        status: 'Selesai',
        dateLabel: _formatDateLabel(submitted),
        summary: '$correct benar dari $total soal',
        attemptId: (row['attempt_id'] as num?)?.toInt(),
      );
    }).toList();
    final subjectRows = overview['subjects'] is List
        ? (overview['subjects'] as List)
              .map(_map)
              .where((x) => x.isNotEmpty)
              .toList()
        : <Map<String, dynamic>>[];
    final strengths = overview['strengths'] is List
        ? (overview['strengths'] as List).map((x) => '$x').toSet()
        : <String>{};
    final stats = subjectRows.map((row) {
      final accuracy = row['accuracy_percent'] as num?;
      final progress = row['progress_percent'] as num?;
      final name = row['subject']?.toString() ?? 'Subtes';
      return SubjectStat(
        code: name,
        topic: accuracy == null
            ? 'Belum ada jawaban'
            : '${row['questions_correct'] ?? 0} benar dari ${row['questions_answered'] ?? 0} soal',
        value: ((accuracy ?? progress ?? 0) / 100).clamp(0, 1).toDouble(),
        isStrong: strengths.contains(name),
      );
    }).toList();
    final score = results.isEmpty ? fallback.score : '${results.first.score}';
    return ProgressData(
      userName: fallback.userName,
      university: fallback.university,
      score: '${summary['total_points'] ?? score}',
      streak: (summary['streak_days'] as num?)?.toInt() ?? 0,
      latest: results.isEmpty ? fallback.latest : results.first,
      history: results.length < 2 ? const [] : results.skip(1).toList(),
      statsLabel: results.isEmpty ? 'Progres' : results.first.label,
      stats: stats,
      subtests: const [],
      notes: fallback.notes,
    );
  }

  @override
  Widget build(BuildContext context) {
    final data = _progressData;
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          SliverPersistentHeader(
            pinned: true,
            delegate: _PinnedProgressHeaderDelegate(
              child: ProgressHero(
                data: data,
                onAvatarTap: () => showProfilePopup(context),
                onCreateNote: () => AppNav.studyNotes(context),
                onOpenStats: () => AppNav.progressStats(context),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                DS.screenPadding,
                16,
                DS.screenPadding,
                104,
              ),
              child: Column(
                spacing: 16,
                children: [
                  if (_loading)
                    const Padding(
                      padding: EdgeInsets.all(32),
                      child: CircularProgressIndicator(),
                    )
                  else if (_loadError != null)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: DS.borderSoft),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: 10,
                        children: [
                          Text(_loadError!, style: DS.body),
                          TextButton.icon(
                            onPressed: () {
                              setState(() {
                                _loading = true;
                                _loadError = null;
                              });
                              _load();
                            },
                            icon: const Icon(Icons.refresh),
                            label: const Text('Coba lagi'),
                          ),
                        ],
                      ),
                    )
                  else if (_attemptRows.isEmpty)
                    _emptyProgress(context)
                  else ...[
                    if (_attemptRows.isNotEmpty)
                      TryoutHistoryCard(
                        latest: data.latest,
                        history: data.history,
                        onOpen: (result) => AppNav.tryoutReview(
                          context,
                          title: result.label,
                          attemptId: result.attemptId,
                        ),
                      ),
                    ProgressTrendCard(
                      title: 'Tren skor tryout',
                      subtitle:
                          'Perubahan skor dari tryout yang sudah diselesaikan.',
                      points: [
                        for (final (index, row)
                            in _attemptRows.reversed.indexed)
                          TrendPoint(
                            label: 'TO-${index + 1}',
                            value: ((row['score'] as num?)?.toDouble() ?? 0),
                          ),
                      ],
                      emptyMessage: 'Belum ada hasil tryout untuk ditampilkan.',
                    ),
                    if (_selectableAttempts.isNotEmpty) ...[
                      DropdownButtonFormField<int>(
                        key: ValueKey(_selectedAttemptId),
                        initialValue: _selectedAttemptId,
                        isExpanded: true,
                        decoration: InputDecoration(
                          labelText: 'Pilih tryout untuk statistik',
                          prefixIcon: const Icon(Icons.bar_chart_outlined),
                          filled: true,
                          fillColor: Colors.white,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: const BorderSide(color: DS.borderSoft),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: const BorderSide(color: DS.borderSoft),
                          ),
                        ),
                        items: [
                          for (final row in _selectableAttempts)
                            DropdownMenuItem(
                              value: (row['attempt_id'] as num).toInt(),
                              child: Text(
                                '${row['title'] ?? 'Tryout'}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                        ],
                        onChanged: (id) {
                          if (id != null && id != _selectedAttemptId) {
                            setState(() => _selectedAttemptId = id);
                            _loadSelectedStats(id);
                          }
                        },
                      ),
                      if (_statsLoading) const AppLoadingIndicator(size: 24),
                      if (_statsError != null && !_statsLoading)
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: DS.borderSoft),
                          ),
                          child: Text(_statsError!, style: DS.caption),
                        ),
                      if (_selectedStats.isNotEmpty)
                        TryoutStatsCard(
                          tryoutLabel: _selectedTryoutLabel,
                          stats: _selectedStats,
                          onOpen: () => AppNav.progressStats(context),
                        ),
                    ] else
                      const Text(
                        'Hasil tryout belum memiliki ID yang dapat ditampilkan.',
                        style: DS.caption,
                      ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _emptyProgress(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(24),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: DS.borderSoft),
      boxShadow: DS.cardShadow,
    ),
    child: Column(
      children: [
        Container(
          width: 76,
          height: 76,
          decoration: const BoxDecoration(
            color: DS.primarySoft,
            shape: BoxShape.circle,
          ),
          child: const Icon(
            Icons.insights_outlined,
            size: 38,
            color: DS.primary,
          ),
        ),
        const SizedBox(height: 14),
        Text(
          'Perjalanan belajarmu dimulai di sini',
          style: DS.sectionTitle,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 8),
        const Text(
          'Selesaikan tryout atau latihan soal. Hasil dan perkembanganmu akan tercatat di halaman ini.',
          style: DS.body,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 18),
        AppActionButton(
          label: 'Mulai tryout',
          onPressed: () => AppNav.tryouts(context),
          leading: const Icon(Icons.assignment_outlined, size: 18),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          onPressed: () => AppNav.practice(context, topic: 'Penalaran Umum'),
          icon: const Icon(Icons.menu_book_outlined),
          label: const Text('Mulai latihan soal'),
        ),
      ],
    ),
  );
}

class _PinnedProgressHeaderDelegate extends SliverPersistentHeaderDelegate {
  const _PinnedProgressHeaderDelegate({required this.child});
  final Widget child;
  static const double _extent = 242;
  @override
  double get minExtent => _extent;
  @override
  double get maxExtent => _extent;
  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) => child;
  @override
  bool shouldRebuild(_PinnedProgressHeaderDelegate oldDelegate) =>
      oldDelegate.child != child;
}
