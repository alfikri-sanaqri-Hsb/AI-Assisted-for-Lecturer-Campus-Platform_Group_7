import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ai_assisted_for_lecturer_campus_platform_group_7/features/learning/utils/subject_name_matcher.dart';
import 'package:ai_assisted_for_lecturer_campus_platform_group_7/features/learning/services/recent_material_service.dart';

void main() {
  group('SubjectNameMatcher', () {
    test('matches ampersand and conjunction spellings', () {
      expect(
        SubjectNameMatcher.matches(
          'Pengetahuan & Pemahaman Umum',
          'Pengetahuan dan Pemahaman Umum',
        ),
        isTrue,
      );
    });

    test('matches alternate reading and writing subject names', () {
      expect(
        SubjectNameMatcher.matches(
          'Kemampuan Memahami Bacaan dan Menulis',
          'Pemahaman Bacaan dan Menulis',
        ),
        isTrue,
      );
    });

    test('does not equate unrelated subjects', () {
      expect(
        SubjectNameMatcher.matches('Penalaran Umum', 'Penalaran Matematika'),
        isFalse,
      );
    });
  });

  group('RecentMaterialService', () {
    setUp(() {
      SharedPreferences.setMockInitialValues({});
    });

    test('stores the most recently opened material per account', () async {
      await RecentMaterialService.save(
        email: 'student@example.com',
        materialId: 42,
        title: 'Penalaran Teks',
        subject: 'Penalaran Umum',
      );

      final saved = await RecentMaterialService.load('STUDENT@example.com');

      expect(saved?.materialId, 42);
      expect(saved?.title, 'Penalaran Teks');
      expect(saved?.subject, 'Penalaran Umum');
      expect(await RecentMaterialService.load('other@example.com'), isNull);
    });
  });
}
