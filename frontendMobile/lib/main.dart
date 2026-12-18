import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:firebase_core/firebase_core.dart';

import 'core/services/notification_service.dart';

import 'core/database/app_database.dart';
import 'features/study/providers/study_provider.dart';
import 'features/auth/screens/login_screen.dart';
import 'features/profile/providers/current_user_provider.dart';

void main() async {
  // Memastikan binding Flutter terinisialisasi sebelum instansiasi database
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();
  await NotificationService.initialize();

  // Inisialisasi database lokal Drift (Offline-First)
  final appDatabase = AppDatabase();

  runApp(
    MultiProvider(
      providers: [
        // Menyediakan instance database secara global
        Provider<AppDatabase>.value(value: appDatabase),
        // Menyediakan StudyProvider yang terhubung reaktif dengan Drift
        ChangeNotifierProvider(
          create: (_) => StudyProvider(appDatabase)..seedInitialData(),
        ),
        ChangeNotifierProvider(create: (_) => CurrentUserProvider()),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      NotificationService.showInitialMessage();
    });
    return MaterialApp(
      title: 'Sahabat Alfary',
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: NotificationService.messengerKey,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0A6FAF),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF8F9FA),
        fontFamily: 'Poppins',
        dialogTheme: DialogThemeData(
          backgroundColor: Colors.white,
          elevation: 4,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
        ),
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          backgroundColor: const Color(0xFF17324D),
          contentTextStyle: const TextStyle(
            fontFamily: 'Poppins',
            color: Colors.white,
            fontSize: 13,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      home: const LoginScreen(),
    );
  }
}
