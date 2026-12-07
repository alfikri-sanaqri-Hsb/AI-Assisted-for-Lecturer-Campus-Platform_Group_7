import 'package:flutter_test/flutter_test.dart';
import 'package:ai_assisted_for_lecturer_campus_platform_group_7/core/utils/validators.dart';

void main() {
  group('validators', () {
    test('validates email format', () {
      expect(validateEmail('user@example.com'), isNull);
      expect(validateEmail('not-an-email'), isNotNull);
    });

    test('requires a password with at least eight characters', () {
      expect(validatePassword('1234567'), isNotNull);
      expect(validatePassword('12345678'), isNull);
    });
  });
}