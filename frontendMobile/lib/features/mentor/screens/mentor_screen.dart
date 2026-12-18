import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/constants/design_tokens.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_config.dart';
import '../../../core/widgets/app_loading_indicator.dart';
import '../../home/widgets/greeting_header.dart';
import 'in_app_live_class_screen.dart';

class MentorScreen extends StatefulWidget {
  const MentorScreen({super.key});
  @override
  State<MentorScreen> createState() => _MentorScreenState();
}

class _MentorScreenState extends State<MentorScreen> {
  List<Map<String, dynamic>> _sessions = [];
  bool _loading = true;
  String? _error;

  Map<String, dynamic> _map(dynamic value) => value is Map
      ? value.map((key, value) => MapEntry(key.toString(), value))
      : <String, dynamic>{};

  List<Map<String, dynamic>> _sessionRows(dynamic response) {
    dynamic payload = response;
    while (payload is Map && payload['data'] != null) {
      payload = payload['data'];
    }
    if (payload is List) {
      return payload.whereType<Map>().map(_map).toList();
    }
    if (payload is Map) {
      final sessions = payload['upcoming_sessions'] ?? payload['sessions'];
      if (sessions is List) return sessions.whereType<Map>().map(_map).toList();
      if (payload.containsKey('starts_at') || payload.containsKey('title')) {
        return [_map(payload)];
      }
      return [];
    }
    if (payload == null) return [];
    throw const FormatException('Format jadwal mentor tidak dikenali.');
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted && !_loading) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      List<Map<String, dynamic>> sessions;
      try {
        sessions = _sessionRows(
          await ApiClient.getData('/mentors/sessions'),
        );
      } catch (_) {
        sessions = _sessionRows(
          await ApiClient.getData('/mentors/sessions/next'),
        );
      }
      if (mounted) setState(() => _sessions = sessions);
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: DS.pageBackground,
    body: RefreshIndicator(
      onRefresh: _load,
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
            expandedHeight: 330,
            shape: const RoundedRectangleBorder(
              borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(30),
                bottomRight: Radius.circular(30),
              ),
            ),
            title: const Padding(
              padding: EdgeInsets.only(top: 8),
              child: GreetingHeader(),
            ),
            flexibleSpace: FlexibleSpaceBar(
              stretchModes: const [StretchMode.zoomBackground],
              background: ClipRRect(
                borderRadius: const BorderRadius.only(
                  bottomLeft: Radius.circular(30),
                  bottomRight: Radius.circular(30),
                ),
                child: Container(
                  decoration: const BoxDecoration(
                    image: DecorationImage(
                      image: AssetImage('assets/images/header_bg.jpeg'),
                      fit: BoxFit.cover,
                      alignment: Alignment.topCenter,
                    ),
                  ),
                  child: const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 20),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [_MentorHero(), SizedBox(height: 24)],
                    ),
                  ),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 36),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Expanded(
                        child: Text(
                          'Jadwal Kelas Live',
                          style: DS.sectionTitle,
                        ),
                      ),
                      if (!_loading)
                        InkWell(
                          onTap: _load,
                          borderRadius: BorderRadius.circular(10),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.refresh_rounded,
                                  size: 16,
                                  color: DS.primary,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Muat ulang',
                                  style: DS.label.copyWith(fontSize: 12),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (_loading)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 32),
                      child: AppLoadingIndicator(
                        size: 28,
                        message: 'Memuat jadwal kelas live...',
                      ),
                    ),
                  if (_error != null && !_loading)
                    _buildStateCard(
                      icon: Icons.cloud_off_rounded,
                      iconColor: DS.danger,
                      iconBg: DS.dangerSoft,
                      title: 'Jadwal kelas belum dapat dimuat',
                      message: _error!,
                      action: ElevatedButton.icon(
                        onPressed: _load,
                        icon: const Icon(Icons.refresh_rounded, size: 18),
                        label: const Text('Coba lagi'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: DS.primary,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    )
                  else if (_sessions.isEmpty && !_loading)
                    _buildStateCard(
                      icon: Icons.live_tv_rounded,
                      iconColor: DS.primary,
                      iconBg: DS.primarySoft,
                      title: 'Belum ada sesi live mendatang',
                      message:
                          'Jadwal kelas live terbaru bersama mentor akan tampil di sini.',
                    ),
                  for (final session in _sessions) ...[
                    _sessionCard(session),
                    const SizedBox(height: 16),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );

  Widget _buildStateCard({
    required IconData icon,
    required Color iconColor,
    required Color iconBg,
    required String title,
    required String message,
    Widget? action,
  }) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(22),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: DS.borderSoft),
      boxShadow: DS.cardShadow,
    ),
    child: Column(
      children: [
        Container(
          width: 52,
          height: 52,
          decoration: BoxDecoration(color: iconBg, shape: BoxShape.circle),
          child: Icon(icon, color: iconColor, size: 26),
        ),
        const SizedBox(height: 12),
        Text(title, style: DS.cardTitle, textAlign: TextAlign.center),
        const SizedBox(height: 6),
        Text(message, style: DS.caption, textAlign: TextAlign.center),
        if (action != null) ...[const SizedBox(height: 14), action],
      ],
    ),
  );

  String? _resolveImageUrl(dynamic raw) {
    final value = raw?.toString().trim();
    if (value == null || value.isEmpty || value == 'null') return null;
    final uri = Uri.tryParse(value) ?? Uri.tryParse(Uri.encodeFull(value));
    if (uri == null) return null;
    if (uri.hasScheme) {
      if (!{'http', 'https'}.contains(uri.scheme.toLowerCase())) return null;
      if (uri.host == 'localhost' || uri.host == '127.0.0.1') {
        final api = Uri.parse(ApiConfig.baseUrl);
        return uri
            .replace(
              scheme: api.scheme,
              host: api.host,
              port: api.hasPort ? api.port : null,
            )
            .toString();
      }
      return uri.toString();
    }
    if (value.startsWith('//')) return 'https:$value';
    final base = Uri.parse(ApiConfig.baseUrl);
    return value.startsWith('/')
        ? base.replace(path: value).toString()
        : base.resolve(value).toString();
  }

  String _platformLabel(String platform) => switch (platform) {
    'zoom' => 'Zoom Meeting',
    'google_meet' || 'meet' => 'Google Meet',
    'youtube' => 'YouTube Live',
    _ => 'Kelas Live',
  };

  IconData _platformIcon(String platform) => switch (platform) {
    'zoom' => Icons.videocam_rounded,
    'google_meet' || 'meet' => Icons.video_camera_front_rounded,
    'youtube' => Icons.smart_display_rounded,
    _ => Icons.live_tv_rounded,
  };

  String _scheduleText(Map<String, dynamic> session, DateTime? startsAt) {
    final label = session['label']?.toString().trim() ?? '';
    if (label.isNotEmpty) return label;
    if (startsAt == null) return 'Jadwal akan diumumkan';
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
    final hh = startsAt.hour.toString().padLeft(2, '0');
    final mm = startsAt.minute.toString().padLeft(2, '0');
    return '${startsAt.day} ${months[startsAt.month - 1]} ${startsAt.year}, $hh:$mm WIB';
  }

  Widget _sessionCard(Map<String, dynamic> session) {
    final meeting = session['meeting_url']?.toString().trim();
    final platform = '${session['platform_type'] ?? 'other'}'.toLowerCase();
    final startsAt = DateTime.tryParse('${session['starts_at'] ?? ''}')
        ?.toLocal();
    final durationMinutes =
        (session['duration_minutes'] as num?)?.toInt() ?? 60;
    final now = DateTime.now();
    final isLiveWindow =
        startsAt != null &&
        !now.isBefore(startsAt) &&
        now.isBefore(startsAt.add(Duration(minutes: durationMinutes)));
    final status = isLiveWindow
        ? 'live'
        : '${session['live_status'] ?? 'upcoming'}'.toLowerCase();
    final isLive = status == 'live';
    final isEnded = status == 'ended';
    final canJoin = session['can_join'] == true || isLive;
    final group = session['group_url']?.toString().trim();
    final title = session['title']?.toString().trim().isNotEmpty == true
        ? session['title'].toString().trim()
        : 'Sesi Mentoring Live';
    final mentorName =
        session['mentor_name']?.toString().trim().isNotEmpty == true
        ? session['mentor_name'].toString().trim()
        : 'Mentor Sahabat Alfary';
    final mentorPhoto = _resolveImageUrl(
      session['mentor_photo'] ?? session['photo_url'],
    );
    final scheduleLabel = _scheduleText(session, startsAt);

    final statusColor = isLive
        ? const Color(0xFF16A36A)
        : isEnded
        ? const Color(0xFF64748B)
        : DS.primary;
    final statusBg = isLive
        ? const Color(0xFFEAFBF3)
        : isEnded
        ? const Color(0xFFF1F5F9)
        : DS.primarySoft;
    final statusText = isLive
        ? 'SEDANG LIVE'
        : isEnded
        ? 'SELESAI'
        : 'AKAN DATANG';

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isLive
              ? const Color(0xFF16A36A).withValues(alpha: 0.4)
              : DS.borderSoft,
          width: isLive ? 1.4 : 1,
        ),
        boxShadow: DS.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header strip: status live + platform
          Container(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            decoration: BoxDecoration(
              color: isLive
                  ? const Color(0xFFF3FDF8)
                  : const Color(0xFFF7FAFE),
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(19),
              ),
              border: const Border(
                bottom: BorderSide(color: Color(0xFFEDF2F7)),
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: statusBg,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7,
                        height: 7,
                        decoration: BoxDecoration(
                          color: statusColor,
                          shape: BoxShape.circle,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        statusText,
                        style: TextStyle(
                          fontFamily: DS.fontFamily,
                          color: statusColor,
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ],
                  ),
                ),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: DS.borderSoft),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _platformIcon(platform),
                        size: 13,
                        color: DS.primary,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        _platformLabel(platform),
                        style: const TextStyle(
                          fontFamily: DS.fontFamily,
                          color: DS.textPrimary,
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Main body
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    _mentorAvatar(mentorName, mentorPhoto),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: DS.itemTitle.copyWith(height: 1.3),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(
                                Icons.verified_user_rounded,
                                size: 14,
                                color: DS.primary,
                              ),
                              const SizedBox(width: 5),
                              Expanded(
                                child: Text(
                                  mentorName,
                                  style: DS.caption.copyWith(
                                    fontWeight: FontWeight.w500,
                                    color: DS.textSecondary,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // Schedule & duration strip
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
                        Icons.calendar_today_rounded,
                        size: 15,
                        color: DS.primary,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          scheduleLabel,
                          style: DS.caption.copyWith(
                            color: DS.textPrimary,
                            fontWeight: FontWeight.w600,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.schedule_rounded,
                              size: 12,
                              color: DS.textSecondary,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '$durationMinutes mnt',
                              style: DS.caption.copyWith(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                // Primary & secondary actions
                if (meeting != null && meeting.isNotEmpty) ...[
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    height: 46,
                    child: ElevatedButton.icon(
                      onPressed: canJoin
                          ? () => Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) =>
                                    InAppLiveClassScreen(session: session),
                              ),
                            )
                          : null,
                      icon: Icon(
                        canJoin
                            ? Icons.play_circle_fill_rounded
                            : Icons.lock_clock_rounded,
                        size: 20,
                      ),
                      label: Text(
                        canJoin
                            ? 'Tonton & Gabung Kelas Live'
                            : isEnded
                            ? 'Sesi Telah Berakhir'
                            : 'Belum Dapat Bergabung',
                        style: DS.button,
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isLive
                            ? const Color(0xFF16A36A)
                            : DS.primary,
                        foregroundColor: Colors.white,
                        disabledBackgroundColor: const Color(0xFFE2E8F0),
                        disabledForegroundColor: const Color(0xFF64748B),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ],

                if (group != null && group.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    height: 42,
                    child: OutlinedButton.icon(
                      onPressed: () => _copy(group),
                      icon: const Icon(Icons.forum_outlined, size: 17),
                      label: const Text(
                        'Salin Tautan Grup Mentor',
                        style: TextStyle(
                          fontFamily: DS.fontFamily,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: DS.primary,
                        side: BorderSide(
                          color: DS.primary.withValues(alpha: 0.35),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _mentorAvatar(String name, String? photoUrl) {
    final initial = name.trim().isEmpty ? 'M' : name.trim()[0].toUpperCase();
    Widget fallback() => Center(
      child: Text(
        initial,
        style: const TextStyle(
          fontFamily: DS.fontFamily,
          color: DS.primary,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
      ),
    );

    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: DS.primarySoft,
        shape: BoxShape.circle,
        border: Border.all(
          color: DS.primary.withValues(alpha: 0.18),
          width: 1.5,
        ),
      ),
      child: ClipOval(
        child: photoUrl != null
            ? Image.network(
                photoUrl,
                width: 48,
                height: 48,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => fallback(),
              )
            : fallback(),
      ),
    );
  }

  void _copy(String value) {
    Clipboard.setData(ClipboardData(text: value));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Tautan grup mentor disalin.')),
    );
  }
}

class _MentorHero extends StatelessWidget {
  const _MentorHero();
  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.94),
      borderRadius: BorderRadius.circular(20),
      boxShadow: [
        BoxShadow(
          color: const Color(0xFF0A6FAF).withValues(alpha: 0.12),
          blurRadius: 16,
          offset: const Offset(0, 6),
        ),
      ],
    ),
    child: Row(
      children: [
        Container(
          width: 52,
          height: 52,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF0A6FAF), Color(0xFF48B5FF)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(15),
          ),
          child: const Icon(
            Icons.live_tv_rounded,
            color: Colors.white,
            size: 26,
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: DS.primarySoft,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: const Text(
                  'LIVE MENTORING',
                  style: TextStyle(
                    fontFamily: DS.fontFamily,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: DS.primary,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Kelas Live Bersama Mentor',
                style: TextStyle(
                  fontFamily: DS.fontFamily,
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: DS.textPrimary,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Ikuti sesi interaktif dan bahas soal langsung bersama mentor.',
                style: DS.caption.copyWith(fontSize: 12),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}
