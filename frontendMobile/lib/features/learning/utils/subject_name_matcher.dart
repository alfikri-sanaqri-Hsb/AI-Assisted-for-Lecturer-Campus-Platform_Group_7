abstract final class SubjectNameMatcher {
  static const _aliases = <String, String>{
    'pengetahuan dan pemahaman umum': 'ppu',
    'pengetahuan pemahaman umum': 'ppu',
    'ppu': 'ppu',
    'kemampuan memahami bacaan dan menulis': 'pbm',
    'pemahaman bacaan dan menulis': 'pbm',
    'pbm': 'pbm',
  };

  static String _normalize(String value) => value
      .trim()
      .toLowerCase()
      .replaceAll('&', ' dan ')
      .replaceAll(RegExp(r'[^a-z0-9]+'), ' ')
      .trim()
      .replaceAll(RegExp(r'\s+'), ' ');

  static String _canonical(String value) {
    final normalized = _normalize(value);
    return _aliases[normalized] ?? normalized;
  }

  static bool matches(String first, String second) =>
      _canonical(first) == _canonical(second);
}
