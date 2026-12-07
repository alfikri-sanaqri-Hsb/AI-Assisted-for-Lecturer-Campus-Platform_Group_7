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
    final scores = _attempts
        .map((attempt) => (attempt['score'] as num?)?.toDouble())
        .whereType<double>()
        .take(3)
        .toList();
    final average = scores.isEmpty
        ? score
        : (scores.reduce((a, b) => a + b) / scores.length).round();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) =>
            PredictionDetailScreen(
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
    title: 'Detail tryout',
    subtitle: 'Estimasi berdasarkan rata-rata nilai tryout.',
    children: [
      _averageCard(),
      if (_loading)
        const Center(child: Padding(
          padding: EdgeInsets.all(16),
          child: CircularProgressIndicator(),
        )),
      if (_error != null) _message(_error!),
      if (!_loading && _result != null) _resultCard(_result!),
      PtnPredictionScreen(
        tryoutScore: widget.tryoutScore,
        tryoutTitle: widget.tryoutTitle,
        allowTargetEditing: false,
      ),
    ],
  );

  Widget _averageCard() => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: DS.primarySoft,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: DS.primary.withValues(alpha: .2)),
    ),
    child: Row(
      children: [
        const Icon(Icons.analytics_outlined, color: DS.primary, size: 30),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Rata-rata nilai tryout', style: DS.label),
              Text('${widget.averageScore}/100', style: DS.sectionTitle.copyWith(color: DS.primary)),
              const Text('Nilai ini dipakai sebagai dasar prediksi PTN dan jurusan target.', style: DS.caption),
            ],
          ),
        ),
      ],
    ),
  );

  Widget _resultCard(Map<String, dynamic> result) {
    final review = _review();
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final question in review) {
      final subject = '${question['subject'] ?? 'Subtes'}';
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
          const Text('Ringkasan hasil tryout', style: DS.sectionTitle),
          Text('${result['correct_count'] ?? 0} benar dari ${result['total_questions'] ?? 0} soal · Nilai ${result['score'] ?? '-'}', style: DS.body),
          if (review.isNotEmpty)
            AppActionButton(
              label: 'Cek soal',
              leading: const Icon(Icons.quiz_outlined, size: 18),
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => ReviewQuestionsScreen(
                    title: '${result['title'] ?? widget.tryoutTitle}',
                    questions: review,
                  ),
                ),
              ),
            ),
          for (final entry in grouped.entries) _subtestSummary(entry.key, entry.value),
        ],
      ),
    );
  }

  Widget _subtestSummary(String name, List<Map<String, dynamic>> questions) {
    final correct = questions.where((q) => q['is_correct'] == true).length;
    final answered = questions.where((q) => q['selected_option'] != null).length;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: DS.pageBackground,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(name, style: DS.cardTitle),
          ),
          Text(
            '$correct benar · ${questions.length - correct} salah · $answered dijawab',
            style: DS.caption,
            textAlign: TextAlign.end,
          ),
        ],
      ),
    );
  }

  Widget _message(String message) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(color: DS.dangerSoft, borderRadius: BorderRadius.circular(12)),
    child: Text(message, style: DS.body.copyWith(color: DS.danger)),
  );
}

class ReviewQuestionsScreen extends StatefulWidget {
  const ReviewQuestionsScreen({
    super.key,
    required this.title,
    required this.questions,
  });

  final String title;
  final List<Map<String, dynamic>> questions;

  @override
  State<ReviewQuestionsScreen> createState() => _ReviewQuestionsScreenState();
}

class _ReviewQuestionsScreenState extends State<ReviewQuestionsScreen> {
  int _index = 0;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry('$key', value))
      : <String, dynamic>{};

  @override
  Widget build(BuildContext context) {
    final question = widget.questions[_index];
    final options = _map(question['options']);
    final isCorrect = question['is_correct'] == true;
    return AppHeaderScaffold(
      title: 'Cek soal',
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
              isCorrect ? Icons.check_circle : Icons.cancel,
              color: isCorrect ? Colors.green : DS.danger,
            ),
          ],
        ),
        if (question['subject'] != null)
          Text('${question['subject']}', style: DS.caption),
        Container(
          width: double.infinity,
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
              Text('${question['question_text'] ?? 'Soal'}', style: DS.body),
              for (final letter in ['A', 'B', 'C', 'D'])
                if (options[letter] != null)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: question['selected_option'] == letter
                          ? DS.primarySoft
                          : DS.pageBackground,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: question['selected_option'] == letter
                            ? DS.primary
                            : DS.borderSoft,
                      ),
                    ),
                    child: Text('$letter. ${options[letter]}', style: DS.body),
                  ),
              Text(
                'Jawabanmu: ${question['selected_option'] ?? 'Tidak dijawab'}',
                style: DS.label.copyWith(
                  color: isCorrect ? Colors.green : DS.danger,
                ),
              ),
              Text(
                question['answer_key_locked'] == true
                    ? 'Kunci jawaban terkunci untuk akun gratis.'
                    : 'Kunci jawaban: ${question['correct_option'] ?? '-'}',
                style: DS.caption,
              ),
            ],
          ),
        ),
        Row(
          spacing: 12,
          children: [
            Expanded(
              child: AppActionButton(
                label: 'Sebelumnya',
                variant: AppActionVariant.outlined,
                leading: const Icon(Icons.chevron_left),
                onPressed: _index == 0
                    ? null
                    : () => setState(() => _index--),
              ),
            ),
            Expanded(
              child: AppActionButton(
                label: 'Berikutnya',
                trailing: const Icon(Icons.chevron_right),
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
}
