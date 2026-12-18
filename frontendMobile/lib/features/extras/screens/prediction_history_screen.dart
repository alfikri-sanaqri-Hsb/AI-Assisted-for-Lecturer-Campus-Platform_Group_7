import 'package:flutter/material.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../tryout/screens/tryout_screen.dart';
import 'ptn_prediction_screen.dart';

class PredictionHistoryScreen extends StatefulWidget {
  const PredictionHistoryScreen({super.key});

  @override
  State<PredictionHistoryScreen> createState() =>
      _PredictionHistoryScreenState();
}

class _PredictionHistoryScreenState extends State<PredictionHistoryScreen> {
  List<Map<String, dynamic>> _attempts = [];
  bool _loading = true;
  String? _error;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry('$key', value))
      : <String, dynamic>{};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final response = _map(await ApiClient.getData('/progress/overview'));
      final rows = response['tryouts'] is List
          ? (response['tryouts'] as List)
                .map(_map)
                .where((x) => x.isNotEmpty)
                .toList()
          : <Map<String, dynamic>>[];
      if (mounted) {
        setState(() {
          _attempts = rows;
          _loading = false;
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = error.toString();
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => AppHeaderScaffold(
    title: 'Prediksi PTN',
    subtitle:
        'Pilih hasil tryout untuk melihat estimasi peluang ke program impian.',
    children: [
      if (_loading)
        const Padding(
          padding: EdgeInsets.all(36),
          child: Center(child: CircularProgressIndicator()),
        ),
      if (_error != null)
        _stateCard(
          Icons.cloud_off_outlined,
          'Riwayat belum dapat dimuat',
          _error!,
        ),
      if (!_loading && _error == null && _attempts.isEmpty)
        _emptyState(context),
      for (final attempt in _attempts) _attemptCard(context, attempt),
      const Text(
        'Estimasi AI bersifat informatif dan bukan jaminan kelulusan. Tambahkan target PTN dan jurusan di halaman detail prediksi.',
        style: DS.caption,
      ),
    ],
  );

  Widget _attemptCard(BuildContext context, Map<String, dynamic> row) {
    final score = (row['score'] as num?)?.round() ?? 0;
    final title = row['title']?.toString() ?? 'Tryout';
    final date = row['submitted_at']?.toString();
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: DS.borderSoft),
        boxShadow: DS.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          Row(
            children: [
              Container(
                width: 56,
                height: 56,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: DS.primarySoft,
                  borderRadius: BorderRadius.circular(15),
                ),
                child: Text(
                  '$score',
                  style: DS.sectionTitle.copyWith(color: DS.primary),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: DS.cardTitle),
                    if (date != null) Text(date, style: DS.caption),
                  ],
                ),
              ),
              const Icon(Icons.assessment_outlined, color: DS.primary),
            ],
          ),
          Text(
            '${row['correct_count'] ?? 0} benar dari ${row['total_questions'] ?? 0} soal',
            style: DS.body,
          ),
          AppActionButton(
            label: 'Detail tryout',
            onPressed: () => _openDetail(
              context,
              attemptId: (row['attempt_id'] as num?)?.toInt(),
              score: score,
              title: title,
            ),
            leading: const Icon(Icons.arrow_forward, size: 18),
          ),
        ],
      ),
    );
  }

  void _openDetail(
    BuildContext context, {
    required int? attemptId,
    required int score,
    required String title,
  }) {
    // Gunakan nilai tryout yang sedang dipilih, bukan rata-rata beberapa riwayat.
    final average = score;
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PredictionDetailScreen(
          attemptId: attemptId,
          tryoutScore: average,
          tryoutTitle: title,
          averageScore: average,
        ),
      ),
    );
  }

  Widget _emptyState(BuildContext context) => _stateCard(
    Icons.auto_graph_outlined,
    'Belum ada riwayat tryout',
    'Selesaikan tryout terlebih dahulu. Setelah itu, hasilnya bisa dipakai untuk memperkirakan peluang pada PTN dan jurusan pilihanmu.',
    action: AppActionButton(
      label: 'Lihat daftar tryout',
      onPressed: () => Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(builder: (_) => const TryoutScreen()),
      ),
      leading: const Icon(Icons.edit_note, size: 18),
    ),
  );

  Widget _stateCard(
    IconData icon,
    String title,
    String message, {
    Widget? action,
  }) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(22),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: DS.borderSoft),
      boxShadow: DS.cardShadow,
    ),
    child: Column(
      children: [
        Icon(icon, size: 42, color: DS.primary),
        const SizedBox(height: 12),
        Text(title, style: DS.sectionTitle, textAlign: TextAlign.center),
        const SizedBox(height: 8),
        Text(message, style: DS.body, textAlign: TextAlign.center),
        if (action != null) ...[const SizedBox(height: 16), action],
      ],
    ),
  );
}

class PredictionDetailScreen extends StatefulWidget {
  const PredictionDetailScreen({
    super.key,
    required this.tryoutScore,
    required this.tryoutTitle,
    required this.averageScore,
    this.attemptId,
  });

  final int? attemptId;
  final int tryoutScore;
  final String tryoutTitle;
  final int averageScore;

  @override
  State<PredictionDetailScreen> createState() => _PredictionDetailScreenState();
}

class _PredictionDetailScreenState extends State<PredictionDetailScreen> {
  Map<String, dynamic>? _result;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadResult();
  }

  Future<void> _loadResult() async {
    if (widget.attemptId == null) {
      if (mounted) setState(() => _loading = false);
      return;
    }
    try {
      final data = await ApiClient.getData(
        '/tryouts/attempts/${widget.attemptId}',
      );
      if (mounted) setState(() => _result = _map(data));
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry('$key', value))
      : <String, dynamic>{};

  List<Map<String, dynamic>> _review() {
    final raw = _result?['review'];
    return raw is List
        ? raw.map(_map).where((row) => row.isNotEmpty).toList()
        : <Map<String, dynamic>>[];
  }

  @override
  Widget build(BuildContext context) => AppHeaderScaffold(
    title: widget.tryoutTitle,
    subtitle: 'Detail hasil tryout dan estimasi berdasarkan nilaimu.',
    children: [
      if (_loading)
        const Center(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: CircularProgressIndicator(),
          ),
        ),
      if (_error != null) _message(_error!),
      if (!_loading && _result != null) _resultCard(_result!),
      PtnPredictionScreen(
        tryoutScore: widget.tryoutScore,
        tryoutTitle: widget.tryoutTitle,
        allowTargetEditing: false,
      ),
    ],
  );

  Widget _resultCard(Map<String, dynamic> result) {
    final review = _review();
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final question in review) {
      final subject =
          '${question['subtest_name'] ?? question['subtest_title'] ?? question['subject'] ?? 'Subtes'}';
      grouped.putIfAbsent(subject, () => []).add(question);
    }
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: DS.borderSoft),
        boxShadow: DS.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Expanded(
                child: Text('Ringkasan hasil tryout', style: DS.sectionTitle),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: DS.primarySoft,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: DS.primary.withValues(alpha: .22)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    const Text('Rata-rata', style: DS.caption),
                    Text(
                      '${widget.averageScore}/1000',
                      style: DS.label.copyWith(
                        color: DS.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          Text(
            '${result['correct_count'] ?? 0} benar dari ${result['total_questions'] ?? 0} soal · Nilai ${result['score'] ?? '-'}',
            style: DS.body,
          ),
          if (review.isNotEmpty)
            Text(
              'Pilih subtes untuk melihat soal dan pembahasannya.',
              style: DS.caption,
            ),
          for (final entry in grouped.entries)
            _subtestSummary(entry.key, entry.value),
        ],
      ),
    );
  }

  Widget _subtestSummary(String name, List<Map<String, dynamic>> questions) {
    final correct = questions.where((q) => q['is_correct'] == true).length;
    final answered = questions
        .where(
          (q) =>
              q['selected_option'] != null ||
              (q['answer_text']?.toString().trim().isNotEmpty ?? false),
        )
        .length;
    final score = questions.isEmpty
        ? 0
        : (correct / questions.length * 1000).round();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: DS.pageBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: DS.borderSoft),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 10,
        children: [
          Row(
            children: [
              const Icon(Icons.menu_book_outlined, color: DS.primary),
              const SizedBox(width: 8),
              Expanded(child: Text(name, style: DS.cardTitle)),
              Text(
                '$score/1000',
                style: DS.label.copyWith(
                  color: DS.primary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          Wrap(
            spacing: 12,
            runSpacing: 4,
            children: [
              Text(
                '$correct benar',
                style: DS.caption.copyWith(color: Colors.green),
              ),
              Text(
                '${questions.length - correct} salah',
                style: DS.caption.copyWith(color: DS.danger),
              ),
              Text('$answered dijawab', style: DS.caption),
            ],
          ),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) =>
                      ReviewQuestionsScreen(title: name, questions: questions),
                ),
              ),
              icon: const Icon(Icons.visibility_outlined, size: 18),
              label: const Text('Lihat soal subtes'),
            ),
          ),
        ],
      ),
    );
  }

  Widget _message(String message) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: DS.dangerSoft,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Text(message, style: DS.body.copyWith(color: DS.danger)),
  );
}

class ReviewQuestionsScreen extends StatelessWidget {
  const ReviewQuestionsScreen({
    super.key,
    required this.title,
    required this.questions,
  });
  final String title;
  final List<Map<String, dynamic>> questions;

  String _subtestName(Map<String, dynamic> q) {
    final nested = q['subtest'];
    final nestedName = nested is Map
        ? (nested['name'] ?? nested['title'] ?? nested['label'])
        : null;
    final raw =
        q['subtest_name'] ??
        q['subtest_title'] ??
        q['subtest_label'] ??
        nestedName ??
        (nested is String ? nested : null) ??
        q['subject'] ??
        q['category'] ??
        q['section'] ??
        q['test_name'];
    if (raw != null && '$raw'.trim().isNotEmpty && '$raw' != 'Subtes') {
      final value = '$raw'.trim().replaceAll('&', 'dan');
      final normalized = value.toLowerCase();
      if (normalized.contains('bacaan') || normalized.contains('menulis')) {
        return 'Pemahaman Bacaan dan Menulis';
      }
      if (normalized.contains('pengetahuan') &&
          normalized.contains('pemahaman')) {
        return 'Pengetahuan dan Pemahaman Umum';
      }
      return value;
    }
    final id = q['subtest_id'] ?? q['subtest_index'] ?? q['section_id'];
    const names = [
      'Penalaran Umum',
      'Pengetahuan dan Pemahaman Umum',
      'Pemahaman Bacaan dan Menulis',
      'Pengetahuan Kuantitatif',
      'Literasi Bahasa Indonesia',
      'Literasi Bahasa Inggris',
      'Penalaran Matematika',
    ];
    final index = id is num ? id.toInt() : int.tryParse('$id');
    if (index != null && index >= 1 && index <= names.length)
      return names[index - 1];
    if (index != null && index >= 0 && index < names.length)
      return names[index];
    return 'Subtes';
  }

  @override
  Widget build(BuildContext context) {
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final q in questions) {
      final name = _subtestName(q);
      grouped.putIfAbsent(name, () => []).add(q);
    }
    return AppHeaderScaffold(
      title: 'Cek soal',
      subtitle: title,
      children: [
        const Text('Pilih subtes untuk melihat soal-soalnya.', style: DS.body),
        for (final entry in grouped.entries)
          _SubtestReviewCard(name: entry.key, questions: entry.value),
      ],
    );
  }
}

class _SubtestReviewCard extends StatelessWidget {
  const _SubtestReviewCard({required this.name, required this.questions});
  final String name;
  final List<Map<String, dynamic>> questions;

  IconData get _icon {
    if (name.toLowerCase().contains('kuantitatif')) return Icons.functions;
    if (name.toLowerCase().contains('inggris')) return Icons.language;
    if (name.toLowerCase().contains('indonesia'))
      return Icons.menu_book_outlined;
    if (name.toLowerCase().contains('bacaan'))
      return Icons.auto_stories_outlined;
    if (name.toLowerCase().contains('matematika')) return Icons.bar_chart;
    return Icons.psychology_outlined;
  }

  @override
  Widget build(BuildContext context) {
    final correct = questions.where((q) => q['is_correct'] == true).length;
    final wrong = questions.length - correct;
    final average = questions.isEmpty
        ? 0
        : (correct / questions.length * 1000).round();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: DS.borderSoft),
        boxShadow: DS.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: DS.primarySoft,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(_icon, color: DS.primary, size: 27),
              ),
              const SizedBox(width: 12),
              Expanded(child: Text(name, style: DS.cardTitle)),
            ],
          ),
          const Divider(height: 1, thickness: 1),
          Row(
            children: [
              Expanded(
                child: _stat(
                  'Benar',
                  '$correct',
                  Colors.green,
                  Icons.check_circle_outline,
                ),
              ),
              Expanded(
                child: _stat(
                  'Salah',
                  '$wrong',
                  DS.danger,
                  Icons.cancel_outlined,
                ),
              ),
              Expanded(
                child: _stat(
                  'Nilai / 1000',
                  '$average',
                  DS.primary,
                  Icons.insights_outlined,
                ),
              ),
            ],
          ),
          SizedBox(
            width: double.infinity,
            child: AppActionButton(
              label: 'Lihat soal',
              leading: const Icon(Icons.visibility_outlined, size: 18),
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) =>
                      _QuestionListScreen(title: name, questions: questions),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _stat(String label, String value, Color color, IconData icon) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Icon(icon, size: 18, color: color),
      const SizedBox(width: 6),
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: DS.heading.copyWith(color: color, fontSize: 22)),
          Text(label, style: DS.caption),
        ],
      ),
    ],
  );
}

class _QuestionListScreen extends StatefulWidget {
  const _QuestionListScreen({required this.title, required this.questions});
  final String title;
  final List<Map<String, dynamic>> questions;
  @override
  State<_QuestionListScreen> createState() => _QuestionListScreenState();
}

class _QuestionListScreenState extends State<_QuestionListScreen> {
  int _index = 0;
  Map<String, String> _extractOptions(Map<String, dynamic> q) {
    final result = <String, String>{};
    final raw = q['options'];
    if (raw is Map) {
      for (final entry in raw.entries) {
        final key = '${entry.key}'.trim().toUpperCase();
        final value = entry.value?.toString().trim() ?? '';
        if (value.isNotEmpty) result[key] = value;
      }
    } else if (raw is List) {
      for (final entry in raw) {
        if (entry is Map) {
          final key = '${entry['key'] ?? entry['label'] ?? ''}'
              .trim()
              .toUpperCase();
          final value = (entry['text'] ?? entry['value'] ?? '')
              .toString()
              .trim();
          if (key.isNotEmpty && value.isNotEmpty) result[key] = value;
        }
      }
    }
    for (final l in ['A', 'B', 'C', 'D', 'E']) {
      if (!result.containsKey(l)) {
        final fallback = q['option_${l.toLowerCase()}']?.toString().trim();
        if (fallback != null && fallback.isNotEmpty) {
          result[l] = fallback;
        }
      }
    }
    return result;
  }

  String _userAnswerLabel(Map<String, dynamic> q) {
    final selected = q['selected_option']?.toString().trim();
    if (selected != null && selected.isNotEmpty) return selected;
    final text = q['answer_text']?.toString().trim();
    if (text != null && text.isNotEmpty) return text;
    return 'Tidak dijawab';
  }

  String _answerKeyLabel(Map<String, dynamic> q) {
    final shortAnswers = q['correct_answers'];
    if (shortAnswers is List) {
      final cleaned = shortAnswers
          .map((e) => '$e'.trim())
          .where((e) => e.isNotEmpty)
          .toList();
      if (cleaned.isNotEmpty) return cleaned.join(' / ');
    }
    final correctOption = q['correct_option']?.toString().trim();
    if (correctOption != null && correctOption.isNotEmpty) {
      return correctOption;
    }
    return '-';
  }

  @override
  Widget build(BuildContext context) {
    final question = widget.questions[_index];
    final options = _extractOptions(question);
    final correct = question['is_correct'] == true;
    return AppHeaderScaffold(
      title: 'Lihat soal',
      subtitle: widget.title,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Soal ${_index + 1} dari ${widget.questions.length}',
                style: DS.sectionTitle,
              ),
            ),
            Icon(
              correct ? Icons.check_circle : Icons.cancel,
              color: correct ? Colors.green : DS.danger,
            ),
          ],
        ),
        _surfaceQuestion(question, options, correct),
        Row(
          spacing: 12,
          children: [
            Expanded(
              child: AppActionButton(
                label: 'Sebelumnya',
                variant: AppActionVariant.outlined,
                onPressed: _index == 0 ? null : () => setState(() => _index--),
              ),
            ),
            Expanded(
              child: AppActionButton(
                label: 'Berikutnya',
                onPressed: _index == widget.questions.length - 1
                    ? null
                    : () => setState(() => _index++),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _surfaceQuestion(
    Map<String, dynamic> q,
    Map<String, String> options,
    bool correct,
  ) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: DS.borderSoft),
      boxShadow: DS.cardShadow,
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 10,
      children: [
        Text('${q['question_text'] ?? 'Soal'}', style: DS.body),
        for (final l in ['A', 'B', 'C', 'D', 'E'])
          if (options[l] != null) Text('$l. ${options[l]}', style: DS.body),
        Text(
          'Jawabanmu: ${_userAnswerLabel(q)}',
          style: DS.label.copyWith(color: correct ? Colors.green : DS.danger),
        ),
        Text(
          q['answer_key_locked'] == true
              ? 'Kunci jawaban terkunci untuk akun gratis.'
              : 'Kunci jawaban: ${_answerKeyLabel(q)}',
          style: DS.caption,
        ),
      ],
    ),
  );
}
