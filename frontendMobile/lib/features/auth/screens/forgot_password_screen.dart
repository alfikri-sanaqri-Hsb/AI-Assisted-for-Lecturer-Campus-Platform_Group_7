import 'package:flutter/material.dart';

import '../../../core/network/api_client.dart';
import '../../../core/widgets/app_action_button.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});
  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final email = TextEditingController();
  final code = TextEditingController();
  final password = TextEditingController();
  final confirm = TextEditingController();
  bool sent = false, verified = false, loading = false;
  String? error;
  @override
  void dispose() {
    email.dispose();
    code.dispose();
    password.dispose();
    confirm.dispose();
    super.dispose();
  }

  Future<void> _request() async {
    if (!email.text.contains('@')) {
      setState(() => error = 'Masukkan alamat email yang valid.');
      return;
    }
    setState(() {
      loading = true;
      error = null;
    });
    try {
      await ApiClient.postData(
        '/auth/password-reset/request',
        authenticated: false,
        body: {'email': email.text.trim()},
      );
      if (mounted) {
        setState(() {
          sent = true;
          verified = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _verify() async {
    if (code.text.trim().length != 6) {
      setState(() => error = 'Masukkan kode verifikasi 6 digit.');
      return;
    }
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final response = await ApiClient.postData(
        '/auth/password-reset/verify',
        authenticated: false,
        body: {'email': email.text.trim(), 'code': code.text.trim()},
      );
      final valid = response is Map && response['valid'] == true;
      if (!valid) {
        throw const ApiException('Kode verifikasi tidak valid.');
      }
      if (mounted) setState(() => verified = true);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _reset() async {
    if (!verified) {
      setState(() => error = 'Verifikasi kode email terlebih dahulu.');
      return;
    }
    if (password.text.length < 8 || password.text != confirm.text) {
      setState(() => error = 'Password minimal 8 karakter dan harus sama.');
      return;
    }
    setState(() {
      loading = true;
      error = null;
    });
    try {
      await ApiClient.postData(
        '/auth/password-reset/confirm',
        authenticated: false,
        body: {
          'email': email.text.trim(),
          'code': code.text.trim(),
          'new_password': password.text,
        },
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Password berhasil diubah. Silakan login.'),
        ),
      );
      Navigator.of(context).pop();
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Reset Password')),
    body: ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          sent ? 'Konfirmasi email' : 'Lupa password?',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 8),
        Text(
          sent
              ? 'Masukkan kode 6 digit dari email dan verifikasi sebelum membuat password baru.'
              : 'Masukkan email akun. Kode verifikasi akan dikirim ke email kamu.',
        ),
        const SizedBox(height: 20),
        TextField(
          controller: email,
          keyboardType: TextInputType.emailAddress,
          enabled: !sent,
          decoration: const InputDecoration(
            labelText: 'Email',
            border: OutlineInputBorder(),
          ),
        ),
        if (!sent) ...[
          const SizedBox(height: 16),
          AppActionButton(
            label: loading ? 'Mengirim kode...' : 'Kirim kode verifikasi',
            onPressed: loading ? null : _request,
          ),
        ],
        if (sent) ...[
          const SizedBox(height: 16),
          TextField(
            controller: code,
            keyboardType: TextInputType.number,
            maxLength: 6,
            enabled: !verified,
            decoration: const InputDecoration(
              labelText: 'Kode verifikasi email',
              border: OutlineInputBorder(),
            ),
          ),
          if (!verified) ...[
            const SizedBox(height: 12),
            AppActionButton(
              label: loading ? 'Memverifikasi...' : 'Verifikasi kode',
              onPressed: loading ? null : _verify,
            ),
            TextButton(
              onPressed: loading
                  ? null
                  : () {
                      code.clear();
                      _request();
                    },
              child: const Text('Kirim ulang kode'),
            ),
          ],
          if (verified) ...[
            const SizedBox(height: 16),
            TextField(
              controller: password,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'Password baru',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: confirm,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'Konfirmasi password baru',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 20),
            AppActionButton(
              label: loading ? 'Menyimpan...' : 'Simpan password',
              onPressed: loading ? null : _reset,
            ),
          ],
        ],
        if (error != null) ...[
          const SizedBox(height: 12),
          Text(error!, style: const TextStyle(color: Colors.red)),
        ],
      ],
    ),
  );
}
