String? validateEmail(String value) {
  final email = value.trim();
  if (email.isEmpty) return 'Email wajib diisi';
  final valid = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email);
  return valid ? null : 'Format email tidak valid';
}

String? validatePassword(String value) {
  if (value.isEmpty) return 'Kata sandi wajib diisi';
  if (value.length < 8) return 'Kata sandi minimal 8 karakter';
  return null;
}