import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../../../core/constants/design_tokens.dart';

class InAppLiveClassScreen extends StatefulWidget {
  const InAppLiveClassScreen({super.key, required this.session});

  final Map<String, dynamic> session;

  @override
  State<InAppLiveClassScreen> createState() => _InAppLiveClassScreenState();
}

class _InAppLiveClassScreenState extends State<InAppLiveClassScreen> {
  WebViewController? _controller;
  bool _loading = true;
  String? _error;

  String get _platform =>
      (widget.session['platform_type'] ?? widget.session['platform'] ?? '')
          .toString()
          .toLowerCase();

  String? get _meetingUrl {
    final value = (widget.session['meeting_url'] ??
            widget.session['join_url'] ??
            widget.session['url'] ??
            '')
        .toString()
        .trim();
    if (value.isNotEmpty) return value;

    final meetingNumber = (widget.session['meeting_number'] ?? '')
        .toString()
        .replaceAll(RegExp(r'\D'), '');
    if (_platform == 'zoom' && meetingNumber.isNotEmpty) {
      final passcode = (widget.session['passcode'] ?? '').toString().trim();
      return Uri.https('zoom.us', '/j/$meetingNumber', {
        if (passcode.isNotEmpty) 'pwd': passcode,
      }).toString();
    }
    return null;
  }

  @override
  void initState() {
    super.initState();
    unawaited(_prepare());
  }

  Future<void> _prepare() async {
    setState(() {
      _loading = true;
      _error = null;
      _controller = null;
    });

    if (_platform == 'zoom' || _platform == 'google_meet') {
      setState(() => _loading = false);
      return;
    }

    final source = _meetingUrl;
    final uri = source == null ? null : Uri.tryParse(source);
    if (uri == null ||
        !uri.hasScheme ||
        !{'http', 'https'}.contains(uri.scheme.toLowerCase())) {
      setState(() {
        _error = 'Tautan kelas live belum tersedia.';
        _loading = false;
      });
      return;
    }

    try {
      final controller = WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(const Color(0xFF0B1220))
        ..setNavigationDelegate(
          NavigationDelegate(
            onPageStarted: (_) {
              if (mounted) setState(() => _loading = true);
            },
            onPageFinished: (_) {
              if (mounted) setState(() => _loading = false);
            },
            onWebResourceError: (error) {
              if (mounted) {
                setState(() {
                  _error = 'Kelas live belum dapat dimuat. Coba buka tautan '
                      'kelas melalui aplikasi resminya.';
                  _loading = false;
                });
              }
            },
            onNavigationRequest: (request) {
              final requestUri = Uri.tryParse(request.url);
              if (requestUri != null &&
                  {'zoomus', 'zoommtg', 'intent'}.contains(requestUri.scheme)) {
                unawaited(_launchExternal(requestUri));
                return NavigationDecision.prevent;
              }
              return NavigationDecision.navigate;
            },
          ),
        );

      if (controller.platform is AndroidWebViewController) {
        final androidController =
            controller.platform as AndroidWebViewController;
        await androidController.setMediaPlaybackRequiresUserGesture(false);
        await androidController.setOnPlatformPermissionRequest((request) {
          unawaited(request.grant());
        });
      }

      if (!mounted) return;
      setState(() => _controller = controller);
      await controller.loadRequest(_targetUri(uri));
    } catch (_) {
      if (mounted) {
        setState(() {
          _error = 'Terjadi kendala saat membuka kelas live.';
          _loading = false;
        });
      }
    }
  }

  Uri _targetUri(Uri source) {
    if (_platform != 'youtube') return source;

    final videoId = _youtubeVideoId(source);
    if (videoId == null) return source;
    return Uri.https('www.youtube-nocookie.com', '/embed/$videoId', {
      'autoplay': '1',
      'playsinline': '1',
    });
  }

  String? _youtubeVideoId(Uri uri) {
    final host = uri.host.toLowerCase();
    if (host == 'youtu.be') {
      return uri.pathSegments.isEmpty ? null : uri.pathSegments.first;
    }
    if (!host.contains('youtube.com')) return null;
    if (uri.path == '/watch') return uri.queryParameters['v'];

    const videoPaths = {'embed', 'live', 'shorts'};
    if (uri.pathSegments.length >= 2 &&
        videoPaths.contains(uri.pathSegments.first)) {
      return uri.pathSegments[1];
    }
    return null;
  }

  Future<void> _launchExternal(Uri uri) async {
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Tautan kelas tidak dapat dibuka.')),
      );
    }
  }

  Future<void> _openMeeting() async {
    final source = _meetingUrl;
    final uri = source == null ? null : Uri.tryParse(source);
    if (uri == null ||
        !{'http', 'https'}.contains(uri.scheme.toLowerCase())) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Tautan kelas live belum tersedia.')),
      );
      return;
    }
    await _launchExternal(uri);
  }

  String _sessionDate() {
    final raw = (widget.session['starts_at'] ??
            widget.session['start_time'] ??
            widget.session['scheduled_at'] ??
            '')
        .toString();
    final date = DateTime.tryParse(raw)?.toLocal();
    if (date == null) return 'Jadwal akan ditampilkan oleh mentor';
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'Mei',
      'Jun',
      'Jul',
      'Agu',
      'Sep',
      'Okt',
      'Nov',
      'Des',
    ];
    final minute = date.minute.toString().padLeft(2, '0');
    return '${date.day} ${months[date.month - 1]} ${date.year} • '
        '${date.hour}:$minute';
  }

  String get _platformName => switch (_platform) {
    'zoom' => 'Zoom Meeting',
    'google_meet' || 'meet' => 'Google Meet',
    'youtube' => 'YouTube Live',
    _ => 'Kelas Live',
  };

  @override
  Widget build(BuildContext context) {
    final title = (widget.session['title'] ?? 'Kelas live bersama mentor')
        .toString();
    final mentor = widget.session['mentor'];
    final mentorName =
        (widget.session['mentor_name'] ??
                (mentor is Map ? mentor['name'] : null) ??
                '')
            .toString();
    final durationMinutes =
        (widget.session['duration_minutes'] as num?)?.toInt() ?? 60;

    return Scaffold(
      backgroundColor: DS.pageBackground,
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: DS.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0.5,
        title: const Text(
          'Kelas Live',
          style: TextStyle(
            fontFamily: DS.fontFamily,
            fontWeight: FontWeight.w700,
            fontSize: 17,
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Muat ulang',
            onPressed: _prepare,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: 'Buka tautan kelas',
            onPressed: _openMeeting,
            icon: const Icon(Icons.open_in_new_rounded),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
        children: [
          Container(
            decoration: BoxDecoration(
              color: const Color(0xFF0B1220),
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: DS.primary.withValues(alpha: 0.16),
                width: 1.2,
              ),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFF0B1220).withValues(alpha: 0.18),
                  blurRadius: 22,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(21),
              child: AspectRatio(
                aspectRatio: 16 / 9,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (_controller != null && _error == null)
                      WebViewWidget(controller: _controller!)
                    else
                      _playerPlaceholder(),
                    if (_loading)
                      Container(
                        color: const Color(0xFF0B1220).withValues(alpha: 0.5),
                        alignment: Alignment.center,
                        child: const CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2.5,
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: DS.borderSoft),
              boxShadow: DS.cardShadow,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: DS.cardTitle.copyWith(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                          height: 1.3,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    _statusBadge(),
                  ],
                ),
                if (mentorName.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      const Icon(
                        Icons.verified_user_rounded,
                        size: 16,
                        color: DS.primary,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          'Bersama $mentorName',
                          style: DS.body.copyWith(
                            color: DS.textSecondary,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 14),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF4F8FC),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.calendar_month_outlined,
                        size: 17,
                        color: DS.primary,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _sessionDate(),
                          style: DS.caption.copyWith(
                            color: DS.textPrimary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '$durationMinutes mnt',
                        style: DS.caption.copyWith(
                          color: DS.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DS.warningSoft,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(
                          Icons.info_outline_rounded,
                          size: 18,
                          color: DS.premiumText,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _error!,
                            style: DS.caption.copyWith(color: DS.premiumText),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: _openMeeting,
                    icon: const Icon(Icons.open_in_new_rounded, size: 19),
                    label: Text(
                      _platform == 'zoom'
                          ? 'Gabung lewat Zoom'
                          : _platform == 'google_meet'
                          ? 'Gabung lewat Google Meet'
                          : 'Buka Tautan Kelas',
                      style: DS.button,
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: DS.primary,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _playerPlaceholder() {
    final externalMeeting = _platform == 'zoom' || _platform == 'google_meet';
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF0B1220), Color(0xFF132642)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      padding: const EdgeInsets.all(18),
      child: Stack(
        children: [
          Positioned(
            top: 0,
            left: 0,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: Colors.white.withValues(alpha: 0.16)),
              ),
              child: Text(
                _platformName,
                style: const TextStyle(
                  fontFamily: DS.fontFamily,
                  color: Colors.white,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 58,
                  height: 58,
                  decoration: BoxDecoration(
                    color: DS.accent.withValues(alpha: 0.18),
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: DS.accent.withValues(alpha: 0.45),
                      width: 1.5,
                    ),
                  ),
                  child: Icon(
                    _error != null
                        ? Icons.signal_wifi_connected_no_internet_4_rounded
                        : externalMeeting
                        ? Icons.video_camera_front_rounded
                        : Icons.live_tv_rounded,
                    size: 28,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  _error != null
                      ? 'Kelas belum dapat dimuat di sini'
                      : externalMeeting
                      ? 'Kelas live melalui $_platformName'
                      : 'Menyiapkan siaran kelas live…',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontFamily: DS.fontFamily,
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  externalMeeting
                      ? 'Ketuk tombol di bawah untuk langsung masuk ke ruang kelas.'
                      : 'Pastikan koneksi internetmu stabil.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontFamily: DS.fontFamily,
                    color: Colors.white70,
                    fontSize: 11.5,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _statusBadge() {
    final status = (widget.session['live_status'] ??
            widget.session['status'] ??
            '')
        .toString()
        .toLowerCase();
    final isLive =
        status == 'live' ||
        widget.session['is_live'] == true ||
        _isWithinLiveWindow();
    final color = isLive ? const Color(0xFF16A36A) : DS.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        isLive ? 'LIVE' : 'TERJADWAL',
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.4,
        ),
      ),
    );
  }

  bool _isWithinLiveWindow() {
    final startsAt = DateTime.tryParse(
      '${widget.session['starts_at'] ?? ''}',
    )?.toLocal();
    if (startsAt == null) return false;
    final duration =
        (widget.session['duration_minutes'] as num?)?.toInt() ?? 60;
    final now = DateTime.now();
    return !now.isBefore(startsAt) &&
        now.isBefore(startsAt.add(Duration(minutes: duration)));
  }
}
