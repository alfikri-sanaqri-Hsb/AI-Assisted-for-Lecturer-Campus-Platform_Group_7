import 'package:ai_assisted_for_lecturer_campus_platform_group_7/features/tryout/models/tryout_models.dart';
import 'package:ai_assisted_for_lecturer_campus_platform_group_7/features/tryout/providers/tryout_provider.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  test('stores a registered tryout under the signed-in account', () async {
    final item = TryoutItem(
      id: 'backend-7',
      title: 'Tryout SNBT',
      trackLabel: 'SNBT/UTBK',
      track: TryoutTrack.snbt,
      isPremium: false,
      startsAt: DateTime(2026, 12, 15),
      backendId: 7,
      summary: 'Durasi 90 menit',
      statusNote: 'Tersedia',
    );
    final provider = TryoutProvider(
      accountEmail: 'student@example.com',
      items: [item],
    );

    await provider.register(item);

    final preferences = await SharedPreferences.getInstance();
    expect(
      preferences.getString('registered_tryout_student@example.com'),
      'backend-7',
    );
    expect(provider.myTryout?.backendId, 7);
    expect(provider.filtered, isEmpty);
    provider.dispose();
  });
}
