import 'dart:io';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

import '../network/api_client.dart';

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {}

abstract final class NotificationService {
  static final _messaging = FirebaseMessaging.instance;
  static final messengerKey = GlobalKey<ScaffoldMessengerState>();
  static String? _token;
  static RemoteMessage? _initialMessage;

  static Future<void> initialize() async {
    await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    _initialMessage = await _messaging.getInitialMessage();
    FirebaseMessaging.onMessage.listen(_showMessage);
    FirebaseMessaging.onMessageOpenedApp.listen(_showMessage);
    _messaging.onTokenRefresh.listen((token) async {
      _token = token;
      await registerCurrentToken();
    });
  }

  static void showInitialMessage() {
    final message = _initialMessage;
    if (message == null) return;
    _initialMessage = null;
    _showMessage(message);
  }

  static void _showMessage(RemoteMessage message) {
    final notification = message.notification;
    final title = notification?.title ?? message.data['title']?.toString();
    final body = notification?.body ?? message.data['body']?.toString();
    final text = [
      title,
      body,
    ].whereType<String>().where((s) => s.isNotEmpty).join('\n');
    if (text.isEmpty) return;
    messengerKey.currentState
      ?..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  static Future<void> registerCurrentToken() async {
    if (!Platform.isAndroid && !Platform.isIOS) return;
    try {
      final token = _token ?? await _messaging.getToken();
      if (token == null || token.isEmpty) return;
      _token = token;
      await ApiClient.postData(
        '/notifications/devices',
        authenticated: true,
        body: {'token': token, 'platform': Platform.isIOS ? 'ios' : 'android'},
      );
    } catch (error) {
      messengerKey.currentState?.showSnackBar(
        SnackBar(content: Text('Notifikasi belum dapat didaftarkan: $error')),
      );
    }
  }

  static Future<void> unregisterCurrentToken() async {
    final token = _token ?? await _messaging.getToken();
    if (token == null || token.isEmpty) return;
    try {
      await ApiClient.deleteData(
        '/notifications/devices',
        body: {'token': token},
      );
    } finally {
      _token = null;
      await _messaging.deleteToken();
    }
  }
}
