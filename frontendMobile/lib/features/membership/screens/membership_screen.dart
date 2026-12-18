import 'dart:math';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../profile/providers/current_user_provider.dart';

import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../models/membership_models.dart';
import '../services/membership_content_service.dart';
import '../widgets/membership_benefits_section.dart';
import '../widgets/membership_plans_section.dart';
import '../widgets/membership_summary_card.dart';
import '../widgets/payment_summary_card.dart';

class MembershipScreen extends StatefulWidget {
  const MembershipScreen({super.key});

  @override
  State<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends State<MembershipScreen> {
  List<MembershipPlan> _plans = MembershipContentService.plans;
  int _selected = MembershipContentService.defaultPlanIndex;
  String _paymentMethod = 'qris';
  bool _loading = true;
  bool _submitting = false;
  Map<String, dynamic>? _status;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry(key.toString(), value))
      : <String, dynamic>{};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted && !_loading) setState(() => _loading = true);
    try {
      final values = await Future.wait([
        ApiClient.getData('/subscriptions/plans'),
        ApiClient.getData('/subscriptions/status'),
      ]);
      final rows = values.first is List ? values.first as List : const [];
      final plans = rows.whereType<Map>().map((row) {
        final map = _map(row);
        final months = (map['duration_months'] as num?)?.toInt() ?? 1;
        return MembershipPlan(
          months: months,
          price: (map['amount'] as num?)?.toInt() ?? 0,
          description: months == 1
              ? 'Paket fleksibel untuk mencoba fitur premium.'
              : months == 3
              ? 'Pilihan untuk persiapan UTBK/SNBT dan Mandiri PTN.'
              : 'Akses premium untuk persiapan jangka panjang.',
        );
      }).toList();
      if (!mounted) return;
      setState(() {
        if (plans.isNotEmpty) {
          _plans = plans;
          _selected = plans
              .indexWhere((p) => p.months == 3)
              .clamp(0, plans.length - 1);
        }
        _status = _map(values.last);
      });
    } catch (error) {
      if (mounted) {
        _message('Paket membership belum dapat dimuat: $error');
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _subscribe() async {
    if (_submitting) return;
    final plan = _plans[_selected];
    if (plan.price <= 0) {
      _message(
        'Harga paket ${plan.durationLabel} belum dikonfigurasi di backend. Pilih paket dengan harga yang sudah tersedia.',
      );
      return;
    }
    setState(() => _submitting = true);
    try {
      final suffix = Random.secure().nextInt(1 << 32).toRadixString(16);
      final order = _map(
        await ApiClient.postData(
          '/subscriptions/checkout',
          body: {
            'duration_months': plan.months,
            'payment_method': _paymentMethod,
          },
          headers: {
            'Idempotency-Key':
                'mobile-${DateTime.now().microsecondsSinceEpoch}-$suffix',
          },
        ),
      );
      if (!mounted) return;
      final orderId = (order['order_id'] as num?)?.toInt();
      if (orderId == null) {
        throw const ApiException('Nomor pesanan tidak diterima.');
      }

      final paymentUrl = order['payment_url']?.toString();
      if (paymentUrl == null || paymentUrl.isEmpty) {
        throw const ApiException('URL pembayaran tidak diterima dari backend.');
      }
      if (!mounted) return;
      final verified = await Navigator.of(context).push<bool>(
        MaterialPageRoute(
          builder: (_) =>
              _PaymentWebView(orderId: orderId, paymentUrl: paymentUrl),
        ),
      );
      if (verified == true && mounted) {
        await _load();
        if (mounted) await context.read<CurrentUserProvider>().load();
        if (mounted) _message('Status pembayaran berhasil diperbarui.');
      }
    } catch (error) {
      if (mounted) _message('Pembuatan pesanan gagal: $error');
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _message(String text) =>
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));

  String _formatPremiumUntil(dynamic value) {
    final raw = value?.toString().trim() ?? '';
    if (raw.isEmpty) return 'Masa aktif belum tersedia';

    final date = DateTime.tryParse(raw);
    if (date == null) return raw;

    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    final localDate = date.toLocal();
    return '${localDate.day} ${months[localDate.month - 1]} ${localDate.year}';
  }

  Widget _premiumStatusCard() {
    final expiry = _formatPremiumUntil(_status?['premium_until']);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0A6FAF), Color(0xFF328FC7)],
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: DS.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(
                  Icons.workspace_premium_rounded,
                  color: Colors.white,
                  size: 25,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'STATUS MEMBERSHIP',
                      style: DS.caption.copyWith(
                        color: Colors.white.withValues(alpha: 0.8),
                        letterSpacing: 1,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      'Premium aktif',
                      style: DS.itemTitle.copyWith(
                        color: Colors.white,
                        fontSize: 17,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.check_circle_rounded,
                      color: Color(0xFFB8F2D0),
                      size: 15,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      'AKTIF',
                      style: DS.caption.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.event_available_rounded,
                  color: Colors.white.withValues(alpha: 0.9),
                  size: 20,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Berlaku hingga',
                        style: DS.caption.copyWith(
                          color: Colors.white.withValues(alpha: 0.78),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        expiry,
                        style: DS.cardTitle.copyWith(color: Colors.white),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final plan = _plans[_selected];
    final isPremium =
        _status?['is_premium'] == true || _status?['is_premium'] == 1;
    return AppHeaderScaffold(
      title: 'Langganan Membership',
      subtitle: 'Buka akses premium untuk materi, tryout, dan analisis progres yang lebih lengkap.',
      children: [
        if (_loading)
          const AppLoadingIndicator(message: 'Memuat status membership...'),
        if (!_loading && isPremium) _premiumStatusCard(),
        MembershipSummaryCard(
          name: MembershipContentService.productName,
          description: MembershipContentService.productDescription,
          plan: plan,
          chips: MembershipContentService.chips,
        ),
        const MembershipBenefitsSection(
          benefits: MembershipContentService.benefits,
        ),
        MembershipPlansSection(
          plans: _plans,
          selectedIndex: _selected,
          onSelected: (i) => setState(() => _selected = i),
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 8,
          children: [
            Text('Metode pembayaran', style: DS.sectionTitle),
            DropdownButtonFormField<String>(
              initialValue: _paymentMethod,
              items: const [
                DropdownMenuItem(value: 'qris', child: Text('QRIS')),
                DropdownMenuItem(
                  value: 'virtual_account',
                  child: Text('Virtual Account'),
                ),
                DropdownMenuItem(
                  value: 'kartu_debit_kredit',
                  child: Text('Kartu debit/kredit'),
                ),
              ],
              onChanged: (value) =>
                  setState(() => _paymentMethod = value ?? 'qris'),
              decoration: const InputDecoration(border: OutlineInputBorder()),
            ),
          ],
        ),
        PaymentSummaryCard(
          productName: MembershipContentService.productName,
          plan: plan,
          adminFee: 0,
        ),
        AppActionButton(
          label: _submitting ? 'Memproses...' : 'Buat Pesanan',
          height: 48,
          leading: _submitting
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : null,
          onPressed: _submitting ? null : _subscribe,
        ),
        const Text(
          'Pembayaran diproses melalui Midtrans. Setelah membayar, tekan tombol cek status untuk mengaktifkan Premium.',
          textAlign: TextAlign.center,
          style: DS.caption,
        ),
      ],
    );
  }
}

class _PaymentWebView extends StatefulWidget {
  const _PaymentWebView({required this.orderId, required this.paymentUrl});
  final int orderId;
  final String paymentUrl;
  @override
  State<_PaymentWebView> createState() => _PaymentWebViewState();
}

class _PaymentWebViewState extends State<_PaymentWebView> {
  late final WebViewController _controller;
  bool _checking = false;
  String? _message;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate())
      ..loadRequest(Uri.parse(widget.paymentUrl));
    final platform = _controller.platform;
    if (platform is AndroidWebViewController) {
      platform.setMediaPlaybackRequiresUserGesture(false);
    }
  }

  Future<void> _verify() async {
    if (_checking) return;
    setState(() {
      _checking = true;
      _message = null;
    });
    try {
      final raw = await ApiClient.postData(
        '/subscriptions/${widget.orderId}/verify',
      );
      final data = raw is Map
          ? raw.map((k, v) => MapEntry('$k', v))
          : <String, dynamic>{};
      final status = '${data['status'] ?? ''}'.toLowerCase();
      if (!mounted) return;
      if (status == 'paid') {
        Navigator.of(context).pop(true);
      } else {
        setState(
          () => _message =
              'Status pembayaran saat ini: ${data['status'] ?? 'pending'}.',
        );
      }
    } catch (error) {
      if (mounted) setState(() => _message = 'Verifikasi gagal: $error');
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Pembayaran'),
      actions: [
        IconButton(
          onPressed: () => _controller.reload(),
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: Column(
      children: [
        Expanded(child: WebViewWidget(controller: _controller)),
        if (_message != null)
          Padding(
            padding: const EdgeInsets.all(8),
            child: Text(_message!, style: const TextStyle(color: Colors.red)),
          ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: _checking ? null : _verify,
                icon: _checking
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Icon(Icons.verified_outlined),
                label: Text(
                  _checking ? 'Mengecek...' : 'Saya Sudah Bayar / Cek Status',
                ),
              ),
            ),
          ),
        ),
      ],
    ),
  );
}
