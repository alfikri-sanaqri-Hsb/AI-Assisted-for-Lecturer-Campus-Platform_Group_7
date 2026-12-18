import 'dart:async';
import 'dart:io';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:provider/provider.dart';

import '../../../app/app_nav.dart';
import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';
import '../../../core/widgets/app_bottom_action_bar.dart';
import '../../../core/widgets/app_header_scaffold.dart';
import '../../profile/providers/current_user_provider.dart';
import '../models/exam_models.dart';
import '../providers/exam_provider.dart';
import '../widgets/question_card.dart';
import '../widgets/question_header_row.dart';
import '../widgets/question_palette_sheet.dart';
import '../widgets/subtest_status_card.dart';
import '../services/face_proctor_service.dart';
import 'exam_result_screen.dart';

/// Layar mengerjakan soal. Dipakai untuk Tryout dan Latihan Soal
/// (dibedakan oleh [ExamSession.mode]).
class ExamScreen extends StatefulWidget {
  const ExamScreen({super.key, required this.session});

  final ExamSession session;

  @override
  State<ExamScreen> createState() => _ExamScreenState();
}

class _ExamScreenState extends State<ExamScreen> with WidgetsBindingObserver {
  late final ExamProvider _exam = ExamProvider(widget.session);
  bool _navigated = false;
  bool _savingResult = false;
  CameraController? _cameraController;
  String? _cameraError;
  FaceProctorService? _proctor;
  String _faceStatus = 'PENDING';
  int _faceCount = 0;
  int _violationCount = 0;
  final List<Map<String, dynamic>> _pendingViolations = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _exam.addListener(_onChange);
    if (widget.session.mode == ExamMode.tryout) _initializeCamera();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final controller = _cameraController;
    if (controller == null || !controller.value.isInitialized) return;

    if (state == AppLifecycleState.inactive ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      controller.pausePreview();
    } else if (state == AppLifecycleState.resumed) {
      controller.resumePreview();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _exam.removeListener(_onChange);
    _exam.dispose();
    _stopCameraAndProctor();
    super.dispose();
  }

  Future<void> _initializeCamera() async {
    try {
      final cameras = await availableCameras();
      if (cameras.isEmpty)
        throw Exception('Kamera tidak ditemukan di perangkat.');
      final front = cameras.where(
        (camera) => camera.lensDirection == CameraLensDirection.front,
      );
      final selected = front.isNotEmpty ? front.first : cameras.first;
      final controller = CameraController(
        selected,
        ResolutionPreset.low,
        enableAudio: false,
        imageFormatGroup: Platform.isAndroid
            ? ImageFormatGroup.nv21
            : ImageFormatGroup.bgra8888,
      );
      await controller.initialize();
      if (!mounted) {
        await controller.dispose();
        return;
      }
      setState(() => _cameraController = controller);
      await _startFaceProctor(controller, selected);
    } catch (error) {
      if (mounted) setState(() => _cameraError = error.toString());
    }
  }

  Future<void> _startFaceProctor(
    CameraController controller,
    CameraDescription camera,
  ) async {
    await Permission.camera.request();
    _proctor = FaceProctorService(
      onStatus: (status, count) {
        if (!mounted) return;
        setState(() {
          _faceStatus = status;
          _faceCount = count;
        });
      },
      onViolation: _reportViolation,
    );
    await controller.startImageStream((image) {
      _proctor?.process(image, camera);
    });
  }

  Future<void> _reportViolation(String type, int faceCount) async {
    if (!mounted) return;
    setState(() => _violationCount++);
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(_faceMessage(type, faceCount))));
    _pendingViolations.add({
      'violation_type': type,
      'face_count': faceCount,
      'timestamp': DateTime.now().toUtc().toIso8601String(),
    });
    final attemptId = widget.session.backendAttemptId;
    if (attemptId == null) return;
    try {
      await ApiClient.postData(
        '/tryouts/attempts/$attemptId/violations',
        body: {
          'violation_type': type,
          'face_count': faceCount,
          'timestamp': DateTime.now().toUtc().toIso8601String(),
        },
      );
    } catch (_) {}
  }

  String _faceMessage(String type, int count) => switch (type) {
    'NO_FACE' => 'Wajah Tidak Terdeteksi!',
    'MULTIPLE_FACES' => '$count Wajah Terdeteksi!',
    'LOOKING_AWAY' => 'Hadap ke Layar!',
    _ => 'Wajah Terverifikasi',
  };

  Future<void> _stopCameraAndProctor() async {
    final controller = _cameraController;
    _cameraController = null;
    try {
      if (controller != null && controller.value.isStreamingImages) {
        await controller.stopImageStream();
      }
    } catch (_) {}
    try {
      await controller?.dispose();
    } catch (_) {}
    await _proctor?.close();
    _proctor = null;
  }

  void _onChange() {
    if (!_exam.finished || _navigated) return;
    _navigated = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _submitAndShowResult();
    });
  }

  Future<void> _submitAndShowResult() async {
    setState(() => _savingResult = true);
    Map<String, dynamic>? serverResult;
    String? warning;
    try {
      if (widget.session.backendTryoutId != null) {
        serverResult = _map(
          await ApiClient.postData(
            '/tryouts/${widget.session.backendTryoutId}/submit',
            body: {'answers': _exam.answerPayload},
          ),
        );
      } else if (widget.session.backendPractice) {
        serverResult = _map(
          await ApiClient.postData(
            '/practice/submit',
            body: {'answers': _exam.answerPayload},
          ),
        );
        unawaited(
          AppNav.markPracticeQuestionsSeen(
            _exam.answerPayload
                .map((row) => '${row['question_id'] ?? ''}')
                .where((id) => id.isNotEmpty),
          ),
        );
      }
    } catch (error) {
      warning = 'Hasil belum tersimpan ke server: $error';
    }
    final attemptId = serverResult?['attempt_id'];
    if (attemptId is num) {
      for (final violation in _pendingViolations) {
        try {
          await ApiClient.postData(
            '/tryouts/attempts/${attemptId.toInt()}/violations',
            body: violation,
          );
        } catch (_) {}
      }
      _pendingViolations.clear();
    }
    final result = _exam.buildResult(
      serverResult: serverResult,
      syncWarning: warning,
    );
    if (!mounted) return;
    if (warning == null) {
      final userProvider = context.read<CurrentUserProvider>();
      final directPoints =
          serverResult?['total_points'] ?? serverResult?['total_xp'];
      if (directPoints is num) {
        userProvider.syncProgress(points: directPoints.toInt());
      }
      unawaited(userProvider.refreshProgress());
    }
    setState(() => _savingResult = false);
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => ExamResultScreen(result: result)),
    );
  }

  Map<String, dynamic> _map(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return value.map((key, value) => MapEntry('$key', value));
    return <String, dynamic>{};
  }

  Future<void> _confirmExit() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Keluar dari ujian?'),
        content: const Text('Jawabanmu belum dikirim dan akan hilang.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialog).pop(false),
            child: const Text('Lanjut mengerjakan'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialog).pop(true),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );
    if (ok == true && mounted) {
      await _stopCameraAndProctor();
      if (mounted) Navigator.of(context).pop();
    }
  }

  Future<void> _finishSubtest() async {
    final unanswered = _exam.unansweredCount;
    final last = _exam.isLastSubtest;

    final ok = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(
          last ? 'Selesaikan ujian?' : 'Lanjut ke subtes berikutnya?',
        ),
        content: Text(
          [
            if (unanswered > 0)
              'Masih ada $unanswered soal yang belum dijawab.',
            if (!last) 'Kamu tidak bisa kembali ke subtes ini.',
            if (unanswered == 0 && last) 'Semua soal sudah dijawab.',
          ].join(' '),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialog).pop(false),
            child: const Text('Periksa lagi'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialog).pop(true),
            child: Text(last ? 'Selesai' : 'Lanjut'),
          ),
        ],
      ),
    );
    if (ok == true) _exam.finishSubtest();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _confirmExit();
      },
      child: ListenableBuilder(
        listenable: _exam,
        builder: (context, _) {
          final last = _exam.isLastQuestion;
          final subtest = _exam.subtest;

          if (_savingResult) {
            return const Scaffold(
              body: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(),
                    SizedBox(height: 12),
                    Text('Menyimpan hasil...'),
                  ],
                ),
              ),
            );
          }

          return AppHeaderScaffold(
            title: widget.session.mode == ExamMode.practice
                ? 'Latihan soal ${subtest.name}'
                : widget.session.screenTitle,
            subtitle: widget.session.mode == ExamMode.practice
                ? ''
                : widget.session.title,
            onBack: _confirmExit,
            bottomBar: AppBottomActionBar(
              children: [
                Row(
                  spacing: 12,
                  children: [
                    Expanded(
                      child: AppActionButton(
                        label: 'Sebelumnya',
                        variant: AppActionVariant.outlined,
                        height: 48,
                        leading: const Icon(LucideIcons.chevronLeft, size: 16),
                        onPressed: _exam.previous,
                      ),
                    ),
                    Expanded(
                      child: AppActionButton(
                        label: last
                            ? (_exam.isLastSubtest
                                  ? 'Selesai'
                                  : 'Subtes Berikutnya')
                            : 'Selanjutnya',
                        height: 48,
                        trailing: last
                            ? null
                            : const Icon(LucideIcons.chevronRight, size: 16),
                        onPressed: last ? _finishSubtest : _exam.next,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            children: [
              if (widget.session.mode == ExamMode.tryout) _cameraPanel(),
              SubtestStatusCard(
                subtestIndex: _exam.subtestIndex,
                subtestCount: widget.session.subtests.length,
                subtest: subtest,
                remainingSeconds: _exam.remainingSeconds,
                answered: _exam.answeredCount,
                showTimer: widget.session.mode == ExamMode.tryout,
              ),
              QuestionHeaderRow(
                current: _exam.questionIndex + 1,
                total: subtest.questions.length,
                onOpenPalette: () => showQuestionPalette(context, _exam),
              ),
              QuestionCard(
                question: _exam.question,
                selected: _exam.selectedOption,
                flagged: _exam.isFlagged,
                onSelect: _exam.select,
                answerText: _exam.answerText,
                onSelectText: _exam.selectText,
                onToggleFlag: _exam.toggleFlag,
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _cameraPanel() {
    final controller = _cameraController;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFE8F5FF),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFB9E3FA)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (widget.session.mode == ExamMode.tryout) _faceBadge(),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 92,
                height: 72,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: controller != null && controller.value.isInitialized
                      ? CameraPreview(controller)
                      : Container(
                          color: const Color(0xFFD5EAF7),
                          alignment: Alignment.center,
                          child: _cameraError == null
                              ? const SizedBox.square(
                                  dimension: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Icon(
                                  Icons.videocam_off_outlined,
                                  color: Color(0xFF0A6FAF),
                                ),
                        ),
                ),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Pengawasan kamera aktif',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF0A6FAF),
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Pastikan wajah terlihat jelas dan kerjakan tryout dengan jujur.',
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _faceBadge() {
    final normal = _faceStatus == 'NORMAL';
    return Row(
      children: [
        Icon(
          normal ? Icons.verified_user : Icons.warning_amber_rounded,
          color: normal
              ? Colors.green
              : (_faceStatus == 'PENDING' ? Colors.grey : Colors.red),
        ),
        const SizedBox(width: 6),
        Text(
          normal
              ? 'Wajah Terverifikasi'
              : _faceMessage(_faceStatus, _faceCount),
          style: TextStyle(
            color: normal ? Colors.green : Colors.red,
            fontWeight: FontWeight.w700,
          ),
        ),
        if (_violationCount > 0) ...[
          const Spacer(),
          Text(
            'Pelanggaran: $_violationCount',
            style: const TextStyle(color: Colors.red),
          ),
        ],
      ],
    );
  }
}
