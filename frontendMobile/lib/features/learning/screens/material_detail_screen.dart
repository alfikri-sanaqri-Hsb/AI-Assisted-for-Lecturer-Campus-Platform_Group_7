import 'package:flutter/material.dart';
import 'package:flutter_markdown_plus/flutter_markdown_plus.dart';
import 'package:provider/provider.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../profile/providers/current_user_provider.dart';
import '../services/recent_material_service.dart';

class MaterialDetailScreen extends StatefulWidget {
  const MaterialDetailScreen({
    super.key,
    required this.materialId,
    required this.title,
  });
  final int materialId;
  final String title;

  @override
  State<MaterialDetailScreen> createState() => _MaterialDetailScreenState();
}

class _MaterialDetailScreenState extends State<MaterialDetailScreen> {
  Map<String, dynamic>? _material;
  bool _loading = true;
  bool _saving = false;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry(key.toString(), value))
      : <String, dynamic>{};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final data = _map(
        await ApiClient.getData('/materials/${widget.materialId}'),
      );
      if (!mounted) return;
      setState(() => _material = data);
      try {
        await RecentMaterialService.save(
          email: context.read<CurrentUserProvider>().email,
          materialId: widget.materialId,
          title: data['title']?.toString().trim().isNotEmpty == true
              ? data['title'].toString()
              : widget.title,
          subject: data['subject']?.toString() ?? '',
        );
      } catch (error) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Riwayat materi tidak tersimpan: $error')),
          );
        }
      }
    } catch (error) {
      if (mounted) setState(() => _material = {'error': error.toString()});
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _complete() async {
    setState(() => _saving = true);
    try {
      await ApiClient.postData('/materials/${widget.materialId}/complete');
      if (!mounted) return;
      setState(() => _material = {...?_material, 'is_completed': true});
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Materi ditandai selesai.')));
    } catch (error) {
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Tidak dapat menyimpan progres: $error')),
        );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => AppHeaderScaffold(
    title: widget.title,
    subtitle: 'Materi belajar',
    children: [
      if (_loading) const AppLoadingIndicator(),
      if (_material?['error'] is String)
        Text(
          'Materi belum dapat dimuat: ${_material!['error']}',
          style: DS.body,
        ),
      if (_material != null && _material!['error'] == null) ...[
        Text(
          _material!['subject']?.toString() ?? '',
          style: DS.label.copyWith(color: DS.primary),
        ),
        Text(
          _material!['title']?.toString() ?? widget.title,
          style: DS.heading,
        ),
        if (_material!['access_level'] == 'premium' ||
            _material!['is_locked'] == true)
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: DS.premiumSoft,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              children: [
                Icon(Icons.lock_outline),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Materi Premium. Silakan upgrade untuk membuka akses.',
                  ),
                ),
              ],
            ),
          ),
        if (_material!['content'] is String &&
            _material!['content'].toString().trim().isNotEmpty)
          MarkdownBody(
            data: _material!['content'].toString(),
            selectable: true,
            styleSheet: MarkdownStyleSheet.fromTheme(Theme.of(context))
                .copyWith(
                  p: DS.body.copyWith(height: 1.6),
                  h1: DS.heading.copyWith(fontSize: 26),
                  h2: DS.heading.copyWith(fontSize: 22),
                  h3: DS.itemTitle.copyWith(fontSize: 18),
                  h4: DS.itemTitle,
                  h5: DS.itemTitle.copyWith(fontSize: 14),
                  h6: DS.itemTitle.copyWith(fontSize: 13),
                  listBullet: DS.body.copyWith(height: 1.6),
                  blockSpacing: 12,
                  listIndent: 24,
                ),
          ),
        Text(
          _material!['description']?.toString().trim().isNotEmpty == true
              ? _material!['description'].toString()
              : 'Belum ada deskripsi untuk materi ini.',
          style: DS.body,
        ),
        Text(
          'Estimasi ${(_material!['estimated_minutes'] as num?)?.toInt() ?? 0} menit',
          style: DS.caption,
        ),
        if (_material!['content_url'] is String &&
            '${_material!['content_url']}'.isNotEmpty)
          SelectableText(
            'Tautan materi: ${_material!['content_url']}',
            style: DS.body,
          ),
        AppActionButton(
          label: _saving
              ? 'Menyimpan...'
              : _material!['is_completed'] == true
              ? 'Materi selesai'
              : 'Tandai selesai',
          onPressed:
              _saving ||
                  _material!['is_completed'] == true ||
                  _material!['is_locked'] == true
              ? null
              : _complete,
        ),
      ],
    ],
  );
}
