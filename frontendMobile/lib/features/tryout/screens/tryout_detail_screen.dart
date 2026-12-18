import 'package:flutter/material.dart';

import '../../../app/app_nav.dart';
import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../../core/widgets/app_bottom_action_bar.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_surface_card.dart';
import '../models/tryout_models.dart';
import '../services/tryout_content_service.dart';
import '../widgets/tryout_detail_summary_card.dart';
import '../widgets/tryout_guidelines_section.dart';
import '../widgets/tryout_subtests_section.dart';

/// Detail tryout juga menjadi tempat memilih target PTN dan melihat analisis skor.
class TryoutDetailScreen extends StatefulWidget {
  const TryoutDetailScreen({super.key, required this.item, this.onRegistered});

  final TryoutItem item;
  final Future<void> Function()? onRegistered;

  @override
  State<TryoutDetailScreen> createState() => _TryoutDetailScreenState();
}

class _TryoutDetailScreenState extends State<TryoutDetailScreen> {
  final _search = TextEditingController();
  final _score = TextEditingController();
  final _majorSearch = TextEditingController();
  List<Map<String, dynamic>> _targets = [];
  List<Map<String, dynamic>> _results = [];
  Map<String, dynamic>? _selected;
  Map<String, dynamic>? _prediction;
  String? _universityValue;
  String? _majorValue;
  bool _loadingTargets = true;
  bool _searching = false;
  int _searchRequest = 0;
  bool _predicting = false;
  String? _error;

  Map<String, dynamic> _map(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) {
      return value.map((key, value) => MapEntry(key.toString(), value));
    }
    return <String, dynamic>{};
  }

  List<Map<String, dynamic>> _list(dynamic value) => value is List
      ? value.map(_map).where((item) => item.isNotEmpty).toList()
      : <Map<String, dynamic>>[];

  @override
  void initState() {
    super.initState();
    _loadTargets();
  }

  @override
  void dispose() {
    _search.dispose();
    _score.dispose();
    _majorSearch.dispose();
    super.dispose();
  }

  Future<void> _loadTargets() async {
    try {
      final targets = _list(await ApiClient.getData('/ptn/targets'));
      if (!mounted) return;
      setState(() {
        _targets = targets;
        if (targets.isNotEmpty) _selected = targets.first;
      });
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loadingTargets = false);
    }
  }

  Future<void> _searchPrograms(String query) async {
    final request = ++_searchRequest;
    setState(() {
      _searching = true;
      _error = null;
    });
    try {
      final q = query.trim();
      final path = q.isEmpty
          ? '/ptn/programs?per_halaman=100'
          : '/ptn/programs?cari=${Uri.encodeQueryComponent(q)}&per_halaman=100';
      final rows = _list(await ApiClient.getData(path));
      if (mounted && request == _searchRequest) setState(() => _results = rows);
    } catch (error) {
      if (mounted && request == _searchRequest)
        setState(() => _error = error.toString());
    } finally {
      if (mounted && request == _searchRequest)
        setState(() => _searching = false);
    }
  }

  void _searchUniversities(String query) {
    setState(() {
      _universityValue = null;
      _majorValue = null;
      _majorSearch.clear();
    });
    _searchPrograms(query);
  }

  void _searchMajors(String query) {
    setState(() => _majorValue = null);
    if (_universityValue != null) _searchPrograms(query);
  }

  List<Map<String, dynamic>> get _availablePrograms {
    final byId = <Object, Map<String, dynamic>>{};
    for (final program in [..._targets, ..._results]) {
      final id = program['program_id'] ?? program['id'];
      if (id != null) byId[id] = program;
    }
    return byId.values.toList();
  }

  List<String> get _universities =>
      _availablePrograms
          .map((p) => '${p['university'] ?? ''}')
          .where((name) => name.isNotEmpty)
          .toSet()
          .toList()
        ..sort();

  String? get _selectedUniversity =>
      _universityValue ??
      (_selected == null ? null : '${_selected!['university'] ?? ''}');

  List<Map<String, dynamic>> get _programsAtUniversity => _availablePrograms
      .where((p) => '${p['university'] ?? ''}' == _selectedUniversity)
      .toList();

  String? get _selectedProgram =>
      _majorValue ??
      (_selected == null ? null : '${_selected!['program_name'] ?? ''}');

  Future<void> _selectProgram(Map<String, dynamic> program) async {
    final id = program['program_id'] ?? program['id'];
    if (id == null) return;
    try {
      final detail = _map(await ApiClient.getData('/ptn/programs/$id'));
      program = {...program, ...detail};
    } catch (error) {
      if (mounted)
        setState(() => _error = 'Detail program studi gagal dimuat: $error');
      return;
    }
    final existing = _targets.where(
      (target) => '${target['program_id'] ?? target['id']}' == '$id',
    );
    if (existing.isNotEmpty) {
      setState(() {
        _selected = existing.first;
        _universityValue = '${existing.first['university'] ?? ''}';
        _majorValue = '${existing.first['program_name'] ?? ''}';
        _prediction = null;
      });
      return;
    }
    if (_targets.length >= 4) {
      setState(() => _error = 'Maksimal 4 target jurusan.');
      return;
    }
    try {
      final updated = await ApiClient.postData(
        '/ptn/targets',
        body: {'program_id': id},
      );
      if (!mounted) return;
      final targets = _list(updated);
      final chosen = targets.firstWhere(
        (target) => '${target['program_id'] ?? target['id']}' == '$id',
        orElse: () => program,
      );
      setState(() {
        _targets = targets;
        _selected = chosen;
        _universityValue = '${chosen['university'] ?? ''}';
        _majorValue = '${chosen['program_name'] ?? ''}';
        _prediction = null;
        _error = null;
      });
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  bool _isBachelor(Map<String, dynamic> item) {
    final d = _degreeLabel(item).replaceAll(' ', '');
    return d == 'S1' || d.contains('SARJANA') || d == 'BACHELOR';
  }

  bool _isDiploma(Map<String, dynamic> item) {
    final d = _degreeLabel(item).replaceAll(' ', '');
    return d.startsWith('D') || d.contains('DIPLOMA');
  }

  String _degreeLimitError(Map<String, dynamic> item) {
    final bachelorCount = _targets.where(_isBachelor).length;
    final diplomaCount = _targets.where(_isDiploma).length;
    if (_isBachelor(item) && bachelorCount >= 2)
      return 'Maksimal 2 jurusan Sarjana (S1).';
    if (_isDiploma(item) && diplomaCount >= 2)
      return 'Maksimal 2 jurusan Diploma (D3/D4).';
    if (!_isBachelor(item) && !_isDiploma(item) && _targets.length >= 4)
      return 'Maksimal 4 target jurusan.';
    if (_targets.length >= 4) return 'Maksimal 4 target jurusan.';
    return '';
  }

  Future<void> _saveTarget(Map<String, dynamic> program) async {
    final limitError = _degreeLimitError(program);
    if (limitError.isNotEmpty) {
      if (mounted) setState(() => _error = limitError);
      return;
    }
    await _selectProgram(program);
    if (!mounted) return;
    setState(() {
      _search.clear();
      _majorSearch.clear();
      _universityValue = null;
      _majorValue = null;
      _results = [];
    });
  }

  Future<void> _removeTarget(Map<String, dynamic> target) async {
    final id = target['program_id'] ?? target['id'];
    if (id == null) return;
    try {
      await ApiClient.deleteData('/ptn/targets/$id');
      if (!mounted) return;
      setState(() {
        _targets.removeWhere(
          (item) => '${item['program_id'] ?? item['id']}' == '$id',
        );
        if (_selected != null &&
            '${_selected!['program_id'] ?? _selected!['id']}' == '$id') {
          _selected = _targets.isEmpty ? null : _targets.first;
        }
      });
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  String _degreeLabel(Map<String, dynamic> item) {
    final value =
        item['degree'] ??
        item['jenjang'] ??
        item['level'] ??
        item['program_level'] ??
        item['education_level'];
    if (value == null || '$value'.trim().isEmpty) return '';
    return '$value'.trim().toUpperCase();
  }

  Future<void> _predict() async {
    if (_selected == null) {
      setState(
        () => _error = 'Pilih universitas dan program studi terlebih dahulu.',
      );
      return;
    }
    final body = <String, dynamic>{};
    if (_score.text.trim().isNotEmpty) {
      final score = double.tryParse(_score.text.trim());
      if (score == null || score < 200 || score > 1000) {
        setState(() => _error = 'Masukkan skor perkiraan antara 200 dan 1000.');
        return;
      }
      body['utbk_score'] = score;
    }
    setState(() {
      _predicting = true;
      _error = null;
    });
    try {
      final data = _map(
        await ApiClient.postData('/ai/insights/ptn', body: body),
      );
      if (mounted) setState(() => _prediction = data);
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _predicting = false);
    }
  }

  Map<String, dynamic>? get _selectedEstimate {
    final estimate = _map(_prediction?['estimate']);
    final programs = _list(estimate['programs']);
    final selectedId = _selected?['program_id'] ?? _selected?['id'];
    for (final program in programs) {
      if ('${program['program_id']}' == '$selectedId') return program;
    }
    return programs.isEmpty ? null : programs.first;
  }

  @override
  Widget build(BuildContext context) {
    final detail = TryoutContentService.detailFor(widget.item);
    return AppHeaderScaffold(
      title: 'Detail Tryout',
      subtitle: 'Kenali ujiannya dan siapkan targetmu.',
      bottomBar: AppBottomActionBar(
        children: [
          Row(
            spacing: 8,
            children: [
              Expanded(
                child: Text(
                  'Biaya pendaftaran',
                  style: DS.itemTitle.copyWith(height: 1.45),
                ),
              ),
              Text(
                detail.priceLabel,
                style: const TextStyle(
                  fontFamily: DS.fontFamily,
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: DS.primary,
                ),
              ),
            ],
          ),
          AppActionButton(
            label: detail.ctaLabel,
            height: 48,
            onPressed: () async {
              if (detail.isPremium) {
                AppNav.membership(context);
                return;
              }
              try {
                await widget.onRegistered?.call();
                if (context.mounted) Navigator.of(context).pop();
              } catch (error) {
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Pendaftaran belum tersimpan: $error'),
                    ),
                  );
                }
              }
            },
          ),
          Text(detail.ctaNote, textAlign: TextAlign.center, style: DS.caption),
        ],
      ),
      children: [
        TryoutDetailSummaryCard(detail: detail),
        _targetCard(),
        TryoutSubtestsSection(subtests: detail.subtests),
        TryoutGuidelinesSection(steps: detail.guidelines),
      ],
    );
  }

  Widget _targetCard() => AppSurfaceCard(
    children: [
      const Row(
        children: [
          Icon(Icons.school_outlined, color: DS.primary),
          SizedBox(width: 8),
          Expanded(child: Text('Target Jurusan', style: DS.sectionTitle)),
        ],
      ),
      const Text(
        'Pilih maksimal 4 jurusan pilihanmu. Pilih kampus terlebih dahulu, lalu pilih jurusannya.',
        style: DS.body,
      ),
      const Text('Kampus impianmu', style: DS.sectionTitle),
      TextField(
        controller: _search,
        onTap: () => _searchUniversities(_search.text),
        onChanged: _searchUniversities,
        decoration: InputDecoration(
          hintText: 'Cari atau pilih universitas',
          suffixIcon: const Icon(Icons.keyboard_arrow_down),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      if (_searching) const AppLoadingIndicator(size: 26),
      if (_results.isNotEmpty && _universityValue == null)
        ..._results
            .map((p) => '${p['university'] ?? ''}')
            .where((name) => name.trim().isNotEmpty)
            .toSet()
            .take(8)
            .map(
              (university) => ListTile(
                dense: true,
                tileColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
                title: Text(university),
                onTap: () {
                  setState(() {
                    _universityValue = university;
                    _search.text = university;
                    _majorSearch.clear();
                    _majorValue = null;
                  });
                },
              ),
            ),
      const Text('Jurusan impianmu', style: DS.sectionTitle),
      TextField(
        controller: _majorSearch,
        enabled: _universityValue != null,
        onTap: () => _searchMajors(_majorSearch.text),
        onChanged: _searchMajors,
        decoration: InputDecoration(
          hintText: _universityValue == null
              ? 'Pilih kampus dulu, atau ketik manual'
              : 'Cari atau pilih jurusan',
          suffixIcon: const Icon(Icons.keyboard_arrow_down),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      if (_universityValue != null)
        ..._results
            .where((p) => '${p['university'] ?? ''}' == _universityValue)
            .where(
              (p) => '${p['program_name'] ?? ''}'.toLowerCase().contains(
                _majorSearch.text.toLowerCase(),
              ),
            )
            .take(10)
            .map(
              (program) => ListTile(
                dense: true,
                tileColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
                title: Text('${program['program_name'] ?? 'Jurusan'}'),
                subtitle: Text(
                  _degreeLabel(program).isEmpty
                      ? 'Jenjang tidak tersedia'
                      : _degreeLabel(program),
                ),
                onTap: () {
                  _majorSearch.text = '${program['program_name'] ?? ''}';
                  setState(
                    () => _majorValue = '${program['program_name'] ?? ''}',
                  );
                },
              ),
            ),
      if (_majorValue != null &&
          _majorValue!.trim().isNotEmpty &&
          _universityValue != null)
        AppActionButton(
          label: 'Simpan target jurusan',
          onPressed: () {
            final matches = _results.where(
              (p) =>
                  '${p['university'] ?? ''}' == _universityValue &&
                  '${p['program_name'] ?? ''}' == _majorValue,
            );
            if (matches.isNotEmpty) {
              _saveTarget(matches.first);
            } else {
              setState(
                () => _error = 'Pilih jurusan dari daftar hasil pencarian.',
              );
            }
          },
          leading: const Icon(Icons.save_outlined, size: 18),
        ),
      if (_targets.isNotEmpty)
        ..._targets.asMap().entries.map(
          (entry) => ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              radius: 14,
              backgroundColor: DS.primarySoft,
              child: Text(
                '${entry.key + 1}',
                style: DS.label.copyWith(color: DS.primary),
              ),
            ),
            title: Text('${entry.value['program_name'] ?? 'Jurusan'}'),
            subtitle: Text(
              '${entry.value['university'] ?? ''}${_degreeLabel(entry.value).isEmpty ? '' : ' ? ${_degreeLabel(entry.value)}'}',
            ),
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_degreeLabel(entry.value).isNotEmpty)
                  Text(
                    _degreeLabel(entry.value),
                    style: DS.caption.copyWith(
                      color: DS.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                IconButton(
                  tooltip: 'Hapus target',
                  onPressed: () => _removeTarget(entry.value),
                  icon: const Icon(Icons.close, color: DS.danger),
                ),
              ],
            ),
          ),
        ),
      if (_targets.length < 4)
        Text(
          'Kamu masih dapat menambahkan ${4 - _targets.length} jurusan.',
          style: DS.caption,
        ),
      if (_error != null)
        Text(_error!, style: DS.caption.copyWith(color: DS.danger)),
    ],
  );
  Widget _estimateCard(Map<String, dynamic> result) {
    final chance = num.tryParse('${result['chance_percent']}')?.round();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: DS.primary.withValues(alpha: .25)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 6,
        children: [
          Text(
            '${chance ?? '—'}% indeks kesesuaian skor',
            style: DS.sectionTitle.copyWith(color: DS.primary),
          ),
          Text(
            'Skor dianalisis: ${result['your_score'] ?? '—'}  •  Rata-rata historis: ${result['score_avg'] ?? '—'}',
            style: DS.caption,
          ),
          Text(
            '${result['category'] ?? ''} — ${result['explanation'] ?? 'Estimasi skor berdasarkan data yang tersedia.'}',
            style: DS.body,
          ),
          if (result['tip'] is String)
            Text('Saran: ${result['tip']}', style: DS.caption),
        ],
      ),
    );
  }
}
