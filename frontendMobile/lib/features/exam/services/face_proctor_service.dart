import 'dart:async';
import 'dart:io';
import 'dart:ui' show Size;

import 'package:camera/camera.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';

class FaceProctorService {
  FaceProctorService({required this.onStatus, required this.onViolation});

  final void Function(String status, int faceCount) onStatus;
  final void Function(String violationType, int faceCount) onViolation;

  final FaceDetector _detector = FaceDetector(
    options: FaceDetectorOptions(
      performanceMode: FaceDetectorMode.fast,
      minFaceSize: 0.15,
    ),
  );
  bool _processing = false;
  DateTime? _abnormalSince;
  DateTime? _lastReported;
  DateTime _lastFrame = DateTime.fromMillisecondsSinceEpoch(0);

  Future<void> process(CameraImage image, CameraDescription camera) async {
    final now = DateTime.now();
    if (_processing || now.difference(_lastFrame).inMilliseconds < 1800) return;
    _lastFrame = now;
    _processing = true;
    try {
      final plane = image.planes.first;
      final format =
          InputImageFormatValue.fromRawValue(image.format.raw) ??
          (Platform.isAndroid
              ? InputImageFormat.nv21
              : InputImageFormat.bgra8888);
      final rotation =
          InputImageRotationValue.fromRawValue(camera.sensorOrientation) ??
          InputImageRotation.rotation0deg;
      final input = InputImage.fromBytes(
        bytes: plane.bytes,
        metadata: InputImageMetadata(
          size: Size(image.width.toDouble(), image.height.toDouble()),
          rotation: rotation,
          format: format,
          bytesPerRow: plane.bytesPerRow,
        ),
      );
      final faces = await _detector.processImage(input);
      if (faces.isEmpty) {
        _evaluate('NO_FACE', 0);
      } else if (faces.length > 1) {
        _evaluate('MULTIPLE_FACES', faces.length);
      } else if ((faces.first.headEulerAngleY ?? 0).abs() > 35) {
        _evaluate('LOOKING_AWAY', 1);
      } else {
        _abnormalSince = null;
        onStatus('NORMAL', 1);
      }
    } catch (_) {
      // Kamera/proses ML boleh gagal sesaat tanpa menghentikan tryout.
    } finally {
      _processing = false;
    }
  }

  void _evaluate(String type, int count) {
    final now = DateTime.now();
    _abnormalSince ??= now;
    onStatus(type, count);
    if (now.difference(_abnormalSince!).inSeconds < 4) return;
    if (_lastReported != null && now.difference(_lastReported!).inSeconds < 8)
      return;
    _lastReported = now;
    onViolation(type, count);
  }

  Future<void> close() => _detector.close();
}
