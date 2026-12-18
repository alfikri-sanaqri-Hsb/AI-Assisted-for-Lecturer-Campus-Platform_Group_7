import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../app/app_nav.dart';
import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_filter_chip.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../../core/widgets/app_section_card.dart';
import '../../profile/providers/current_user_provider.dart';
import '../models/learning_models.dart';
import '../services/recent_material_service.dart';
import '../utils/subject_name_matcher.dart';
import 'material_detail_screen.dart';

class MateriScreen extends StatefulWidget {
  const MateriScreen({super.key});

  @override
  State<MateriScreen> createState() => _MateriScreenState();
}

class _MateriScreenState extends State<MateriScreen> {
  List<Map<String, dynamic>> _materials = [];
  bool _loading = true;
  bool _showAllLessons = false;
  String _group = 'Semua';
  String? _loadError;
  List<Map<String, dynamic>> _progressRows = [];
  RecentMaterialReference? _recentMaterial;
  String? _recentMaterialError;

  static const _subjects = <_SubjectInfo>[
    _SubjectInfo('Penalaran Umum', 'TPS', Icons.psychology_alt_rounded),
    _SubjectInfo(
      'Pengetahuan & Pemahaman Umum',
      'TPS',
      Icons.menu_book_rounded,
    ),
    _SubjectInfo(
      'Kemampuan Memahami Bacaan dan Menulis',
      'TPS',
      Icons.edit_note_rounded,
    ),
    _SubjectInfo('Pengetahuan Kuantitatif', 'TPS', Icons.calculate_rounded),
    _SubjectInfo('Literasi Bahasa Indonesia', 'TPS', Icons.translate_rounded),
    _SubjectInfo('Literasi Bahasa Inggris', 'TPS', Icons.language_rounded),
    _SubjectInfo('Penalaran Matematika', 'TPS', Icons.functions_rounded),
    _SubjectInfo('Matematika Saintek', 'Saintek', Icons.square_foot_rounded),
    _SubjectInfo('Fisika', 'Saintek', Icons.bubble_chart_rounded),
    _SubjectInfo('Kimia', 'Saintek', Icons.science_rounded),
    _SubjectInfo('Biologi', 'Saintek', Icons.biotech_rounded),
    _SubjectInfo('Geografi', 'Soshum', Icons.public_rounded),
    _SubjectInfo('Sejarah', 'Soshum', Icons.history_edu_rounded),
    _SubjectInfo('Ekonomi', 'Soshum', Icons.trending_up_rounded),
    _SubjectInfo('Sosiologi', 'Soshum', Icons.groups_rounded),
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry(key.toString(), value))
      : <String, dynamic>{};

  Future<void> _load() async {
    await Future.wait([
      _loadMaterials(),
      _loadProgress(),
      _loadRecentMaterial(),
    ]);
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _loadRecentMaterial() async {
    try {
      final email = context.read<CurrentUserProvider>().email;
      final recent = await RecentMaterialService.load(email);
      if (mounted) {
        setState(() {
          _recentMaterial = recent;
          _recentMaterialError = null;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _recentMaterialError = error.toString());
    }
  }

  Future<void> _loadMaterials() async {
    try {
      final response = await ApiClient.getData('/materials');
      if (mounted && response is List) {
        setState(() {
          _materials = response
              .whereType<Map>()
              .map(_map)
              .where((row) => row.isNotEmpty)
              .toList();
          _loadError = null;
        });
      }
    } catch (error) {
      if (mounted) setState(() => _loadError = error.toString());
    }
  }

  Future<void> _loadProgress() async {
    try {
      final overview = _map(await ApiClient.getData('/progress/overview'));
      if (mounted && overview['subjects'] is List) {
        setState(
          () => _progressRows = (overview['subjects'] as List)
              .whereType<Map>()
              .map(_map)
              .toList(),
        );
      }
    } catch (_) {
      // Catalog remains usable when progress is unavailable.
    }
  }

  List<_SubjectInfo> get _visibleSubjects {
    final subjects = [..._subjects];
    if (_showAllLessons) {
      final extra = _materials
          .map((row) => row['subject']?.toString().trim() ?? '')
          .where(
            (name) =>
                name.isNotEmpty &&
                !_subjects.any(
                  (subject) => SubjectNameMatcher.matches(name, subject.name),
                ),
          )
          .toSet();
      subjects.addAll(
        extra.map(
          (name) => _SubjectInfo(name, 'Lainnya', Icons.menu_book_rounded),
        ),
      );
    }
    return subjects
        .where((s) => _group == 'Semua' || s.group == _group)
        .toList();
  }

  List<Map<String, dynamic>> _materialsFor(_SubjectInfo subject) => _materials
      .where(
        (row) => SubjectNameMatcher.matches(
          row['subject']?.toString() ?? '',
          subject.name,
        ),
      )
      .toList();

  Future<void> _openSubject(_SubjectInfo subject) async {
    await AppNav.subjectCurriculum(context, subject: subject.name);
    if (mounted) await _loadRecentMaterial();
  }

  Future<void> _openRecentMaterial() async {
    final recent = _recentMaterial;
    if (recent == null) return;

    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => MaterialDetailScreen(
          materialId: recent.materialId,
          title: recent.title,
        ),
      ),
    );
    if (mounted) await _loadRecentMaterial();
  }

  @override
  Widget build(BuildContext context) {
    return AppHeaderScaffold(
      title: 'Materi',
      subtitle: 'Pilih pelajaran dan lanjutkan persiapan UTBK/SNBT.',
      children: [_catalogCard(), _latestProgressCard(), _nextLessonCard()],
    );
  }

  Widget _nextLessonCard() => AppSectionCard(
    title: 'Bab Selanjutnya',
    children: [
      if (_loading && _recentMaterial == null)
        const AppLoadingIndicator(size: 24)
      else if (_recentMaterialError != null)
        Text(
          'Riwayat materi belum dapat dimuat: $_recentMaterialError',
          style: DS.caption,
        )
      else if (_recentMaterial == null)
        const Text(
          'Materi yang terakhir kamu buka akan muncul di sini.',
          style: DS.body,
        )
      else
        Material(
          color: DS.primarySoft,
          borderRadius: BorderRadius.circular(12),
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: _openRecentMaterial,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                spacing: 12,
                children: [
                  const Icon(Icons.menu_book_rounded, color: DS.primary),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _recentMaterial!.subject.isEmpty
                              ? 'Terakhir dibuka'
                              : _recentMaterial!.subject,
                          style: DS.caption.copyWith(color: DS.primary),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _recentMaterial!.title,
                          style: DS.itemTitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Lanjutkan membaca',
                          style: DS.caption.copyWith(color: DS.textSecondary),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right_rounded, color: DS.primary),
                ],
              ),
            ),
          ),
        ),
    ],
  );

  Widget _catalogCard() {
    final total = _materials.length;
    final completed = _materials
        .where((m) => m['is_completed'] == true || m['is_completed'] == 1)
        .length;
    final progress = total == 0 ? 0.0 : completed / total;
    final subjects = _visibleSubjects;
    return AppSectionCard(
      title: 'Fitur Belajar',
      elevated: true,
      children: [
        Row(children: [const Spacer()]),
        Row(
          children: [
            Expanded(
              child: _tab(
                'Materi UTBK',
                selected: !_showAllLessons,
                onTap: () => setState(() => _showAllLessons = false),
              ),
            ),
            Expanded(
              child: _tab(
                'Semua Pelajaran',
                selected: _showAllLessons,
                onTap: () => setState(() => _showAllLessons = true),
              ),
            ),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 6,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text('Progres materi', style: DS.caption),
                ),
                Text('$completed/$total selesai', style: DS.caption),
              ],
            ),
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 7,
                backgroundColor: DS.borderSoft,
                color: DS.primary,
              ),
            ),
          ],
        ),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final group in ['Semua', 'TPS', 'Saintek', 'Soshum'])
              AppFilterChip(
                label: group,
                selected: _group == group,
                onTap: () => setState(() => _group = group),
              ),
          ],
        ),
        if (_loading) const AppLoadingIndicator(size: 24),
        if (_loadError != null && _materials.isEmpty)
          Text(
            'Materi backend belum dapat dimuat. Periksa koneksi server lalu coba lagi.',
            style: DS.caption.copyWith(color: DS.textSecondary),
          ),
        LayoutBuilder(
          builder: (context, constraints) {
            final columns = constraints.maxWidth >= 500 ? 4 : 3;
            return GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: subjects.length,
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: columns,
                mainAxisSpacing: 12,
                crossAxisSpacing: 8,
                childAspectRatio: .78,
              ),
              itemBuilder: (context, index) => _subjectTile(subjects[index]),
            );
          },
        ),
        Row(
          spacing: 10,
          children: [
            Expanded(
              child: _utilityTile(
                'Bank Soal',
                Icons.account_balance_outlined,
                () =>
                    AppNav.searchMaterials(context, type: LearningType.latihan),
              ),
            ),
            Expanded(
              child: _utilityTile(
                'Try Out',
                Icons.assignment_outlined,
                () => AppNav.tryouts(context),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _latestProgressCard() {
    final rows = [
      for (final subject in _subjects.take(7))
        _progressRows.firstWhere(
          (row) => SubjectNameMatcher.matches(
            row['subject']?.toString() ?? '',
            subject.name,
          ),
          orElse: () => {'subject': subject.name, 'progress_percent': 0},
        ),
      for (final row in _progressRows)
        if (!_subjects
            .take(7)
            .any(
              (subject) => SubjectNameMatcher.matches(
                subject.name,
                row['subject']?.toString() ?? '',
              ),
            ))
          row,
    ];
    return AppSectionCard(
      title: 'Progress Terkini',
      children: [
        if (rows.isNotEmpty)
          const Text(
            'Progress semua subtes berdasarkan aktivitasmu.',
            style: DS.caption,
          ),
        if (_loading && rows.isEmpty) const AppLoadingIndicator(size: 24),
        if (!_loading && rows.isEmpty)
          const Text('Belum ada data progress subtes.', style: DS.body),
        for (final (index, row) in rows.indexed) ...[
          if (index > 0) const Divider(height: 20, color: DS.border),
          _progressRow(row),
        ],
      ],
    );
  }

  Widget _progressRow(Map<String, dynamic> row) {
    final progress = ((row['progress_percent'] as num?) ?? 0)
        .clamp(0, 100)
        .toDouble();
    final accuracy = (row['accuracy_percent'] as num?)?.toInt();
    final name = row['subject']?.toString() ?? 'Subtes';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(child: Text(name, style: DS.cardTitle)),
            Text('${progress.round()}%', style: DS.label),
          ],
        ),
        const SizedBox(height: 7),
        ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: LinearProgressIndicator(
            value: progress / 100,
            minHeight: 8,
            backgroundColor: DS.borderSoft,
            color: DS.primary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          accuracy == null ? 'Belum ada soal dikerjakan' : 'Akurasi $accuracy%',
          style: DS.caption,
        ),
      ],
    );
  }

  Widget _tab(
    String title, {
    required bool selected,
    required VoidCallback onTap,
  }) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Column(
        children: [
          Text(
            title,
            textAlign: TextAlign.center,
            style: DS.itemTitle.copyWith(
              fontSize: 14,
              color: selected ? DS.primary : DS.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          Container(
            height: 3,
            decoration: BoxDecoration(
              color: selected ? DS.primary : DS.borderSoft,
              borderRadius: BorderRadius.circular(3),
            ),
          ),
        ],
      ),
    ),
  );

  Widget _subjectTile(_SubjectInfo subject) {
    final count = _materialsFor(subject).length;
    final colors =
        _subjectColors[subject.group] ?? const (Color(0xFFE8F5FF), DS.primary);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => _openSubject(subject),
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: Column(
            children: [
              Expanded(
                child: Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: colors.$1,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Icon(subject.icon, size: 38, color: colors.$2),
                      if (count > 0)
                        Positioned(
                          right: 4,
                          top: 4,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '$count',
                              style: DS.caption.copyWith(
                                fontSize: 9,
                                color: DS.primary,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                subject.name,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: DS.caption.copyWith(
                  color: DS.textPrimary,
                  fontWeight: FontWeight.w600,
                  height: 1.2,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _utilityTile(String label, IconData icon, VoidCallback onTap) =>
      Material(
        color: DS.primarySoft,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              spacing: 8,
              children: [
                Icon(icon, color: DS.primary),
                Expanded(child: Text(label, style: DS.cardTitle)),
              ],
            ),
          ),
        ),
      );

  static const _subjectColors = <String, (Color, Color)>{
    'TPS': (Color(0xFFE8F0FE), Color(0xFF477CC4)),
    'Saintek': (Color(0xFFE2F4F2), Color(0xFF168B8B)),
    'Soshum': (Color(0xFFFFF1E5), Color(0xFFD77A32)),
  };
}

class _SubjectInfo {
  const _SubjectInfo(this.name, this.group, this.icon);
  final String name;
  final String group;
  final IconData icon;
}
