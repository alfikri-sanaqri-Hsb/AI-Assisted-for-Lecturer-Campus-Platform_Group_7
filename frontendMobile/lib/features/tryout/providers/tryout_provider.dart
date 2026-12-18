import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/network/api_client.dart';
import '../models/tryout_models.dart';

/// State halaman Daftar Tryout: data + filter yang dipilih.
class TryoutProvider extends ChangeNotifier {
  TryoutProvider({List<TryoutItem>? items, this.accountEmail = ''})
    : _items = items ?? <TryoutItem>[];

  final String accountEmail;
  List<TryoutItem> _items;
  bool loading = true;
  String? error;

  TryoutItem? _registered;
  String get _registrationKey =>
      'registered_tryout_${accountEmail.trim().toLowerCase()}';

  MyTryout? get myTryout => _registered == null
      ? null
      : MyTryout(
          title: _registered!.title,
          subtitle: _registered!.summary,
          registeredCount: 1,
          backendId: _registered!.backendId,
          item: _registered,
        );

  Future<void> load() async {
    try {
      final raw = await ApiClient.getData('/tryouts');
      if (raw is List) {
        final items = raw
            .whereType<Map>()
            .map((row) {
              final data = row.map((key, value) => MapEntry('$key', value));
              final id = (data['id'] as num?)?.toInt();
              if (id == null) return null;
              final duration = (data['duration_minutes'] as num?)?.toInt() ?? 0;
              return TryoutItem(
                id: 'backend-$id',
                title: data['title']?.toString() ?? 'Tryout',
                trackLabel: 'SNBT/UTBK',
                track: TryoutTrack.snbt,
                isPremium:
                    data['is_premium'] == true ||
                    data['is_premium'] == 1 ||
                    data['access_level'] == 'premium',
                isLocked: data['is_locked'] == true,
                startsAt: DateTime.now(),
                backendId: id,
                durationMinutes: duration,
                summary:
                    data['description']?.toString().trim().isNotEmpty == true
                    ? data['description'].toString()
                    : 'Durasi $duration menit',
                statusNote: data['is_locked'] == true
                    ? 'Premium terkunci'
                    : (data['status']?.toString() ?? 'Tersedia'),
              );
            })
            .whereType<TryoutItem>()
            .toList();
        if (accountEmail.trim().isNotEmpty) {
          final preferences = await SharedPreferences.getInstance();
          final registeredId = preferences.getString(_registrationKey);
          final registeredItems = registeredId == null
              ? <TryoutItem>[]
              : items.where((item) => item.id == registeredId).toList();
          _registered = registeredItems.isEmpty ? null : registeredItems.first;
        }
        _items = items
            .where((item) => item.id != _registered?.id)
            .toList();
      }
    } catch (e) {
      error = e.toString();
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> register(TryoutItem item) async {
    if (accountEmail.trim().isEmpty) {
      throw StateError('Akun belum siap. Coba daftar tryout kembali.');
    }
    final preferences = await SharedPreferences.getInstance();
    final saved = await preferences.setString(_registrationKey, item.id);
    if (!saved) {
      throw StateError('Pendaftaran tryout belum dapat disimpan di perangkat.');
    }
    _registered = item;
    _items = _items.where((candidate) => candidate.id != item.id).toList();
    notifyListeners();
  }

  TryoutTrack _track = TryoutTrack.snbt;
  TryoutTrack get track => _track;

  TryoutAccessFilter _access = TryoutAccessFilter.all;
  TryoutAccessFilter get access => _access;

  List<TryoutItem> get filtered => _items
      .where(
        (t) => t.track == _track && _access.matches(isPremium: t.isPremium),
      )
      .toList();

  void selectTrack(TryoutTrack value) {
    if (value == _track) return;
    _track = value;
    notifyListeners();
  }

  void selectAccess(TryoutAccessFilter value) {
    if (value == _access) return;
    _access = value;
    notifyListeners();
  }
}
