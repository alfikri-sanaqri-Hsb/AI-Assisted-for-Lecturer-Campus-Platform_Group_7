import 'package:flutter/material.dart';
import 'package:permission_handler/permission_handler.dart';

abstract final class CameraPermissionService {
  static Future<bool> isGranted() async => Permission.camera.isGranted;

  /// Menampilkan penjelasan sebelum dialog permission bawaan sistem.
  static Future<bool> requestForTryout(BuildContext context) async {
    var status = await Permission.camera.status;
    if (status.isGranted) return true;

    if (!context.mounted) return false;
    final proceed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.camera_alt_outlined, color: Color(0xFF0A6FAF)),
            SizedBox(width: 10),
            Expanded(child: Text('Kamera diperlukan untuk tryout')),
          ],
        ),
        content: const Text(
          'Kamera akan digunakan selama tryout untuk menjaga kejujuran dan integritas pengerjaan. Pastikan wajah terlihat jelas, pencahayaan cukup, dan penampilanmu rapi sebelum mulai.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Nanti'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Izinkan kamera'),
          ),
        ],
      ),
    );
    if (proceed != true || !context.mounted) return false;

    status = await Permission.camera.request();
    if (status.isGranted) return true;

    if (!context.mounted) return false;
    final openSettings = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Akses kamera belum diizinkan'),
        content: Text(
          status.isPermanentlyDenied
              ? 'Akses kamera diblokir. Buka Pengaturan perangkat dan aktifkan kamera untuk dapat mengikuti tryout.'
              : 'Tryout tidak dapat dimulai tanpa akses kamera. Kamu bisa mengizinkannya sekarang atau mencoba lagi nanti.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Kembali'),
          ),
          if (status.isPermanentlyDenied)
            FilledButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Buka Pengaturan'),
            ),
        ],
      ),
    );
    if (openSettings == true) await openAppSettings();
    return false;
  }

  static Future<bool> requestFromSettings(BuildContext context) async {
    var status = await Permission.camera.status;
    if (!status.isGranted) status = await Permission.camera.request();
    if (status.isPermanentlyDenied && context.mounted) {
      final open = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Akses kamera diblokir'),
          content: const Text('Aktifkan akses kamera dari Pengaturan perangkat agar kamu dapat mengikuti tryout.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Tutup')),
            FilledButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Buka Pengaturan')),
          ],
        ),
      );
      if (open == true) await openAppSettings();
    }
    return status.isGranted;
  }
}
