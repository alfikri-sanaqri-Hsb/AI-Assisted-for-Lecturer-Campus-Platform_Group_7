import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_loading_indicator.dart';

import '../../../app/app_nav.dart';
import '../../learning/screens/material_detail_screen.dart';
import '../../profile/providers/current_user_provider.dart';
import '../widgets/greeting_header.dart';
import '../widgets/main_menu_row.dart';
import '../widgets/continue_learning_card.dart';
import '../widgets/daily_mission_card.dart';
import '../widgets/live_schedule_list.dart';
import '../widgets/testimonial_list.dart';
import '../widgets/promo_banner.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Map<String, dynamic> _data = {};
  bool _loading = true;
  bool _loadingBanners = true;
  Map<String, dynamic>? _nextMentorSession;

  @override
  void initState() {
    super.initState();
    unawaited(_load());
    unawaited(_loadNextMentorSession());
    unawaited(_loadBanners());
    unawaited(_loadTestimonials());
  }

  Future<void> _load() async {
    try {
      final response = await ApiClient.getData('/home');
      if (!mounted || response is! Map) return;
      final updated = _stringMap(response);
      final schedules = _scheduleRows(updated['schedules']);
      updated['schedules'] = _mergeNextSession(schedules);
      final existingTestimonials = _mapRows(_data['testimonials']);
      final incomingTestimonials = _mapRows(updated['testimonials']);
      if (incomingTestimonials.isNotEmpty || existingTestimonials.isNotEmpty) {
        updated['testimonials'] = _mergeTestimonials(
          incomingTestimonials,
          existingTestimonials,
        );
      }
      setState(() {
        _data = {
          ..._data,
          ...updated,
          if (_data['banners'] is List && updated['banners'] == null)
            'banners': _data['banners'],
        };
      });
      final homePoints = updated['points'] ?? updated['total_points'];
      final homeStreak = updated['streak_days'];
      if (homePoints is num || homeStreak is num) {
        context.read<CurrentUserProvider>().syncProgress(
          points: homePoints is num ? homePoints.toInt() : null,
          streak: homeStreak is num ? homeStreak.toInt() : null,
        );
      }
    } catch (_) {
      // Local design content remains visible when the API is unavailable.
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadNextMentorSession() async {
    try {
      final response = await ApiClient.getData('/mentors/sessions/next');
      final payload = response is Map && response['data'] != null
          ? response['data']
          : response;
      if (!mounted || payload is! Map || payload.isEmpty) return;
      _nextMentorSession = _stringMap(payload);
      setState(() {
        _data = {
          ..._data,
          'schedules': _mergeNextSession(_scheduleRows(_data['schedules'])),
        };
      });
    } catch (_) {
      // The Home schedule list remains available if the next-session endpoint fails.
    }
  }

  Future<void> _loadBanners() async {
    try {
      final response = await ApiClient.getData('/banners');
      final raw = response is List
          ? response
          : response is Map
          ? response['banners'] ?? response['items']
          : null;
      if (mounted && raw is List) {
        setState(() {
          _data = {
            ..._data,
            'banners': raw.whereType<Map>().map(_stringMap).toList(),
          };
        });
      }
    } catch (_) {
      // PromoBanner shows bundled artwork if the banner service is unavailable.
    } finally {
      if (mounted) setState(() => _loadingBanners = false);
    }
  }

  Future<void> _loadTestimonials() async {
    try {
      final response = await ApiClient.getData('/testimonials');
      final raw = response is List
          ? response
          : response is Map
          ? response['testimonials'] ?? response['items'] ?? response['data']
          : null;
      if (!mounted || raw is! List) return;
      final fetched = _mapRows(raw);
      if (fetched.isEmpty) return;
      setState(() {
        _data = {
          ..._data,
          'testimonials': _mergeTestimonials(
            _mapRows(_data['testimonials']),
            fetched,
          ),
        };
      });
    } catch (_) {
      // Testimonials from /home remain visible if /testimonials is unavailable.
    }
  }

  List<Map<String, dynamic>> _mapRows(dynamic value) => value is List
      ? value.whereType<Map>().map(_stringMap).toList()
      : <Map<String, dynamic>>[];

  List<Map<String, dynamic>> _mergeTestimonials(
    List<Map<String, dynamic>> primary,
    List<Map<String, dynamic>> secondary,
  ) {
    if (primary.isEmpty) return secondary;
    if (secondary.isEmpty) return primary;

    String? photoOf(Map<String, dynamic> item) {
      for (final key in [
        'photo_url',
        'photoUrl',
        'avatar_url',
        'avatarUrl',
        'profile_photo_url',
        'profilePhotoUrl',
        'profile_photo',
        'profilePhoto',
        'profile_image',
        'profileImage',
        'profile_picture',
        'profilePicture',
        'image_url',
        'imageUrl',
        'avatar',
        'image',
        'photo',
      ]) {
        final raw = item[key];
        final value = (raw is Map ? raw['url'] : raw)?.toString().trim();
        if (value != null && value.isNotEmpty) return value;
      }
      return null;
    }

    return primary.map((item) {
      if (photoOf(item) != null) return item;
      final itemId = item['id']?.toString();
      final itemName = '${item['name'] ?? ''}'.trim().toLowerCase();
      for (final candidate in secondary) {
        final candId = candidate['id']?.toString();
        final candName = '${candidate['name'] ?? ''}'.trim().toLowerCase();
        final matched =
            (itemId != null && itemId.isNotEmpty && itemId == candId) ||
            (itemName.isNotEmpty && itemName == candName);
        if (matched && photoOf(candidate) != null) {
          return {...item, ...candidate};
        }
      }
      return item;
    }).toList();
  }

  Map<String, dynamic> _stringMap(Map value) =>
      value.map((key, value) => MapEntry('$key', value));

  List<Map<String, dynamic>> _scheduleRows(dynamic value) => value is List
      ? value.whereType<Map>().map(_stringMap).toList()
      : <Map<String, dynamic>>[];

  List<Map<String, dynamic>> _mergeNextSession(
    List<Map<String, dynamic>> schedules,
  ) {
    final unique = <Map<String, dynamic>>[];
    for (final schedule in schedules) {
      if (!unique.any((existing) => _sameSchedule(existing, schedule))) {
        unique.add(schedule);
      }
    }

    final mentor = _nextMentorSession;
    if (mentor == null || unique.any((schedule) => _sameSchedule(schedule, mentor))) {
      return unique;
    }

    unique.insert(0, {
      ...mentor,
      'type': 'live_mentoring',
      'title': mentor['title'] ?? 'Sesi Live Mentor',
      'label': mentor['label'] ?? _formatMentorLabel(mentor['starts_at']),
    });
    return unique;
  }

  bool _sameSchedule(Map<String, dynamic> first, Map<String, dynamic> second) {
    final firstId = first['id']?.toString();
    final secondId = second['id']?.toString();
    final firstTitle = '${first['title'] ?? ''}'.trim().toLowerCase();
    final secondTitle = '${second['title'] ?? ''}'.trim().toLowerCase();
    if (firstId != null &&
        firstId.isNotEmpty &&
        firstId == secondId &&
        firstTitle.isNotEmpty &&
        firstTitle == secondTitle) {
      return true;
    }

    final firstStart = DateTime.tryParse('${first['starts_at'] ?? ''}');
    final secondStart = DateTime.tryParse('${second['starts_at'] ?? ''}');
    return firstStart != null &&
        secondStart != null &&
        firstStart.isAtSameMomentAs(secondStart) &&
        firstTitle.isNotEmpty &&
        firstTitle == secondTitle;
  }

  String _formatMentorLabel(dynamic value) {
    final date = DateTime.tryParse('$value')?.toLocal();
    if (date == null) return 'Jadwal mentor';
    final now = DateTime.now();
    final sameDay =
        date.year == now.year && date.month == now.month && date.day == now.day;
    final tomorrow =
        date.difference(DateTime(now.year, now.month, now.day)).inDays == 1;
    final time =
        '${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')} WIB';
    if (sameDay) return 'Hari ini, $time';
    if (tomorrow) return 'Besok, $time';
    return '${date.day}/${date.month}, $time';
  }

  @override
  Widget build(BuildContext context) {
    final account = context.watch<CurrentUserProvider>();
    final schedules = _data['schedules'] is List
        ? (_data['schedules'] as List)
              .whereType<Map>()
              .map((m) => Map<String, dynamic>.from(m))
              .toList()
        : const <Map<String, dynamic>>[];
    final continueLearning =
        _map(_data['continue_learning']) ?? const <String, dynamic>{};
    final testimonials = _data['testimonials'] is List
        ? (_data['testimonials'] as List)
              .whereType<Map>()
              .map((m) => Map<String, dynamic>.from(m))
              .toList()
        : const <Map<String, dynamic>>[];
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(),
        slivers: [
          SliverAppBar(
            pinned: true,
            stretch: true,
            elevation: 0,
            backgroundColor: const Color(0xFF48B5FF),
            toolbarHeight: 95,
            expandedHeight: 380,

            shape: const RoundedRectangleBorder(
              borderRadius: BorderRadius.only(
                bottomLeft: Radius.circular(30),
                bottomRight: Radius.circular(30),
              ),
            ),

            title: const Padding(
              padding: EdgeInsets.only(top: 8.0),
              child: GreetingHeader(),
            ),
            centerTitle: false,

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
                  child: Padding(
                    padding: EdgeInsets.symmetric(horizontal: 20.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        PromoBanner(
                          banners: (_data['banners'] is List)
                              ? (_data['banners'] as List)
                                    .whereType<Map>()
                                    .map((b) => Map<String, dynamic>.from(b))
                                    .toList()
                              : const [],
                          isLoading: _loadingBanners,
                          onTap: () => AppNav.membership(context),
                        ),
                        SizedBox(height: 20),
                        MainMenuRow(),
                        SizedBox(height: 30),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: 20.0,
                vertical: 24.0,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildSectionTitle('Lanjutkan Belajar ➔'),
                  const SizedBox(height: 12),
                  ContinueLearningCard(
                    title:
                        continueLearning['last_material_title']?.toString() ??
                        continueLearning['material_title']?.toString() ??
                        'Mulai belajar',
                    subject:
                        continueLearning['subject']?.toString() ??
                        continueLearning['subtest_name']?.toString() ??
                        'Materi pilihanmu',
                    progress:
                        (((continueLearning['progress_percentage'] ??
                                    continueLearning['progress_percent'])
                                as num?) ??
                            0) /
                        100,
                    onTap: () {
                      final id = (continueLearning['material_id'] as num?)
                          ?.toInt();
                      if (id != null) {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => MaterialDetailScreen(
                              materialId: id,
                              title:
                                  continueLearning['material_title']
                                      ?.toString() ??
                                  'Materi',
                            ),
                          ),
                        );
                      } else {
                        AppNav.materials(context);
                      }
                    },
                  ),

                  const SizedBox(height: 24),

                  _buildSectionTitle('Misi Harian ${account.displayName} ➔'),
                  const SizedBox(height: 12),
                  DailyMissionCard(
                    onTap: () => AppNav.practice(
                      context,
                      topic: 'Misi Harian',
                      randomizeAllSubjects: true,
                    ),
                    onVideoTap: () => AppNav.videos(context),
                    missions: _data['daily_missions'] is List
                        ? List<Map<String, dynamic>>.from(
                            (_data['daily_missions'] as List)
                                .whereType<Map>()
                                .map((m) => Map<String, dynamic>.from(m)),
                          )
                        : const [],
                  ),

                  const SizedBox(height: 24),

                  _buildSectionTitle('Jadwal Live Terdekat ➔'),
                  const SizedBox(height: 12),
                  LiveScheduleList(
                    schedules: schedules,
                    onMentoringTap: () => AppNav.mentor(context),
                    onTryoutTap: () => AppNav.tryouts(context),
                  ),

                  const SizedBox(height: 24),

                  _buildSectionTitle('Apa Kata Mereka?'),
                  const SizedBox(height: 12),
                  if (_loading)
                    const AppLoadingIndicator(
                      size: 26,
                      message: 'Memuat rekomendasi...',
                    ),
                  TestimonialList(items: testimonials),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: const TextStyle(
        fontSize: 16,
        fontWeight: FontWeight.bold,
        color: Colors.black87,
      ),
    );
  }

  Map<String, dynamic>? _map(dynamic value) =>
      value is Map ? Map<String, dynamic>.from(value) : null;
}
