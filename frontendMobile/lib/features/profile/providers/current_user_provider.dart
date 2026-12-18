import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart' show Color, Colors;
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/network/api_client.dart';
import '../models/profile_models.dart';

class CurrentUserProvider extends ChangeNotifier {
  String fullName = '';
  String university = '';
  String email = '';
  String phoneNumber = '';
  String dateOfBirth = '';
  String major = '';
  String nickname = '';
  Uint8List? avatarBytes;
  String? profilePictureUrl;
  bool isPremium = false;
  int premiumMonths = 0;
  Color get premiumColor => premiumMonths >= 6
      ? const Color(0xFFFFD54F)
      : premiumMonths >= 3
      ? const Color(0xFFFF9800)
      : premiumMonths >= 1
      ? const Color(0xFFE53935)
      : Colors.white70;
  bool loading = false;
  int totalPoints = 0;
  int? backendLevel;
  int? backendXpTarget;
  int streakDays = 0;
  String streakStatus = 'inactive';
  bool canRestoreStreak = false;
  int restorableStreak = 0;
  int restoreRemaining = 0;
  int missedDaysCount = 0;
  int maxMissedBeforeReset = 3;
  bool streakIsBroken = false;
  DateTime? _accountCreatedAt;
  List<StreakDay> streakWeek = const [];

  // XP akun mengikuti total poin dari backend. Satu level membutuhkan 1.000 XP.
  int get level => backendLevel ?? (totalPoints ~/ 1000 + 1);
  int get xp => backendLevel == null ? totalPoints % 1000 : totalPoints;
  int get xpTarget => backendXpTarget ?? 1000;

  String get displayName => fullName.trim().isEmpty ? 'Pengguna' : fullName;
  String get displayUniversity => university.trim().isEmpty
      ? 'Tambahkan universitas di Profil'
      : university;

  Future<void> load() async {
    loading = true;
    notifyListeners();
    try {
      final result = await ApiClient.getData('/users/dashboard');
      if (result is Map) {
        fullName = '${result['full_name'] ?? ''}'.trim();
        university = '${result['university'] ?? ''}'.trim();
        email = '${result['email'] ?? ''}'.trim();
        phoneNumber = '${result['phone_number'] ?? ''}'.trim();
        dateOfBirth = '${result['date_of_birth'] ?? ''}'.trim();
        major = '${result['major'] ?? ''}'.trim();
        nickname = '${result['nickname'] ?? ''}'.trim();
        profilePictureUrl = result['profile_picture']?.toString();
        _accountCreatedAt =
            DateTime.tryParse(
              '${result['created_at'] ?? result['createdAt'] ?? ''}',
            )?.toLocal() ??
            _accountCreatedAt;
        final dashPoints =
            result['total_points'] ?? result['total_xp'] ?? result['points'];
        if (dashPoints is num) totalPoints = dashPoints.toInt();
        backendLevel = (result['level'] as num?)?.toInt();
        backendXpTarget =
            (result['xp_target'] ?? result['level_xp_target']) is num
            ? ((result['xp_target'] ?? result['level_xp_target']) as num)
                  .toInt()
            : backendXpTarget;
        isPremium = result['is_premium'] == true || result['is_premium'] == 1;
        // Paket dibaca dari status langganan, bukan perkiraan tanggal kedaluwarsa.
        premiumMonths = 0;
        final preferences = await SharedPreferences.getInstance();
        final savedAvatar = preferences.getString(_avatarKey(email));
        avatarBytes = savedAvatar == null ? null : base64Decode(savedAvatar);
      }
      await loadStreak();
      try {
        final subscription = await ApiClient.getData('/subscriptions/status');
        if (subscription is Map) {
          isPremium =
              subscription['is_premium'] == true ||
              subscription['is_premium'] == 1;
          final order = subscription['last_order'];
          if (isPremium && order is Map && order['status'] == 'paid') {
            premiumMonths = (order['duration_months'] as num?)?.toInt() ?? 0;
          } else {
            premiumMonths = 0;
          }
        }
      } catch (_) {
        // Status pada dashboard tetap tersedia bila endpoint langganan gagal.
      }
      await _loadProgressSummary();
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> _loadProgressSummary() async {
    try {
      final summary = await ApiClient.getData('/progress/summary');
      if (summary is Map) {
        final rawTotal =
            summary['total_points'] ??
            summary['total_xp'] ??
            summary['points'];
        if (rawTotal is num) {
          totalPoints = rawTotal.toInt();
        } else if (summary['xp'] is num) {
          totalPoints = (summary['xp'] as num).toInt();
        }
        backendLevel = (summary['level'] as num?)?.toInt() ?? backendLevel;
        backendXpTarget =
            (summary['xp_target'] as num?)?.toInt() ?? backendXpTarget;
        streakDays = (summary['streak_days'] as num?)?.toInt() ?? streakDays;
      }
    } catch (_) {
      // Profile data can still render if the progress summary is unavailable.
    }
  }

  /// Segarkan XP, level, dan streak tanpa mengosongkan state profil.
  Future<void> refreshProgress() async {
    await Future.wait([_loadProgressSummary(), loadStreak()]);
    notifyListeners();
  }

  /// Sinkronkan poin/streak dari endpoint lain (mis. Home atau hasil latihan).
  void syncProgress({int? points, int? streak}) {
    var changed = false;
    if (points != null && points != totalPoints) {
      totalPoints = points;
      changed = true;
    }
    if (streak != null && streak != streakDays) {
      streakDays = streak;
      changed = true;
    }
    if (changed) notifyListeners();
  }

  void _updateStreakWeek(Map data) {
    final createdRaw = data['account_created_at'] ?? data['created_at'];
    final createdAt =
        DateTime.tryParse('${createdRaw ?? ''}')?.toLocal() ??
        _accountCreatedAt;
    final createdDay = createdAt == null
        ? null
        : DateTime(createdAt.year, createdAt.month, createdAt.day);
    final noMissedDays = missedDaysCount == 0 && !streakIsBroken;
    final now = DateTime.now();
    final monday = DateTime(
      now.year,
      now.month,
      now.day,
    ).subtract(Duration(days: now.weekday - 1));

    final weeklyDays = data['weekly_days'];
    if (weeklyDays is List) {
      const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
      streakWeek = List.generate(7, (index) {
        final item = index < weeklyDays.length && weeklyDays[index] is Map
            ? Map<String, dynamic>.from(weeklyDays[index] as Map)
            : <String, dynamic>{};
        final dayDate =
            DateTime.tryParse('${item['date'] ?? ''}')?.toLocal() ??
            monday.add(Duration(days: index));
        final dayOnly = DateTime(dayDate.year, dayDate.month, dayDate.day);
        final beforeAccountCreated =
            createdDay != null && dayOnly.isBefore(createdDay);
        final rawStatus = '${item['status'] ?? 'pending'}'.toLowerCase();
        final status = switch (rawStatus) {
          'completed' => StreakDayStatus.done,
          'missed' => (noMissedDays || beforeAccountCreated)
              ? StreakDayStatus.upcoming
              : StreakDayStatus.missed,
          _ => StreakDayStatus.upcoming,
        };
        return StreakDay(label: labels[index], status: status);
      });
      return;
    }

    String dateOnly(dynamic value) {
      final text = '$value';
      return text.length >= 10 ? text.substring(0, 10) : text;
    }

    final raw =
        data['activity_dates'] ?? data['activityDates'] ?? data['active_dates'];
    final active = raw is List ? raw.map(dateOnly).toSet() : <String>{};
    final missedRaw = data['missed_dates'];
    final missed = missedRaw is List
        ? missedRaw.map(dateOnly).toSet()
        : <String>{};
    final labels = const ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    streakWeek = List.generate(7, (index) {
      final date = monday.add(Duration(days: index));
      final key =
          '${date.year.toString().padLeft(4, '0')}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
      final isFuture = date.isAfter(DateTime(now.year, now.month, now.day));
      final beforeAccountCreated =
          createdDay != null && date.isBefore(createdDay);
      final isMissed =
          !noMissedDays &&
          !beforeAccountCreated &&
          (missed.contains(key) ||
              (!isFuture &&
                  data['last_activity_date'] != null &&
                  key != dateOnly(data['last_activity_date'])));
      final status = active.contains(key)
          ? StreakDayStatus.done
          : isMissed
          ? StreakDayStatus.missed
          : StreakDayStatus.upcoming;
      return StreakDay(label: labels[index], status: status);
    });
  }

  Future<void> loadStreak() async {
    try {
      final response = await ApiClient.getData('/progress/streak');
      if (response is Map) {
        final nested = response['streak'];
        final data = <String, dynamic>{
          for (final entry in response.entries)
            entry.key.toString(): entry.value,
          if (nested is Map)
            for (final entry in nested.entries)
              entry.key.toString(): entry.value,
        };
        final rawStreak = data['streak_days'] ?? data['current_streak'];
        streakDays = rawStreak is num
            ? rawStreak.toInt()
            : data['streak'] is num
            ? (data['streak'] as num).toInt()
            : streakDays;
        streakStatus = '${data['status'] ?? streakStatus}';
        missedDaysCount = (data['missed_days_count'] as num?)?.toInt() ?? 0;
        maxMissedBeforeReset =
            (data['max_missed_before_reset'] as num?)?.toInt() ?? 3;
        streakIsBroken = data['is_broken'] == true;
        canRestoreStreak = data['can_restore'] == true;
        restorableStreak = (data['restorable_streak'] as num?)?.toInt() ?? 0;
        final quota = data['restore_quota'];
        _updateStreakWeek(data);
        restoreRemaining = quota is Map
            ? (quota['remaining'] as num?)?.toInt() ?? 0
            : 0;
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<bool> restoreStreak() async {
    try {
      final data = await ApiClient.postData(
        '/progress/streak/restore',
        body: {},
      );
      if (data is Map) {
        streakDays = (data['streak_days'] as num?)?.toInt() ?? restorableStreak;
        streakStatus = '${data['status'] ?? 'safe'}';
        streakIsBroken = data['is_broken'] == true;
        missedDaysCount = (data['missed_days_count'] as num?)?.toInt() ?? 0;
        canRestoreStreak = false;
        restoreRemaining = restoreRemaining > 0 ? restoreRemaining - 1 : 0;
        if (data['weekly_days'] is List) _updateStreakWeek(data);
        notifyListeners();
        await loadStreak();
        return true;
      }
    } catch (_) {}
    return false;
  }

  Future<void> uploadAvatar(File file) async {
    final data = await ApiClient.uploadFile('/uploads?purpose=profile', file);
    if (data is Map && data['url'] != null) {
      profilePictureUrl = '${data['url']}';
      avatarBytes = null;
      notifyListeners();
    }
    await load();
  }

  Future<void> saveAvatar(Uint8List bytes) async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.setString(_avatarKey(email), base64Encode(bytes));
    avatarBytes = bytes;
    notifyListeners();
  }

  String _avatarKey(String accountEmail) =>
      'profile_avatar_${accountEmail.trim().toLowerCase()}';

  Future<void> update({
    required String fullName,
    required String university,
    required String nickname,
    required String phoneNumber,
    required String dateOfBirth,
    required String major,
  }) async {
    await ApiClient.putData(
      '/users/profile',
      body: {
        'full_name': fullName.trim(),
        'university': university.trim(),
        'nickname': nickname.trim(),
        'phone_number': phoneNumber.trim(),
        'date_of_birth': dateOfBirth.trim().isEmpty ? null : dateOfBirth.trim(),
        'major': major.trim(),
      },
    );
    await load();
  }
}
